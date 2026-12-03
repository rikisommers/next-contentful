import { themeContent } from "../theme";

/** Merge theme data over every default, so the editor always has a value for each field. */
export const mergeWithDefaults = <T extends object>(themeData?: T | null) => ({
  ...themeContent,
  ...(themeData ?? {}),
});
