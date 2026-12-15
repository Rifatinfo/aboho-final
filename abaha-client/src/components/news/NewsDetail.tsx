import type { Article } from "@/types/article";
import { ArticleView } from "./ArticleView";

export function NewsDetail({ article, related, mostRead }: { article: Article; related?: Article[]; mostRead?: Article[] }) {
  return <ArticleView key={article.id} article={article} related={related} mostRead={mostRead} />;
}
