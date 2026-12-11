import type { ReactNode } from "react";

/**
 * The lab's pages and, over them, the `modal` slot. Opening a case study from the work grid is
 * intercepted into the slot (`@modal/(.)work/[slug]`), so the grid stays mounted, scroll and all;
 * a refresh or a shared link renders the full page (`work/[slug]/page.tsx`) instead. The slot sits
 * here, not in `work/`, because an interception folder directly on a dynamic segment
 * (`work/@modal/(.)[slug]`) made Next 16.4 rewrite the URL to itself again and again
 * (`/lab/work/(.)(.)(.)slug`), which 404s.
 */
export default function LabLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
