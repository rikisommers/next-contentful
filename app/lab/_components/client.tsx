"use client";
/**
 * Client boundaries for the /lab spike: the existing block renderer and its theme-aware width,
 * which read the theme through React context. Server components pass them plain block data.
 */
import type { ReactNode } from "react";
import { useThemeContext } from "../../../components/context/themeContext";

export { default as PostBody } from "../../../components/post/post-body";

const WIDTH: Record<string, string> = {
  fluid: "w-full mx-auto",
  large: "max-w-[1280px] mx-auto",
  small: "max-w-[768px] mx-auto",
  medium: "max-w-[1024px] mx-auto",
};

/** The theme's page width around server-rendered blocks (the client part of PostBody's wrapper). */
export function ThemeWidth({ children }: { children: ReactNode }) {
  const { currentTheme } = useThemeContext();
  return <div className={`flex flex-col gap-8 ${WIDTH[String(currentTheme.data.pageWidth || "medium")]}`}>{children}</div>;
}

