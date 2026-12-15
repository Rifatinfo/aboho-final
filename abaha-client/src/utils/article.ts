import type { Article, NewsTab } from '../types/article';

export function filterByTab(list: Article[], tab: NewsTab): Article[] {
  return list.filter((a) => (!tab.format || a.format === tab.format) && (!tab.region || a.region === tab.region));
}

export function getMostRead(list: Article[], count: number): Article[] {
  return [...list].sort((a, b) => b.views - a.views).slice(0, count);
}

export function getArticle(list: Article[], id: string): Article | undefined {
  return list.find((a) => a.id === id);
}

export function getRelated(list: Article[], article: Article, count: number): Article[] {
  const others = list.filter((a) => a.id !== article.id);
  const close = others.filter((a) => a.category === article.category || a.region === article.region);
  const rest = others.filter((a) => !close.includes(a));
  return [...close, ...rest].slice(0, count);
}
