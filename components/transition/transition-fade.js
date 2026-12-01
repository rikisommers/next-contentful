"use client";

import React from "react";
import { motion, LayoutGroup } from "../../utils/motion";;
import { useThemeContext } from "../../components/context/themeContext";

const Overlay = ({ currentTheme }) => (
  <motion.div
    className="fixed top-0 left-0 z-40 w-full h-full pointer-events-none"
    data-page-transition="fade"
    style={{ backgroundColor: currentTheme.data.backgroundColor }}
    initial={{ opacity: 1 }}
    animate={{ opacity: 0 }}
    exit={{ opacity: 1, transition: { ease: [0.33, 1, 0.68, 1], duration: 0.15 } }}
    transition={{ ease: [0.33, 1, 0.68, 1], duration: 0.3, delay: 0 }}
  />
);

const TransitionFade = ({ children }) => {
  const { currentTheme } = useThemeContext();

  return (
    <LayoutGroup>
      <Overlay currentTheme={currentTheme} />
      {children}
    </LayoutGroup>
  );
};

export default TransitionFade;
