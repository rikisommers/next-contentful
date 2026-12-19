"use client";
import React, { createContext, useContext, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { ThemeEditorPanelProps } from "./theme-editor-panel";
import { APP_SIDEBAR_ID, chat as pageChat, type ChatConfig, type SidebarTab } from "../../lib/chat";

/** The theme editor's tab, which keeps the editor's own look (`editor-chrome.ts`). */
export const THEME_TAB_SELECTOR = `#${APP_SIDEBAR_ID} pf-tab-panel[value="theme"]`;

// The theme editor is development only: only bundled and rendered there. The chat is on when the
// `chat` flag is (live), and in development as the mock-up.
const IS_DEV = process.env.NODE_ENV === "development";
const ThemeEditorPanel = IS_DEV ? dynamic(() => import("./theme-editor-panel"), { ssr: false }) : null;

const ChatConfigContext = createContext<ChatConfig | null>(null);
/** The chat's mode on this page, or null when there's no chat (the Ask button reads it). */
export const useChatConfig = () => useContext(ChatConfigContext);

interface AppSidebarProps {
  /** The chat's mode and starter questions (`getGlobalProps`), or null for no chat. */
  chat?: ChatConfig | null;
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
 * `pf-sidebar-tab` event on `window`, which they mirror. In production it holds only the chat,
 * and only when the `chat` flag is on; otherwise it renders just the site.
 * Fixed elements make room with `--pf-sidebar-right`, which the sidebar sets.
 */
export default function AppSidebar({ chat = null, customThemes, children }: AppSidebarProps) {
  const ref = useRef<HTMLElement & { open: boolean }>(null);
  const on = Boolean(chat) || IS_DEV;

  useEffect(() => {
    if (chat) pageChat.configure(chat);
  }, [chat]);

  useEffect(() => {
    if (!on) return;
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
  }, [on]);

  if (!on) return <ChatConfigContext.Provider value={chat}>{children}</ChatConfigContext.Provider>;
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
      <pf-tabs slot="sidebar-content" label="Sidebar" value={chat ? "chat" : "theme"} className="flex flex-col h-full">
        {chat && (
          <pf-tab-panel value="chat" label="Chat" active className="p-3 h-[calc(100dvh-7rem)]">
            <pf-chat />
          </pf-tab-panel>
        )}
        {ThemeEditorPanel && (
          <pf-tab-panel value="theme" label="Theme editor" active={!chat} className="h-full">
            <ThemeEditorPanel customThemes={customThemes} />
          </pf-tab-panel>
        )}
      </pf-tabs>
      <div slot="page-content">
        <ChatConfigContext.Provider value={chat}>{children}</ChatConfigContext.Provider>
      </div>
    </pf-sidebar>
  );
}
