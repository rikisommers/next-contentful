export const ButtonType = {
  DEFAULT: "default",
  PRIMARY: "primary",
  SECONDARY: "secondary",
  TRANSPARENT: "transparent",
} as const;
export type ButtonTypeValue = (typeof ButtonType)[keyof typeof ButtonType];

export const ButtonSound = {
  ON: "beepOn",
  OFF: "beepOff",
  CLICK: "click",
  PLINK: "plink",
  DRIP: "drip",
  MARIMBA: "marimba",
} as const;
export type ButtonSoundValue = (typeof ButtonSound)[keyof typeof ButtonSound];

export const ButtonSize = {
  SM: "sm",
  MD: "md",
  LG: "lg",
} as const;
export type ButtonSizeValue = (typeof ButtonSize)[keyof typeof ButtonSize];
