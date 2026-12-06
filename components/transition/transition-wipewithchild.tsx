"use client";

import React from "react";
import { motion, LayoutGroup } from "../../utils/motion";
import { easing } from "../../lib/tokens/motion";

const TransitionContent = () => (
  <motion.div
    className="pointer-events-none transition-wipe--y rounded-2xl"
    style={{ backgroundColor:  'var(--body-background-color)', }}
    initial={{ y: "100%" }}
    exit={{ y: -40, zIndex: 40 }}
    transition={{ ease: easing.outCubic, duration: 0.4, delay: 0 }}
  >
    <div className="flex items-center justify-center w-full h-full rounded-xl"></div>
  </motion.div>
);

const Overlay = () => (
  <motion.div
    className="fixed top-0 w-full h-full opacity-50 pointer-events-none"
    style={{ backgroundColor:  'var(--background-color-inv)', }}
    initial={{ opacity: 0 }}
    animate={{ opacity: 0 }}
    exit={{ zIndex: 10, opacity: 0.5 }}
    transition={{ ease: easing.outCubic, duration: 0.4, delay: 0 }}
  ></motion.div>
);

interface TransitionWipeWithChildProps {
  children?: React.ReactNode;
}

const TransitionWipeWithChild = ({ children }: TransitionWipeWithChildProps) => {
  return (
    <LayoutGroup>
        <>
          <TransitionContent />
          <Overlay />
        </>
        {children}
    </LayoutGroup>
  );
};

export default TransitionWipeWithChild;
