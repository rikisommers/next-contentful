"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import AppProviders from "../../../components/providers";
import Navigation from "../../../components/navigation/primary-navigation";
import SvgFilters from "../../../components/base/svg-filters";
import type { ContentfulEntry } from "../../../lib/contentful/api";
import { loadToaster } from "../../../lib/toast";

/**
 * What `_app` does for the Pages Router, as the App Router's one client island around every page:
 * the providers (theme, site, motion), the navigation, the button element and the toasts' live
 * region, and `pf-navigate` routed through the App Router. No AnimatePresence: transitions here
 * are view transitions.
 */
export default function LabShell({
  globalData,
  footerData,
  children,
}: {
  globalData: ContentfulEntry | null;
  footerData: ContentfulEntry | null;
  children: ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    import("../../../elements/components/pf-button");
    loadToaster();
    const onNavigate = (event: Event) => {
      event.preventDefault();
      router.push((event as CustomEvent<{ href: string }>).detail.href);
    };
    document.addEventListener("pf-navigate", onNavigate);
    return () => document.removeEventListener("pf-navigate", onNavigate);
  }, [router]);

  const menuItems = globalData?.menuCollection?.items;
  return (
    <div className="w-full h-full">
      <SvgFilters />
      <AppProviders globalData={globalData} footerData={footerData}>
        {menuItems && menuItems.length > 0 && (
          <Navigation title={globalData?.sitetitle} data={menuItems} logo={globalData?.logo} />
        )}
        {children}
      </AppProviders>
    </div>
  );
}
