import { authors, getAuthor, heroOpinion, houseEditorial, opinions, videoOpinions, type Author, type Opinion, type VideoOpinion } from '../data/opinion';
import { href } from '../constants/routes';
import type { PlayableVideo } from '../types/video';

/** The house editorial, shaped like any other opinion so it opens on `/opinion/[id]`. */
export const editorialOpinion: Opinion = {
  id: houseEditorial.id,
  title: houseEditorial.title,
  excerpt: houseEditorial.excerpt,
  authorId: 'a-editor',
  readMinutes: houseEditorial.readMinutes,
  date: houseEditorial.date,
  image: houseEditorial.image,
  tags: [],
  body: houseEditorial.paragraphs,
};

export const allOpinions: Opinion[] = [heroOpinion, ...opinions, editorialOpinion];

export function getOpinion(id: string): Opinion | undefined {
  return allOpinions.find((o) => o.id === id);
}

export function opinionsBy(authorId: string, exceptId?: string): Opinion[] {
  return allOpinions.filter((o) => o.authorId === authorId && o.id !== exceptId);
}

/** Small label above the headline: সম্পাদকীয়, বিশেষ মতামত, the author's column, or মতামত. */
export function opinionKicker(opinion: Opinion): string {
  if (opinion.authorId === 'a-editor') return 'সম্পাদকীয়';
  if (opinion.tags.includes('special')) return 'বিশেষ মতামত';
  return getAuthor(opinion.authorId).column ?? 'মতামত';
}

/** Columnists who have an author page (everyone except the editorial board). */
export const columnists: Author[] = authors.filter((a) => a.column);

export function getColumnist(id: string): Author | undefined {
  return columnists.find((a) => a.id === id);
}

/** Photo comments name their author as text; match it to a columnist for the byline link. */
export function columnistByName(name: string): Author | undefined {
  return columnists.find((a) => a.name === name);
}

export function videoOpinionAsVideo(v: VideoOpinion): PlayableVideo {
  return {
    id: v.id,
    category: 'ভিডিও মতামত',
    title: v.title,
    description: v.description,
    duration: v.duration,
    views: v.views,
    time: v.date,
    date: v.date,
    image: v.image,
    href: href.opinionVideo(v.id),
  };
}

export function getVideoOpinion(id: string): VideoOpinion | undefined {
  return videoOpinions.find((v) => v.id === id);
}
