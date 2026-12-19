# Component Checklist

The `pf-*` library is a port of atui (`atui-components`, Stencil) to Lit. The baseline is atui's
checklist (`atui-components/documentation/development-guidelines/checklist.md`). This copy adapts it
to Lit and to this repo's conventions. It adds one rule that comes first: **a port offers no less
than the atui component it replaces.**

A component is production ready only when every row below applies or is marked n/a with a reason.
Fill in a copy of the tables in the PR description (Status: ✅ / ❌ / n/a + reason).

## Parity with atui (port rule)

| Criteria | Description | Status |
|----------|-------------|--------|
| Counterpart named | The PR names the at-* component(s) it ports (e.g. `pf-select` ← `at-select` + `at-multi-select` + `at-select-option` + `at-select-group`). The table below records the mapping |  |
| Props at parity | Every property in the at-* `readme.md` "Properties" table has a pf equivalent (attribute or property). Renames follow the naming rules below (`allow_custom` → `allow-custom` / `allowCustom`). Anything dropped is listed in the PR with a reason and owner approval |  |
| Events at parity | Every at-* event has a pf event with the same detail (`atuiChange` → `pf-change`, `atuiSearchChange` → `pf-search-change`) |  |
| Slots at parity | Every at-* slot exists with the same purpose (e.g. `input-actions`) |  |
| Methods at parity | Every public `@Method()` has a public method on the Lit class |  |
| Child components at parity | Every at-* child component (`at-select-option`, `at-select-group`, `at-tab`, …) has a pf equivalent or a documented native replacement (`<option>`, `<optgroup>`) that covers the same features |  |
| Form field features at parity | Form controls support what `at-form-label` gives atui: `label`, `hint-text`, `info-text` (tooltip), `error-text`, `invalid`, `required` marker, `readonly`, `disabled`, and an accessible name when the label is hidden (`aria-label`) |  |
| Behaviour at parity | The atui stories and E2E specs have been walked through against the pf element: every state in `<tag>.stories.ts` can be reproduced on `/elements`, and every atui E2E case has a matching pf test |  |
| Extras documented | Features pf adds beyond atui (form association, SSR content, router links) are listed in `README.md`, so the gap list stays readable |  |

## General

| Criteria | Description | Status |
|----------|-------------|--------|
| Does not duplicate | Avoid creating components for very unique use cases; a theme's variant choice belongs in the app, not the library |  |
| Required inputs are marked | Required properties are documented and the element warns (dev only) or renders a safe fallback when one is missing |  |
| Types | Type definitions are defined and exported from `src/index.ts`. Exported types and interfaces use the `Pf` prefix to scope them to the library |  |
| JSDoc | Every property, public method, event, slot, CSS part and CSS variable is documented with JSDoc on the class (`@summary`, `@fires`, `@slot`, `@csspart`, `@cssprop`) |  |
| Imports | Imports only `lit`, `@lit/reactive-element` and the library's own files (ESLint `no-restricted-imports`) |  |
| Size budget | `yarn size:elements` passes (8 KB light DOM, 23 KB self-contained) |  |

## Naming Conventions

| Criteria | Description | Status |
|----------|-------------|--------|
| Components | Tag uses the `pf-` prefix; class uses the `Pf` prefix (`PfSelect`) |  |
| Attribute naming | Attributes are kebab-case (`allow-custom`), properties camelCase (`allowCustom`). Text/numeric, boolean and method inputs follow conventions (booleans are absent = false, never `="false"`) |  |
| Attribute naming | Does not use names that clash with global HTML attributes (`title`, `hidden`, `name` only where form semantics intend it) |  |
| Events | Events use the `pf-` prefix and kebab-case (`pf-change`, `pf-sidebar-change`) |  |
| Types | Prefix with `Pf` |  |
| Enums / unions | Prefix with `Pf` (string unions preferred over TS enums) |  |
| Interfaces | Prefix with `PfI` to avoid clashing with component class names |  |

## Docs

