"use client";
import React, { useRef } from "react";
import ThemeTrigger from "../base/theme-trigger";
import SearchLauncher from "../search/search-launcher";
//import { useScrollPosition } from "../scrollPosContext";
import { useThemeContext } from "../context/themeContext";
import NavBar from "./navbar";
import Logo from "./logo";
import { navigationOptions } from "../../utils/theme";
import type { MenuItem } from "../context/menuContext";
import type { ContentfulAsset } from "../../lib/contentful/types";
import { THEME_EDITOR_ID } from "./theme-editor-sidebar";
import { isEnabled } from "../../lib/flags";

interface NavigationProps {
  /** Menu entries from the Contentful settings entry */
  data?: MenuItem[] | null;
  logo?: ContentfulAsset | null;
  /** Site title, used as the logo text */
  title?: string | null;
}

// The theme editor is a developer tool: its button is only rendered in development.
const IS_DEV = process.env.NODE_ENV === "development";

export default function Navigation({ data, logo, title }: NavigationProps) {
  const containerRef = useRef<HTMLElement>(null);
  const { currentTheme } = useThemeContext();

  return (
    <>
      <nav
        id="navigation"
        role="navigation" 
        aria-label="Main navigation"
        ref={containerRef}
        className={`theme-editor-active-offset
      
          ${
          currentTheme.data.navLayoutPosition == navigationOptions.position.fixed
            ? "fixed h-dvh grid grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_150px] max-sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] grid-rows-[auto_1fr_1fr_1fr_auto]"
            : "absolute"
        } ${
          currentTheme.data.navBorder
            ? "border-solid border-b-[1px] border-t-0 border-l-0 border-r-0"
            : "border-none"
        } bg-opacity-25 top-0 left-0 z-50 w-full px-3 pt-3 pb-8 pointer-events-none grid grid-cols-3 `}
        style={{
          //  backgroundColor: currentTheme.data.navBorder ? 'var(--body-background-color)' : 'transparent',
          borderColor: "var(--nav-shadow-color)",
        }}
      >

        <div
          className="flex z-50 col-start-1 row-span-1 justify-start items-center w-fit"
        >
          <Logo logo={logo} 
                type={currentTheme.data.logoStyle} 
                background={currentTheme.data.logoBackground}
                title={title} />
        </div>


        <NavBar data={data} logo={logo} />


{/* On phones the top row is full (logo and nav bar), so the actions sit in the bottom row. */}
<div className="flex col-start-5 row-start-1 max-sm:row-start-5 gap-2 justify-end items-center max-sm:items-end">

        {isEnabled("search") && <SearchLauncher />}
        <ThemeTrigger/>
        {IS_DEV && (
        <button 
          className="cursor-pointer flex pointer-events-auto gap-1 items-center p-1 bg-[var(--accent-pri)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent-sec)] focus:ring-offset-2"
          type="button"
          // The theme editor sidebar toggles itself and keeps aria-expanded and aria-controls in step.
          data-sidebar={THEME_EDITOR_ID}
          aria-label="Theme editor"
        >
            {/* eslint-disable-next-line @next/next/no-img-element -- small icon or logo; next/image has nothing to optimise */}
            <img 
              className="w-[30px] h-[30px]" 
              src="/icons/change.svg" 
              alt=""
            />
        </button> 
        )}
</div>



      </nav>

    </>
  );
}
