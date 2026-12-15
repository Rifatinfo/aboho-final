import { images } from '../data/images';
import {
  photoArchive,
  photoCards,
  photoHero,
  photoOfTheDay,
  photoOpinions,
  photoStories,
  specialPhotoStory,
  weeklyBest,
  type ArchivePhoto,
  type PhotoCard,
  type PhotoOpinion,
  type PhotoStory,
} from '../data/photos';

/** Everything that opens on `/photo/[id]`. IDs are unique across these lists (ph-, wk-, ar-, pc-, po-). */
export type PhotoEntry =
  | { kind: 'story'; story: PhotoStory; source: 'story' | 'weekly' | 'archive' }
  | { kind: 'card'; card: PhotoCard }
  | { kind: 'comment'; opinion: PhotoOpinion };

const archiveAsStory = (a: ArchivePhoto): PhotoStory => ({
  id: a.id,
  title: `${a.year}: ${a.title}`,
  description: a.description,
  photographer: 'আবহ আর্কাইভ',
  location: a.location,
  date: a.year,
  count: 1,
  image: a.image,
});

/** Every photo story, lead first, without duplicates. */
export const allPhotoStories: PhotoStory[] = [photoHero, specialPhotoStory, ...photoStories, photoOfTheDay];

export function getPhotoEntry(id: string): PhotoEntry | undefined {
  const story = allPhotoStories.find((s) => s.id === id);
  if (story) return { kind: 'story', story, source: 'story' };
  const weekly = weeklyBest.find((s) => s.id === id);
  if (weekly) return { kind: 'story', story: weekly, source: 'weekly' };
  const archived = photoArchive.find((a) => a.id === id);
  if (archived) return { kind: 'story', story: archiveAsStory(archived), source: 'archive' };
  const card = photoCards.find((c) => c.id === id);
  if (card) return { kind: 'card', card };
  const opinion = photoOpinions.find((o) => o.id === id);
  if (opinion) return { kind: 'comment', opinion };
  return undefined;
}

export function allPhotoEntryIds(): string[] {
  return [
    ...allPhotoStories.map((s) => s.id),
    ...weeklyBest.map((s) => s.id),
    ...photoArchive.map((a) => a.id),
    ...photoCards.map((c) => c.id),
    ...photoOpinions.map((o) => o.id),
  ];
}

export type PhotoFrame = { id: string; image: string; caption: string };

const framePool = [
  images.sundarban, images.riverBoats, images.flood, images.paddy, images.fisherman, images.waterlily,
  images.oldDhaka, images.jamdani, images.garment, images.school, images.lighthouse, images.elder,
];

const frameCaptions = [
  'দিনের প্রথম আলোয় কাজ শুরু।',
  'পরিবারের সবাই হাত লাগান — এখানে কাজ সবার।',
  'অপেক্ষার সময়টুকুও জীবনের অংশ।',
  'হাতে হাতে চলে আসে প্রজন্মের অভিজ্ঞতা।',
  'বিকেলের আলো নামতেই ঘরে ফেরার তাড়া।',
  'যা হারিয়েছেন, তার চেয়ে বেশি যা টিকিয়ে রেখেছেন।',
];

/**
 * The frames shown in a photo essay. The demo data has one image per story, so
 * the remaining frames are drawn (deterministically, per story) from the shared pool.
 */
export function storyFrames(story: PhotoStory, max = 7): PhotoFrame[] {
  // CMS stories carry their own captioned frames.
  if (story.frames?.length) return story.frames;
  const total = Math.min(Math.max(story.count, 1), max);
  const seed = [...story.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const pool = framePool.filter((img) => img !== story.image);
  const frames: PhotoFrame[] = [{ id: `${story.id}-1`, image: story.image, caption: story.description || story.title }];
  for (let i = 1; i < total; i++) {
    frames.push({
      id: `${story.id}-${i + 1}`,
      image: pool[(seed + i * 5) % pool.length],
      caption: frameCaptions[(seed + i) % frameCaptions.length],
    });
  }
  return frames;
}