| Criteria | Description | Status |
|----------|-------------|--------|
| Includes descriptive content | JSDoc covers description, dependencies, events, slots, CSS parts and CSS variables |  |
| Contract | `README.md` has a section for the component: markup, attributes, properties, events, slots, parts, CSS variables, keyboard, and its atui counterpart |  |
| Preview | `/elements` (`pages/elements.tsx`) has a section with one example per meaningful variant and state, matching the atui stories |  |
| JSX types | The tag, its attributes and its events are typed in `types/pf-elements.d.ts` |  |

## Events

| Criteria | Description | Status |
|----------|-------------|--------|
| Standard events | Events are `CustomEvent`s with `bubbles: true, composed: true` and a typed, exported `detail` (`PfIChangeDetail<T>`). User actions that can be stopped are `cancelable` |  |
| Only user actions emit | Setting a property from script does not emit a change event |  |

## Content

| Criteria | Description | Status |
|----------|-------------|--------|
| Content slots | Slots are provided for primary inputs and content areas |  |
| Content slot naming | Named slots use the parent prefix where ambiguous (e.g. `sidebar-header`) and match the atui slot name when porting |  |
| Child components | Composable child components (or native children) for flexibility |  |
| Template logic | Long templates are split into `render{Section}()` methods |  |
| Server HTML | Content the page provides stays in the light DOM so it is in the server HTML (crawlers, no layout shift) |  |
| Translations | Built-in text (labels, button text, status words, validation messages, announcements) comes from the catalogue through `LocaleController`, never a hard-coded string: each string is a key in `messages/<group>.ts` and in `messages-ja.ts` (`{name}` placeholders, `One`/`Other` pairs for plurals). Dates and numbers use `this.#i18n.lang`. A label attribute the page sets still wins. `tests/unit/i18n.test.ts` checks the keys and placeholders match |  |

## Prop Data

| Criteria | Description | Status |
|----------|-------------|--------|
| Data does not require external types unless required | Use slots or native children to display child content |  |
| Lists & arrays | List items can be added via an array property **and** manually via the content slot, together (array items first), as in atui |  |
| Bound props apply after load | Properties set before upgrade are applied (`_upgradeProperty` / `PfComponent`), and properties set later re-render. Covered by a late-binding test |  |
| Light DOM changes | Children added or removed after first render are picked up (`slotchange` / `MutationObserver`) |  |

## Accessibility

| Criteria | Description | Status |
|----------|-------------|--------|
| Focus states | Visible `:focus-visible` indication on every selectable element |  |
| Disabled state is marked | Uses the theme, prevents interaction and updates the cursor |  |
| Role attribute | Elements are marked by role; decoration is hidden |  |
| Aria attributes | Appropriate labelling (`aria-label`, `aria-labelledby`, `aria-describedby` for hint and error text, `aria-invalid`, `aria-expanded`, `aria-activedescendant`) |  |
| Accessible via tabindex | Reachable by keyboard in a logical order |  |
| Selectable via enter and space | Selectable elements respond to Enter and Space; composite widgets follow the APG keyboard pattern |  |
| Screen reader | Decorative content hidden; state changes announced where needed |  |
| Axe | No axe violations on the `/elements` section (Playwright) |  |
| Reduced motion | Animations respect `prefers-reduced-motion` |  |

## Testing

| Criteria | Description | Status |
|----------|-------------|--------|
| Testing hooks | `data-name` attributes on primary input containers (same names as atui, so tests port) |  |
| Unit tests | `tests/unit/<tag>.test.tsx` covers properties, events, keyboard and form behaviour |  |
| E2E tests | `tests/e2e` covers the component on `/elements` in a real browser, including axe |  |
| Cross browser | Works in Chrome, Firefox and Safari (last 2 versions); Playwright runs all three |  |

## Theme

