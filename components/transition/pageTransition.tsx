import dynamic from "next/dynamic";
import React from "react";
import { useThemeContext } from '../context/themeContext';
const TransitionTilt = dynamic(() => import("./transition-tilt"));
const TransitionFade = dynamic(() => import("./transition-fade"));
const TransitionWipeWithChild = dynamic(() => import("./transition-wipewithchild"));
const TransitionTiltAndWipe = dynamic(() => import("./transition-tiltandwipe"));
const TransitionCarousel = dynamic(() => import("./transition-carousel"));
import { useReducedMotion } from "../utils/accessibility-helper";
import { isEnabled } from "../../lib/flags";

interface TransitionContainerProps {
  children?: React.ReactNode;
}

/** Wraps the page in the page transition chosen by the theme (`pageTransition`). */
const TransitionContainer = ({ children }: TransitionContainerProps) => {
    const { currentTheme } = useThemeContext();
    // Visitors who ask for reduced motion get plain page changes (no overlay, tilt or cube).
    const reducedMotion = useReducedMotion();
    if (reducedMotion || !isEnabled("transitions")) return <>{children}</>;

  return (
    <>
    {(() => {
        switch (currentTheme.data.pageTransition) {
            // The theme option's value is "tilt and wipe"; "tiltandwipe" is its key.
            case 'tilt and wipe':
            case 'tiltandwipe':
                return <TransitionTiltAndWipe>{children}</TransitionTiltAndWipe>;
            case 'tilt':
                return <TransitionTilt active={true}>{children}</TransitionTilt>;
            case 'wipe':
                return <TransitionWipeWithChild>{children}</TransitionWipeWithChild>;
            case 'fade':
                return <TransitionFade>{children}</TransitionFade>;
            case 'carousel':
                return <TransitionCarousel>{children}</TransitionCarousel>;
            case 'none':
            default:
                return <>{children}</>;
        }
    })()}
    </>
  );
};

export default TransitionContainer;
