import type { Theme } from "../../utils/themes/config/default-theme";
import type { ContentfulAsset } from "../../lib/contentful/types";

/** A menu entry as the nav bars render it. */
export interface NavPage {
  id?: string;
  title?: string;
  /** Phosphor icon name from the CMS, e.g. "Brain". */
  icon?: string;
  url: string;
}

/** Props shared by every nav bar variant (see NavBar). */
export interface NavBarVariantProps {
  pages: NavPage[];
  activePage: string | null | undefined;
  currentTheme: Theme;
  handleNavClick: (pageId?: string) => void;
  logo?: ContentfulAsset | null;
}
