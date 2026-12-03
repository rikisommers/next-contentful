/**
 * Types for the development-only theme editor. Theme data is free-form JSON saved to
 * Contentful, so values are loosely typed and each control reads the fields it needs.
 */

export type ThemeEditorData = Record<string, any>;

export interface EditorContext {
  currentTheme: { name?: string; data: ThemeEditorData };
  updateThemeProp: (key: string, value: unknown) => void;
}

/** One control's config from themeControlConfig: `type`, `label`, `options`, `min`/`max`/`step`… */
export type ControlConfig = Record<string, any>;

/** A folder of controls, keyed by theme field. `_description` is a note for whoever edits the config. */
export type ControlGroup = Record<string, ControlConfig | string | undefined>;

export interface SelectOption {
  value: string;
  label: string;
}
