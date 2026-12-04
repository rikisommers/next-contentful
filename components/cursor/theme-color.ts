/** Narrow a theme value to a CSS colour string (undefined when it is not a string). */
export const themeColor = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;
