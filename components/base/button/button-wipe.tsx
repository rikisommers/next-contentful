"use client";

import React from "react";
import { motion } from "../../../utils/motion"
import type { Variants } from "motion/react";
import { useAudioControls } from "../../navigation/audio-utils";
import { ButtonType, ButtonSound, type ButtonTypeValue, type ButtonSoundValue } from "./button.util";
import { easing } from "../../../lib/tokens/motion";

/**
 * Button component with wipe animation effect on hover
 * @component
 * @category buttons
 * @param {Object} props - Component props
 * @param {string} props.label - Button text
 * @param {Function} props.click - Click handler function
 * @param {ButtonType} props.type - Button style type
 * @param {ButtonSound} props.sound - Sound effect type
 * @example
 * // Default wipe button with click sound
 * <ButtonWipe 
 *   label="Default Wipe" 
 *   type={ButtonType.DEFAULT} 
 *   sound={ButtonSound.CLICK} 
 * />
 * @example
 * // Primary wipe button with handler
 * <ButtonWipe 
 *   label="Submit Form" 
 *   type={ButtonType.PRIMARY} 
 *   sound={ButtonSound.CLICK}
 * />
 * @example
 * // Secondary wipe button with click sound
 * <ButtonWipe 
 *   label="Enable Feature" 
 *   type={ButtonType.SECONDARY} 
 *   sound={ButtonSound.CLICK}
 * />
 * @example
 * // Transparent wipe button with click sound
 * <ButtonWipe 
 *   label="Disable" 
 *   type={ButtonType.TRANSPARENT} 
 *   sound={ButtonSound.CLICK}
 * />
 * @example
 * // Wipe button with custom interaction
 * <ButtonWipe 
 *   label="Learn More" 
 *   type={ButtonType.SECONDARY} 
 *   sound={ButtonSound.CLICK}
 * />
 */

interface Props {
  label?: string;
  click?: () => void;
  type?: ButtonTypeValue | string;
  sound?: ButtonSoundValue | string;
}


const ButtonWipe = ({ label, click, type = ButtonType.DEFAULT, sound }: Props) => {
  const { 
    playClick, 
    playBeepOn, 
    playBeepOff, 
  } = useAudioControls();

  // Determine button style based on type
  const getButtonStyle = (type: string) => {
    switch (type) {
      case ButtonType.DEFAULT:
        return {
          backgroundColor: 'var(--surface-1)',
          color: 'var(--text-color)',
        };
      case ButtonType.PRIMARY:
        return {
          backgroundColor: 'var(--accent-pri)',
          color: 'var(--text-color-inv)',
        };
      case ButtonType.SECONDARY:
        return {
          backgroundColor: 'transparent',
          border:'1px solid',
          borderColor: 'var(--accent-sec)',
          color: 'var(--accent-sec)',
        };
      case ButtonType.TRANSPARENT:
        return {
          backgroundColor: 'transparent',
          color: 'var(--text-color)',
        };
      default:
        return {
          backgroundColor: 'var(--button-default-bg)',
          color: 'var(--button-default-text)',
        };
    }
  };
  const getButtonHighlightStyle = (type: string) => {
    switch (type) {
      case ButtonType.DEFAULT:
        return {
          backgroundColor: 'var(--accent-pri)',        
        };
      case ButtonType.PRIMARY:
        return {
          backgroundColor: 'var(--accent-sec)',
        };
      case ButtonType.SECONDARY:
        return {
          backgroundColor: 'var(--accent-pri)',
        };
      case ButtonType.TRANSPARENT:
        return {
          backgroundColor: 'var(--accent-pri)',
        };
      default:
        return {
          backgroundColor: 'var(--accent-pri)',
        };
    }
  };
  
  const getButtonAudio = (sound?: string) => {
    switch (sound) {
      case ButtonSound.ON:
        return playBeepOn();
      case ButtonSound.OFF:
        return playBeepOff();
      case ButtonSound.CLICK:
        return playClick();
      default:
        return playClick();
    }
  };
  
  const handleClick = () => {
    getButtonAudio(sound);
    if (click) {
      click();
    }
  };

  const parent: Variants = {
    initial: {  scale: 1},
    animate: {
      scale: [1, 0.95, 1.05, 1],
      transition: { ease: easing.inBack, duration: 0.6 },
    },
  }

  const child: Variants = {
    initial: {  
       scale: 1 ,
       y:'100%',
       borderRadius: 0
      },
    animate: { 
      scale: 1.8, 
      y:'-10%',
      borderRadius:'50%',
      transition: { 
        duration: 0.6, // Set a longer duration for the animate state
        ease: easing.inOutCubic,
      }
    },
    exit: { 
      scale: 1.5, 
      y:'100%',
      borderRadius:0,
      transition: { 
        duration: 0.6, // Optional: Set a different duration for the exit state
        ease: easing.inOutCubic,
      }
    },
  };

  return (
    <motion.div
    variants={parent}
    initial="initial"
    animate="initial"
    exit="exit"
    whileHover="animate"
      onClick={handleClick}
      className="relative flex items-center px-3 py-3 overflow-hidden text-xs uppercase rounded-lg cursor-pointer"
      style={getButtonStyle(type)}
    >
        <span className="z-20">
        {label}

        </span>
      
            <motion.span 
            variants={child}
            className="absolute left-0 z-10 w-full h-8 top-3"
            style={getButtonHighlightStyle(ButtonType.PRIMARY)}>
           
           </motion.span>
    </motion.div>


  );
};

export default ButtonWipe;
export { ButtonType, ButtonSound };