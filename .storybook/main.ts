import type { StorybookConfig } from '@storybook/web-components-vite';

/**
 * Storybook for the component library (`elements/components`): one `<tag>.stories.ts` per
 * component in `elements/stories`. `yarn storybook` to browse, `yarn build-storybook` to build.
 */
const config: StorybookConfig = {
  stories: ['../elements/stories/**/*.stories.ts'],
  framework: { name: '@storybook/web-components-vite', options: {} },
  core: { disableTelemetry: true },
};

export default config;
