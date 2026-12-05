import type { HTMLAttributes } from "react";
import type { ArticleSummary } from "../../lib/contentful/types";

/** Props shared by the article grids and lists. Extra props go on the wrapper element. */
export interface ArticleListProps extends HTMLAttributes<HTMLDivElement> {
  data?: ArticleSummary[];
}
