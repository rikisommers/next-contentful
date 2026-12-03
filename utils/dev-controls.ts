import { useMemo } from "react";

/**
 * Leva debug panel, development only.
 *
 * In development this is Leva's `useControls` (a live tweak panel). In production the
 * panel is never shown and Leva is not bundled: the hook just returns each control's
 * default value.
 *
 * `process.env.NODE_ENV` is inlined at build time, so the unused branch is removed.
 */
const leva = process.env.NODE_ENV === "development" ? require("leva") : null;

type Schema = Record<string, unknown>;

const defaultsOf = (schema: Schema): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(schema).map(([key, control]) => [
      key,
      control !== null && typeof control === "object" && "value" in control
        ? (control as { value: unknown }).value
        : control,
    ])
  );

export function useControls(schema: Schema, ...rest: unknown[]): Record<string, any> {
  if (leva) return leva.useControls(schema, ...rest);
  // The schema is an inline literal (new every render) and never changes per call site.
  // eslint-disable-next-line react-hooks/rules-of-hooks, react-hooks/exhaustive-deps -- branch is constant per build
  return useMemo(() => defaultsOf(schema), []);
}
