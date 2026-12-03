/**
 * Theme system barrel export
 *
 * All theme logic has been modularized into:
 *   - utils/themes/colors/              -- Color palette definitions
 *   - utils/themes/config/options.ts   -- Theme option enums
 *   - utils/themes/config/defaults.ts  -- Default theme content values
 *   - utils/themes/config/tokens.ts    -- Design tokens
 *   - utils/themes/registry.ts         -- Theme definitions and utilities
 *
 * This file re-exports everything for backward compatibility.
 * New code should import directly from utils/themes/.
 *
 * @module utils/theme
 */

export { soundThemes, colorThemes } from './themes/colors';
export * from './themes/config/options';
export * from './themes/config/defaults';
export * from './themes/config/tokens';
export * from './themes/registry';
