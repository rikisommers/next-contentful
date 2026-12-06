"use client";
import dynamic from "next/dynamic";

import React from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import TransitionPage from "../components/transition/pageTransition";
const CursorDot = dynamic(() => import("../components/cursor/cursor-dot"), { ssr: false });
const CursorGabriel = dynamic(() => import("../components/cursor/cursor-gabriel"), { ssr: false });
const CursorCta = dynamic(() => import("./cursor/cursor-cta"), { ssr: false });
import { useThemeContext } from "./context/themeContext";
import { useReducedMotion } from "./utils/accessibility-helper";
import { isEnabled } from "../lib/flags";

const Layout = ({ children }: { children?: React.ReactNode }) => {

  const { currentTheme } = useThemeContext();
  // Custom cursors follow the pointer with springs; keep the native cursor for reduced motion.
  const reducedMotion = useReducedMotion();
  const cursor = reducedMotion || !isEnabled("cursor") ? "none" : currentTheme.data.cursor;

  return (
    <TransitionPage>
        {isEnabled("speedInsights") && <SpeedInsights />}
        {cursor === "dot" && <CursorDot />}
        {cursor === "gabriel" && <CursorGabriel />}
        {cursor === "cta" && <CursorCta />}
        <main id="main-content" role="main">
          {children}
        </main>
    </TransitionPage>
  );
}

export default Layout;
