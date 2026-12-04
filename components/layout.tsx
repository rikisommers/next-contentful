"use client";

import React from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import TransitionPage from "../components/transition/pageTransition";
import CursorDot from "../components/cursor/cursor-dot";
import CursorGabriel from "../components/cursor/cursor-gabriel";
import CursorCta from "./cursor/cursor-cta";
import { useThemeContext } from "./context/themeContext";
import { useReducedMotion } from "./utils/accessibility-helper";

const Layout = ({ children }: { children?: React.ReactNode }) => {

  const { currentTheme } = useThemeContext();
  // Custom cursors follow the pointer with springs; keep the native cursor for reduced motion.
  const cursor = useReducedMotion() ? "none" : currentTheme.data.cursor;

  return (
    <TransitionPage>
        <SpeedInsights />
        {cursor === "dot" && <CursorDot />}
        {cursor === "gabriel" && <CursorGabriel />}
        {cursor === "cta" && <CursorCta content="Hello" />}
        <main id="main-content" role="main">
          {children}
        </main>
    </TransitionPage>
  );
}

export default Layout;
