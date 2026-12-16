"use client";
import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * A work card's image, named for the morph into its case study's cover. While that case study is
 * open over the grid, the card gives up the name: React pairs a name that leaves with one that
 * arrives in the same commit, and the grid stays mounted, so without this nothing would leave.
 */
export function CardCover({ name, href, children }: { name: string; href: string; children: ReactNode }) {
  const open = usePathname() === href;
  if (open) return <>{children}</>;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
