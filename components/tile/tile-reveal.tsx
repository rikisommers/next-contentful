"use client";
import React, { useEffect } from "react";

/**
 * Wraps a tile in `<pf-tile>`, which marks it once half of it is in view so CSS plays its
 * entrance (elements/components/pf-tile.css): `.pf-tile__zoom` settles from a zoom and
 * `.pf-tile__enter` slides in. `display: contents`, so grids lay the tile out as before.
 */
export default function TileReveal({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    import("../../elements/components/pf-tile");
  }, []);
  return <pf-tile>{children}</pf-tile>;
}
