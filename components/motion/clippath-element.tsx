"use client";

import React, { useState, useRef } from "react";
import {
    motion,
    useTransform,
    useScroll,
    useMotionValueEvent,
} from "../../utils/motion";

interface ClipPathElementProps {
    children?: React.ReactNode;
}

/** Shrinks its clip-path inset from 8rem to 1rem as it scrolls into view. */
export const ClipPathElement = ({ children }: ClipPathElementProps) => {

    const elemRef = useRef<HTMLDivElement>(null);

    const { scrollYProgress } = useScroll({
        target: elemRef,
        offset: ["start end", "end end"],
    });

   const cp = useTransform(scrollYProgress, [0, 1], [8,1]);

   const [clipPathValue, setClipPathValue] = useState('inset( 8rem 1.5rem 0px round 1.5rem 1.5rem 1.5rem 1.5rem)');

  useMotionValueEvent(scrollYProgress, "change", () => {
    setClipPathValue(`inset(${cp.get()}rem ${cp.get()}rem 0px round 1.5rem 1.5rem 1.5rem 1.5rem)`);
  })

    return (
        <motion.div
        style={{
          backgroundColor:  'var(--background-color)',
        }}
        animate={{
          clipPath: clipPathValue,
        }}
        transition={{

        }}
        className={`flex relative flex-col w-full h-full z-100`}
        ref={elemRef}
      >
        {children}
      </motion.div>

    );
}
