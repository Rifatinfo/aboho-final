import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Breadcrumb } from "@/components/news/Breadcrumb";
import { AuthorAvatar } from "@/components/opinion/AuthorAvatar";
import { JournalHeading } from "@/components/opinion/JournalHeading";
import { OpinionList } from "@/components/opinion/OpinionList";
import { VideoOpinionSection } from "@/components/opinion/VideoOpinionSection";
import { videoOpinions, type Author, type Opinion, type VideoOpinion } from "@/data/opinion";
import { href, ROUTES } from "@/constants/routes";
import { toBengaliDigits } from "@/utils/bengali";
import { getAuthorPage, getAuthors } from "@/lib/cms";
import { toAuthor, toOpinion, toVideoOpinion } from "@/lib/cms-map";
import { columnists, getColumnist, opinionsBy } from "@/utils/opinion";

export async function generateStaticParams() {
  const authors = await getAuthors();
  const slugs = authors.ok ? authors.data.filter((a) => a.column).map((a) => a.slug) : [];
  return (slugs.length ? slugs : columnists.map((a) => a.id)).map((id) => ({ id }));
}

interface Loaded {
  author: Author;
  writings: Opinion[];
  talks: VideoOpinion[];
  others: Author[];
}

/** A columnist with their writing, from the CMS or (when it can't be reached) the shipped data. */
async function load(id: string): Promise<Loaded | null> {
  const [page, authors] = await Promise.all([getAuthorPage(id), getAuthors()]);
  if (page.ok) {
    if (!page.data.author.column) return null;
    return {
      author: toAuthor(page.data.author),
      writings: page.data.writings.filter((w) => w.type === "OPINION").map(toOpinion),
      talks: page.data.talks.map(toVideoOpinion),
      others: authors.ok ? authors.data.filter((a) => a.column && a.slug !== page.data.author.slug).map(toAuthor) : [],
    };
  }
  const author = page.status === 404 ? undefined : getColumnist(id);
  return author
    ? {
        author,
        writings: opinionsBy(author.id),
        talks: videoOpinions.filter((v) => v.speaker === author.name),
        others: columnists.filter((a) => a.id !== author.id),
      }
    : null;
}

export async function generateMetadata({ params }: PageProps<"/opinion/author/[id]">): Promise<Metadata> {
  const { id } = await params;
  const author = (await load(id))?.author;
  if (!author) return { title: "লেখক খুঁজে পাওয়া যায়নি" };
  return { title: author.name, description: `${author.name} — ${author.designation}। আবহে প্রকাশিত সব লেখা।` };
}

export default async function AuthorRoute({ params }: PageProps<"/opinion/author/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { author, writings, talks, others } = data;

  return (
    <div className="w-full bg-white">
      <header className="bg-paper">
        <div className="mx-auto max-w-[1105px] px-5 pt-6">
          <Breadcrumb items={[{ label: "প্রচ্ছদ", to: "/" }, { label: "সম্পাদকীয়", to: ROUTES.OPINION }, { label: author.name }]} />
          <div className="flex flex-col items-center border-b-4 border-double border-ink pb-10 pt-10 text-center md:pt-14">
            <AuthorAvatar author={author} size="lg" />
            {author.column && <p className="mt-5 text-sm font-semibold text-brand">কলাম: {author.column}</p>}
            <h1 className="mt-2 font-display text-4xl font-black text-ink md:text-5xl">{author.name}</h1>
            <p className="mt-3 max-w-xl text-[15px] text-ink-muted">{author.designation}</p>
            <p className="mt-4 text-sm text-ink-faint">
              {toBengaliDigits(writings.length)}টি লেখা
              {talks.length > 0 && ` · ${toBengaliDigits(talks.length)}টি ভিডিও মতামত`}
            </p>
          </div>
        </div>
      </header>

      <section aria-label="সব লেখা" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
        <JournalHeading title="সব লেখা" />
        {writings.length > 0 ? (
          <OpinionList opinions={writings} showAuthor={false} />
        ) : (
          <p className="py-10 text-center text-ink-muted">এই লেখকের কোনো লেখা এখনো প্রকাশিত হয়নি।</p>
        )}
      </section>

      {talks.length > 0 && <VideoOpinionSection videos={talks} />}

      <section aria-label="অন্য কলামিস্ট" className="border-t border-ink/10 bg-paper py-14 md:py-16">
        <div className="mx-auto max-w-[1105px] px-5">
          <JournalHeading title="অন্য কলামিস্ট" />
          <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((a) => (
              <li key={a.id}>
                <Link href={href.author(a.id)} className="group flex items-center gap-4">
                  <AuthorAvatar author={a} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-brand">{a.column}</p>
                    <p className="font-bold text-ink transition-colors duration-150 group-hover:text-brand">{a.name}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
