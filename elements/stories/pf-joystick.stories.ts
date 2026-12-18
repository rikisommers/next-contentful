import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-joystick';

interface JoystickArgs { label: string; x: number; y: number; hideValue: boolean; disabled: boolean }

const meta: Meta<JoystickArgs> = {
  title: 'Form Controls/Joystick',
  component: 'pf-joystick',
  args: { label: 'Gradient position', x: 50, y: 50, hideValue: false, disabled: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-joystick label=${a.label} x=${a.x} y=${a.y} ?hide-value=${a.hideValue} ?disabled=${a.disabled}></pf-joystick>`,
};
export default meta;
type Story = StoryObj<JoystickArgs>;

export const Default: Story = {};
export const Corner: Story = { args: { x: 10, y: 90 } };
export const Disabled: Story = { args: { disabled: true } };
