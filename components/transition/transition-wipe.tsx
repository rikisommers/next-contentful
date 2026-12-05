"use client";

import React from "react";
import { motion, LayoutGroup } from "../../utils/motion";

// Used by the tilt-and-wipe transition: the panel waits for most of the tilt to play
// (TILT_EXIT in transition-tiltandwipe) before sliding up over the page.
export const WIPE_DELAY = 0.35;
const wipeTransition = { ease: [0.65, 0, 0.35, 1] as const, duration: 0.55, delay: WIPE_DELAY };

const TransitionContent = () => (
  <motion.div
    className="pointer-events-none fixed w-full h-[calc(100vh+4rem)] top-0 z-50 rounded-2xl"
    style={{ backgroundColor:  'var(--background-color)', }}
    // Rest off-screen. `animate` as well as `initial`: _app's AnimatePresence has initial={false},
    // which skips `initial` on first load and would leave the panel covering the page.
    initial={{ y: "100%" }}
    animate={{ y: "100%" }}
    exit={{ y: -40 }}
    transition={wipeTransition}
  >
    <div className="flex items-center justify-center w-full h-full rounded-xl"></div>
  </motion.div>
);

const Overlay = () => (
  <motion.div
    className="fixed top-0 w-full h-full opacity-50 pointer-events-none"
    style={{ backgroundColor:  'var(--body-background-color)', }}
    initial={{ opacity: 0 }}
    animate={{ opacity: 0 }}
    exit={{ zIndex: 10, opacity: 0.5 }}
    transition={{ ease: [0.33, 1, 0.68, 1], duration: 0.5 }}
  ></motion.div>
);

const TransitionWipe = () => {
  return (
    <LayoutGroup>
        <TransitionContent />
        <Overlay />
    </LayoutGroup>
  );
};

export default TransitionWipe;
