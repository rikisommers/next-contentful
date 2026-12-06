"use client";

import React from "react";
import Link from "next/link";
import { motion } from "../../../utils/motion";
import { useAudioControls, playAudio } from "../../navigation/audio-utils";
import { ButtonType, ButtonSound, ButtonSize, type ButtonTypeValue, type ButtonSizeValue } from "./button.util";
import { useThemeContext } from "../../context/themeContext";

/**
 * Basic button component with customizable styling and sound effects
 * @component
 * @category buttons
 * @param {Object} props - Component props
 * @param {string} [props.label] - Button text
 * @param {() => void} [props.onClick] - Click handler
 * @param {string} [props.type] - Button style type (DEFAULT, PRIMARY, SECONDARY, TRANSPARENT)
 * @param {React.ReactNode} [props.children] - Child elements
 * @param {string} [props.size] - Button size (SM, MD, LG)
 * @example
 * // Default button with click sound
 * <Button 
 *   label="Default Button" 
 *   type={ButtonType.DEFAULT} 
 *   sound={ButtonSound.CLICK} 
 * />
 * @example
 * // Primary button with click handler
 * <Button
 *   label="Submit Form"
 *   type={ButtonType.PRIMARY}
 *   sound={ButtonSound.CLICK}
 * />
 * @example
 * // Secondary button with click sound
 * <Button
 *   label="Secondary Action"
 *   type={ButtonType.SECONDARY}
 *   sound={ButtonSound.CLICK}
 * />
 * @example
 * // Transparent button with click sound
 * <Button
 *   label="Cancel"
 *   type={ButtonType.TRANSPARENT}
 *   sound={ButtonSound.CLICK}
 * />
 * @example
 * // Button with children content
 * <Button
 *   type={ButtonType.PRIMARY}
 *   sound={ButtonSound.CLICK}
 * >
 *   <span>🚀 Launch App</span>
 * </Button>
 */
export interface ButtonProps {
  label?: string;
  onClick?: () => void;
  /** Renders a link styled as a button instead of a `<button>`. */
  href?: string;
  /** Visual style, not the HTML type: the element is always `type="button"`. */
  type?: ButtonTypeValue | string;
  size?: ButtonSizeValue | string;
  children?: React.ReactNode;
  /** Accessible name; required when the button has only an icon. */
  'aria-label'?: string;
  className?: string;
  disabled?: boolean;
}

const MotionLink = motion.create(Link);

const Button = ({
  label,
  onClick,
  href,
  type = ButtonType.DEFAULT,
  children,
  size = ButtonSize.MD,
  'aria-label': ariaLabel,
  className = '',
  disabled,
}: ButtonProps) => {

  const { currentTheme } = useThemeContext();
  const sound = String(currentTheme?.data?.audioPrimaryButton || "click");

  const { audioRefs } = useAudioControls();

  // Determine button style based on type
  const getButtonTheme = (type: string) => {
    switch (type) {
      case ButtonType.DEFAULT:
        return {
          backgroundColor: 'var(--button-default-bg)',
          color: 'var(--button-default-text)',
        };
      case ButtonType.PRIMARY:
        return {
          backgroundColor: 'var(--button-primary-bg)',
          color: 'var(--button-primary-text)',
        };
      case ButtonType.SECONDARY:
        return {
          backgroundColor: 'var(--button-secondary-bg)',
          color: 'var(--button-secondary-text)',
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

  const getButtonClasses = (size: string) => {
    const baseClasses = 'flex relative items-center rounded-lg cursor-pointer uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-50';
    const sizeClasses: Record<string, string> = {
      [ButtonSize.SM]: 'text-xs px-2 py-1',
      [ButtonSize.MD]: 'text-sm px-3 py-2',
      [ButtonSize.LG]: 'text-base px-4 py-3'
    };
    return `${baseClasses} ${sizeClasses[size] || sizeClasses[ButtonSize.MD]}`;
  };
  const getSound = (soundName: string) => {
    const audioRef = audioRefs[soundName];
    if (audioRef) {
      playAudio(
        audioRef, 
        currentTheme?.data?.audioVolume || 1, 
        currentTheme?.data?.audioEnabled ?? true
      );
    }
  };
  
  const handleClick = () => {
    getSound(sound);
    if (onClick) {
      onClick();
    }
  };

  const classes = `${getButtonClasses(size)} ${className}`.trim();
  const style = getButtonTheme(type);

  if (href) {
    return (
      <MotionLink href={href} onClick={handleClick} className={classes} style={style} aria-label={ariaLabel}>
        {label}
        {children}
      </MotionLink>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      className={classes}
      style={style}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      {label}
      {children}
    </motion.button>
  );
};

export default Button;
export { ButtonType, ButtonSound, ButtonSize };