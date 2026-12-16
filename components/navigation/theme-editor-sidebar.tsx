"use client";
import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import type { ThemeEditorPanelProps } from "./theme-editor-panel";

/** The id the nav's `<pf-sidebar-trigger target>` toggles. */
export const THEME_EDITOR_ID = "theme-editor";

// The theme editor is a developer tool: it is only bundled and rendered in development.
const IS_DEV = process.env.NODE_ENV === "development";
const ThemeEditorPanel = IS_DEV ? dynamic(() => import("./theme-editor-panel"), { ssr: false }) : null;

interface ThemeEditorSidebarProps {
  /** Saved themes from Contentful (`sys`, `name`, `data`), as the editor expects. */
  customThemes?: ThemeEditorPanelProps["customThemes"];
  /** The site: navigation and page. */
  children: React.ReactNode;
}

/**
 * In development, the theme editor is a `<pf-sidebar>` on the right that pushes the site aside;
 * the nav's `<pf-sidebar-trigger>` toggles it, and its inner edge drags its width (remembered).
 * The element does all of it; this only places the tags. In production it renders only the site.
 * Fixed elements make room with `--pf-sidebar-right`, which the sidebar sets.
 */
export default function ThemeEditorSidebar({ customThemes, children }: ThemeEditorSidebarProps) {
  useEffect(() => {
    if (IS_DEV) import("../../elements/components/pf-sidebar");
  }, []);
  if (!IS_DEV || !ThemeEditorPanel) return <>{children}</>;
  return (
    <pf-sidebar
      id={THEME_EDITOR_ID}
      label="Theme editor"
      heading="Theme editor"
      side="right"
      collapsible="offcanvas"
      size="xs"
      flush
      resizable
      min-width="280px"
      max-width="60vw"
      storage-key="pf-theme-editor-width"
    >
      <div slot="sidebar-content" className="h-full">
        <ThemeEditorPanel customThemes={customThemes} />
      </div>
      <div slot="page-content">{children}</div>
    </pf-sidebar>
  );
}
