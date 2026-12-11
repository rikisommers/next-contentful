"use client";
import React, { type ComponentProps } from "react";
import ThemeEditor from "../../utils/themeEditor";
import ThemeScrollContainer from "../utils/theme-scroll-container";
import { editorChromeCss } from "../../utils/theme-editor/editor-chrome";
import { THEME_EDITOR_ID } from "./theme-editor-sidebar";

/** The editor keeps its own look: the theme being edited changes only the site. */
const CHROME_CSS = editorChromeCss(`#${THEME_EDITOR_ID}`);

export interface ThemeEditorPanelProps {
  customThemes?: ComponentProps<typeof ThemeEditor>["customThemes"];
}

/**
 * Developer-only theme editor, shown in the theme editor sidebar (theme-editor-sidebar.tsx), whose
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
