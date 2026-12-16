"use client";
import React, { type ComponentProps } from "react";
import ThemeEditor from "../../utils/themeEditor";
import ThemeScrollContainer from "../utils/theme-scroll-container";

export interface ThemeEditorPanelProps {
  customThemes?: ComponentProps<typeof ThemeEditor>["customThemes"];
}

/**
 * Developer-only theme editor, shown in the theme editor sidebar (theme-editor-sidebar.tsx), whose
 * header names it and holds the toggle that closes it. Loaded with next/dynamic in development.
 * @component
 * @category navigation
 */
export default function ThemeEditorPanel({ customThemes }: ThemeEditorPanelProps) {
  return (
    <div className="flex flex-col h-full bg-[var(--background-color)]">
      <ThemeScrollContainer>
        <div className="p-2">
          <ThemeEditor customThemes={customThemes} />
        </div>
      </ThemeScrollContainer>
    </div>
  );
}
