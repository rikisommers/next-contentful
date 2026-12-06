import type React from "react";
import { motion } from "../../utils/motion";
import type { Variants } from "motion/react";
import { easing } from "../../lib/tokens/motion";

interface TransitionTiltProps {
  /** Enables the tilt/blur variants; when false the children render without animation. */
  active?: boolean;
  children?: React.ReactNode;
  /** Seconds the exit tilt takes (default 0.3). */
  exitDuration?: number;
  /** Opacity and blur the page exits to: the default fades it out, `"soft"` keeps it visible for an overlay to cover. */
  exitStyle?: "fade" | "soft";
}

const EASE_OUT_CUBIC = [0.33, 1, 0.68, 1] as const;
/** How far the page tips back on exit, and the viewing distance that gives it depth. */
const TILT_DEGREES = 8;
const PERSPECTIVE = '900px';

const TransitionTilt = ({ active, children, exitDuration = 0.3, exitStyle = "fade" }: TransitionTiltProps) => {
  const exitLook = exitStyle === "soft" ? { opacity: 0.7, filter: 'blur(4px)' } : { opacity: 0, filter: 'blur(20px)' };
  // rotateX(1deg)

  // translateY(-5em);

  // Perspective is a fixed style on the container (see below), not animated: _app's
  // AnimatePresence skips `initial` on first load, so an animated value would start from "none".
  const container: Variants = {
    initial: {
       z:40,
       scale:1,
    },
    exit:{
      z: 0,
      scale:.9,
      transition: {
        duration: exitDuration,
        ease: EASE_OUT_CUBIC,
      },
    }
  }
  const blur: Variants = {
    initial: {
      opacity: 0,
      filter: 'blur(0px)',


      
    },
    show: {
      opacity: 1,
      filter: 'blur(0px)',
      y: 1,

   //  transform : [`
        //   translateZ(-10px) 
        //   translateY(-10px) 
        //   rotateX(0deg)
        //   translateZ(-5px) 
        //   translateY(-5px) 
        //   rotateX(-5.2216deg)
        //   `]
      transition: {
        duration: .6, // custom duration for opacity property only
        opacity: {
          ease: easing.outCubic,
          duration: .6 // custom duration for opacity property only
        },

      },
    },
    exit: {
      ...exitLook,
      // rotateX, not a raw `transform` string: Motion builds the transform from y/z and would drop it.
      rotateX: TILT_DEGREES,

      y: -100,
      z: 0,
      transition: { duration: exitDuration, ease: EASE_OUT_CUBIC },
    },
  };
  
  return (
    <motion.div className="relative z-[49]"
    style={active ? { perspective: PERSPECTIVE, perspectiveOrigin: 'top', transformStyle: 'preserve-3d' } : undefined}
    variants={active ? container : undefined}
    initial="initial"
    exit='exit'
    >
    <motion.div
        className="z-40 w-full origin-bottom-right [transform-origin:bottom_right_60px]"
       variants={active ? blur : undefined}
       initial="initial"
       animate="show"
       exit='exit'
      >
        {children}
      </motion.div>
    </motion.div>
  );
};

export default TransitionTilt;
