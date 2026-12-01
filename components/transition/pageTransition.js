import React from "react";
import { useThemeContext } from '../context/themeContext';
import TransitionTilt from "./transition-tilt";
import TransitionFade from "./transition-fade";
import TransitionWipeWithChild from "./transition-wipewithchild";
import TransitionTiltAndWipe from "./transition-tiltandwipe";
import TransitionCarousel from "./transition-carousel";
import { useReducedMotion } from "../utils/accessibility-helper";

const TransitionContainer = ({children}) => {
    const { currentTheme } = useThemeContext();
    // Visitors who ask for reduced motion get plain page changes (no overlay, tilt or cube).
    const reducedMotion = useReducedMotion();
    if (reducedMotion) return <>{children}</>;

  return (
    <>
    {(() => {
        switch (currentTheme.data.pageTransition) {
            case 'tiltandwipe':
                return <TransitionTiltAndWipe>{children}</TransitionTiltAndWipe>;
            case 'tilt':
                return <TransitionTilt active={true} className="z-100">{children}</TransitionTilt>;
            case 'wipe':
                return <TransitionWipeWithChild>{children}</TransitionWipeWithChild>;
            case 'fade':
                return <TransitionFade>{children}</TransitionFade>;
            case 'carousel':
                return <TransitionCarousel>{children}</TransitionCarousel>;
            case 'none':
            default:
                return children;
        }
    })()}
    </>
  );
};

export default TransitionContainer;
