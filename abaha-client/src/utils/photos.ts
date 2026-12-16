import type { PhotoCard, PhotoOpinion, PhotoStory } from '../data/photos';

/** Everything that opens on `/photo/[id]`. */
export type PhotoEntry =
  | { kind: 'story'; story: PhotoStory; source: 'story' | 'weekly' | 'archive' }
  | { kind: 'card'; card: PhotoCard }
  | { kind: 'comment'; opinion: PhotoOpinion };

export type PhotoFrame = { id: string; image: string; caption: string };

/** The frames shown in a photo essay: the story's own captioned frames, or just its lead photo. */
export function storyFrames(story: PhotoStory): PhotoFrame[] {
  if (story.frames?.length) return story.frames;
  return [{ id: `${story.id}-1`, image: story.image, caption: story.description || story.title }];
}
