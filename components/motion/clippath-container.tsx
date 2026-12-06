import React, { useRef, useState } from "react";
import {
  motion,
  useTransform,
  useScroll,
  useMotionValueEvent,
} from "../../utils/motion";
import { easing } from "../../lib/tokens/motion";
import { isEnabled } from "../../lib/flags";

interface ClipContainerProps {
  children?: React.ReactNode;
  /** Accepted for API compatibility; not rendered (the background slot is disabled). */
  background?: React.ReactNode;
}

/** Insets and rounds its content as the bottom of the container scrolls up. Plain when transitions are switched off. */
export const ClipContainer = (props: ClipContainerProps) =>
  isEnabled("transitions") ? (
    <AnimatedClipContainer {...props} />
  ) : (
    <div className="relative z-10 w-full" style={{ backgroundColor: "var(--background-color)" }}>
      {props.children}
    </div>
  );

const AnimatedClipContainer = ({ children }: ClipContainerProps) => {
  const heroRef = useRef<HTMLDivElement>(null);

  const [clipPathValue, setClipPathValue] = useState(
    "inset( 0rem 0rem 0rem round 0rem 0rem 0rem 0rem)"
  );

  const { scrollYProgress: scrollContent } = useScroll({
    target: heroRef,

    offset: ["end end", "end 50%"],
  });

  const insetValue = 1.5;
  const borderRadiusValue = 1.5;

  const yv = useTransform(scrollContent, [0, 1], [0, insetValue]);
  const xv = useTransform(scrollContent, [0, 1], [0, insetValue]);
  const xr = useTransform(scrollContent, [0, 1], [0, borderRadiusValue]);

  useMotionValueEvent(scrollContent, "change", () => {
    setClipPathValue(
      `inset(${yv.get()}rem ${xv.get()}rem round ${xr.get()}rem)`
    );
  });

  return (
    <motion.div
      ref={heroRef}
      style={{
        clipPath: clipPathValue,
        backgroundColor: "var(--background-color)",
        position: "relative", // Ensures proper scroll offset calculation
      }}
      className={`relative z-10 w-full`}
    >
      <motion.div
        className="flex flex-col w-full h-full"
        transition={{
          duration: 4,
          ease: easing.outExpo, // direct array syntax
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};
