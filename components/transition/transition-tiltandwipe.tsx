import React from "react";
import TransitionTilt from "./transition-tilt";
import TransitionWipe from "./transition-wipe";

/** The page tilts back for this long; the wipe starts part-way through (WIPE_DELAY) so the tilt stays visible. */
const TILT_EXIT = 0.5;

interface TransitionTiltAndWipeProps {
  children?: React.ReactNode;
}

const TransitionTiltAndWipe = ({ children }: TransitionTiltAndWipeProps) => {

  return (
    <>
        <TransitionTilt active={true} exitDuration={TILT_EXIT} exitStyle="soft">{children}</TransitionTilt>
        <TransitionWipe/>
    </>
  );
};

export default TransitionTiltAndWipe;
