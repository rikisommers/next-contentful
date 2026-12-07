"use client";
import React from "react";
import { useThemeContext } from "../../context/themeContext";
import { themes } from "../../../utils/theme";
import Button, { ButtonType } from "../button/button";

/**
 * Cycles through the built-in themes. A real button (keyboard, focus, the theme's click sound),
 * labelled with the current theme's name, with a swatch of its accent in the `icon` slot.
 */
export default function ThemeTrigger() {
  const { currentTheme, updateTheme } = useThemeContext();
  const themeKeys = Object.keys(themes);
  const currentIndex = Math.max(0, themeKeys.indexOf(currentTheme.data.key ?? ""));
  const name = currentTheme.name ?? "Theme";

  const selectNextTheme = () => {
    const nextThemeKey = themeKeys[(currentIndex + 1) % themeKeys.length];
    updateTheme(themes[nextThemeKey as keyof typeof themes]);
  };

  return (
    <div className="col-span-1 col-start-5 row-start-1 justify-self-end pointer-events-auto">
      <Button
        type={ButtonType.PRIMARY}
        effect="wipe"
        label={name}
        aria-label={`${name}: switch to the next theme`}
        onClick={selectNextTheme}
        icon={<span className="block size-3 rounded-full border border-current bg-[var(--accent-sec)]" />}
      />
    </div>
  );
}
