import type { StorybookConfig } from '@storybook/web-components-vite';

/**
 * Storybook for the component library (`src`): one `<tag>.stories.ts` per
 * component in `stories`. `yarn storybook` to browse, `yarn build-storybook` to build.
 */
const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.ts'],
  framework: { name: '@storybook/web-components-vite', options: {} },
  core: { disableTelemetry: true },
};

export default config;
