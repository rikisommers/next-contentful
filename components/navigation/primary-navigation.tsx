"use client";
import dynamic from "next/dynamic";

import React, { useRef } from "react";
import { useState } from "react";
import Button, { ButtonType } from "../base/button/button";
import SearchLauncher from "../search/search-launcher";
//import { useScrollPosition } from "../scrollPosContext";
import Modal, {
  ModalDirection,
  ModalWidth,
  ModalPosition,
} from "../base/modal";
import { useThemeContext } from "../context/themeContext";
import NavBar from "./navbar";
import Logo from "./logo";
import { navigationOptions, themes } from "../../utils/theme";
import { useFocusManagement, handleKeyboardNavigation } from "../utils/accessibility-helper";
import type { MenuItem } from "../context/menuContext";
import type { ContentfulAsset } from "../../lib/contentful/types";
import type { ContentfulEntry } from "../../lib/contentful/api";
import type { ThemeEditorPanelProps } from "./theme-editor-panel";
import { isEnabled } from "../../lib/flags";

interface NavigationProps {
  /** Menu entries from the Contentful settings entry */
  data?: MenuItem[] | null;
  logo?: ContentfulAsset | null;
  /** Saved themes for the theme editor (development only) */
  customThemes?: ContentfulEntry[];
  /** Site title, used as the logo text */
  title?: string | null;
}

// The theme editor is a developer tool: it is only bundled and rendered in development.
const IS_DEV = process.env.NODE_ENV === "development";
const ThemeEditorPanel = IS_DEV
  ? dynamic(() => import("./theme-editor-panel"), { ssr: false })
  : null;

export default function Navigation({ data, logo, customThemes, title }: NavigationProps) {
  const containerRef = useRef<HTMLElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  //const { scrollPosition } = useScrollPosition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { currentTheme, updateTheme } = useThemeContext();

  // Cycle through the built-in themes.
  const selectNextTheme = () => {
    const keys = Object.keys(themes);
    const current = Math.max(0, keys.indexOf(currentTheme.data.key ?? ""));
    updateTheme(themes[keys[(current + 1) % keys.length] as keyof typeof themes]);
  };
  
  // Accessibility hooks
  const { saveFocus, restoreFocus } = useFocusManagement();


  // Function to toggle the ThemeEditor modal
  const toggleThemeEditor = () => {
    if (!isModalOpen) {
      saveFocus();
      setIsModalOpen(true);
    } else {
      setIsModalOpen(false);
      restoreFocus();
    }
  };

  // Handle modal close with accessibility
  const closeModal = () => {
    setIsModalOpen(false);
    restoreFocus();
  };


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
        <Button
          type={ButtonType.PRIMARY}
          aria-label="Switch theme"
          onClick={selectNextTheme}
          className="pointer-events-auto"
          icon={
            <svg viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 1.5v11a5.5 5.5 0 0 1 0-11Z" />
            </svg>
          }
        />
        {IS_DEV && (
        <button 
          className="cursor-pointer flex pointer-events-auto gap-1 items-center p-1 bg-[var(--accent-pri)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent-sec)] focus:ring-offset-2"
          onClick={toggleThemeEditor}
          onKeyDown={(e) => handleKeyboardNavigation(e, { 
            onEnter: toggleThemeEditor, 
            onSpace: toggleThemeEditor 
          })}
          aria-label="Open theme editor"
          aria-expanded={isModalOpen}
          aria-haspopup="dialog"
        >
            {/* eslint-disable-next-line @next/next/no-img-element -- small icon or logo; next/image has nothing to optimise */}
            <img 
              className="w-[30px] h-[30px]" 
              src="/icons/change.svg" 
              alt="Theme settings icon"
              role="img"
            />
        </button> 
        )}
</div>



      </nav>

      {IS_DEV && ThemeEditorPanel && (
        <Modal
          isOpen={isModalOpen}
          onClose={closeModal}
          direction={ModalDirection.ORIGIN}
          width={ModalWidth.PANEL_SM}
          position={ModalPosition.TOP_RIGHT}
          modal={false}
          ariaLabel="Theme editor"
        >
          <ThemeEditorPanel
            ref={modalRef}
            // Theme entries from Contentful (`sys`, `name`, `data`), as the editor expects.
            customThemes={customThemes as ThemeEditorPanelProps["customThemes"]}
            onClose={closeModal}
          />
        </Modal>
      )}
    </>
  );
}
