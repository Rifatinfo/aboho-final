// Imports the frontend's static dummy content (abaha-client/src/data/* and the
// home page's components/home/home.ts) into the CMS:
//   - downloads every image into cdn-all-images/general and the media library,
//   - creates every item with its original id as the slug (existing URLs keep working),
//   - creates the placements that reproduce today's page layouts.
// Run with `npm run cms:import-content` after `npm run db:seed`.
// Idempotent: items whose slug already exists are left untouched.
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CDN_ROOT, SERVER_ROOT } from "../src/app/config/paths.js";
import { prisma } from "../src/app/config/prisma.js";
import { ALLOWED_IMAGE_TYPES } from "../src/app/constants/upload.constants.js";
import { paragraphsToDoc } from "../src/app/modules/content/content-doc.js";
import { ARTICLE_FORMATS, ARTICLE_REGIONS, VIDEO_CATEGORIES } from "../src/app/modules/content/content-types.js";
import { parseBnDate } from "../src/app/utils/bn-date.js";
import { readImageDimensions } from "../src/app/utils/image-dimensions.js";
import { detectImageMime } from "../src/app/utils/image-storage.js";
import { asJson } from "../src/app/utils/json.js";
import { ContentStatus, ContentType, ImageCategory } from "../src/generated/prisma/enums.js";
import { seedCmsBase } from "./cms-seed.js";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const CLIENT_SRC = path.resolve(SERVER_ROOT, "..", "abaha-client", "src");
const FALLBACK_VIDEO = "https://www.youtube.com/watch?v=LXb3EKWsInQ";
const NOW = new Date();

/** Loads one of the client's TypeScript modules (works whether tsx treats it as ESM or CJS). */
async function load(relative: string): Promise<Any> {
  const mod = (await import(pathToFileURL(path.join(CLIENT_SRC, relative)).href)) as Any;
  return mod["default"] && typeof mod["default"] === "object" ? { ...mod["default"], ...mod } : mod;
}

const report = { images: 0, imageFailures: [] as string[], created: 0, skipped: 0, placements: 0, notes: [] as string[] };

// ─── Images ──────────────────────────────────────────────────────────────────

const imageIds = new Map<string, string>();

function collectUrls(value: unknown, out: Set<string>) {
  if (typeof value === "string") {
    if (/^https?:\/\/.+\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(value)) out.add(value);
  } else if (Array.isArray(value)) value.forEach((v) => collectUrls(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectUrls(v, out));
}

async function importImage(url: string, title: string | undefined) {
  const existing = await prisma.image.findFirst({ where: { sourceUrl: url }, select: { id: true } });
  if (existing) {
    imageIds.set(url, existing.id);
    return;
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    const mime = detectImageMime(buffer);
    if (!mime) throw new Error("not a supported image");
    const relative = `general/${randomUUID()}.${ALLOWED_IMAGE_TYPES[mime]}`;
    await mkdir(path.join(CDN_ROOT, "general"), { recursive: true });
    await writeFile(path.join(CDN_ROOT, relative), buffer, { flag: "wx" });
    const dims = readImageDimensions(buffer, mime);
    const image = await prisma.image.create({
      data: {
        category: ImageCategory.GENERAL,
        path: relative,
        originalName: path.basename(new URL(url).pathname),
        mimeType: mime,
        size: buffer.length,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
        title: title ?? null,
        folder: "imported",
        sourceUrl: url,
      },
    });
    imageIds.set(url, image.id);
    report.images += 1;
  } catch (error) {
    report.imageFailures.push(`${url} (${error instanceof Error ? error.message : "failed"})`);
  }
}

async function importImages(urls: string[], names: Map<string, string>) {
  const queue = [...urls];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.shift()!;
      await importImage(url, names.get(url));
    }
  });
  await Promise.all(workers);
}

const img = (url: string | undefined | null) => (url ? (imageIds.get(url) ?? null) : null);

// ─── Content ─────────────────────────────────────────────────────────────────

/**
 * Publishing dates that keep each list's current order: every item is at
 * least one minute older than the one before it, whatever its text date says.
 */
