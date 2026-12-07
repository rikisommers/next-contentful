"use client";
import React from "react";
import dynamic from "next/dynamic";
import Sidebar from "../base/sidebar/sidebar";
import type { ThemeEditorPanelProps } from "./theme-editor-panel";

/** The id the nav's theme editor button toggles (`data-sidebar`). */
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
 * In development, the theme editor is a sidebar on the right that pushes the site aside
 * (`<pf-sidebar>`); the nav's button toggles it. Its inner edge drags its width (remembered). In production it renders only the site.
 * Fixed elements make room with `--pf-sidebar-right`, which the sidebar sets.
 */
export default function ThemeEditorSidebar({ customThemes, children }: ThemeEditorSidebarProps) {
  if (!IS_DEV || !ThemeEditorPanel) return <>{children}</>;
  return (
    <Sidebar
      id={THEME_EDITOR_ID}
      label="Theme editor"
      title="Theme editor"
      side="right"
      collapsible="offcanvas"
      size="xs"
      defaultOpen={false}
      padding={false}
      resizable
      minWidth="280px"
      maxWidth="60vw"
      storageKey="pf-theme-editor-width"
      nav={<ThemeEditorPanel customThemes={customThemes} />}
    >
      {children}
    </Sidebar>
  );
}
