import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { FactCheckDetail, type FactDetailExtras } from "@/components/factcheck/FactCheckDetail";
import { ROUTES, tabHref } from "@/constants/routes";
import { getContent, listContent, staticParams } from "@/lib/cms";
import { FACT_TYPES, toFactCheck, toFactEntry } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { CmsCard, CmsSeo } from "@/types/cms";
import { allFactEntryIds, factKinds, factSummary, getFactEntry, type FactEntry, type FactTeaser } from "@/utils/factcheck";

export function generateStaticParams() {
  return staticParams(FACT_TYPES, allFactEntryIds());
}

interface Loaded {
  entry: FactEntry;
  extras?: FactDetailExtras;
  seo: CmsSeo | null;
}

function toTeaser(card: CmsCard): FactTeaser | null {
  const entry = toFactEntry(card);
  return entry && { ...factSummary(entry), label: factKinds[entry.kind].label };
}

async function load(id: string): Promise<Loaded | null> {
  const result = await getContent(id, FACT_TYPES);
  if (result.ok) {
    const { item, sameType } = result.data;
    const entry = toFactEntry(item);
    if (!entry) return null;
    const [checks, investigations, others] = await Promise.all([
      listContent({ types: ["FACT_CHECK"], limit: 5 }),
      listContent({ types: ["INVESTIGATION"], limit: 1 }),
      listContent({ types: FACT_TYPES.filter((t) => t !== item.type), limit: 3 }),
    ]);
    // The same kind first, then the rest (as before).
    const related = [...sameType, ...(others.ok ? others.data.items : [])].slice(0, 3);
    const lead = investigations.ok ? investigations.data.items[0] : undefined;
    return {
      entry,
      extras: {
        blocks: item.body,
        latest: checks.ok ? checks.data.items.map(toFactCheck) : [],
        related: related.map(toTeaser).filter((t): t is FactTeaser => t !== null),
        investigation: lead && { id: lead.slug, title: lead.title },
      },
      seo: item.seo,
    };
  }
  if (result.status === 404) return null;
  const entry = getFactEntry(id);
  return entry ? { entry, seo: null } : null;
}

export async function generateMetadata({ params }: PageProps<"/fact-check/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "লেখাটি খুঁজে পাওয়া যায়নি" };
  const { title, summary, image } = factSummary(data.entry);
  return seoMetadata(data.seo, { title, description: summary, image, type: "article" });
}

export default async function FactCheckDetailRoute({ params }: PageProps<"/fact-check/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { entry, extras } = data;

  const kind = factKinds[entry.kind];
  return (
    <>
      <FactCheckDetail
        key={entry.item.id}
        entry={entry}
        extras={extras}
        crumbs={[
          { label: "প্রচ্ছদ", to: "/" },
          { label: "ফ্যাক্ট বিশ্লেষণ", to: ROUTES.FACT_CHECK },
          { label: kind.label, to: tabHref(ROUTES.FACT_CHECK, "tab", kind.tab) },
        ]}
      />
      {extras && <ViewTracker slug={entry.item.id} />}
    </>
  );
}
