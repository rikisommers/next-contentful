"use client";
import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { ThemeEditorPanelProps } from "./theme-editor-panel";
import { APP_SIDEBAR_ID, type SidebarTab } from "../../lib/chat";

/** The theme editor's tab, which keeps the editor's own look (`editor-chrome.ts`). */
export const THEME_TAB_SELECTOR = `#${APP_SIDEBAR_ID} pf-tab-panel[value="theme"]`;

// The sidebar holds development tools for now: the chat mock-up (#172, step 2a) and the theme
// editor. Both are only bundled and rendered in development.
const IS_DEV = process.env.NODE_ENV === "development";
const ThemeEditorPanel = IS_DEV ? dynamic(() => import("./theme-editor-panel"), { ssr: false }) : null;

interface AppSidebarProps {
  /** Saved themes from Contentful (`sys`, `name`, `data`), as the editor expects. */
  customThemes?: ThemeEditorPanelProps["customThemes"];
  /** The site: navigation and page. */
  children: React.ReactNode;
}

/**
 * The app's one sidebar: a `<pf-sidebar>` on the right that pushes the site aside (or covers it on
 * a phone), its inner edge dragging its width (remembered). Tabs switch between the chat
 * (`<pf-chat>`) and the theme editor. The nav's Ask and theme editor buttons open it on their tab
 * (`openSidebar`, `toggleSidebar` in `lib/chat.ts`); it reports its tab and open state as a
 * `pf-sidebar-tab` event on `window`, which they mirror. In production it renders only the site.
 * Fixed elements make room with `--pf-sidebar-right`, which the sidebar sets.
 */
export default function AppSidebar({ customThemes, children }: AppSidebarProps) {
  const ref = useRef<HTMLElement & { open: boolean }>(null);

  useEffect(() => {
    if (!IS_DEV) return;
    import("pf-elements/pf-sidebar");
    import("pf-elements/pf-tabs");
    import("../../elements/site/pf-chat");
    const sidebar = ref.current;
    if (!sidebar) return;
    const report = () => {
      const tab = (sidebar.querySelector<HTMLElement & { value: string }>("pf-tabs")?.value ?? "chat") as SidebarTab;
      window.dispatchEvent(new CustomEvent("pf-sidebar-tab", { detail: { tab, open: sidebar.open } }));
    };
    sidebar.addEventListener("pf-toggle", report);
    sidebar.addEventListener("pf-change", report);
    return () => {
      sidebar.removeEventListener("pf-toggle", report);
      sidebar.removeEventListener("pf-change", report);
    };
  }, []);

  if (!IS_DEV || !ThemeEditorPanel) return <>{children}</>;
  return (
    <pf-sidebar
      ref={ref}
      id={APP_SIDEBAR_ID}
      label="Assistant and tools"
      side="right"
      collapsible="offcanvas"
      size="sm"
      flush
      resizable
      min-width="320px"
      max-width="60vw"
      storage-key="pf-app-sidebar-width"
    >
      <pf-tabs slot="sidebar-content" label="Sidebar" value="chat" className="flex flex-col h-full">
        <pf-tab-panel value="chat" label="Chat" active className="p-3 h-[calc(100dvh-7rem)]">
          <pf-chat />
        </pf-tab-panel>
        <pf-tab-panel value="theme" label="Theme editor" className="h-full">
          <ThemeEditorPanel customThemes={customThemes} />
        </pf-tab-panel>
      </pf-tabs>
      <div slot="page-content">{children}</div>
    </pf-sidebar>
  );
}
