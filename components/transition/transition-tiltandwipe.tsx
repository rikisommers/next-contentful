import React from "react";
import TransitionTilt from "./transition-tilt";
import TransitionWipe from "./transition-wipe";

interface TransitionTiltAndWipeProps {
  children?: React.ReactNode;
}

const TransitionTiltAndWipe = ({ children }: TransitionTiltAndWipeProps) => {

  return (
    <>
        <TransitionTilt active={true}>{children}</TransitionTilt>
        <TransitionWipe/>
    </>
  );
};

export default TransitionTiltAndWipe;