| Criteria | Description | Status |
|----------|-------------|--------|
| CSS | All styling is CSS (`static styles` or the component's `.css` file) |  |
| Host | The host can be styled via `:host` (display set, `[hidden]` respected) |  |
| CSS variables | Internals can be styled through `--pf-<component>-*` variables, documented in the README |  |
| Theme variables | Variables work for light and dark themes (`--text-color`, `--body-background-color`, …) |  |
| Ids | Ids style unique internal elements |  |
| Classes | Class lists apply theme-related styles |  |
| data-state | Local state is exposed as data attributes or reflected attributes (`[open]`, `data-state`) |  |
| CSS parts (shadow DOM only) | Shadow DOM children that consumers may style have a `part` |  |

## Forms

| Criteria | Description | Status |
|----------|-------------|--------|
| Form associated | `static formAssociated = true`; value via `ElementInternals.setFormValue`; `formResetCallback`, `formStateRestoreCallback` and `formDisabledCallback` implemented |  |
| Validation | `required` and custom validity reported via `internals.setValidity`, shown with `invalid` / `error-text` |  |
| Disabled state | User interaction is prevented and a visual affordance provided |  |
| Readonly | Value is visible and focusable but cannot change |  |

## Exported Types, Interfaces & Enums

| Criteria | Description | Status |
|----------|-------------|--------|
| Exports | All public types, unions and interfaces are prefixed (see naming) and exported from `src/index.ts` |  |

---

## Port status

One row per atui component. "Parity" is ❌ until the Parity section above has been checked line by
line against the at-* `readme.md`, stories and E2E specs.

Every PR named below is merged into `main` (as of 18 December 2026). Every component is now a tag: the class versions (#130, #131, #134, #136) were replaced
by elements in #148–#155 and their stylesheets deleted, so a `.css` file in `src/`
only shapes its tag before the script loads.

| atui | pf | Kind | Parity | Known gaps |
|------|----|------|--------|------------|
| at-accordion | pf-accordion (+ item) | element | ✅ (PR #149) | items, default_open, exclusive; show/hide/toggle, toggleById/openAll/closeAll/toggleAll; `pf-toggle`; the CSS-only accordion was deleted in PR #154. |
| at-avatar | pf-avatar | element | ✅ (PR #151) | src, alt, initials, size, variant; default slot; adds shape and load-failure fallback; named only with alt. Group: pf-avatar-group with `max` (PR #154); the classes were deleted. |
| at-badge | pf-badge | element | ✅ (PR #151) | label, type, size, impact (low default), rounded; icon + default slots. The class versions were deleted (PR #154); `pf-badge.css` only shapes the tag before its script loads. |
| at-breadcrumb, at-breadcrumb-item | pf-breadcrumb, pf-breadcrumb-item | element | ✅ (PR #148; was CSS in #134) | `values`, `get_prefix` → `getPrefix`, `prefix_delimiter` → `prefix-delimiter`; item `label` (casing kept), `is_active` → `current`; items without href are link-like (Enter follows); `atuiClick` (index) → cancelable `pf-select` `{ index, label, href }`; chevron separators hidden from AT |
| at-button | pf-button | element | ✅ (PR #125) | `type` (primary/secondary/destructive × solid/Outline/Text) → `variant` + `appearance`; `in_progress` → `in-progress`; `spinner_delay_ms` → `spinner-delay`; `submit` → `type="submit"`; `label` → content or `label`; `atuiClick` → `click` |
| at-button-group | pf-button-group | element | ✅ (PR #126) | `options` (`is_active` → `selected`/`value`) or `<option>`s; `icon` → `icon-<value>` slots; `multiple`/`values`; label, info, hint, error text; `atuiChange`/`atuiValuesChange`/`atuiIndexChange` → one `pf-change` `{ value, values, index }`; `at-button-group-option` → `<option>` |
| at-button-switch | pf-button-switch | element | ✅ (PR #126) | `value` → `checked`; Off/On text (translated) → `off-label`/`on-label`; label, info, hint; `label` slot → `label`; `atuiChange` → `pf-change` `{ checked }` |
| at-card | pf-card | element | ✅ (PR #150) | card_title, subtitle, content, title_size, overflow_content, sticky header/footer (pinned by default; `header-scrolls`/`footer-scrolls`), padding → `flush`, shadow none/sm/lg; all slots; adds `href`, `media`, outline. The class versions were deleted (PR #154). |
| at-chart-bar-line, at-chart-donut, at-chart-sparkline | pf-chart | element | ✅ (PR #127) | `thresholds`, `height`, `color_palette` → `palette` (the chart token palettes from `chart-palette.ts`: categorical, sequential, events, alert, status; #127's own palettes were folded into them when merging), `status` colours every series, sparkline `status`/`mode`, `time_range` → `x-min`/`x-max` + `label-format`, `point_styles` → `points` + CSS vars, donut `center_value`/`center_text`/`cutout`/`segment_gap`/`legend_position`; Chart.js `options`/`tooltip_options`/`legend_options`/`plugins`/`refresh_theme` dropped pending owner approval |
| at-chart-breakdown, at-chart-gauge, at-chart-trend | pf-chart (donut), pf-gauge, pf-trend | element | ✅ (PR #128) | breakdown → `pf-chart type="donut" legend="right" center-value center-text` (#127); gauge `value`/`min`/`max`/`thresholds`/`status`/`center_value`/`unit`/`center_text`/`cutout`/`height`/`tooltip_label` → `label`; trend `data`/`value`/`unit`/`delta`/`delta_direction`/`mode`/`status`/`height`; Chart.js options and palettes passthrough dropped pending owner approval |
| at-checkbox, at-checkbox-group, at-radio, at-radio-group | pf-checkbox, pf-checkbox-group, pf-radio, pf-radio-group | element | ✅ (PR #147; was CSS in #136) | `label`/`hint_text`/`value`/`checked`/`disabled`/`indeterminate` on the box; `readonly` on radios (now possible); groups: `label`, `info_text` → pf-tooltip, `hint_text`, `error_text` + `invalid`, `required`, `disabled` (passed down without overwriting an option's own), `readonly` (radio), `layout` column/row/grid, `options` (incl. `checked` add/remove), `value` (string[] / string); slotted options or `options`; arrow keys with wrap, skipping disabled; `label` slot; `atuiChange` → `pf-change` (group's own; the options' stop at the group); `data-name` hooks |
| at-chip-list | pf-chip-list (+ pf-chip, pf-removable-chip) | element | ✅ (PR #135) | `chips` (or `<option>`s), `disabled`, `readonly`, `show_clear_all` → `no-clear-all`, `size`, `show_overflow_counter` → `overflow`; atRemoveChip → cancelable `pf-remove {values}`; default slot after the chips |
| at-control-group | pf-control-group | element | ✅ (PR #151) | direction; corner variables (`group-corners.ts`) read by button, inputs, select, search, time range, menu trigger; natives styled; adds `label`, `data-grow`, `data-addon` |
| at-dashboard | pf-dashboard | element | ✅ (PR #132) | `widget_items` → `items` or slotted `data-x/y/w/h`; `drag_handle`, `read_only` → `readonly`, `is_animated` → `no-animation`, `has_fixed_columns` → `fixed-columns`; changedItem → `pf-item-change`; atLayoutChange/atuiLayoutChange/resizeDragEvent → `pf-layout-change {items, item}`; removedItem → `pf-remove`; editItem → `pf-edit`; grid library → own maths (`dashboard-layout.ts`); adds keyboard. Pending approval: no editing below 768px; no chart resize hook |
| at-dialog | pf-dialog | element | ✅ (PR #116) | `close_esc`/`close_backdrop` → `no-escape-close`/`no-backdrop-close` (backdrop still closes by default); modeless `close_backdrop` → `light-dismiss`; `atuiDialogClose` reason → `pf-toggle` `detail.reason`; methods → `show`/`close`/`toggle`/`open`; sidebar-inset containment → `contained` |
| at-form-label | the form elements' own label (`input-base.ts`, `choice-group-base.ts`) | element | ✅ (PRs #146, #147; was CSS in #134) | `label` (+ `label` slot, `hide-label`), required marker, `hint_text` → `hint-text`, `info_text` → `info-text` (pf-tooltip), `error_text` → `error-text`, `for` → built in. `pf-field.css` and the `pf-label` classes were deleted (PR #154) |
| at-header | pf-header | element | ✅ (PR #150) | size h1–h6, header_title, subtitle, border, padding → `flush`; all six slots; adds `eyebrow`, `level` |
| at-health-dot | pf-health-dot | element | ✅ (PR #129) | `status` (`warn` kept as an alias of `warning`), `size`; adds `label`; `display="bar"` and `disabled` from the cell versions (PR #159) |
| at-icon | pf-icon | element | ✅ (PR #131) | `name`, `size` (px, CSS length, xs/sm/md/lg presets); the window-global registry → `icons.ts` (`registerIcon(s)`, late registration announced); the built-in set → `BASE_ICONS` (own drawings); adds `label` |
| at-input, at-input-date, at-input-numeric, at-input-time, at-textarea | pf-input (`type` text/email/password/url/tel), pf-input-number, pf-input-date, pf-input-time, pf-textarea | element | ✅ (PR #146; was CSS in #136) | one base (`input-base.ts`): label/hide-label, required marker, `label` slot, `info_text` → pf-tooltip, `hint_text`, `error_text` + `invalid`, `readonly`, `disabled`, `input-actions` slot, `data-name` hooks, form-associated; `aria_label` → `label` + `hide-label`; `clearable` (pf-input); numeric: `min`/`max`/`step`, `decimal_places` (raised by step), `show_buttons` → buttons by default, `hide-buttons`; date: `min_date`/`max_date` → `min`/`max` + `minDate`/`maxDate`, range error on blur, null on clear (`date`); time: `min`/`max`/`step` (seconds), range error on blur; textarea: `min_rows`/`max_rows`, `autocomplete`; `atuiChange` → `pf-change` (on input and change, user edits only) Colour: pf-input-color with a contrast badge (PR #154); pf-field.css deleted. |
| at-input-range | pf-slider | element | ✅ (PR #119) | `show_input` → `number-input`; `label_position` → `input-position`; `show_minmax`/`show_ticks` → `show-minmax`/`ticks` (opt-in; reference shows them by default); `show_value=false` → `hide-value`; `aria_label` → `label` + `hide-label`; `atuiChange` → `pf-change` (user changes only) |
| at-layout | pf-layout | element | ✅ (PR #155) | `template` master-detail / tabset / content-container; slots master, detail, tabset-navigation, tabset-content, default (same names); `overflow=false` → `clip`; stacks in a narrow container (container query). CSS version (PR #131) superseded |
| at-list-item | pf-list-item | element | ✅ (PR #155) | item_prefix/item_title/subtitle/content → `item-prefix`/`item-title`/`subtitle`/`content`; size xs–lg; `selectable` (focusable, role=button outside a list, Enter/Space click); role=listitem in a list; truncated-title tooltip on hover; slots icon, title, default. CSS version (PR #130) superseded |
| at-list-selector (+ item) | pf-nav-list | element | ✅ (PR #120) | Was mapped to pf-list-selector (a dual list box), which is a different control. `options` (`id`, `title`) → `options` (`value`, `label`) or `<option>`s; `selected_item_id` → `value`; `has_border` → `bordered`; `icon` → `icon-<value>` slot; `hasInfoButton`/`atuiInfoButtonClick` → `info`/`pf-info`; `atuiChange` → `pf-change`; `role=menu` → buttons with `aria-current` |
| at-loading | pf-loading | element | ✅ (PR #149) | variant spinner/dots/typing/wave; type; size; label; `role=status`; skeletons are the `pf-skeleton` element (PR #153) |
| at-menu | pf-menu | element | ✅ (PR #108) | |
| at-message | pf-message | element | ✅ (PR #118) | `message_title` → `heading` (or slot); `content` → `content` (or default slot); `icon` name → `icon` slot; adds `dismissible` |
| at-multi-select | pf-select `multiple` | element | ✅ (PR #109) | |
| at-placeholder | pf-empty-state | element | ✅ (PR #155) | size xs–lg; placeholder_title → `heading` (+ `level`); content; show_loading_spinner → `loading` (status + aria-busy); type none/chart-no-data/no-data/no-results/no-access with original pictures; slots icon, default. CSS version (PR #130) superseded |
| at-progress-bar | pf-progress-bar | element | ✅ (PR #148; was CSS in #134) | `percentage` → `value` (clamped); `mode=indeterminate` → `indeterminate`; `type`, `status` (alert palette, wins over type), `size`, `aria_label` → `label`, `steps`, `current_step` → `current-step`; `label-before` (names the bar) and `label-after` slots; `data-name` progress-bar, -track, -step |
| at-prompt-container | pf-prompt-container | element | ✅ (PR #152) | `messages`, `placeholder`, `chatbot_title` → `assistant-name`, `error_text`, `loading`, `disabled`, `show_new_thread_button` → `no-new-thread` (+ `new-thread-label`), `max_message_length`, `enable_vote`/`enable_copy` (default on) → `no-vote`/`no-copy`, `enable_edit` → `editable`, `response_animation` → `animation`; adds `message-<id>` slots for rich answers; atSubmit/atStop/atNewThread → `pf-submit`/`pf-stop`/`pf-new-thread`; atMessageCopy/Retry/Edit/Vote → the messages' `pf-copy`/`pf-retry`/`pf-edit`/`pf-vote` (bubbling, with `messageId`); methods addMessage, appendToLastMessage, newThread, setSendEnabled, focusInput; slots prompt-container-header/footer → `header`/`footer` (+ `empty`). Change: sending is held until the answer starts or `loading` ends (not only until setSendEnabled), and a held send keeps its text |
| at-prompt-input | pf-prompt-input | element | ✅ (PR #152) | `label`, `hint_text`, `info_text`, `error_text`, `placeholder`, `aria_label` → `accessible-label`, `max_height`, `max_length`, `in_progress`, `value`, `disabled`; atChange/atSubmit/atStop → `pf-change`/`pf-submit` (cancelable)/`pf-stop`; atFocus → native `focus` (delegatesFocus); slots `label`, actions-left/right → `actions-start`/`actions-end`, `footer` |
| at-prompt-message | pf-prompt-message | element | ✅ (PR #152) | `role` → `sender` (ARIA clash); `content`, `name`, `loading`, `error`, `error_message`, `score`, `enable_vote`/`enable_copy`/`enable_edit` → `votable`/`copyable`/`editable`, `message_id`, `response_animation` → `animation`; atCopy/atVote/atRetry/atEdit → `pf-copy`/`pf-vote`/`pf-retry`/`pf-edit` with `messageId`; marked + DOMPurify → own `markdown.ts` (templates, no HTML); at-tooltip on actions → built-in labels (Esc hides); at-loading typing → own dots; default slot |
| at-prompt-thread | pf-prompt-thread | element | ✅ (PR #152) | `messages`, `loading`, `auto_scroll` → `no-auto-scroll`, `chatbot_title` → `assistant-name`, `enable_*` → `no-vote`/`no-copy`/`editable`, `response_animation`, `conversation_id`; history vs new-message animation kept; votes kept in `messages`; atThreadMessage* → the messages' bubbling events; scrollToBottom, scrollLastMessageToTop; slots thread-empty-state → `empty`, thread-messages → default |
| at-relative-time | pf-relative-time | element | ✅ (PR #124) | `timestamp` (Date, string, number) → `datetime` (ISO, epoch ms, Date); `update_interval` → `update-interval` |
| at-reload-button | pf-reload-button | element | ✅ (PR #124) | `has_updates` → `has-updates`; `updates_severity` → `updates-severity`; the tooltip → a `pf-tooltip` on icon-only buttons; `atuiReload` → `pf-reload` (with `waitUntil`) |
| at-resizable | pf-resizable | element | ✅ (no change) | group `direction`, `storage_key` → `storage-key`; panel `default_size`, `min_size`, `max_size`, `collapsible`, `collapsed_size` → kebab-case; `collapse()`, `expand()`, `getIsCollapsed()` → `collapsed`; handle `has_grip` → `grip`; Home/End, Enter, double-click reset, rejoin by `id`; events → `pf-resize`, `pf-collapse` |
| at-search | pf-search | element | ✅ (PR #124) | `hint_text`/`info_text` → `hint-text`/`info-text`; `model` → `value`; `atuiChange` → `pf-search` (debounced) |
| at-select | pf-select | element | ✅ (PR #109) | `aria_label` is covered by `label` + `hide-label`; `autoclose` (default on) is `keep-open` (inverted: booleans default off) |
| at-side-panel | pf-side-panel | element | ✅ (PR #116) | `origin` → `side`; `position="absolute"` → `contained`; `has_scrollbar=false` → `no-scroll`; `padding=false` → `flush`; `has_close_button=false` → `hide-close`; `trigger_id`/`data-sidepanel` → `data-dialog`; adds `resizable`, `width`, `min-width`, `max-width`, `pf-resize` |
| at-sidebar (+ provider, inset, menu, menuitem, submenu, trigger) | pf-sidebar, pf-sidebar-menu, -item, -submenu, -trigger | element | ✅ (PR #117) | provider + inset → nesting in `page-content` (outer panel inert under a nested modal); `width` → `size` (+ `auto`); `default_open` → `open`; `trigger_id` → `id` + `data-sidebar`; `toggleSidebar`/`getIsOpen` → `toggle()`/`open`; `atuiSidebarChange`/`atuiSidebarResize` → `pf-toggle`/`pf-resize`; menuitem `sidebar-menu-item-actions` → `actions` slot, `atuiClick` → native `click`, `is_trigger` n/a (submenu is `details`); submenu `submenu-hover-content` → the same items fly out, on hover too |
| at-signal-strength | pf-signal-strength | element | ✅ (PR #129) | `rssi`, `thresholds`, `variant`, `size`, `show_value` → `show-value`, default slot |
| at-src-dest | pf-src-dest | element | ✅ (PR #155) | src/dest title, text, subtitle → `src-*`/`dest-*`; `align`; adds `one-way`, `arrows-label` (arrows are a named image). CSS version (PR #130) superseded |
| at-status-bar | pf-status-bar | element | ✅ (PR #129) | `segments` (`backgroundColor` → `color`) or `<data>`s; `size`; `show_tooltip` → `no-tooltip`; `tooltip_mode`; `show_internal_value` → `show-values`; `segment_gap` |
| at-stepper (+ item) | pf-stepper, pf-step | element | ✅ (PR #121) | `steps` → `items` (`steps` is the elements getter); `current` index/`getCurrentStep` → `value`; `getIsComplete` → `isComplete`; item `state` success/skipped/error → `success`/`skipped`/`invalid`; `show_navigation` → `controls`; `next_disabled` → `next-disabled`; `prev_label`/`submit_label` → `back-label`/`finish-label`; `atuiStepChange`/`atuiPrev`/`atuiNext` → `pf-change` with `via`; `atuiSubmit` → `pf-finish`; `stepper_label` → `label`; added `readonly` (PR #153) |
| at-tabs | pf-tabs | element | ✅ (PR #115) | `active_tab` + `getActiveTab`/`setActiveTab` → `value`; `tabs` (`{ id, title }`) → `tabs` (`{ value, label }`); trigger slot → `tab-<value>` slots; `has_activated`/`atuiActivate` → `activated`/`pf-activate`; indicator → `variant="line"`. Kept: one Tab stop (roving), and `pf-change` only for user selection |
| at-time-range | pf-time-range-picker | element | ✅ (PR #133) | `selected_time_range` → `value` (preset, `all`, interval, `/now`); `presets` → `<option>`s; `range_limit`/`enable_range_limit` → `range-limit` (unset = unlimited, the reference defaulted to 7 days); `min_seconds`; `enable_relative_time=false` → `variant="buttons"`; `show_all_time`; `custom_error_message` → `error-message`; time-with-unit → typed relative range; custom range `can_set_time=false` → `date-only`, `lock_end_date_to_now` → End is now; resetForm → fields reset on open; atuiTimeChange → `pf-change` |
| at-toaster | pf-toaster + ToasterService | element | ✅ (no change) | Options (`title`, `position`, `timeout`, `dismissible`, `closeButton`, `showProgress`, `pauseOnHover`, `action`), the handle's `dismiss()`, `addToast`/`removeToast` and the six positions all match; adds `configure()`, `success()`… and `pf-dismiss` |
| at-toggle-switch | pf-toggle-switch | element | ✅ (PR #147) | `value` → `checked`; `label`, `hint_text`, `label_position` → `label-position`, `show_label=false` → `hide-label`, `disabled`; native checkbox with `role="switch"`; form-associated; `atuiChange` → `pf-change` `{ checked }` |
| at-tooltip | pf-tooltip | element | ✅ (PR #122) | `trigger_id` → `id` + `data-tooltip`; `popover_mode="manual"` → `persist-on-click` (Esc still closes); `width` → `--pf-tooltip-max-width`; `offset` → `offset`; `openTooltip`/`closeTooltip` → `show()`/`hide()`; `tooltip-trigger` slot → `trigger` |
| at-tree | pf-tree | element | ✅ (PR #123) | `item_list` (`id`, `displayName`, `children`, `selected` = open) → `items` (`value`, `label`, `children`, `expanded`) or nested `<ul>`s; `tooltip` → `tooltip`/`title`; `size` → `size`; default slot before the tree → `header` slot; `atuiClick` → `pf-change`/`pf-expand` |
| table-components (ag-grid) | pf-table | element | ✅ (PRs #137–#141) | Done: sorting, filter field, selection (single/multiple, select all), pages, page sizes, column manager (show/hide/reorder), CSV export (PDF as a cancelable event), reload via pf-reload-button in `actions`, `manual` for server data, empty state. Cell renderers → the page's own markup in cells (badges, health dots, signal bars, chip lists, progress, menus, relative time); for script-set rows a column's `render(value, row)` (PR #156) returns text, a node or a Lit template (the cellRenderer equivalent). `columnDefs`/`rowData` → one data object: `data` (`{ items, total? }`), `row-id-field`, and per column `cell` (an element tag drawing each cell) with `cellValue`, `cellProps`, `cellFields` (PR #162). Remaining cell types as tags: title-subtitle(-date) → pf-title-subtitle, badge-count → pf-badge-count, text/text-icon/text-image (tooltip when cut) → pf-truncate (PR #158); text-status → pf-badge; health-dot-cell bar display and color-status → pf-health-dot `display="bar"` + `disabled` (PR #159); edit-text → pf-inline-edit; multi-btn → pf-button group; toggle → pf-toggle-switch. Every cell renderer as plain data, no functions (#166): text → `cellText` (textTransform), `cellHref` (isLink), `cellAction` (click), lists joined, a muted dash when empty; text-icon and text-image → pf-truncate (`text`) with `cellChildren` (pf-icon or img in `start`/`end`); text-status and text-badge → pf-badge with `cellMap` (mapValueToStatus/Text; `plain` for checkShouldShowSimpleText); health-dot and color-status → pf-health-dot + `cellMap`; signal-strength → pf-signal-strength + `cellMap` (mapValueToRssi); chip-list → pf-chip-list `overflow` (the counter fits the column as it is resized); title-subtitle(-date) → pf-title-subtitle + `cellFields`; relative-datetime → pf-relative-time `show-date`; progress-bar → pf-progress-bar `used`/`total`, `thresholds`, `show-value`, `value-label`; badge-count → pf-badge-count; menu → pf-menu + `cellChildren` (pf-menu-items) and `pf-cell-action`; multi-btn → `cellChildren` buttons with `action`; checkbox (+ header checkbox) → pf-checkbox + `headerCheckbox`; radio → a pf-radio column (one row chosen); toggle → pf-toggle-switch; edit-text → pf-inline-edit, `readonly` per row (writePermission); setValue/onValueChange → written back to `rows` + cancelable `pf-cell-change`; generateTooltip → `cellTooltip`; static `cellValue` on each cell element. Filter form (at-filter-form) → pf-filter-form + `filters` (PR #138); filter chips → `describeFilter()` + pf-chip-list (#135). Column resizing and pinning (PR #139); selection bar, selectAllMatching / getSelection / clearSelection, row_selectable, row nouns (PR #140); inline editing → pf-inline-edit in a cell (PR #141). Pending approval: the heading checkbox now selects the page, not every filtered row |

pf components with no atui counterpart: pf-canvas (lays out the library's components as a chat answer or a report, sized to its container; #172, the live chat's step 1a), pf-grid-picker, pf-joystick, pf-popover, pf-ticker, pf-tile (site-specific); pf-chip and pf-chip-group, pf-description-list (+ item), pf-skeleton (PR #153), pf-input-color (PR #154), pf-list-selector (a dual list box), pf-section-nav, pf-token-editor, pf-truncate, pf-title-subtitle and pf-badge-count (PR #158; from the table's cell types).
