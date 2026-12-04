import React, { useState } from "react";
import { motion, cubicBezier } from "../../utils/motion";
// The code in component is stupid and extremely verbose, you are much better off using classes & css:hover events intead.
// I have gone with this approach as a test to compare workflows styling elements with framer and tailwind exclusively.
// In this example it took me way longer than usual to achieve a simple interaction. I dont recomend it for triggering simlpe child animation where stagger is not required.

interface CloseProps {
  isActive?: boolean;
  onClick: () => void;
  "aria-label"?: string;
}

const Close = ({ isActive = true, onClick, "aria-label": ariaLabel = "Close" }: CloseProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleHoverStart = () => {
    setIsHovered(true);
  };

  const handleHoverEnd = () => {

    setIsHovered(false);
  };

  const handleComponentClick = () => {
    onClick();
  };

  const variants = {
    active: { opacity: 1 },
    inactive: { opacity: 0 },
    hover: {
      opacity: 1,
    },
  };

  const iconVariants = {
    initial: { rotate: 0 },
    hover: { rotate: -90 },
  };

  const textVariants = {
    initial: { width: 0 ,opacity:0},
    hover: { width: 50 ,opacity:1},
  };

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      onClick={handleComponentClick}
      animate={isActive ? "active" : "inactive"}
      variants={variants}
      onHoverStart={handleHoverStart}
      onHoverEnd={handleHoverEnd}
      className="flex fixed top-8 right-36 z-50 flex-row items-center px-3 py-2 text-white bg-black rounded-3xl cursor-pointer"
    >
      <motion.img
        className="w-4 h-4 close-icon"
        src="/close.svg"
        alt=""
        aria-hidden="true"
        initial="initial"
        variants={iconVariants}
        animate={isHovered ? "hover" : "initial"}
        transition={{
          ease: cubicBezier(0.35, 0.17, 0.3, 0.86),
          duration: 0.3,
        }}
      />
      <motion.div
        className="overflow-hidden"
        initial="initial"
        variants={textVariants}
        animate={isHovered ? "hover" : "initial"}
        transition={{
          ease: cubicBezier(0.35, 0.17, 0.3, 0.86),
          duration: 0.3,
        }}
      >
        <span className="mb-0 ml-2">Close</span>
      </motion.div>
    </motion.button>
  );
};
export default Close;
