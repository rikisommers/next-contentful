import React, { useId } from "react";
import Link from "next/link";

interface SidebarMenuProps {
  /** A heading for the group, hidden on the icon rail. */
  label?: string;
  children: React.ReactNode;
}

/**
 * A list of sidebar items (ATUI's at-sidebar-menu). Plain navigation markup: a list of links,
 * marked `aria-current="page"` where active, not an ARIA menu.
 */
export function SidebarMenu({ label, children }: SidebarMenuProps) {
  const labelId = useId();
  return (
    <>
      {label && (
        <div className="pf-sidebar__group-label" id={labelId}>
          {label}
        </div>
      )}
      <ul className="pf-sidebar__menu" aria-labelledby={label ? labelId : undefined}>
        {children}
      </ul>
    </>
  );
}

interface ItemContentProps {
  /** An icon (decorative): shown on the icon rail. Without one the rail shows the label's first letter. */
  icon?: React.ReactNode;
  label: string;
  /** A count or short note (ATUI `badge`); a dot on the icon rail. */
  badge?: React.ReactNode;
}

function ItemContent({ icon, label, badge }: ItemContentProps) {
  return (
    <>
      {icon && (
        <span className="pf-sidebar__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="pf-sidebar__label">{label}</span>
      {badge !== undefined && badge !== null && <span className="pf-sidebar__badge">{badge}</span>}
    </>
  );
}

const initial = (label: string) => label.trim().charAt(0).toUpperCase();

interface SidebarItemProps extends ItemContentProps {
  /** A link; without one the item is a button. */
  href?: string;
  /** The current page (ATUI `is_active`). */
  active?: boolean;
  onClick?: (event: React.MouseEvent) => void;
}

/** One sidebar entry (ATUI's at-sidebar-menuitem): a link, or a button without `href`. */
export function SidebarItem({ href, active = false, onClick, ...content }: SidebarItemProps) {
  const common = { className: "pf-sidebar__item", "data-initial": initial(content.label), onClick };
  return (
    <li>
      {href ? (
        <Link href={href} aria-current={active ? "page" : undefined} {...common}>
          <ItemContent {...content} />
        </Link>
      ) : (
        <button type="button" data-active={active || undefined} {...common}>
          <ItemContent {...content} />
        </button>
      )}
    </li>
  );
}

interface SidebarSubmenuProps extends ItemContentProps {
  /** Starts expanded (ATUI `default_open`). On the icon rail submenus open as flyouts. */
  defaultOpen?: boolean;
  /** Something inside is the current page (ATUI `is_active`). */
  active?: boolean;
  /** SidebarItems (or SidebarSubmenus). */
  children: React.ReactNode;
}

/**
 * A group of items that opens and closes (ATUI's at-sidebar-submenu), on a native `<details>`.
 * The sidebar closes submenus when it collapses and reopens them when it expands; on the icon
 * rail an opened submenu is a flyout beside it.
 */
export function SidebarSubmenu({ defaultOpen = false, active = false, children, ...content }: SidebarSubmenuProps) {
  return (
    <li>
      <details className="pf-sidebar__submenu" open={defaultOpen || undefined}>
        <summary className="pf-sidebar__item" data-initial={initial(content.label)} data-active={active || undefined}>
          <ItemContent {...content} />
          <svg className="pf-sidebar__chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <ul className="pf-sidebar__menu">{children}</ul>
      </details>
    </li>
  );
}
