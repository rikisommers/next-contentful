import { useState, useEffect } from "react";
import type { AppProps } from "next/app";
import Head from "next/head";
import AppProviders from "../components/providers";
import Navigation from "../components/navigation/primary-navigation";
import ThemeEditorSidebar from "../components/navigation/theme-editor-sidebar";
import type { ThemeEditorPanelProps } from "../components/navigation/theme-editor-panel";
import PageTransition from "../components/transition/page-transition";
import Preloader from "../components/utils/preloader";
import SvgFilters from "../components/base/svg-filters";
import { SkipLinks } from "../components/utils/accessibility-helper";
import type { ContentfulEntry } from "../lib/contentful/api";
import { setSoundPlayer } from "../elements/components/sound";
import { playSound } from "../lib/audio";
import { isEnabled } from "../lib/flags";
import "../styles/index.scss";
import "../styles/page-transitions.css";
import { pageKey } from "../lib/split-view";
import "../elements/components/pf-button.css";
import "../elements/components/pf-field.css";
import "../elements/components/pf-controls.css";
import "../elements/components/pf-overlays.css";
import { loadToaster } from "../lib/toast";
import "../elements/components/pf-ticker.css";
import "../elements/components/pf-tile.css";
import "../elements/components/pf-section-nav.css";
import "../elements/components/pf-resizable.css";
import "../elements/components/pf-message.css";
import "../elements/components/pf-badge.css";
import "../elements/components/pf-accordion.css";
import "../elements/components/pf-chip.css";
import "../elements/components/pf-avatar.css";
import "../elements/components/pf-card.css";
import "../elements/components/pf-header.css";
import "../elements/components/pf-control-group.css";
import "../elements/components/pf-loading.css";
import "../elements/components/pf-progress.css";
import "../elements/components/pf-description-list.css";
import "../elements/components/pf-breadcrumb.css";
import "../elements/components/pf-stepper.css";
import "../elements/components/pf-table.css";
import "../elements/components/pf-chart.css";
import "../elements/components/pf-tree.css";
import "../elements/components/pf-empty-state.css";
import "../elements/components/pf-list-item.css";
import "../elements/components/pf-src-dest.css";
import "../elements/components/pf-layout.css";

// The component library plays no sound by itself: the site supplies its audio files (and the
// audio flag). The library checks the theme's --audio-enabled and --audio-volume first.
if (typeof window !== "undefined" && isEnabled("audio")) {
  setSoundPlayer((name, volume) => playSound(name, volume, true));
}

const PRELOAD_MAX_MS = 700;
const VISITED_KEY = "visited";

interface GlobalPageProps {
  /** Settings entry from Contentful (via getGlobalProps). */
  globalData?: ContentfulEntry | null;
  /** Saved themes, development only. */
  customThemes?: ContentfulEntry[];
  footerData?: ContentfulEntry | null;
}

function MyApp({ Component, pageProps, router }: AppProps<GlobalPageProps>) {
  const { globalData, customThemes, footerData } = pageProps;
  const [isLoading, setIsLoading] = useState(true);

  // <pf-button> is on every page (navigation, footer). Links that opt in with navigation="router"
  // ask first with a cancelable pf-navigate; Next's router takes them (no page load).
  useEffect(() => {
    import("../elements/components/pf-button");
    loadToaster(); // the toasts' live region, ready before the first one
    const onNavigate = (event: Event) => {
      const { href } = (event as CustomEvent<{ href: string }>).detail;
      event.preventDefault();
      router.push(href);
    };
    document.addEventListener("pf-navigate", onNavigate);
    return () => document.removeEventListener("pf-navigate", onNavigate);
  }, [router]);

  // The preloader is only a curtain: page content is always in the DOM (and in the
  // server HTML), and the curtain shows at most once per session.
  useEffect(() => {
    let alreadyVisited = false;
    try {
      alreadyVisited = window.sessionStorage.getItem(VISITED_KEY) === "1";
      window.sessionStorage.setItem(VISITED_KEY, "1");
    } catch {
      /* storage unavailable */
    }
    if (alreadyVisited) {
      // sessionStorage is only readable after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off check after hydration
      setIsLoading(false);
      return undefined;
    }

    const done = () => setIsLoading(false);
    if (document.readyState === "complete") {
      done();
      return undefined;
    }
    window.addEventListener("load", done);
    const timeout = setTimeout(done, PRELOAD_MAX_MS);
    return () => {
      window.removeEventListener("load", done);
      clearTimeout(timeout);
    };
  }, []);

  const menuItems = globalData?.menuCollection?.items;

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <SkipLinks />

      {globalData?.loadingText && (
        <Preloader
          show={isLoading}
          data={globalData.loadingText}
          logo={globalData.logo}
        />
      )}

      <div className="w-full h-full">
        <SvgFilters />

        <AppProviders globalData={globalData} footerData={footerData}>
          <ThemeEditorSidebar customThemes={customThemes as ThemeEditorPanelProps["customThemes"]}>
            {menuItems && menuItems.length > 0 && (
              <Navigation title={globalData?.sitetitle} data={menuItems} logo={globalData?.logo} />
            )}
            <PageTransition route={pageKey(router.pathname, router.query, router.asPath)}>
              <Component {...pageProps} />
            </PageTransition>
          </ThemeEditorSidebar>
        </AppProviders>
      </div>
    </>
  );
}

export default MyApp;
