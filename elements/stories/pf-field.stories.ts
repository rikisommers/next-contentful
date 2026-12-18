import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-tooltip';

/** CSS only: classes on native elements (`elements/components/pf-field.css`, loaded by the preview). */
const meta: Meta = { title: 'Form Controls/Field' };
export default meta;
type Story = StoryObj;

export const Controls: Story = {
  render: () => html`<div style="display:grid;gap:.75rem;max-width:24rem">
  <label class="pf-field"><span>Name</span><input class="pf-field__control" type="text" value="Ana"></label>
  <label class="pf-field"><span>Count</span><input class="pf-field__control" type="number" value="3"></label>
  <label class="pf-field"><span>Date</span><input class="pf-field__control" type="date"></label>
  <label class="pf-field"><span>Size</span><select class="pf-field__control"><option>Small</option><option>Large</option></select></label>
  <label class="pf-field"><span>Agree</span><input class="pf-field__control" type="checkbox" checked></label>
  <label class="pf-field pf-field--color"><span>Colour</span><input class="pf-field__control" type="color" value="#3b82f6"><span class="pf-field__value">#3b82f6</span></label>
  <label class="pf-field pf-field--stack"><span>Notes</span><textarea class="pf-field__control">Grows with its text.</textarea></label>
  <label class="pf-field"><span>Disabled</span><input class="pf-field__control" type="text" disabled value="Locked"></label>
  <label class="pf-field"><span>Required</span><input class="pf-field__control" type="email" required value="not an email"></label>
</div>`,
};

export const SwitchOptionsAndLabels: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:24rem">
  <label class="pf-field"><span>Sounds</span><input class="pf-switch" type="checkbox" role="switch" checked></label>
  <label class="pf-field"><span>Disabled switch</span><input class="pf-switch" type="checkbox" role="switch" disabled></label>
  <fieldset class="pf-fieldset"><legend class="pf-fieldset__legend">Size</legend>
    <label class="pf-fieldset__option"><input type="radio" name="size" value="s" checked> Small</label>
    <label class="pf-fieldset__option"><input type="radio" name="size" value="l"> Large</label></fieldset>
  <fieldset class="pf-fieldset pf-fieldset--row"><legend class="pf-fieldset__legend">Toppings</legend>
    <label class="pf-fieldset__option"><input type="checkbox"> Cheese</label>
    <label class="pf-fieldset__option"><input type="checkbox"> Olives</label></fieldset>
  <div><label class="pf-label pf-label--required" for="story-email"><span class="pf-label__text">Email</span><span class="pf-label__hint">For replies only</span></label>
    <input id="story-email" class="pf-field__control" type="email" required></div>
</div>`,
};
export const InfoAndError: Story = {
  render: () => html`<div style="display:grid;gap:.25rem;max-width:20rem">
    <div class="pf-label-row"><label class="pf-label pf-label--required" for="ssid"><span class="pf-label__text">Network name</span></label>
      <span class="pf-label__info"><pf-tooltip><button slot="trigger" type="button" aria-label="About network names">ⓘ</button><span>Up to 32 characters; shown to everyone nearby.</span></pf-tooltip></span></div>
    <input id="ssid" class="pf-field__control" required aria-invalid="true" aria-describedby="ssid-error" value="" />
    <p class="pf-field__error" id="ssid-error">Enter a network name.</p>
  </div>`,
};
export const ReadOnlyRowsAndOptionHints: Story = {
  render: () => html`<div style="display:grid;gap:1.25rem;max-width:36rem">
    <label class="pf-field"><span>Serial</span><input class="pf-field__control" readonly value="AP-2041-77" /></label>
    <label class="pf-field pf-field--stack"><span>Notes (1 to 4 rows)</span><textarea class="pf-field__control" style="--pf-textarea-min-rows:1;--pf-textarea-max-rows:4"></textarea></label>
    <fieldset class="pf-fieldset pf-fieldset--grid" aria-describedby="bands-hint">
      <legend class="pf-fieldset__legend">Bands</legend>
      <p class="pf-fieldset__hint" id="bands-hint">Pick every band the access point broadcasts on.</p>
      ${['2.4 GHz', '5 GHz', '6 GHz', '60 GHz'].map((band, i) => html`<label class="pf-fieldset__option"><input type="checkbox" ?checked=${i < 2} aria-describedby=${`band-${i}`} />
        <span class="pf-fieldset__option-text">${band}<span class="pf-fieldset__hint" id=${`band-${i}`}>${['Longest range', 'Most devices', 'Least crowded', 'Short range, very fast'][i]}</span></span></label>`)}
    </fieldset>
  </div>`,
};
