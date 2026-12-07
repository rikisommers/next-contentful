"use client";
import React, { useEffect, useRef, useState } from "react";
import type { SidebarCollapsible, SidebarMode, SidebarSide } from "../../../elements/components/pf-sidebar";
import SidebarTrigger from "./sidebar-trigger";

export type { SidebarCollapsible, SidebarMode, SidebarSide };

/** ATUI's sidebar widths: `menu` (16rem) for navigation, `xs`–`xl` (320–700px) for panels. */
export type SidebarSize = "menu" | "xs" | "sm" | "md" | "lg" | "xl";

export interface SidebarProps {
  /** Names the sidebar, so `data-sidebar="<id>"` elements (or `<SidebarTrigger target>`) elsewhere toggle it (ATUI `trigger_id`). */
  id: string;
  /** The navigation landmark's name. Default "Sidebar". */
  label?: string;
  side?: SidebarSide;
  /** `push` moves the page aside; `over` lies over it (ATUI `mode`). */
  mode?: SidebarMode;
  /** Collapsed: an icon rail, off canvas, or never (ATUI `collapsible`). */
  collapsible?: SidebarCollapsible;
  /** With `mode="over"`, a backdrop behind it: the page goes inert, Esc or a click outside closes it. */
  backdrop?: boolean;
  /** Starts expanded (ATUI `default_open`). Default true. The sidebar keeps its own state after that. */
  defaultOpen?: boolean;
  size?: SidebarSize;
  /** The user can drag the inner edge (or use arrow keys on it) between `minWidth` and `maxWidth`. */
  resizable?: boolean;
  /** CSS lengths. Default 12rem and 32rem. */
  minWidth?: string;
  maxWidth?: string;
  /** With `resizable`, remembers the width in localStorage under this key (ATUI `storage_key`). */
  storageKey?: string;
  /** Text at the top of the panel, beside the toggle. */
  title?: React.ReactNode;
  /** More header content (ATUI slot `sidebar-header`). */
  header?: React.ReactNode;
  /** Show the toggle in the header. Default true unless `collapsible="none"`. */
  trigger?: boolean;
  /** The panel's content, usually SidebarMenus (ATUI slot `sidebar-content`). */
  nav: React.ReactNode;
  /** Pad the content (ATUI `padding`). Default true. */
  padding?: boolean;
  /** ATUI slot `sidebar-footer`. */
  footer?: React.ReactNode;
  /** The page beside the sidebar (ATUI slot `page-content` / at-sidebar-inset). */
  children?: React.ReactNode;
  onToggle?: (open: boolean) => void;
  onResize?: (width: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * A collapsible sidebar beside the page (ATUI's at-sidebar): server-rendered in its first state,
 * then `<pf-sidebar>` (elements/components/pf-sidebar.ts) handles toggling, the icon rail's
 * flyouts, the backdrop and resizing. Fill `nav` with SidebarMenu, SidebarItem and SidebarSubmenu.
 * For a second sidebar, put another Sidebar in `children`. Styles: elements/components/pf-sidebar.css.
 * @example
 * <Sidebar id="docs" title="Docs" nav={<SidebarMenu><SidebarItem href="/a" label="A" /></SidebarMenu>}>
 *   <main>…</main>
 * </Sidebar>
 */
export default function Sidebar({
  id,
  label = "Sidebar",
  side = "left",
  mode = "push",
  collapsible = "icon",
  backdrop = false,
  defaultOpen = true,
  size = "menu",
  resizable = false,
  minWidth,
  maxWidth,
  storageKey,
  title,
  header,
  trigger = collapsible !== "none",
  nav,
  padding = true,
  footer,
  children,
  onToggle,
  onResize,
  className,
  style,
}: SidebarProps) {
  const ref = useRef<HTMLElement>(null);
  // Uncontrolled: the first state is rendered, then the element owns it.
  const [initialOpen] = useState(defaultOpen);

  useEffect(() => {
    import("../../../elements/components/pf-sidebar");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const toggled = (e: Event) => {
      if (e.target === el) onToggle?.((e as CustomEvent<{ open: boolean }>).detail.open);
    };
    const resized = (e: Event) => {
      if (e.target === el) onResize?.((e as CustomEvent<{ width: number }>).detail.width);
    };
    el.addEventListener("pf-toggle", toggled);
    el.addEventListener("pf-resize", resized);
    return () => {
      el.removeEventListener("pf-toggle", toggled);
      el.removeEventListener("pf-resize", resized);
    };
  }, [onToggle, onResize]);

  const hasHeader = Boolean(title || header || trigger);

  return (
    <pf-sidebar
      ref={ref}
      id={id}
      open={initialOpen || undefined}
      side={side}
      mode={mode}
      collapsible={collapsible}
      backdrop={backdrop || undefined}
      resizable={resizable || undefined}
      min-width={minWidth}
      max-width={maxWidth}
      storage-key={storageKey}
      className={className}
      style={style}
    >
      <nav id={`${id}-panel`} className={["pf-sidebar", size !== "menu" && `pf-sidebar--${size}`, !padding && "pf-sidebar--flush"].filter(Boolean).join(" ")} aria-label={label}>
        {hasHeader && (
          <div className="pf-sidebar__header">
            {title && <span className="pf-sidebar__title">{title}</span>}
            {header}
            {trigger && <SidebarTrigger side={side} label={typeof title === "string" ? title : label} />}
          </div>
        )}
        <div className="pf-sidebar__content">{nav}</div>
        {footer && <div className="pf-sidebar__footer">{footer}</div>}
        {resizable && (
          <div className="pf-sidebar__resize" role="separator" aria-orientation="vertical" aria-label={`Resize ${label}`} tabIndex={0} />
        )}
      </nav>
      <div className="pf-sidebar__backdrop" aria-hidden="true" />
      <div className="pf-sidebar__inset">{children}</div>
    </pf-sidebar>
  );
}
