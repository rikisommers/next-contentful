import React, { useRef } from "react";
import {
  motion,
  useTransform,
  useScroll,
} from "../../utils/motion";
import { easing } from "../../lib/tokens/motion";

interface ScaleContainerProps {
  children?: React.ReactNode;
}

/** Scales its content down and lifts it slightly as the container's bottom scrolls up. */
export const ScaleContainer = ({ children }: ScaleContainerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: scrollContent } = useScroll({
    target: containerRef,
    offset: ["end end", "end 50%"],
  });

  const scaleMotionValue = useTransform(scrollContent, [0, 1], [1, 0.9]);
  const yMotionValue = useTransform(scrollContent, [0, 1], [0, -45]);

  return (
      <motion.div
        ref={containerRef}
        className="flex relative flex-col justify-center w-full h-full pointer-events-none"
        style={{
          scale: scaleMotionValue,
          y: yMotionValue,
          position: "relative" // Ensures proper scroll offset calculation
        }}
        transition={{
          duration: 4,
          ease: easing.outExpo,
        }}
      >
        {children}
      </motion.div>
  );
};
