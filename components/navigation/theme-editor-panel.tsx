"use client";
import React, { type ComponentProps } from "react";
import ThemeEditor from "../../utils/themeEditor";
import ThemeScrollContainer from "../utils/theme-scroll-container";
import { editorChromeCss } from "../../utils/theme-editor/editor-chrome";
import { THEME_TAB_SELECTOR } from "./app-sidebar";

/** The editor keeps its own look: the theme being edited changes only the site. */
const CHROME_CSS = editorChromeCss(THEME_TAB_SELECTOR, { part: null });

export interface ThemeEditorPanelProps {
  customThemes?: ComponentProps<typeof ThemeEditor>["customThemes"];
}

/**
 * Developer-only theme editor, shown in the app sidebar's Theme editor tab (app-sidebar.tsx), whose
 * header names it and holds the toggle that closes it. Loaded with next/dynamic in development.
 * Its look is fixed (utils/theme-editor/editor-chrome.ts), detached from the theme it edits.
 * @component
 * @category navigation
 */
export default function ThemeEditorPanel({ customThemes }: ThemeEditorPanelProps) {
  return (
    <div className="flex flex-col h-full bg-[var(--background-color)]">
      <style>{CHROME_CSS}</style>
      <ThemeScrollContainer>
        <div className="p-2">
          <ThemeEditor customThemes={customThemes} />
        </div>
      </ThemeScrollContainer>
    </div>
  );
}