function datesInOrder<T>(items: T[], text: (item: T) => string | undefined, start = NOW): Date[] {
  let previous = new Date(start.getTime() + 60_000);
  return items.map((item) => {
    const parsed = text(item) ? parseBnDate(text(item)!, NOW) : null;
    const candidate = parsed && parsed < previous ? parsed : new Date(previous.getTime() - 60_000);
    previous = candidate;
    return candidate;
  });
}

interface ContentInput {
  slug: string;
  type: ContentType;
  title: string;
  publishedAt: Date;
  subtitle?: string | null;
  excerpt?: string | null;
  description?: string | null;
  paragraphs?: string[];
  subtype?: string | null;
  data?: Any;
  categoryId?: string | null;
  authorId?: string | null;
  authorName?: string | null;
  image?: string | null;
  caption?: string | null;
  videoUrl?: string | null;
  views?: number;
  readMinutes?: number | null;
  isFeatured?: boolean;
  gallery?: { url: string; caption?: string }[];
}

const slugToId = new Map<string, string>();
const titleIndex = new Map<string, { id: string; type: ContentType }>();
const normalize = (title: string) => title.replace(/\s+/g, " ").trim();

async function upsertContent(input: ContentInput): Promise<string> {
  const existing = await prisma.content.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (existing) {
    report.skipped += 1;
    slugToId.set(input.slug, existing.id);
    titleIndex.set(normalize(input.title), { id: existing.id, type: input.type });
    return existing.id;
  }
  const data = Object.fromEntries(Object.entries(input.data ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const created = await prisma.content.create({
    data: {
      slug: input.slug,
      type: input.type,
      status: ContentStatus.PUBLISHED,
      title: input.title,
      subtitle: input.subtitle ?? null,
      excerpt: input.excerpt ?? null,
      description: input.description ?? null,
      body: input.paragraphs?.length ? asJson(paragraphsToDoc(input.paragraphs)) : undefined,
      subtype: input.subtype ?? null,
      data: asJson(data),
      categoryId: input.categoryId ?? null,
      authorId: input.authorId ?? null,
      authorName: input.authorName ?? null,
      featuredImageId: img(input.image),
      featuredImageCaption: input.caption ?? null,
      videoUrl: input.videoUrl ?? null,
      views: input.views ?? 0,
      readMinutes: input.readMinutes ?? null,
      isFeatured: input.isFeatured ?? false,
      publishedAt: input.publishedAt,
      gallery: input.gallery?.length
        ? {
            create: input.gallery
              .map((g, order) => ({ imageId: img(g.url), caption: g.caption ?? null, order }))
              .filter((g): g is { imageId: string; caption: string | null; order: number } => Boolean(g.imageId)),
          }
        : undefined,
    },
    select: { id: true },
  });
  report.created += 1;
  slugToId.set(input.slug, created.id);
  titleIndex.set(normalize(input.title), { id: created.id, type: input.type });
  return created.id;
}

// ─── Placements ──────────────────────────────────────────────────────────────

const structure = new Map<string, { sections: Map<string, string>; routes: Map<string, string> }>();

async function loadStructure() {
  const pages = await prisma.page.findMany({ include: { sections: true, routes: true } });
  for (const page of pages) {
    structure.set(page.key, {
      sections: new Map(page.sections.map((s) => [s.key, s.id])),
      routes: new Map(page.routes.map((r) => [r.key, r.id])),
    });
  }
}

async function place(contentId: string | undefined, pageKey: string, sectionKey: string, order: number, routeKey = "root") {
  if (!contentId) return;
  const page = structure.get(pageKey);
  const sectionId = page?.sections.get(sectionKey);
  const routeId = page?.routes.get(routeKey);
  if (!sectionId || !routeId) throw new Error(`Unknown placement target ${pageKey}/${routeKey}/${sectionKey}`);
  const exists = await prisma.contentPlacement.findUnique({
    where: { contentId_sectionId_routeId: { contentId, sectionId, routeId } },
  });
  if (exists) return;
  await prisma.contentPlacement.create({ data: { contentId, sectionId, routeId, order } });
  report.placements += 1;
}

// ─── Import ──────────────────────────────────────────────────────────────────

const optionValue = (options: { value: string; label: string }[], label: string | undefined) =>
  options.find((o) => o.label === label)?.value ?? null;

async function main() {
  await seedCmsBase();
  await loadStructure();

  const [articlesMod, videosMod, photosMod, opinionMod, factMod, chaptersMod, home, images, photoUtils] = await Promise.all([
    load("data/articles.ts"),
    load("data/videos.ts"),
    load("data/photos.ts"),
    load("data/opinion.ts"),
    load("data/factcheck.ts"),
    load("data/chapters.ts"),
    load("components/home/home.ts"),
    load("data/images.ts"),
    load("utils/photos.ts"),
  ]);

  // Images (named after their key in the old image maps where possible).
  const names = new Map<string, string>();
  for (const [key, url] of Object.entries({ ...(home["img"] as Any), ...(images["images"] as Any) })) names.set(url as string, key);
  const urls = new Set<string>();
  collectUrls([articlesMod, videosMod, photosMod, opinionMod, factMod, chaptersMod, home, images], urls);
  console.log(`Importing ${urls.size} images…`);
  await importImages([...urls], names);
  console.log(`  ✔ ${report.images} downloaded${report.imageFailures.length ? `, ${report.imageFailures.length} failed` : ""}`);

  const categories = await prisma.category.findMany({ where: { parentId: null }, select: { id: true, name: true } });
  // The frontend's dummy data still uses the earlier category names.
  const renamed: Record<string, string> = {
    "ইতিহাস-রাজনীতি": "ইতিহাস",
    "সংস্কৃতি-সভ্যতা": "সংস্কৃতি",
    "শিল্প-সাহিত্য": "শিল্প ও সাহিত্য",
    "প্রযুক্তি-বিজ্ঞান": "প্রযুক্তি ও বিজ্ঞান",
    "প্রকৃতি-পরিবেশ": "প্রকৃতি",
    "অর্থনীতি-বাণিজ্য": "অর্থনীতি ও বাণিজ্য",
    "জীবন-জীবিকা": "জীবন ও জীবিকা",
    "ধর্ম-দর্শন": "ধর্ম ও দর্শন",
    "শিক্ষা-বই": "শিক্ষা",
    "ফিল্ম-মিডিয়া": "ফিল্ম ও মিডিয়া",
    "ফ্যাশন-লাইফস্টাইল": "লাইফস্টাইল",
    "ভ্রমণ": "লাইফস্টাইল",
  };
  const categoryId = (name: string | undefined) => {
    const wanted = name ? (renamed[name.normalize("NFC")] ?? name).normalize("NFC") : undefined;
    return categories.find((c) => c.name.normalize("NFC") === wanted)?.id ?? null;
  };

  // Authors (slug = the old id, so /opinion/author/<id> keeps working).
  const authorIds = new Map<string, string>();
  for (const [order, a] of (opinionMod["authors"] as Any[]).entries()) {
    const existing = await prisma.author.findUnique({ where: { slug: a.id } });
    const author =
      existing ??
      (await prisma.author.create({
        data: { slug: a.id, name: a.name, designation: a.designation ?? null, column: a.column ?? null, avatarId: img(a.avatar), order },
      }));
    authorIds.set(a.id, author.id);
  }
  const authorByName = (name: string) => {
    const a = (opinionMod["authors"] as Any[]).find((x) => x.name === name && x.column);
    return a ? (authorIds.get(a.id) ?? null) : null;
  };
  console.log(`  ✔ ${authorIds.size} authors`);

  // খবর
  const articles = articlesMod["articles"] as Any[];
  const articleDates = datesInOrder(articles, (a) => a.publishedAt ?? a.time);
  for (const [i, a] of articles.entries()) {
    await upsertContent({
      slug: a.id,
      type: ContentType.ARTICLE,
      title: a.title,
      excerpt: a.deck,
      paragraphs: a.body,
      subtype: optionValue(ARTICLE_FORMATS, a.format),
      data: { region: optionValue(ARTICLE_REGIONS, a.region), quote: a.quote },
      categoryId: categoryId(a.category),
      authorName: a.author,
      image: a.image,
      caption: a.caption,
      views: a.views,
      readMinutes: a.readMinutes,
      publishedAt: articleDates[i]!,
    });
  }
  console.log(`  ✔ ${articles.length} articles`);

  // ভিডিও
  const videos = videosMod["videos"] as Any[];
  const videoDates = datesInOrder(videos, (v) => v.date ?? v.time);
  for (const [i, v] of videos.entries()) {
    await upsertContent({
      slug: v.id,
      type: ContentType.VIDEO,
      title: v.title,
      description: v.description,
      subtype: optionValue(VIDEO_CATEGORIES, v.category),
      data: { duration: v.duration, badge: v.badge, trending: v.trending ? true : undefined },
      image: v.image,
      videoUrl: v.youtubeId ? `https://www.youtube.com/watch?v=${v.youtubeId}` : FALLBACK_VIDEO,
      views: v.views,
      publishedAt: videoDates[i]!,
    });
  }
  const featuredVideo = videos.find((v) => v.badge === "ফিচার্ড") ?? videos[0];
  await place(slugToId.get(featuredVideo?.id), "video", "featured", 0);
  const trending = videos.filter((v) => v.trending && v.id !== featuredVideo?.id).slice(0, 8);
  for (const [order, v] of trending.entries()) await place(slugToId.get(v.id), "video", "trending", order);
  console.log(`  ✔ ${videos.length} videos`);

  // ছবি
  const storyFrames = photoUtils["storyFrames"] as (story: Any, max?: number) => { image: string; caption: string }[];
  const photoStory = async (s: Any, date: Date, extra: Any = {}) =>
    upsertContent({
      slug: s.id,
      type: ContentType.PHOTO_STORY,
      title: s.title,
      excerpt: s.description,
      data: { photographer: s.photographer, location: s.location, count: s.count, tall: s.tall ? true : undefined, ...extra },
      image: s.image,
      gallery: storyFrames(s).map((f) => ({ url: f.image, caption: f.caption })),
      publishedAt: date,
    });

  const allStories = [photosMod["photoHero"], ...(photosMod["photoStories"] as Any[])];
  const storyDates = datesInOrder(allStories, (s) => s.date);
  for (const [i, s] of allStories.entries()) await photoStory(s, storyDates[i]!);
  await place(slugToId.get(photosMod["photoHero"].id), "photo", "hero", 0);

  const special = photosMod["specialPhotoStory"] as Any;
  const stories = photosMod["photoStories"] as Any[];
  await upsertContent({
    slug: special.id,
    type: ContentType.PHOTO_STORY,
    title: special.title,
    excerpt: special.description,
    data: { photographer: special.photographer, location: special.location, count: special.count },
    image: special.image,
    // The mosaic shows the lead photo plus two more frames.
    gallery: [special.image, stories[2]?.image, stories[6]?.image].filter(Boolean).map((url: string) => ({ url })),
    publishedAt: parseBnDate(special.date, NOW) ?? NOW,
  });
  await place(slugToId.get(special.id), "photo", "special-story", 0);

  const day = photosMod["photoOfTheDay"] as Any;
  await photoStory(day, parseBnDate(day.date, NOW) ?? NOW);
  await place(slugToId.get(day.id), "photo", "photo-of-day", 0);

  const weekly = photosMod["weeklyBest"] as Any[];
  const weeklyDates = datesInOrder(weekly, (s) => s.date);
  for (const [i, s] of weekly.entries()) {
    await photoStory(s, weeklyDates[i]!);
    await place(slugToId.get(s.id), "photo", "weekly-best", i);
  }

  const archive = photosMod["photoArchive"] as Any[];
  const archiveDates = datesInOrder(archive, () => undefined, new Date(NOW.getTime() - 400 * 86_400_000));
  for (const [i, a] of archive.entries()) {
    await upsertContent({
      slug: a.id,
      type: ContentType.PHOTO_STORY,
      title: a.title,
      excerpt: a.description,
      data: { archiveYear: a.year, location: a.location, photographer: "আবহ আর্কাইভ", count: 1 },
      image: a.image,
      gallery: [{ url: a.image, caption: a.description }],
      publishedAt: archiveDates[i]!,
    });
  }

  const cards = photosMod["photoCards"] as Any[];
  const cardDates = datesInOrder(cards, (c) => c.date);
  for (const [i, c] of cards.entries()) {
    await upsertContent({
      slug: c.id,
      type: ContentType.PHOTO_CARD,
      title: c.headline,
      description: c.context,
      subtype: c.kind,
      data: { topic: c.topic, stat: c.stat, statLabel: c.statLabel, quoteBy: c.quoteBy, compare: c.compare, source: c.source },
      image: c.image,
      publishedAt: cardDates[i]!,
    });
  }

  const comments = photosMod["photoOpinions"] as Any[];
  const commentDates = datesInOrder(comments, (c) => c.date);
  for (const [i, c] of comments.entries()) {
    const authorId = authorByName(c.author);
    await upsertContent({
      slug: c.id,
      type: ContentType.PHOTO_COMMENT,
      title: c.title,
      excerpt: c.summary,
      paragraphs: c.body,
      authorId,
      authorName: authorId ? null : c.author,
      data: { role: c.role, avatar: img(c.avatar) },
      image: c.image,
      readMinutes: c.readMinutes,
      publishedAt: commentDates[i]!,
    });
  }
  console.log(`  ✔ photo stories, cards and comments`);

  // সম্পাদকীয়
  const heroOpinion = opinionMod["heroOpinion"] as Any;
  const opinions = opinionMod["opinions"] as Any[];
  const allOpinions = [heroOpinion, ...opinions];
  const opinionDates = datesInOrder(allOpinions, (o) => o.date);
  for (const [i, o] of allOpinions.entries()) {
    await upsertContent({
      slug: o.id,
      type: ContentType.OPINION,
      title: o.title,
      excerpt: o.excerpt,
      paragraphs: o.body,
      authorId: authorIds.get(o.authorId) ?? null,
      data: { quote: o.quote },
      image: o.image,
      readMinutes: o.readMinutes,
      // Opinions had no view counts; rank the “popular” ones first in POPULAR sections.
      views: o.tags?.includes("popular") ? 1000 - i : 0,
      publishedAt: opinionDates[i]!,
    });
  }
  await place(slugToId.get(heroOpinion.id), "opinion", "hero", 0);
  const withTag = (tag: string) => opinions.filter((o) => o.tags?.includes(tag));
  for (const [order, o] of withTag("special").entries()) await place(slugToId.get(o.id), "opinion", "special", order);
  for (const [order, o] of withTag("popular").entries()) await place(slugToId.get(o.id), "opinion", "popular", order);
  for (const [order, o] of withTag("recent").entries()) await place(slugToId.get(o.id), "opinion", "recent", order);

  const editorial = opinionMod["houseEditorial"] as Any;
  await upsertContent({
    slug: editorial.id,
    type: ContentType.OPINION,
    title: editorial.title,
    excerpt: editorial.excerpt,
    paragraphs: editorial.paragraphs,
    authorId: authorIds.get("a-editor") ?? null,
    image: editorial.image,
    readMinutes: editorial.readMinutes,
    publishedAt: parseBnDate(editorial.date, NOW) ?? NOW,
  });
  await place(slugToId.get(editorial.id), "opinion", "editorial", 0);

  const videoOpinions = opinionMod["videoOpinions"] as Any[];
  const voDates = datesInOrder(videoOpinions, (v) => v.date);
  for (const [i, v] of videoOpinions.entries()) {
    await upsertContent({
      slug: v.id,
      type: ContentType.VIDEO_OPINION,
      title: v.title,
      description: v.description,
      authorId: authorByName(v.speaker),
      data: { speaker: v.speaker, role: v.role, duration: v.duration },
      image: v.image,
      videoUrl: FALLBACK_VIDEO,
      views: v.views,
      publishedAt: voDates[i]!,
    });
  }
  console.log(`  ✔ opinions, editorial and video opinions`);

  // ফ্যাক্ট বিশ্লেষণ
  const inv = factMod["investigationHero"] as Any;
  await upsertContent({
    slug: inv.id,
    type: ContentType.INVESTIGATION,
    title: inv.title,
    excerpt: inv.summary,
    paragraphs: inv.body,
    data: { label: inv.label, researcher: inv.researcher, lead: inv.lead, method: inv.method, stats: inv.stats },
    image: inv.image,
    publishedAt: parseBnDate(inv.date, NOW) ?? NOW,
  });
  const facts = factMod["factChecks"] as Any[];
  const factDates = datesInOrder(facts, (f) => f.date);
  for (const [i, f] of facts.entries()) {
    await upsertContent({
      slug: f.id,
      type: ContentType.FACT_CHECK,
      title: f.headline,
      data: { claim: f.claim, circulatedOn: f.circulatedOn, verdict: f.verdict, evidence: f.evidence, sources: f.sources },
      image: f.image,
      publishedAt: factDates[i]!,
    });
  }
  const reports = factMod["mediaReports"] as Any[];
  const reportDates = datesInOrder(reports, (r) => r.date);
  for (const [i, r] of reports.entries()) {
    await upsertContent({
      slug: r.id,
      type: ContentType.MEDIA_WATCH,
      title: r.title,
      excerpt: r.summary,
      paragraphs: r.body,
      data: { finding: r.finding },
      image: r.image,
      publishedAt: reportDates[i]!,
    });
  }
  const an = factMod["featuredAnalysis"] as Any;
  await upsertContent({
    slug: an.id,
    type: ContentType.ANALYSIS,
    title: an.title,
    excerpt: an.summary,
    paragraphs: an.body,
    data: { expertName: an.expert?.name, expertRole: an.expert?.role, expertQuote: an.expert?.quote },
    image: an.image,
    publishedAt: parseBnDate(an.date, NOW) ?? NOW,
  });
  const cases = factMod["caseStudies"] as Any[];
  const caseDates = datesInOrder(cases, (c) => c.date);
  for (const [i, c] of cases.entries()) {
    await upsertContent({
      slug: c.id,
      type: ContentType.CASE_STUDY,
      title: c.title,
      data: {
        context: c.context,
        question: c.question,
        method: c.method,
        findings: c.findings,
        references: c.references,
        conclusion: c.conclusion,
      },
      image: c.cover,
      publishedAt: caseDates[i]!,
    });
  }
  const irs = factMod["investigativeReports"] as Any[];
  const irDates = datesInOrder(irs, (r) => r.date);
  for (const [i, r] of irs.entries()) {
    await upsertContent({
      slug: r.id,
      type: ContentType.INVESTIGATIVE_REPORT,
      title: r.title,
      excerpt: r.summary,
      paragraphs: r.body,
      data: { findings: r.findings },
      image: r.image,
      publishedAt: irDates[i]!,
    });
  }
  console.log(`  ✔ fact-check content`);
  report.notes.push(
    "The fact-check statistics widgets (media comparison, monthly verdict chart, platform chart, key stats) are fixed data in the frontend, not content items.",
  );

  // বিশেষ চ্যাপ্টার
  const chapters = chaptersMod["chapters"] as Any[];
  const mosaicIds = ["climate-coast", "ekushey", "boishakh-1433", "old-dhaka-heritage", "durga-puja", "women-day", "environment-day"];
  const chapterDates = datesInOrder(chapters, () => undefined);
  for (const [i, c] of chapters.entries()) {
    await upsertContent({
      slug: c.id,
      type: ContentType.CHAPTER,
      title: c.title,
      excerpt: c.intro,
      data: {
        collection: c.collection,
        subcategory: c.subcategory,
        start: c.start,
        end: c.end,
        themeBg: c.theme?.bg,
        themeAccent: c.theme?.accent,
        timeline: c.timeline,
        stats: c.stats,
        // The আলোচিত আয়োজন mosaic only shows chapters marked popular.
        popular: c.popular || mosaicIds.includes(c.id) ? true : undefined,
      },
      isFeatured: Boolean(c.featured),
      image: c.cover,
      publishedAt: chapterDates[i]!,
    });
  }
  const featuredChapter = (chaptersMod["featuredChapterId"] as string) ?? chapters[0]?.id;
  await place(slugToId.get(featuredChapter), "special", "hero", 0);
  for (const [order, id] of mosaicIds.entries()) await place(slugToId.get(id), "special", "popular", order);
  console.log(`  ✔ ${chapters.length} special chapters`);

  // প্রচ্ছদ (home): reuse an item with the same title, otherwise import the teaser as its own item.
  const homeStart = new Date(NOW.getTime() - 45 * 86_400_000);
  let homeIndex = 0;
  const teaserDate = () => new Date(homeStart.getTime() - (homeIndex += 1) * 60_000);
  const videoSubtype = (label: string) =>
    optionValue(VIDEO_CATEGORIES, label) ??
    ({ ডকুমেন্টারি: "microdoc", প্রামাণ্যচিত্র: "microdoc", প্রতিবেদন: "feature" } as Record<string, string>)[label] ??
    "feature";

  const teaser = async (item: Any, type: ContentType, extra: Partial<ContentInput> = {}) => {
    const match = titleIndex.get(normalize(item.title));
    if (match && (match.type === type || type === ContentType.BANNER)) return match.id;
    const base = {
      slug: `home-${(item.id as string | undefined) ?? homeIndex + 1}-${type.toLowerCase()}`.replace(/_/g, "-"),
      title: item.title,
      publishedAt: teaserDate(),
      image: item.image,
      categoryId: categoryId(item.category),
      data: { kicker: item.category },
    };
    if (type === ContentType.VIDEO) {
      return upsertContent({
        ...base,
        type,
        description: item.excerpt ?? item.description ?? null,
        subtype: videoSubtype(item.category),
        data: { ...base.data, duration: item.duration },
        videoUrl: FALLBACK_VIDEO,
        ...extra,
      });
    }
    if (type === ContentType.PHOTO_STORY) return upsertContent({ ...base, type, data: { ...base.data }, gallery: [{ url: item.image }], ...extra });
    return upsertContent({ ...base, type, excerpt: item.deck ?? item.excerpt ?? null, ...extra });
  };

  const homePlace = async (items: Any[], section: string, type: ContentType) => {
    for (const [order, item] of items.entries()) {
      const id = await teaser({ ...item, id: item.id ?? `${section}-${order + 1}` }, type);
      await place(id, "home", section, order);
    }
  };
  await homePlace([{ ...home["heroStory"], id: "hero" }], "hero", ContentType.ARTICLE);
  await homePlace(home["heroRelated"], "hero-related", ContentType.ARTICLE);
  await homePlace([{ ...home["newsLead"], id: "news-lead" }], "news-lead", ContentType.ARTICLE);
  await homePlace(home["newsSpecial"], "news-special", ContentType.ARTICLE);
  await homePlace(home["newsGrid"], "news-grid", ContentType.ARTICLE);
  await homePlace([home["videoLead"]], "video-lead", ContentType.VIDEO);
  await homePlace(home["videoBottomLarge"], "video-below", ContentType.VIDEO);
  await homePlace(home["videoSide"], "video-side", ContentType.VIDEO);
  await homePlace(home["photos"], "photos", ContentType.PHOTO_STORY);
  await homePlace([{ ...home["editorialLead"], id: "editorial-lead", category: "কথন", duration: "৪৮:২০" }], "editorial-lead", ContentType.VIDEO);
  await homePlace(home["editorialList"], "editorial-list", ContentType.VIDEO);
  await homePlace(home["documentaries"], "fact-carousel", ContentType.VIDEO);
  console.log(`  ✔ home page sections`);
  report.notes.push(
    "Home-page teasers that had no matching article/video were imported as their own published items (slugs starting with “home-”). They have no body text yet: open them in the editor to complete them.",
    `Every video uses the frontend's fallback YouTube clip (${FALLBACK_VIDEO}) because no video had its own; set each video's URL in the editor.`,
  );

  console.log("\nImport finished");
  console.log(`  images downloaded: ${report.images}`);
  console.log(`  content created:   ${report.created} (already present: ${report.skipped})`);
  console.log(`  placements:        ${report.placements}`);
  if (report.imageFailures.length) console.log(`  image failures:\n    ${report.imageFailures.join("\n    ")}`);
  for (const note of report.notes) console.log(`  • ${note}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
