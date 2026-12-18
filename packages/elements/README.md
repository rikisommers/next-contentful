# Component library (`pf-elements`)

Components follow one principle: every component is a tag, and the element owns its markup and all its behaviour (`PfComponent`: shadow DOM, styles inside, the page's content in named slots), and pages only place the tags. Every element works this way; `pf-resizable` owns all its markup in light DOM (panel and handle elements, on `PfEnhancer`, the light-DOM base). The library depends only on `lit` (ESLint refuses any other import here, including the app's `lib/` and `elements/site/`): it is a workspace package of its own (`packages/elements`), which the site depends on.

This file is the contract: for each component, the markup it expects, its attributes, the events it fires and the CSS variables it reads. A host (the site's React components, a plain HTML page, an MCP view) only has to meet it.

## Install

```js
import 'pf-elements/pf-button'; // one element
import 'pf-elements';     // or all of them
```

```css
@import 'pf-elements/pf-button.css'; /* the tags' look before their scripts load */
@import 'pf-elements/pf-controls.css';
@import 'pf-elements/pf-overlays.css';
@import 'pf-elements/pf-ticker.css';
@import 'pf-elements/pf-tile.css';
@import 'pf-elements/pf-resizable.css';
@import 'pf-elements/pf-message.css';
@import 'pf-elements/pf-badge.css';
```

Load the CSS with the page (the site imports it in `pages/_app.tsx`). Load the elements when convenient: the site imports each one in an effect, so Lit stays out of the first-load bundle. Elements register with a `customElements.get` guard, so loading twice is safe. They are client-only: never import an element module from server code. Pure helpers that the server or the first-load bundle need live in Lit-free files (`env.ts`, `sound.ts`, `keys.ts`, `motion.ts`, `pf-slider-progress.ts`).

## What the host provides

**Theme variables.** Every colour, easing and duration comes from CSS custom properties on an ancestor (the site sets them on `:root` from the Contentful theme; `/tokens.css` serves the same set). Each has a neutral fallback, so the components read well without a theme.

| Variable | Used for |
|---|---|
| `--text-color`, `--text-color-inv`, `--text-accent` | Text, inverted text, highlights |
| `--text-on-accent` | Text on `--accent-pri` (the app derives a readable one; falls back to `--text-color-inv`) |
| `--accent-pri`, `--accent-sec` | Accent fills, focus rings |
| `--surface1`, `--surface2`, `--surface3` | Panels, tracks, borders |
| `--body-background-color` | The wipe's hover colour |
| `--button-{default,primary,secondary}-{bg,text}` | Button colours by type |
| `--ease-out-expo`, `--ease-out-cubic`, `--ease-in-out-cubic`, `--ease-in-back` | Easings (`motion.ts`) |
| `--duration-fast`, `--duration-base`, `--duration-slow` | Durations (`motion.ts`) |
| `--audio-enabled` (`"true"` to play), `--audio-volume` (0–1) | Whether and how loud sounds play |
| `--audio-primary-button`, `--audio-secondary-button` | Sound names for buttons and tabs |

`motion.ts` holds the easings and durations as values (`easing.outExpo`, `duration.slow`) and writes the matching variables (`motionCssVars()`), so a host can set them without the site's theme.

**Sound.** The library plays nothing by itself. Register a player and elements will call it with a sound name and a volume, but only while `--audio-enabled` is `"true"`:

```js
import { setSoundPlayer } from 'pf-elements/sound';
setSoundPlayer((name, volume) => { /* play the file for `name` */ });
```

The site registers `lib/audio` (its sound files and the audio feature flag) in `pages/_app.tsx`. `setSoundPlayer(null)` turns sound off.

**Language.** Every built-in text (labels, button text, status words, validation messages and screen-reader announcements) comes from a message catalogue, in the language of the element's closest `lang` attribute (looking out through shadow roots to the document). Dates and numbers are formatted in that language too. English is built in. Japanese ships as `messages-ja.ts`, which a page registers once (it isn't bundled into the elements):

```js
import { registerLocale } from 'pf-elements/i18n';
import { ja } from 'pf-elements/messages-ja';
registerLocale('ja', ja);
document.documentElement.lang = 'ja'; // or lang="ja" on any ancestor
```

Elements re-render when a `lang` attribute changes or a catalogue is registered. A catalogue is any subset of the English keys (`en` in `messages-en.ts`); a missing key falls back to the base language (`pt` for `pt-BR`), then English. Messages hold `{name}` placeholders, filled by `format()`, so each language puts them where it needs them; pairs ending in `One` and `Other` are singular and plural, picked by the language's plural rules (`plural()`). Attributes a page sets (`clear-label`, `search-label`, `remove-label` …) still win over the catalogue. In an element, `new LocaleController(this)` gives `t` (the messages), `lang` (for `Intl`) and `plural()`.

## Components

Booleans are HTML booleans: present means on, and they default to off. Events about the element itself don't bubble; events a parent may want do.

### `pf-button`

A button, self-contained. `mode` swaps the template in its shadow DOM: `button` (the default) is a native `<button>` for an action, `link` a native `<a href>` that goes somewhere. It plays the theme's click sound and fills its own look, including the hover wipe.

```html
<pf-button variant="secondary" onclick="save()"><svg slot="icon">…</svg>Download<svg slot="icon-after">…</svg></pf-button>
<pf-button mode="link" href="/contact" variant="primary" effect="wipe">Get in touch</pf-button>
<pf-button mode="link" navigation="router" href="/work">Work</pf-button> <!-- the page's router follows it -->
<pf-button label="Close"><svg slot="icon">…</svg></pf-button>
```

| | |
|---|---|
| Attributes | `mode` (`button`, `link`), `href`, `target`, `rel`, `navigation` (`browser`, the default: the browser follows the link, no framework needed; `router`: the page's router is asked first with `pf-navigate`), `variant` (`default`, `primary`, `secondary`, `destructive`, `transparent`), `appearance` (`solid`, the default; `outline`: a border in the variant's colour on a clear background; `text`: the colour only), `size` (`sm`, `md`, `lg`), `in-progress` (a spinner over the label, which stays for its name and width; `aria-busy`; presses are ignored; the page clears it when the work is done), `spinner-delay` (the least ms the spinner stays once shown, default 1000, so quick work doesn't flash it), `effect` (`wipe`), `type` (`button`, `submit`, `reset`: form-associated, acts on its form), `disabled` (a disabled link loses its `href`), `label` (the accessible name, for an icon-only button), `sound` (instead of `--audio-primary-button`) |
| ARIA state | `aria-expanded`, `aria-pressed`, `aria-haspopup`, `aria-current` set on the tag move to the control (the tag has no role), so `data-sidebar` and `data-dialog` triggers can be `pf-button`s |
| Slots | default (the label), `icon`, `icon-after` (decorative, `aria-hidden`; SVGs and images sized to 1em) |
| Events | `click` (a disabled one never reaches the page); `pf-navigate`, only with `navigation="router"`, for a plain left click on a same-site link, `detail.href` and `detail.url`, cancelable and composed: cancel it to route without a page load (the site's `_app` does, with Next's router); if nothing cancels it, the browser follows the link. Other sites, `target`, modifier keys and downloads are left to the browser |
| Parts | `control`, `icon`, `icon-after`, `spinner` |
| Reads | `--audio-enabled`, `--audio-volume`, `--audio-primary-button`; colours `--button-*` (`--button-destructive-bg` and `--button-destructive-text` default to red and white), `--accent-*`, `--text-color*`, `--surface1`, `--body-background-color`; `--ease-in-out-cubic`, `--ease-in-back`, `--duration-slow` |
| Before the script | The server HTML has the tag and its label; `pf-button.css` gives `pf-button:not(:defined)` the button's shape and colours, so nothing shifts on upgrade. The link's `<a>` exists only once the element runs (crawlers that render JavaScript see it in the flattened tree) |

### `pf-button-group` and `pf-button-switch`

A row of joined buttons to choose from: one choice (a radio group: one Tab stop; arrows move to the next enabled option and choose it, as native radios do) or, with `multiple`, several (toggle buttons with `aria-pressed`, each a Tab stop). The label, hint, info tooltip, error and buttons are in shadow DOM; the choices are the page's `<option>`s, so they're in the server HTML. Form-associated: submits as `name`, once per pressed value with `multiple`. `pf-button-switch` is the Off/On form, with its own two buttons.

```html
<pf-button-group name="view" label="View" hint-text="How results are laid out">
  <option value="list">List</option>
  <option value="grid" selected>Grid</option>
  <option value="map" disabled>Map</option>
</pf-button-group>
<pf-button-group label="Align">
  <svg slot="icon-left" …></svg>
  <option value="left" label="Align left"></option>
</pf-button-group>
<pf-button-switch name="notify" label="Notifications" checked></pf-button-switch>
```

| | |
|---|---|
| Content | `<option>`s: text (the label), `value`, `disabled`, `selected` (the starting choice); `label` names an option with an icon and no text. Read and watched; not rendered |
| Slots | `icon-<value>` (an icon for that option; decorative) |
| Attributes | `value` (reflected), `multiple`, `label`, `hint-text`, `info-text` (a tooltip on an info button by the label), `info-label` ("More information"), `error-text` (shown with `invalid`), `invalid`, `disabled`, `name` |
| Properties | `options` (`{ value, label?, disabled? }[]`; replaces the page's), `values` (the pressed values with `multiple`, in option order) |
| Events | `pf-change` (`{ value, values, index }`; the user's presses only, not setting `value`; bubbles) |
| Switch | `pf-button-switch`: `checked` (reflected), `on-label` ("On"), `off-label` ("Off"), and the group's label, hint, info, error, `disabled` and `name` (submits "on" when checked); `pf-change` (`{ checked }`). For a setting that applies at once, the `pf-field` switch is lighter |
| Accessibility | `role="radiogroup"` with `radio`s and `aria-checked`, or `role="group"` with `aria-pressed` buttons; named by the label, described by the hint and error; `aria-invalid` |
| Parts | `head`, `label`, `info`, `hint`, `group`, `button`, `icon`, `error` |
| Reads | `--pf-field-bg`, `--pf-field-error`, `--pf-button-group-active-bg` (default `--accent-pri`), `--pf-button-group-active-fg` (default `--text-on-accent`), `--text-color`, `--subtext-color`, the motion tokens |

### `pf-badge`

A short label or status. Low impact (a tint and a border) by default, or high (a solid fill); an icon before the label.

```html
<pf-badge type="success" label="Live"></pf-badge>
<pf-badge impact="high" rounded label="Case study"><svg slot="icon">…</svg></pf-badge>
```

| | |
|---|---|
| Attributes | `label`, `type` (`default`, `info`, `success`, `warning`, `error`, `disabled`), `impact` (`low` default, `high`), `size` (`sm` default, `lg`), `rounded`, `plain` (just the words, no badge: a status column's "Not monitored") |
| Slots | `icon`, default (after the label) |
| Parts | `badge`, `label` (`data-name` `badge-label`) |
| Reads | `--pf-badge-bg`, `--pf-badge-fg`, `--token-badge-radius`, the `--token-state-*` colours, `--token-surface-0`, `--token-surface-inv` |
| Before the script | Put the text in the tag (`<pf-badge>Live</pf-badge>`) so it's in the server HTML; `pf-badge.css` gives `pf-badge:not(:defined)` the badge's shape, so nothing shifts on upgrade |

### `pf-accordion`, `pf-accordion-item`

Collapsible sections as elements, each around a native `<details>` in its shadow root (click, Enter and Space toggle; find-in-page opens a closed one; the height animates where the browser supports `::details-content`). Items are the page's own `<pf-accordion-item>` tags or `items`; the content is the tag's content, in the server HTML.

```html
<pf-accordion exclusive>
  <pf-accordion-item item-id="what" label="What is this?" open>A component library.</pf-accordion-item>
  <pf-accordion-item item-id="how"><span slot="accordion-trigger">How does it work?</span>Native details.</pf-accordion-item>
</pf-accordion>
```

| | |
|---|---|
| `pf-accordion` | `items` (`{ itemId, label?, content?, open?, disabled? }[]`), `default-open` (opens every item once), `exclusive` (one open at a time). Methods `toggleById(id)`, `openAll()`, `closeAll()`, `toggleAll()` (disabled items are skipped); `accordionItems`. Part `list`; `--pf-accordion-gap` |
| `pf-accordion-item` | `item-id` (also its `data-name`), `label`, `content`, `open`, `disabled`. Methods `show()`, `hide()`, `toggle(force?)`. Event `pf-toggle` (`{ open }`; bubbles, composed; on every change by the user, find-in-page or a method; not when `open` is set). Slots `accordion-trigger`, default. Parts `item`, `trigger`, `chevron`, `content`; `data-state` `expanded` or `collapsed`; `--pf-accordion-radius` |
| Reads | `--token-border-muted`, `--token-state-active-accent`, `--token-state-disabled-foreground`, `--duration-base`, `--duration-fast`, `--ease-out-cubic` |

### `pf-control-group`

Joins adjacent controls into one bar: the library's buttons, inputs, selects, search fields, time range pickers and menus (their trigger button), and native `input`, `select`, `button` and `a`. The touching corners are squared and the borders overlap; the hovered or focused control comes to the front.

```html
<pf-control-group label="Search">
  <pf-search data-grow label="Search" hide-label></pf-search>
  <pf-button>Go</pf-button>
</pf-control-group>
```

| | |
|---|---|
| Attributes | `direction` (`horizontal` default, `vertical`), `label` (names the group: `role="group"`) |
| Children | `data-grow` takes the free space; `data-addon` marks text labelling a side (a unit, a prefix). Native buttons with `aria-pressed="true"` show as selected |
| How | The group sets `--pf-group-ss`, `--pf-group-se`, `--pf-group-es`, `--pf-group-ee` (logical corners) to `0` on each child where it touches a neighbour. Controls read them where they draw their border (`group-corners.ts`) and clear them for their own slotted content. Buttons draw `--pf-group-outline` (an inset ring in the inputs' border colour) so the bar reads as one. Fields fill their host's height, so the bar's controls are as tall as the tallest. A control of your own joins in by reading them |
| Parts | `group` |
| Reads | `--pf-field-bg`, `--token-input-border-color`, `--token-input-radius`, `--token-state-active-accent` (native children) |

### `pf-chip`, `pf-chip-group`

A chip: a short label for a tag, a skill or a filter. Plain by default; `href` makes it a link, `toggle` a button that switches `selected`. `pf-chip-group` names a set of chips and makes it a list, so screen readers count them; `pf-removable-chip` fits in it too.

```html
<pf-chip-group label="Skills">
  <pf-chip>TypeScript</pf-chip>
  <pf-chip href="/tags/lit">Lit</pf-chip>
  <pf-chip toggle selected>Open issues</pf-chip>
</pf-chip-group>
```

| | |
|---|---|
| `pf-chip` | `href` (+ `target`, `rel`; `selected` then marks the current page), `toggle` (`aria-pressed`; `pf-change {selected}`), `selected` (reflected), `size` (`md` default, `sm`), `disabled`. Slots: default (the text), `icon`. Part `chip`. Reads `--pf-chip-bg`, `--pf-chip-fg` |
| `pf-chip-group` | `label` (names the list). Sets `role="list"` on itself and `role="listitem"` on its chips. Reads `--pf-chip-gap` |

### `pf-avatar`, `pf-avatar-group`

A person's picture, or their initials when there's none or it fails to load. Decorative unless `alt` names it; then the element is an image with that name. `pf-avatar-group` overlaps avatars, each ringed in the page colour; with `max`, the rest become a count avatar ("+3", named "3 more").

```html
<pf-avatar src="/people/ana.jpg" initials="AL" alt="Ana Lima"></pf-avatar>
<pf-avatar-group label="Team" max="3"><pf-avatar initials="AL" alt="Ana Lima"></pf-avatar><pf-avatar initials="BI" variant="primary" alt="Ben Ito"></pf-avatar></pf-avatar-group>
```

| | |
|---|---|
| Attributes | `src`, `alt`, `initials`, `size` (`sm` 24px, `md` 32px default, `lg` 40px), `variant` (`primary`, `secondary` default, `muted`), `shape` (`round` default, `square`) |
| Slots | default (after the picture or initials) |
| Parts | `avatar`, `image`, `initials` (`data-name` `avatar-container`, `avatar-image`, `avatar-initials`) |
| Reads | `--pf-avatar-bg`, `--pf-avatar-fg`, `--pf-avatar-size` (set by `size`), `--pf-avatar-ring` (a box-shadow ring), `--token-surface-1`, `--token-state-active-accent` |
| `pf-avatar-group` | `label` (names it: `role="group"`), `max` (0 shows all), `more-label` ("{n} more"). Part `more`. Reads `--pf-avatar-overlap` (30% of the size), `--pf-avatar-ring-color` (the page background) |

### `pf-card`

A card with a header (title, subtitle, icon, actions), content, a footer and optional media; parts that are empty aren't shown. With `href` the title is a link, and a click anywhere else on the card follows it (unless it's on something interactive or ends a text selection): one link, named by its title, and the page's links and buttons anywhere in the card keep working. In a card of bounded height the header and footer stay pinned while the rest scrolls; `overflow-content` scrolls only the content.

```html
<pf-card card-title="Project" subtitle="2025" href="/work/project" shadow="sm">
  <img slot="media" src="…" alt="">
  <p>What it was.</p>
  <pf-badge slot="card-footer">Case study</pf-badge>
</pf-card>
```

| | |
|---|---|
| Attributes | `card-title`, `subtitle`, `content`, `title-size` (`h1`…`h6`, default `h4`: level and size), `href`, `overflow-content`, `header-scrolls`, `footer-scrolls` (not pinned), `flush` (no content padding), `shadow` (`none`, `sm`, `lg`), `variant` (`filled`, `outline`) |
| Slots | `media`, `card-header`, `card-header-actions`, default, `card-footer` |
| Parts | `card`, `media`, `header`, `title`, `subtitle`, `content`, `footer`, `link`; `data-name` `card-header`, `card-title`, `card-subtitle`, `card-content`, `card-footer` |
| Reads | `--pf-card-bg`, `--pf-card-media-ratio`, `--token-card-background`, `--token-card-border`, `--token-card-radius`, `--token-shadow-1`, `--token-shadow-3`, then `--surface1`, `--text-color` |

### `pf-empty-state`

What shows where content would be: nothing yet, nothing matched, no access, or still loading. A faint picture for the cause, a heading, a line of text and actions. A failed load is not an empty state: use `pf-message` with a retry.

```html
<pf-empty-state type="no-results" heading="No matches" content="Try fewer filters.">
  <pf-button size="sm">Clear filters</pf-button>
</pf-empty-state>
```

| | |
|---|---|
| Attributes | `heading`, `content`, `type` (`none` default, `no-data`, `no-results`, `no-access`, `chart-no-data`: empty axes behind the text), `size` (`xs`: a row; `sm`, `md` default, `lg`), `loading` (a spinner; the text becomes a `role="status"`, the box `aria-busy`), `level` (2–6 renders the heading as `h2`…`h6`; default a paragraph, outside the page outline) |
| Slots | `icon` (your own, instead of the picture), default (actions, below the text) |
| Parts | `container`, `picture` (decorative), `heading`, `content`, `spinner` |
| Reads | `--pf-empty-state-bg`, `--pf-empty-state-radius`, `--token-text-muted`, `--token-state-active-accent` |

### `pf-list-item`

A row of details: a title (with a prefix, a subtitle and an icon) on the left, its content on the right. The title takes at most 60% and is cut with an ellipsis; hovering a cut title shows it whole. It is a list item only inside a list (`role="list"`, `ul`, `ol`).

```html
<div role="list" aria-label="Device">
  <pf-list-item item-prefix="IP" item-title="10.0.0.12" subtitle="Office LAN" content="Static"></pf-list-item>
  <pf-list-item item-title="Status"><pf-badge type="success">Online</pf-badge></pf-list-item>
</div>
```

| | |
|---|---|
| Attributes | `item-title`, `item-prefix`, `subtitle`, `content`, `size` (`xs`, `sm` default, `md`, `lg`), `selectable` (focusable with a hover state; Enter and Space click it; outside a list it is a `button`) |
| Slots | `icon`, `title` (after the title text), default (on the right, before `content`) |
| Parts | `item`, `details`, `prefix`, `title`, `subtitle`, `content` |
| Reads | `--pf-list-item-border`, `--token-border-muted`, `--token-surface-1` (hover) |

### `pf-layout`

Page templates. `master-detail` fills its container's height: the master is a fixed width and each side scrolls on its own; in a container narrower than 40rem the master stacks over the detail. `tabset` puts tabs over a scrolling content area; `content-container` centres a column.

```html
<pf-layout>
  <nav slot="master">…</nav>
  <section slot="detail">…</section>
</pf-layout>
<pf-layout template="content-container"><article>…</article></pf-layout>
```

| | |
|---|---|
| Attributes | `template` (`master-detail` default, `tabset`, `content-container`), `clip` (the detail clips instead of scrolling, for a detail that scrolls inside itself) |
| Slots | `master`, `detail`; `tabset-navigation`, `tabset-content`; default (content-container) |
| Parts | `layout`, `master`, `detail`, `navigation`, `content` |
| Reads | `--pf-layout-master-width` (16rem), `--pf-layout-content-width` (48rem), `--pf-layout-content-padding` (4rem), `--token-border-muted` |

### `pf-src-dest`

A source and a destination with arrows between them: a connection, a transfer, a route. The arrows are an image named "to and from" (or "to"), so the row reads in order. The titles are styled text, not headings.

```html
<pf-src-dest src-text="10.0.0.12" src-subtitle="Office LAN" dest-text="203.0.113.8" dest-subtitle="Data centre"></pf-src-dest>
```

| | |
|---|---|
| Attributes | `src-title`, `src-text`, `src-subtitle`, `dest-title`, `dest-text`, `dest-subtitle`, `align` (`left` default, `center`), `one-way` (one arrow), `arrows-label` (the arrows' name) |
| Parts | `row`, `src-title`, `src`, `arrows`, `dest`, `dest-title` |
| Reads | `--token-text-muted`, `--token-text-foreground` |

### `pf-truncate`

Text on one line, cut with an ellipsis when it doesn't fit, with an icon or image before or after it. Hovering cut text shows it whole. The text is the tag's content, so screen readers read all of it.

```html
<pf-truncate><svg slot="start" aria-hidden="true">…</svg>Office access point on the third floor</pf-truncate>
```

| | |
|---|---|
| Attributes | `full-text` (what hovering shows; default the text), `text` (the text when it isn't the content: from script, or a `pf-table` column's value) |
| Slots | default (the text), `start`, `end` |
| Parts | `text` |
| Reads | `--pf-truncate-gap` (0.375rem) |

### `pf-title-subtitle`

A title over a muted subtitle, each cut with an ellipsis (whole on hover). Give the text as attributes or as content; in a table write it as content, so it is in the server HTML and the table sorts and filters by it. `datetime` shows a moment as the time over the date, in a `<time>`.

```html
<pf-title-subtitle>North<span slot="subtitle"> Building A</span></pf-title-subtitle>
<pf-title-subtitle text="Office access point 4" subtitle="Floor 2"></pf-title-subtitle>
<pf-title-subtitle datetime="2026-03-04T05:06:07"></pf-title-subtitle>
```

| | |
|---|---|
| Attributes | `text`, `subtitle`, `datetime` (ISO), `locale` (for `datetime`; default the page's) |
| Slots | default (the title), `subtitle` |
| Parts | `title`, `subtitle` |

### `pf-badge-count`

How a population splits across states, as counted badges: devices by health, tickets by priority. Segments keep the order given, so a state sits in the same place in every row; zero counts are left out unless `show-zero`. Each segment is a `<data>` whose text reads whole before the script loads; each badge is named "12 healthy".

```html
<pf-badge-count label="Devices by health">
  <data value="12" data-type="success">12 healthy</data>
  <data value="3" data-type="error">3 critical</data>
</pf-badge-count>
```

| | |
|---|---|
| Attributes | `label` (names the group), `show-zero`, `impact` (`low` default, `high`) |
| Properties | `segments` (`{ count, label?, type? }[]`, replaces the `<data>` children), `visibleSegments` (read only) |
| Content | `<data value data-type>` per segment; `data-type` is a `pf-badge` type |
| Parts | `group`, `badge` |

### `pf-header`

A page or section header: an eyebrow, the title (an icon in it, things before and after it), a subtitle, and actions at the end of the title row that wrap below on narrow screens.

```html
<pf-header eyebrow="Work" header-title="Case studies" subtitle="Selected projects." border>
  <pf-button slot="actions">New</pf-button>
</pf-header>
```

| | |
|---|---|
| Attributes | `header-title`, `subtitle`, `eyebrow`, `size` (`h1` default … `h6`: the title's heading level and text size), `level` (the heading level alone, over `size`), `border`, `flush` (no padding) |
| Slots | `title-prefix`, `icon`, `title-suffix`, `custom-title`, `subtitle-content`, `actions` |
| Parts | `header`, `eyebrow`, `title`, `subtitle`, `actions`; `data-name` `header-title`, `header-title-wrapper`, `header-subtitle`, `header-eyebrow` |
| Reads | `--token-text-foreground`, `--token-text-muted`, `--token-state-active-accent`, `--token-border-muted`, then `--text-color`, `--subtext-color`, `--accent-pri` |

### `pf-description-list`, `pf-description-item`

Terms and their details: project facts, settings, metadata.

```html
<pf-description-list label="Project" layout="rows">
  <pf-description-item term="Client">Studio</pf-description-item>
  <pf-description-item><a slot="term" href="/links">Links</a>The case study</pf-description-item>
</pf-description-list>
```

| | |
|---|---|
| `pf-description-list` | `layout` (`rows` default: the term beside its details, stacked on narrow screens; `stacked`; `grid`: pairs in columns), `label`. A `role="list"` of items. Reads `--pf-description-term-width` (rows), `--pf-description-min` (grid) |
| `pf-description-item` | `term` (or the `term` slot); the details are its content. Term and details have the `term` and `definition` roles. Parts `term`, `details` |

### `pf-breadcrumb`, `pf-breadcrumb-item`

Where the page sits: a labelled `nav` with a list of items, the current page last (`aria-current="page"`, not a link), chevrons between them hidden from screen readers. A long trail wraps. Items are the page's own `<pf-breadcrumb-item>` tags or `values`. Following a crumb fires a cancelable `pf-select`, so a page with a router can take over (`preventDefault()` and route).

```html
<pf-breadcrumb>
  <pf-breadcrumb-item href="/">Home</pf-breadcrumb-item>
  <pf-breadcrumb-item href="/work">Work</pf-breadcrumb-item>
  <pf-breadcrumb-item current>This project</pf-breadcrumb-item>
</pf-breadcrumb>
```

| | |
|---|---|
| `pf-breadcrumb` | `label` (the landmark's name, "Breadcrumb"), `values` (labels as items, the last current), `getPrefix` (index → prefix) with `prefix-delimiter`. Event `pf-select` (`{ index, label, href }`; cancelable; bubbles, composed). Parts `nav`, `list` |
| `pf-breadcrumb-item` | Content or `label` (casing kept), `href` (a link; without it a link-like control that Enter or a click follows through `pf-select`), `current`. Parts `link`, `current`, `separator` (hidden on the first item, which the breadcrumb marks `data-first`). `data-name` `breadcrumb-link`, `breadcrumb-current` |
| Reads | `--token-text-muted`, `--token-text-foreground`, `--token-state-active-accent`, then `--subtext-color`, `--text-color`, `--accent-pri` |

### `pf-nav-list`

A list of items with one current, self-contained: a master list beside its details (accounts, devices, saved views). Each row is a button with an optional icon, prefix, label, subtitle and badge; the current one has `aria-current="true"`. Arrow keys move along the list and select as they go (one Tab stop; Home and End go to the ends; it wraps; disabled rows are skipped); a click selects. An info button can sit after a row, beside it rather than inside it; Tab reaches the current row's badge tooltip and info button.

```html
<pf-nav-list label="Accounts" value="main">
  <h2 slot="header">Accounts</h2>
  <option value="main" data-prefix="01" data-subtitle="Everyday spending">Main</option>
  <option value="savings" data-badge="2" data-badge-tooltip="Two new deposits" data-info>Savings</option>
  <svg slot="icon-main">…</svg>
</pf-nav-list>
```

| | |
|---|---|
| Attributes | `value` (the current item; reflected; set it to select one, no event), `label` (the list's name), `bordered` (a rule under each row), `info-label` (the info button's name before the row's label, default "More about") |
| Properties | `options`: `{ value, label, subtitle?, prefix?, badge?, badgeTooltip?, tooltip?, info?, disabled? }[]`, instead of `<option>`s |
| Items in markup | `<option>`s (not rendered): `value`, text, `disabled`, `data-subtitle`, `data-prefix`, `data-badge`, `data-badge-tooltip`, `data-tooltip` (a tooltip on the row), `data-info` (an info button). Added or changed options are followed. |
| Slots | `header` (above the list), default (after the list), `icon-<value>` (an icon at the start of that row) |
| Events | `pf-change` when the user chooses a row, `{ value, item }`; `pf-info` when an info button is pressed, `{ value, item }`. Both bubble. |
| Parts | `list`, `row`, `item`, `icon`, `prefix`, `label`, `subtitle`, `badge`, `info` |
| Reads | `--pf-nav-list-current-bg`, `--pf-nav-list-current-fg`; `--accent-pri`, `--surface3`, `--text-color`, `--text-color-inv`, `--subtext-color` |

### `pf-stepper`

A stepper with state: the steps of a process from its `<pf-step>` children, which one is current and which are complete. It renders the list of steps (numbers, ticks, errors, the line between), the current step's content and, with `controls`, Back, Next and Finish. Before the script loads only the step marked `active` shows (`pf-controls.css`).

```html
<pf-stepper label="Checkout" linear controls finish-label="Place order">
  <pf-step value="cart" label="Cart" description="2 items" active>…</pf-step>
  <pf-step value="details" label="Details">…</pf-step>
  <pf-step value="extras" label="Extras" optional>…</pf-step>
  <pf-step value="pay" label="Payment">…</pf-step>
</pf-stepper>
```

| | |
|---|---|
| `pf-step` | `value` (default: its position), `label`, `description`, `optional` (can be skipped in a linear stepper), `complete` (reflected; set by Next or the page), `invalid` (has errors: an error marker, "has errors" for screen readers), `success` (done and it went well: a green tick, "succeeded"; counts as complete), `skipped` (passed over: a dash, "skipped"; counts as done for `linear` and Finish), `disabled`, `active` (set by the stepper; put it on the first step shown) |
| Attributes | `label` (names the list of steps), `value` (the current step), `linear` (a step is reachable once every required step before it is complete), `orientation` (`horizontal`, default: steps across, content below; `vertical`: steps down the side, stacking when narrow), `controls`, `back-label`, `next-label`, `finish-label`, `next-disabled` (Next and Finish can't be pressed: the page says the step isn't valid yet) |
| Properties | `steps`, `current` (the current `pf-step`), `completed` (the complete or succeeded steps' values), `isComplete` (every required step is complete, succeeded or skipped), `items` (the steps as data, `{ value?, label, description?, optional?, complete?, invalid?, success?, skipped?, disabled? }[]`, instead of `pf-step` children: the list and controls only, no content; values default to positions) |
| Methods | `goTo(value)`, `next()` (completes the current step, then moves on), `previous()`, `finish()` (completes the last step; fires `pf-finish` if every required step is complete, else goes to the first missing one), `reset()`, `reachable(step)`. Each returns whether it happened |
| Events | `pf-change` (`{ value, previous, via }`, `via` being `next`, `back` or `step` for a step chosen in the list): before moving; cancelable, so the page can keep someone on a step that isn't valid (Next then leaves the step not complete). `pf-finish` (`{ values }`). Both bubble |
| Slots | default (`pf-step`s), `actions` (extra buttons beside Back and Next) |
| Accessibility | An `ol` of buttons; the current one has `aria-current="step"`; each says "complete", "has errors" or "optional" in words; unreachable steps are disabled. The content is a group named "Step 2 of 4: Details"; moving focuses it and a status region announces it |
| Parts | `steps`, `step`, `marker`, `label`, `description`, `panel`, `controls`, `button` |
| Reads | `--text-color`, `--subtext-color`, `--accent-pri`, `--text-on-accent`, `--pf-stepper-error`, `--pf-stepper-success`, the motion tokens |

### `pf-progress-bar`

How far along some work is: `value` (0–100, clamped), `indeterminate` (unknown amount: a band slides along the track), or `steps` with `current-step` (named stages: earlier steps in the success colour, the current one in the bar's colour, later ones empty). A `role="progressbar"` with its value, named by `label` or by the `label-before` slot.

```html
<pf-progress-bar value="40"><span slot="label-before">Uploading</span><span slot="label-after">40%</span></pf-progress-bar>
<pf-progress-bar indeterminate label="Loading"></pf-progress-bar>
<pf-progress-bar steps="3" current-step="2" status="warning" label="Firmware update"></pf-progress-bar>
```

| | |
|---|---|
| Attributes | `value`, `indeterminate`, `type` (`info`, `success`, `warning`, `error`), `status` (`good`, `warning`, `bad`, `unreachable`: the alert palette, wins over `type`), `size` (`sm`, `lg`), `label`, `steps`, `current-step`, `used` and `total` (the value becomes the percentage `used` is of `total`; 0 with no total), `thresholds` (`{ warning, error }` percentages, JSON as an attribute: at or above them the bar turns `warning`, then `error`; `status` still wins), `show-value` (the rounded percentage after the bar), `value-label` (text there instead, e.g. "12 / 40"; also its `aria-valuetext`) |
| Slots | `label-before`, `label-after` (replaces the shown value) |
| Parts | `track`, `fill`, `value`, `step` (with `data-state` `complete`, `current` or `pending`) |
| Reads | `--pf-progress-color`, `--token-feedback-*-accent`, `--token-state-success-muted`, `--chart-alert-1`…`4`, `--duration-base`, `--ease-out-cubic` |

### `pf-loading`

Something is happening: a spinner, bouncing dots, a typing indicator or a wave, with words beside it if the tag has content. The element is a `role="status"` named "Loading" ("Typing" for `typing`) unless `label` names it; it sets `role` and `aria-label` on itself, leaving ones the page sets. Placeholders shaped like the content are `pf-skeleton`.

```html
<pf-loading>Loading results</pf-loading>
<pf-loading variant="typing" type="secondary"></pf-loading>
```

| | |
|---|---|
| Attributes | `variant` (`spinner`, `dots`, `typing`, `wave`), `type` (`default` accent, `error`, `secondary` text colour, `current` inherited), `size` (`sm`, `md`, `lg`), `label` |
| Slots | default: words beside the indicator |
| Parts | `indicator`, `shape`; `data-name` `loading-spinner`, `loading-dots`, `loading-typing`, `loading-wave`, `loading-shape` |
| Reads | `--pf-loading-color`, `--token-state-active-accent`, `--token-feedback-error-accent`, `--token-text-foreground`, then `--accent-pri`, `--text-color` |

### `pf-skeleton`

A placeholder in the shape of content while it loads. Decoration: hidden from screen readers, so mark the region around it `aria-busy="true"` (or use `pf-loading` for an announced status). The shimmer stops under reduced motion.

```html
<div aria-busy="true"><pf-skeleton shape="circle"></pf-skeleton><pf-skeleton lines="3"></pf-skeleton></div>
```

| | |
|---|---|
| Attributes | `shape` (`text` default, `heading`, `circle`, `block`), `lines` (text; the last of several is shorter), `width`, `height`, `ratio` (block; default `16 / 9`) |
| Parts | `bone` |
| Reads | `--pf-skeleton-color` |

### `pf-slider`

A range input, self-contained: a native `input[type=range]` in shadow DOM with its label, the filled track and the value beside it, on one row like a `pf-field`. A form-associated element: with `name` it submits its value and resets with its form.

```html
<pf-slider label="Volume" min="0" max="100" value="50" suffix="%"></pf-slider>
```

| | |
|---|---|
| Attributes | `label` (always names it), `hide-label` (screen readers only), `value` (clamped to min and max), `min` (0), `max` (100), `step` (1), `disabled`, `name`, `suffix` (after the value, and in `aria-valuetext`), `hide-value`, `decimal-places` (the most decimals the value keeps, default 0; a fractional `step` raises it to its own), `show-minmax` (min and max under the track's ends), `ticks` (a mark per step, up to 100 steps), `number-input` (a number field to type the value, instead of the readout; a whole number in range applies as you type, anything else is clamped when you leave it), `input-position` (`after`, the default, or `before` the track), `readonly` (focusable, but keys and drags don't change it), `required` (an asterisk by the label), `invalid` with `error-text`, `hint-text`, `warning-text` (under the field; they describe the inputs), `info-text` (a tooltip on an info button by the label; its name `info-label`, default "More information") |
| Slots | `label` (a label with markup) |
| Events | `pf-change` while the user moves it, `detail.value` (a number); bubbles. The native `input` stays inside. Setting `value` doesn't fire it |
| Parts | `field`, `head`, `label`, `info`, `value`, `track`, `input`, `ticks`, `minmax`, `number`, `hint`, `warning`, `error` |
| Reads | `--pf-slider-width` (100px), `--pf-slider-value-width` (30px), `--pf-slider-input-width` (4.5rem), `--pf-error-color`, `--pf-warning-color`, `--subtext-color`, `--surface1`; `--accent-pri`, `--accent-sec`, `--surface3`, `--text-color`, `--ease-out-cubic`, `--duration-fast` |
| Before the script | Nothing shows (the editor and demos are client-rendered) |

### `pf-tabs` and `pf-tab-panel`

Tabs, self-contained. `<pf-tabs>` renders the tab list in shadow DOM from its `<pf-tab-panel>` children and shows the selected one. Or the tabs come as data (`tabs`), and a tab needs no panel. Arrow keys, Home and End move between tabs and select them (automatic activation, one Tab stop, wrapping, disabled tabs skipped); Enter and Space select too; selecting plays the secondary button sound and the new panel slides in (the motion tokens, not under reduced motion).

```html
<pf-tabs label="Breakpoint" value="sm">
  <pf-tab-panel value="sm" label="Small" active>Controls for small screens</pf-tab-panel>
  <pf-tab-panel value="lg" label="Large">Controls for large screens</pf-tab-panel>
</pf-tabs>
```

| | |
|---|---|
| `pf-tabs` attributes | `label` (the tab list's name), `value` (the selected tab's `value`; reflected; set it to select a tab, read it for the selected one), `layout` (`horizontal`, `vertical`), `size` (`sm`, `md`, `lg`), `variant` (`segmented`, the default, joined buttons; `line`, plain tabs over a rule with an indicator that slides to the selected one and follows resizes), `fill` (tabs share the width), `hide-nav` (no tab list: the page drives `value` with its own controls) |
| `pf-tabs` properties | `tabs`: `{ value, label, disabled? }[]`, the tab list as data instead of from the panels. Panels with those values show with their tabs; a tab with no panel shows none and controls nothing (tabs that filter one list). A `tabs` set after the panels connect starts on its own first tab |
| `pf-tab-panel` attributes | `value` (defaults to its position), `label` (the tab's text), `disabled`, `active` (set by the tabs; put it on the initial panel so the right one shows before the script loads), `activated` (shown at least once: defer heavy content until then; set before `pf-change` fires; the panel that starts selected has it from the start) |
| Slots | `pf-tabs`: default (`<pf-tab-panel>`s), `nav-content` (after the tabs, in the tab row), `tab-<value>` (inside that tab, after its label: a count, a badge, an icon; not controls). `pf-tab-panel`: default |
| Events | `pf-change` on `pf-tabs` when the user selects a tab, `detail.value`; bubbles. Setting `value` doesn't fire it. `pf-activate` on a `pf-tab-panel` the first time a selection (by the user or by `value`) shows it, `detail.value`; bubbles; before `pf-change`; not for the panel that starts selected |
| Parts | `nav`, `tablist`, `tab`, `indicator` (`line`), `panel` |
| Reads | `--audio-enabled`, `--audio-volume`, `--audio-secondary-button`; `--surface2`, `--surface3`, `--accent-pri`, `--text-color`, `--text-color-inv`, `--pf-tabs-gap`, `--pf-tabs-panel-padding`, `--pf-tabs-indicator-duration` (the indicator's slide, default 150ms; none under reduced motion) |
| Before the script | `pf-controls.css` hides every panel but the one marked `active` |

### `pf-grid-picker`

A position picker, self-contained: a grid of radio cells with a dot that slides to the selected one. It renders its label, the grid and an optional legend in shadow DOM. One Tab stop (the selected cell); arrow keys move in two dimensions, Home and End go to the ends of the row, with Ctrl to the ends of the grid. Form-associated.

```html
<pf-grid-picker label="Text position" cols="6" rows="6" value="3-4"></pf-grid-picker>
<pf-grid-picker label="Alignment" cols="3" rows="1" options="0-0 0-1 0-2" value="0-1"></pf-grid-picker>
<pf-grid-picker label="Hero layout" cols="6" rows="4"
  highlights='[{"name":"Text","color":"#3b82f6","cells":["1-1","1-2"],"detail":"2×1"}]'></pf-grid-picker>
```

| | |
|---|---|
| Attributes | `label` (always names the group), `hide-label` (read, not shown), `value` (`row-col`), `cols`, `rows` (default 12 each; a single row is drawn wider), `options` (the cells offered, separated by spaces or commas; default every cell), `highlights` (JSON or a `GridHighlight[]` property: `{name, color, cells, detail?}` groups tinted in their colour, named in their cells' labels and listed in a legend), `disabled`, `name` |
| Slots | `label` (a label with markup) |
| Events | `pf-change` when the user picks a cell, `detail.value`; bubbles. Setting `value` doesn't fire it |
| Parts | `label`, `legend`, `grid`, `cell`, `indicator` |
| Reads | `--surface1`, `--surface2`, `--surface3`, `--accent-pri`, `--text-color`, `--text-accent`; `--ease-out-expo`, `--duration-slow` |
| From a framework | `options` and `highlights` take strings, so React can set them as attributes before the element loads |

### `pf-joystick`

A 2D position pad, self-contained: x and y from 0 to 100. It renders its label, the pad with crosshairs and a knob, and the value in shadow DOM. Drag with a mouse, finger or pen (pointer capture), or focus the pad and use the arrow keys (Shift for steps of 10, Home to centre). Form-associated.

```html
<pf-joystick label="Gradient position" x="50" y="50"></pf-joystick>
```

| | |
|---|---|
| Attributes | `label` (always names the pad), `hide-label` (read, not shown), `x`, `y` (0–100, default 50, clamped and rounded), `disabled`, `name` (the form value is `x,y`), `hide-value` (no readout) |
| Slots | `label` (a label with markup) |
| Events | `pf-change` when the user moves it, `detail` is `{ x, y }`; bubbles. Setting `x` or `y` doesn't fire it |
| Parts | `label`, `pad`, `knob`, `value` |
| Reads | `--pf-joystick-size` (default 8rem); `--surface1`, `--surface3`, `--accent-pri`, `--text-color`, `--text-accent` |
| Accessibility | The pad is a `role="slider"` with `aria-valuetext` "X 50%, Y 50%" and a description of its keys |

### `pf-dialog` and `pf-side-panel`

A centred dialog and a panel at the page's edge, self-contained: each renders its own native `<dialog>`, header (heading, subheading, actions, close button), scrolling body and footer in shadow DOM, styles included. The page supplies content in slots. Modal ones use `showModal()` (the page behind is inert, focus stays inside); modeless ones use `show()`. Esc, the close button, a backdrop click, `data-close` elements and a `<form method="dialog">` inside fire a cancelable `pf-close`; if nothing cancels it the element closes itself and fires `pf-toggle`. A framework that keeps the open state only mirrors `pf-toggle` (in React 19: `onpf-toggle={(e) => setOpen(e.detail.open)}`).

```html
<button data-dialog="save-theme">Save theme</button>

<pf-dialog id="save-theme" heading="Save theme" subheading="Saved as a draft in Contentful">
  <input aria-label="Theme name">
  <div slot="footer"><button data-close>Cancel</button> <button>Save</button></div>
</pf-dialog>

<pf-side-panel id="filters" heading="Filters" side="right" size="sm">…</pf-side-panel>
```

| | |
|---|---|
| Slots | default (the body), `title` (the heading, instead of `heading`), `actions` (header controls before the close button), `footer` (actions under the body). Parts are shown only when they have something in them. |
| Shared attributes | `open` (reflected); `heading`, `subheading`; `label` (accessible name without a heading); `size` (`xs` … `xl`: 320 / 400 / 500 / 600 / 700px); `persistent` (Esc and the backdrop don't ask to close; the close button, `data-close` and `close()` still do); `hide-close`; `flush` (no body padding) |
| `pf-dialog` | Centred, modal; `size` default `sm`. `alert`: an `alertdialog`, for confirmations. `modeless`: opens with `show()`. |
| `pf-side-panel` | Full height at one edge, sliding in from it; `size` default `xs`. `side` (`right`, `left`); `backdrop` (modal: dims and blocks the page, a backdrop click closes it; without it the panel is modeless and the page stays usable); `contained` (inside its nearest positioned ancestor, always modeless; never wider than it). `resizable`: a handle on the inner edge (`role="separator"`, "Resize panel") that a drag or the keys move (arrows 16px, 64px with Shift, the arrow away from the edge widens; Home and End go to the limits); `width` (pixels, in place of `size`: set by resizing, or from script to widen it, as a chat panel does for its canvas view), `min-width` (320), `max-width` (default the viewport, or container, less 48px; the whole width under 640px); `pf-resize {width}` when a drag ends or a key changes it (bubbles). To push the page aside instead of covering it, use `pf-sidebar`. |
| Triggers | Any element with `data-dialog="<id>"` toggles the one with that `id` |
| Methods | `show()`, `close()`, `toggle()`; `dialog` (the native element) |
| Events | `pf-close` (cancelable, `detail.reason`: `escape`, `backdrop`, `button` or `form`); `pf-toggle` (`detail.open`, by any path). Neither bubbles; events from a dialog nested inside are left to it. |
| Parts | `dialog`, `header`, `title`, `subtitle`, `actions`, `close`, `body`, `footer`; `resize-handle` (a resizable side panel) |
| Reads | `--surface1`, `--surface2`, `--surface3`, `--text-color`, `--subtext-color`, `--accent-pri` (close button focus), `--ease-out-cubic`, `--duration-base` (animations use `@starting-style`) |

### `pf-toaster` and the toaster service

A toaster and `ToasterService`, self-contained. `ToasterService.show()` (`toaster.ts`, framework-free) creates one `<pf-toaster>` per corner on first use and hands it the toast; the element renders the toasts in a polite live region in its shadow DOM, runs their timeouts and plays their entrance and exit. It sits in the top layer (a manual popover, raised again on each toast), so toasts show above modal dialogs.

```js
import { ToasterService } from './toaster.js';
ToasterService.configure({ position: 'top-right', timeout: 3000, closeButton: true }); // optional page defaults
ToasterService.success('Theme saved', { title: 'Saved' });
const handle = ToasterService.warning('Theme deleted', {
  timeout: 8000, showProgress: true, pauseOnHover: true,
  action: { label: 'Undo', onTrigger: restore },
});
handle.dismiss(); // a toast for a condition the caller ends itself
```

| | |
|---|---|
| Service | `show(type, message, options)` returns a handle (`id`, `dismiss()`, safe to call twice); `success`, `error`, `warning`, `info`; `clear()`; `configure(defaults)` sets page defaults and puts the default corner's region in the page early, so the first toast is announced. `toasterAt(position)` gives a corner's element |
| Types | `default`, `success`, `error`, `warning`, `info`. Errors and warnings are `role="alert"`; the rest are read politely by the region |
| Options | `title`, `position` (`{top,bottom}-{left,center,right}`, default `bottom-right`), `timeout` (ms, default 5000; 0 keeps it), `dismissible` (a click on the toast dismisses it; default on), `closeButton`, `showProgress` (a countdown bar, for a toast with a deadline such as Undo), `pauseOnHover` (focus inside always holds it), `action` (`{label, onTrigger}`; taking it dismisses the toast). Types in `toast-types.ts`, which loads no Lit |
| Element | `<pf-toaster position="…">`; `addToast(toast)`, `removeToast(id)`, `clear()`. Can also be placed in a page by hand |
| Events | `pf-dismiss` on the toaster when a toast goes, `detail.id`; bubbles |
| Parts | `region`, `toast`, `icon`, `title`, `message`, `action`, `close`, `progress` |
| Above a modal | The toasts show above an open modal dialog, but the browser makes everything outside the modal inert, popovers included: until it closes they can't be clicked or focused (their timeouts still run). Show a toast that needs a click (an Undo) after the dialog closes |
| Motion | Entrance and exit with the motion tokens (`duration.fast`), skipped for reduced motion; the countdown bar follows the clock (it is information, so it runs under reduced motion too) |

### `pf-ticker`

Text scrolling sideways in a loop, self-contained. The text is the tag's content, so it is in the page's HTML (crawlers, no JavaScript) and assistive technology reads it once; the element draws the scrolling copies (hidden from assistive technology) and the pause button in shadow DOM. Moving content that runs longer than five seconds needs a way to pause it (WCAG 2.2.2).

```html
<pf-ticker speed="20" repetitions="4">Let's make something great</pf-ticker>
```

| | |
|---|---|
| Attributes | `speed` (seconds per loop, default 20), `repetitions` (copies in each half of the loop, enough to fill the widest band; default 4), `paused` (reflected; set by the button) |
| Slots | default: the text |
| Events | `pf-toggle` when the button pauses or resumes it, `detail.paused` |
| Pauses | On hover, on focus, with the button, and while off screen; still (and no button) for reduced motion |
| Parts | `track`, `item`, `toggle` |
| Reads | `--pf-ticker-separator` (between copies, default `"*"`); `--surface1`, `--surface3`, `--text-color`, `--accent-pri` |
| Before the script | `pf-ticker.css` shows the text on one still line, as wide as the band |

### `pf-message`

A message, self-contained: an inline note in the page (for a passing notice, use a toast). The text is the tag's content, so it is in the server HTML; the element draws the box, the type's icon and, when `dismissible`, a close button. It is not announced: add `role="status"` (or `role="alert"`) only when it appears after the page has loaded.

```html
<pf-message type="warning"><strong slot="heading">Draft</strong>This case study is not published yet.</pf-message>
<pf-message heading="New release" dismissible>This project was recently updated.<pf-button slot="actions" size="sm">Read more</pf-button></pf-message>
```

| | |
|---|---|
| Attributes | `type` (`default`, `info`, `success`, `warning`, `error`; reflected), `impact` (`high`, the default: a tinted box; `low`: no box; reflected), `heading` (the title; or use the `heading` slot to keep it in the server HTML), `dismissible`, `close-label` (default "Dismiss message") |
| Slots | default: the text; `heading`; `icon` (instead of the type's icon); `actions` (after the text) |
| Events | `pf-close` when the close button is pressed, cancelable: cancel it to keep the message (or to animate it out yourself); otherwise the tag gets `hidden` |
| Parts | `box`, `icon`, `body`, `heading`, `close` |
| Reads | `--pf-message-bg`, `--pf-message-fg`, `--pf-message-icon` (override the type's colours); `--body-background-color` and `--text-color` (the default type), `--accent-pri` (focus ring) |
| Before the script | `pf-message.css` gives the text the box's padding and background; the heading slot shows in bold; icon and actions wait |

### `pf-popover`

A button that shows a small panel beside it, self-contained: a native `button[popovertarget]` and `[popover]` in shadow DOM, the page's trigger and content in slots. The browser opens and closes it (click, Enter, Esc, a click outside) and puts it in the top layer; CSS anchor positioning places it beside the button (anchor names are scoped to the shadow root, so instances don't clash), and the element places it where that is missing.

```html
<pf-popover label="Kitchen" hover placement="top">
  <span slot="trigger" class="dot"></span>
  <p>Kitchen bench</p>
</pf-popover>
```

| | |
|---|---|
| Attributes | `label` (names the button), `placement` (`top`, `right` default, `bottom`, `left`; flips when there is no room), `hover` (a mouse or pen resting on the button opens it; a click then keeps it open; touch only clicks), `open` (reflected; set it to open or close) |
| Slots | `trigger` (what the button shows; decorative, `label` names it), default (the content: wrap it in an element) |
| Events | `pf-toggle` when it opens or closes, `detail.open`; doesn't bubble |
| Parts | `trigger`, `panel` |
| Reads | `--surface1`, `--surface3`, `--text-color`, `--accent-pri`, `--ease-out-cubic`, `--duration-fast` |
| Before the script | The trigger shows; the content is in the HTML but hidden (`pf-overlays.css`), and the button does nothing until the element loads |

### `pf-tooltip`

A tooltip, self-contained: a short description of the element in its `trigger` slot, shown while a mouse or pen rests on it or keyboard focus is on it (not focus a dialog puts back, which isn't focus-visible). A native `popover="hint"` in shadow DOM: the top layer, and it never closes the page's other popovers. CSS anchor positioning places it; the element places it where that is missing (`place.ts`). It can be hovered (a 100 ms grace to cross onto it), Esc closes it before an enclosing dialog hears the key, and pressing the trigger hides it (WCAG 1.4.13).

```html
<pf-tooltip position="bottom">
  <button slot="trigger" aria-label="Search the site">…</button>
  <span>Search <kbd>/</kbd></span>
</pf-tooltip>
```

| | |
|---|---|
| Attributes | `position` (`top`, the default, `right`, `bottom`, `left`; flips when there is no room; reflected), `align` (`center`, the default, `start`, `end`; reflected), `delay` (ms before opening, default 0), `disabled`, `open` (reflected; hover and focus set it), `offset` (the gap to the trigger in px, default 8), `persist-on-click` (stays open when the trigger is pressed, e.g. to change to "Copied"; a manual popover, so a click doesn't close it; hovering away, blur and Esc still do), `id` (with it, elements anywhere with `data-tooltip="<id>"` are triggers too: each is described by it, and hovering or keyboard focus shows it beside that one) |
| Methods | `show()`, `hide()` |
| Slots | `trigger` (optional with `data-tooltip` triggers): the element it describes, a native focusable element (not a `pf-button`: the description set on the tag wouldn't reach its shadow control); default: the content, wrapped in an element |
| Accessibility | The content stays in the page, so the element points the trigger's `aria-describedby` at it (giving it an id if it has none), or sets `aria-description` for bare text, from the start (so the first focus announces it), and takes both off again while it is `disabled` or gone. A tooltip describes; it never names: an icon-only trigger keeps its own `aria-label` |
| Events | `pf-toggle` when it opens or closes, `detail.open` |
| Parts | `trigger`, `tooltip` |
| Reads | `--pf-tooltip-max-width` (default 200px), `--pf-tooltip-bg`, `--pf-tooltip-fg` (default: `--text-color` and `--body-background-color`, the page colour on the text colour); `--duration-fast`, `--ease-out-cubic` |
| Before the script | `pf-overlays.css` shows the trigger and hides the content |

### `pf-relative-time`

A date said relative to now ("3 days ago", "yesterday"), kept current while the page is open (every 15 seconds while it counts minutes, then less often; again when the tab comes back). The tag's content is the server's fallback, an absolute date in a `<time>`, so crawlers and pages without JavaScript read a real date; the element shows its own `<time>` in shadow DOM, titled with the full date and time. The language is the nearest `lang` attribute.

```html
<pf-relative-time><time datetime="2026-12-10T09:00:00Z">Dec 10, 2026</time></pf-relative-time>
<pf-relative-time datetime="2026-12-10" format="relative">Dec 10, 2026</pf-relative-time>
```

| | |
|---|---|
| Attributes | `datetime` (ISO 8601, or epoch milliseconds; or the content's `<time datetime>`; from script also a `Date`), `update-interval` (ms between refreshes; by default every 15 s within the hour, 5 min within the day, then hourly), `format` (`auto`, the default: relative within `threshold` days, then the date; `relative`; `date`), `threshold` (days, default 30), `show-date` (the full date and time on a second, smaller line, instead of as the title) |
| Slots | default: the fallback, shown until the element runs and whenever the date can't be read |
| Parts | `time`, `date` |
| Helpers | `relative-time.ts` (Lit-free): `formatDate(date, locale, timeZone)` for the server's fallback (pass `'UTC'` so it hydrates the same everywhere), `formatRelative`, `formatTime`, `relativeParts` |

### `pf-section-nav`

A page's sections: a rail of markers, one per section, with the current one lit as the page scrolls, that opens into a panel of links on hover, keyboard focus or a tap on the rail. Hover keeps it open for a moment after the pointer leaves (`PfSectionNav.closeDelay`, 300 ms), and the gap between the rail and the panel counts as the element, so moving across to the links doesn't close it. The links are the tag's content, so they are in the server HTML; the element marks the current one `aria-current="location"`. It isn't positioned: the page places it (the case studies fix it to the screen's edge).

```html
<pf-section-nav side="right" label="Sections">
  <a href="#process">Process</a>
  <a href="#results">Results</a>
</pf-section-nav>
```

| | |
|---|---|
| Slots | default: the links, one `<a href="#id">` per section, in page order (links added later are picked up) |
| Attributes | `label` (names the `nav` and the rail's button; default "Sections"), `side` (`right`, the default, or `left`: the edge the rail sits on; the panel opens away from it), `open`, `offset` (where a section becomes current, as a fraction of the screen's height from the top; default 0.35) |
| Current section | The last one whose top has passed the `offset` line; at the end of the page, the last one in view. None before the first |
| Keyboard | Tab reaches the rail's button (Enter or Space opens the panel) and then the links, which open the panel while focused; Esc closes it back to the button |
| Events | `pf-change` when the current section changes, `detail.id` (`''` before the first) |
| Parts | `nav`, `toggle`, `marker`, `panel` |
| Reads | `--pf-section-nav-bg` (default `--surface2`), `--pf-section-nav-fg` (`--text-color`), `--pf-section-nav-accent` (`--text-accent`), `--pf-section-nav-marker` (`--text-color` at 45%), `--pf-section-nav-rail` (the rail's background; default none), `--pf-section-nav-gap`; `--duration-fast`, `--ease-out-cubic` |
| Before the script | `pf-section-nav.css` keeps the tag's box but hides the links |

### `pf-menu` and `pf-menu-item`

A menu button: a button that opens a list of actions. The button and the `role="menu"` popover are in shadow DOM; the trigger's content and the items are the page's (in the server HTML). The popover sits in the top layer beside the button and closes on a click outside.

```html
<pf-menu label="Actions">
  <span slot="trigger">Actions</span>
  <pf-menu-item value="edit">Edit</pf-menu-item>
  <pf-menu-item disabled>Delete</pf-menu-item>
  <hr>
  <pf-menu-item>Duplicate</pf-menu-item>
</pf-menu>
```

| | |
|---|---|
| Slots | `trigger` (the button's content; an icon alone takes its name from `label`), default (`pf-menu-item`s, `hr` between groups; any content with `menu-role="presentation"`). On items: default (after the label), `icon` (before it), `actions` (at the far end: a shortcut, a count) |
| Attributes | `label` (names the menu; and the button when it has no text), `placement` (`bottom` default, `top`, `right`, `left`; flips when there's no room), `align` (`start` default, `end`: the edge of the button it lines up with), `offset-x`, `offset-y` (pixels across and away from the button), `width` (CSS; default the content's, at least the button's), `max-height` (CSS; less when the viewport is shorter; scrolls beyond), `trigger` (`click` default, `hover`: also opens while the pointer rests on it, closing shortly after it leaves), `trigger-id` (use the page's own trigger: every element with a matching `data-menu` opens it, including ones added later, and gets `aria-haspopup` and `aria-expanded`; the element's own button isn't shown), `menu-role` (`menu` default; `listbox`: items are `option`s, the `active` one selected; `presentation`: any content, a dialog), `keep-open` (stays open when an item is chosen, for choosing several), `persistent` (stays open while the page is used: clicks outside, focus leaving and choosing don't close it, and opening doesn't move focus; the trigger, Esc and `hide()` do), `disabled`, `open`. On items: `value` (default: the label or text, less the icon and actions), `label` (text from an attribute), `disabled` (skipped), `active` (the current item: highlighted, `aria-current`, or `aria-selected` in a listbox; the menu opens on it) |
| Keyboard | On the button: Enter, Space or Down open on the first (or active) item, Up on the last. In the menu: Up and Down (wrap), Home, End, letters (typeahead; a repeated letter cycles), Enter or Space choose, Esc closes back to the button, Tab closes and moves on (not when `persistent`). The same on a `trigger-id` element |
| Events | `pf-select` (`{ value, item }`; bubbles; cancel it to keep the menu open), `pf-toggle` (`{ open }`) |
| Methods | `show('first' \| 'last' \| null)`, `hide()`, `toggle()`; `items`, `pageTriggers` |
| Testing hooks | `data-name="menu-trigger"`, `"menu-panel"`, `"menu-item"`; `data-state` on the panel (`open`, `closed`) and items (`idle`, `active`, `disabled`) |
| Parts | `trigger`, `menu`; on items `icon`, `label`, `actions` |
| Reads | `--pf-menu-trigger-bg`, `--surface1`, `--text-color`, `--accent-pri`; `--duration-fast`, `--ease-out-cubic` |

### `pf-removable-chip`

A chip with a remove button: an applied filter, a picked tag. It looks like `pf-chip`, so the two share a `pf-chip-group`. The button is named after the chip ("Remove TypeScript").

```html
<pf-chip-group label="Filters">
  <pf-removable-chip value="ts">TypeScript</pf-removable-chip>
</pf-chip-group>
```

| | |
|---|---|
| Attributes | `value` (default: the text), `remove-label` (the verb, default "Remove"), `disabled` (no button) |
| Keyboard | Enter, Space, Delete or Backspace on the button remove it |
| Events | `pf-remove` (`{ value }`; bubbles, cancelable). Not cancelled: the chip hides itself, and its `li` when that only holds the chip. A page that renders the list (React) cancels it and drops the chip from its state. Either way focus moves to the next chip's button, or the previous one's |
| Methods | `dismiss()` (as the button; returns false when cancelled), `focus()` (the button) |
| Parts | `chip`, `remove` |
| Reads | `--pf-chip-bg`, `--pf-chip-fg`, `--surface2`, `--text-color`, `--accent-pri` |

### `pf-reload-button`

A button that runs an action and shows it working: the icon turns while the work's promise runs, then it says done or failed (to screen readers too, through a status line). It stays focusable while busy (`aria-disabled`); a second press waits for the first.

```html
<pf-reload-button>Refresh</pf-reload-button>
<pf-reload-button label="Refresh feed"></pf-reload-button>
```

```js
button.action = () => fetch('/feed.json');                             // or:
button.addEventListener('pf-reload', (e) => e.detail.waitUntil(load())); // React: onpf-reload
```

| | |
|---|---|
| Slots | default (the label; empty for an icon button named by `label`), `icon` (replaces the circular arrow) |
| Attributes | `label`, `busy-label` ("Loading"), `done-label` ("Updated"), `error-label` ("Couldn't update"), `disabled`; `state` (reflected: `idle`, `busy`, `done`, `error`); `has-updates` (a dot on the button: the data changed since it was loaded; the page sets it and clears it after reloading), `updates-severity` (`info`, the default, `warning`, `error`: the dot's colour), `updates-label` ("Updates available": added to the name while there are updates) |
| Tooltip | An icon-only button shows its name (with the updates) in a `pf-tooltip` on hover and keyboard focus |
| Properties | `action`: a function returning a promise |
| Events | `pf-reload` (`{ waitUntil(promise) }`; bubbles), `pf-reloaded` (`{ error }`; bubbles) |
| Methods | `reload()` (as a press; resolves when done) |
| Parts | `button`, `icon`, `dot`, `tooltip` |
| Reads | `--pf-field-bg`, `--text-color`, `--body-background-color`, `--accent-pri`; the dot: `--pf-reload-updates-info` (default `--accent-pri`), `--pf-reload-updates-warning`, `--pf-reload-updates-error` |

### `pf-inline-edit`

Text edited in place: the text (the tag's content, so it's in the server HTML) with an Edit button; editing swaps in a text field. For a value people change now and then where it's shown, such as a name in a table row.

```html
<pf-inline-edit label="Name for Atlas" required maxlength="40">Atlas</pf-inline-edit>
```

| | |
|---|---|
| Content | The text, shown until a value is set |
| Attributes | `value` (default: the text; set when saved), `label` (names the field, and the Edit button "Edit <label>"), `readonly` (the text only), `required`, `maxlength`, `placeholder`, `edit-label` ("Edit") |
| Properties | `validator` (`(value) => true \| false \| message`, run before saving) |
| Methods | `edit()` (opens the field, its text selected), `cancel()` |
| Keys | Enter saves, Esc cancels (and doesn't reach a dialog around it); leaving the field saves a valid value and drops an invalid one, focus staying where it went |
| Validation | An empty `required` value or the validator's refusal keeps the field open with the message below it (`aria-invalid`, `aria-describedby`) |
| Events | `pf-change` (`{ value, previous }`; bubbles; cancelable: cancel it to refuse the value, and the old text stays) |
| In a table | `pf-table` shows a copy of each cell, so on `pf-change` update the source cell (or the row): the table reads it again. Give the element `data-*` attributes to find its row (`e.target.dataset`) |
| Accessibility | After saving or cancelling focus returns to the Edit button; "Saved" or "Not saved" is announced |
| Parts | `text`, `edit`, `input`, `error` |
| Reads | `--pf-inline-edit-width` (the field, default 12rem), `--pf-inline-edit-error`, `--pf-field-bg`, `--accent-pri` |

### Inputs: `pf-input`, `pf-input-number`, `pf-input-date`, `pf-input-time`, `pf-input-color`, `pf-textarea`

Self-contained text-like controls on one base (`input-base.ts`): a label (with a required marker, a `label` slot and an `info-text` tooltip), a hint, the field (with an `input-actions` slot at its end) and an error, around the browser's own input, so typing, autofill and the form's validation stay native. Each is form-associated: it submits under `name`, passes the native input's validity (required, type, pattern, length, range) to the form, takes part in reset, and follows a disabled fieldset. The native `input` and `change` stay inside; each fires `pf-change` for the user's edits only, not for values set from script. Each type has its own element because its behaviour is its own.

```html
<pf-input label="Email" type="email" name="email" required hint-text="We never share it" clearable></pf-input>
<pf-input-number label="Seats" name="seats" min="1" max="10" value="2"></pf-input-number>
<pf-input-date label="Start" name="start" min="2026-01-01"></pf-input-date>
<pf-input-time label="Opens" name="opens" min="08:00" max="18:30"></pf-input-time>
<pf-input-color label="Text" name="text" value="#1f2937" contrast-against="#ffffff" contrast-label="text on background"></pf-input-color>
<pf-textarea label="Notes" name="notes" min-rows="3" max-rows="8"></pf-textarea>
```

| | |
|---|---|
| All | `label`, `hide-label` (screen readers only), `name`, `value`, `placeholder`, `required`, `readonly` (focusable, no buttons, no required marker), `disabled`, `invalid` with `error-text` (the page's own error), `hint-text`, `info-text` and `info-label` ("More information"). Methods `focus()`, `checkValidity()`, `reportValidity()`; `validity`, `validationMessage`. Parts `head`, `label`, `info`, `hint`, `field`, `input`, `error`. Slots `label`, `input-actions` |
| `pf-input` | `type`: `text` (default), `email`, `password`, `url`, `tel` (any other falls back to `text`); `autocomplete`, `minlength`, `maxlength`, `pattern`; `clearable` with `clear-label` ("Clear"; part `clear`; focus stays in the field). `pf-change` `{ value }` on every edit |
| `pf-input-number` | `min`, `max`, `step` (1), `decimal-places` (0; a fractional `step` raises it), `hide-buttons`, `decrease-label`, `increase-label`. Minus and plus buttons step within the range (disabled at the ends; parts `decrease`, `increase`); arrow keys step too. What the user commits is rounded and kept in range; a value set from script is shown as it is. `valueAsNumber`. `pf-change` `{ value: number \| null }` |
| `pf-input-date` | `min`, `max` (`YYYY-MM-DD`; `minDate`, `maxDate` and `valueAsDate` take Dates, local midnight); `range-error-before`, `range-error-after` (`{date}` for the limit). A date outside the range shows its error once the field is left (`role="alert"`) and makes the form invalid until fixed. `pf-change` `{ value, date }` |
| `pf-input-time` | `min`, `max` (`HH:MM`), `step` in seconds (60; 1 allows seconds); `range-error-before`, `range-error-after` (`{time}`). The value is normalised to `HH:MM` or `HH:MM:SS`; range errors as for dates. `pf-change` `{ value: string \| null }` |
| `pf-input-color` | The browser's colour picker (the swatch, part `swatch`, named by `picker-label`, "Pick a colour") beside the hex code as text (part `input`), kept in step; the value is `#rrggbb`. Typing fires `pf-change` `{ value }` once the text is a hex code (`#abc` becomes `#aabbcc` when the field is left). `contrast-against` (a hex colour) adds a badge (part `contrast`) grading the pair against WCAG AA: AA (4.5:1), AA for large text only (3:1) or below, with `contrast-label` naming the pair in its description; it advises and never blocks. `normalizeHex()` and `contrastRatio()` are exported |
| `pf-textarea` | `min-rows` (1), `max-rows` (10): grows with its text between them, then scrolls; it can still be resized by hand. `autocomplete`, `minlength`, `maxlength`. `pf-change` `{ value }` |
| Reads | `--pf-field-bg`, `--pf-field-readonly-bg`, the input tokens (`--token-input-*`, so densities resize them), `--token-text-error`, `--token-border-error`, then `--text-color`, `--accent-pri` |

### Checkboxes, radios and the switch: `pf-checkbox`, `pf-checkbox-group`, `pf-radio`, `pf-radio-group`, `pf-toggle-switch`

Self-contained controls around the browser's own checkbox and radio, so Space, clicks on the label and screen readers work as native ones do. The groups share a base (`choice-group-base.ts`) with the inputs' label parts: a label (required marker, `label` slot, `info-text` tooltip), a hint and an error, around the options, which are the page's own tags or `options` as data. A group owns its options' state: it checks them from its `value`, passes `disabled` (and `readonly`) down without overwriting an option's own, stops the options' events and fires its own `pf-change`, and is the one that submits. Each standalone control and each group is form-associated (value, `required`, reset, disabled fieldsets).

```html
<pf-checkbox name="terms" value="yes" label="I agree to the terms" required></pf-checkbox>
<pf-checkbox-group name="toppings" label="Toppings" value="cheese,basil" layout="row">
  <pf-checkbox value="cheese" label="Cheese"></pf-checkbox>
  <pf-checkbox value="basil" label="Basil" hint-text="Fresh"></pf-checkbox>
</pf-checkbox-group>
<pf-radio-group name="plan" label="Plan" value="team" required>
  <pf-radio value="solo" label="Solo"></pf-radio>
  <pf-radio value="team" label="Team"></pf-radio>
</pf-radio-group>
<pf-toggle-switch name="wifi" label="Wi-Fi" checked></pf-toggle-switch>
```

| | |
|---|---|
| `pf-checkbox` | `label` (the tag's content goes before it), `hide-label` (for screen readers only, as in a table cell), `hint-text`, `value` ("on"), `checked`, `indeterminate` (cleared by a click), `disabled`, `required`, `name`. `pf-change` `{ checked, value }`. Parts `choice`, `control`, `label`, `hint` |
| `pf-checkbox-group` | `value`: the checked values in the boxes' order (a string[] property; the attribute takes `a,b` or JSON). `options`: `{ value, label?, hintText?, checked?, disabled? }[]` (`checked` adds to or removes from `value`). `layout`: `column` (default), `row` (wrapping) or `grid` (`--pf-choice-columns`, 3). `required` = at least one. Submits each value under `name`. `role="group"`, labelled. `pf-change` `{ value: string[] }` |
| `pf-radio` | `label`, `hide-label`, `hint-text`, `value`, `checked`, `disabled`, `readonly`. For use inside a `pf-radio-group`, or in a `pf-table` radio column (the table keeps one row chosen) |
| `pf-radio-group` | `value` ("" for none), `options` (`{ value, label?, hintText?, disabled?, readonly? }[]`), `layout`, `readonly`, `required`. Tab stops on the chosen radio (or the first that isn't disabled); arrows move to the next radio that isn't disabled, wrapping, and choose it (read-only: they only move). `role="radiogroup"`, labelled, with `aria-required`, `aria-readonly`, `aria-invalid`. `pf-change` `{ value }` |
| Groups, both | `label`, `hide-label`, `info-text`, `info-label`, `hint-text`, `error-text` with `invalid`, `required`, `disabled`, `name`. Parts `head`, `label`, `info`, `hint`, `options`, `error`. Slots: default (the options), `label`. `data-name` hooks `group-options`, `group-hint`, `group-error`, `checkbox`, `radio` |
| `pf-toggle-switch` | `checked`, `label`, `hint-text`, `label-position` (`before`, default, or `after`), `hide-label`, `disabled`, `required`, `name`, `value` ("on"). A native checkbox with `role="switch"`. `pf-change` `{ checked }`. Parts `row`, `label`, `hint`, `switch`; `--pf-switch-width`, `--pf-switch-height` |
| Reads | `--token-state-active-accent` (the checked colour, via `accent-color`), `--token-text-muted`, `--token-text-error`, `--token-switch-off`, `--token-switch-knob`, then `--accent-pri`, `--text-color` |

### `pf-search`

A search field that reports what to search for once typing pauses: label, native `input type="search"`, icon and clear button in shadow DOM. `pf-search` fires `delay` ms after the last keystroke, at once on Enter or when cleared, and never twice in a row for the same text. The first Esc clears; the next goes on to whatever is around it. Form-associated (submits as `name`). Wrap it in `<search>` to make it a landmark.

```html
<search><pf-search label="Search articles" hide-label placeholder="Search"></pf-search></search>
```

| | |
|---|---|
| Attributes | `value`, `label` ("Search"), `hide-label` (screen readers only), `placeholder`, `delay` (ms, default 250), `clear-label` ("Clear search"), `name`, `disabled`, `hint-text` (help under the field; describes it), `info-text` (more about it, in a tooltip on an info button at the end of the field), `info-label` (the info button's name, "More information") |
| Events | `pf-search` (`{ value }`; bubbles). The native `input` and `change` stay inside |
| Methods | `clear()`, `focus()` (the input) |
| Parts | `label`, `field`, `input`, `clear`, `info`, `hint` |
| Reads | `--pf-field-bg`, `--text-color`, `--body-background-color`, `--accent-pri`, `--subtext-color` |

### `pf-select`

A select, one value or several: a combobox. By default the field is read-only and opens a list (ARIA's select-only pattern; typed letters move to the option they start). With `typeahead` it is a text input that narrows the choices (the list-autocomplete pattern). The page writes plain `<option>`s and `<optgroup>`s, as for a native select, so the choices are in the server HTML; the element reads them (and watches for changes) and renders its own label, hint, field, listbox, error and, for `multiple`, chips or a count, in shadow DOM. The listbox is a popover beside the field.

```html
<pf-select label="Fruit" name="fruit" placeholder="Choose a fruit" hint-text="In season only" clearable>
  <option value="apple">Apple</option>
  <option value="banana" selected>Banana</option>
  <optgroup label="Citrus"><option value="lemon">Lemon</option></optgroup>
</pf-select>
<pf-select label="Skills" multiple typeahead allow-custom>…</pf-select>
<pf-select label="Status" placeholder="Status" multiple selection-display="count">…</pf-select>
```

| | |
|---|---|
| Content | `<option>` (`value`, `label`, `disabled`, `selected`) and `<optgroup>` (`label`, `disabled`); not rendered |
| Attributes | `label`, `hide-label` (label for screen readers only), `placeholder`, `typeahead`, `multiple`, `selection-display` (`chips`, the default, or `count`: a badge with how many; the label is then for screen readers only and the hint isn't shown), `value` (the initial choice), `name`, `disabled`, `required` (a mark by the label; not while `readonly`), `readonly` (shows the value, never opens or changes), `invalid` (with `error-text` below the field), `hint-text`, `info-text` (an info button by the label with a `pf-tooltip`), `clearable` (a clear button; all values with `multiple`), `keep-open` (a single select's list stays open after choosing), `allow-custom` (with `typeahead`: offers `Use "…"` for text no option has, and shows such a value as typed), `max-rendered-options` (shows that many matches, then "N more matches. Refine your search."), `menu-max-height` (a CSS length), `search-debounce-ms`; texts: `empty-label` ("No matches"), `no-options-label` ("No options available"), `more-label`, `custom-label` ("Use"), `remove-label` ("Remove"), `clear-label` ("Clear selection"), `info-label` ("More information"); `open` (reflected while the list shows) |
| Properties | `value` (the first chosen), `values` (all, in the order chosen), `options` (`{ value, label?, disabled?, group?, children? }[]`: `children` make a group; setting it replaces the markup's; read back flat, each with its `group`), `visibleOptions` (the rows shown) |
| Slots | `label` (after the label's text), `input-actions` (in the field, before the chevron) |
| Keyboard | Down/Up (Alt+Down) open and move, skipping disabled; Home/End while open; Enter chooses; Esc closes; Tab closes. Without `typeahead`: Enter and Space open, Space chooses, letters move to the next option starting with them (the same letter cycles). With `typeahead`: typing filters (case and accents ignored) and opens, Enter applies a pending debounce first. Backspace in an empty field removes the last value (`multiple`) |
| Events | `pf-change` (`{ value, values }`; bubbles, composed; only for the user's choices), `pf-search-change` (`{ query }`; bubbles, composed; after `search-debounce-ms`: the hook for fetching options). The native `input` and `change` stay inside |
| Form | Form-associated: `name` once per value; `required` sets `valueMissing` (a `readonly` field is barred, as natively); reset restores the markup's choice; state restore after navigation |
| Accessibility | The input is the combobox: `aria-expanded`, `aria-activedescendant`, `aria-describedby` (hint, error, the count chosen), `aria-invalid`, `aria-required`, `aria-readonly`; the result count is announced while filtering |
| Testing hooks | `data-name`: `select-input-container`, `select-input`, `select-hint`, `select-info`, `select-error`, `select-clear-main`, `select-chip`, `select-count-badge`, `select-menu-option`, `select-custom-option`, `select-more-matches`, `no-results-found`, `no-options-available` |
| Parts | `head`, `label`, `info`, `hint`, `field`, `input`, `clear`, `badge`, `listbox`, `option`, `chip`, `error` |
| Reads | `--pf-select-menu-max-height`, `--pf-error-color` (default #b91c1c), `--pf-field-bg`, `--pf-field-readonly-bg`, `--pf-chip-bg`, `--surface1`, `--surface2`, `--text-color`, `--subtext-color`, `--accent-pri`, `--body-background-color` |

### `pf-table`

A data table: sorting, a filter field, row selection and pages. The page writes a native `<table>`, so the data is in the server HTML and shows as a plain table before the script loads (`pf-table.css`); the element reads it (and watches for changes) and draws its own table in shadow DOM. Each cell shows a copy of the page's cell content (links, badges, any markup), kept in the element's own light DOM and slotted into the cell, so the page's styles still apply and the reading order follows the sorted rows; the page's nodes are never moved. Or set `columns` and `rows` from script. With `manual` the page sorts, filters and pages the data (from the events) and the element only shows it, for data that lives on a server.

```html
<pf-table searchable selection="multiple" page-size="10">
  <table>
    <caption>Releases</caption>
    <thead><tr><th>Name</th><th data-type="number">Users</th><th data-type="date">Released</th><th data-sortable="false">Notes</th></tr></thead>
    <tbody>
      <tr data-id="atlas"><td><a href="/atlas">Atlas</a></td><td>12,840</td><td data-value="2026-03-14">Mar 14</td><td>…</td></tr>
    </tbody>
  </table>
</pf-table>
```

| | |
|---|---|
| Content | A `<table>`: headings from the `<thead>`'s first row (or the first row), rows from the `<tbody>`s; not rendered. `th` `data-key` (default: the label, slugged), `data-type` (`text`, `number`, `date`; numbers are inferred), `data-sortable="false"`, `data-align` (`start`, `center`, `end`; numbers default to `end`), `data-width` and `data-min-width` (pixels); `tr` `data-id` (default: its index); `td` `data-value` (what it sorts and filters by, instead of its text) |
| Attributes | `caption` (default: the `<caption>`), `hide-caption`, `selection` (`none`, `single`, `multiple`), `sort-key`, `sort-direction` (`ascending`, `descending`; both reflected), `searchable`, `search-label` ("Filter rows"), `page-size` (0: every row), `page` (1-based, reflected), `manual`, `total` (with `manual`), `density` (`comfortable`, `compact`), `striped`, `empty-label` ("No rows to show"), `row-noun` ("row"), `row-noun-plural` ("rows"), `hidden-columns` and `column-order` (comma lists of column keys; columns left out of the order follow, as written), `column-manager`, `page-sizes` (e.g. `10, 20, 50`), `export` (`csv`, `pdf` or both), `export-filename` (default: the caption, slugged, `.csv`), `resizable`, `pinned-columns` (how many leading columns stay put when scrolling sideways; the selection column is pinned with them), `row-id-field` (which field of `data`'s items is a row's id; default `id`, else the index) |
| Properties | `data` (`{ items, total? }`: sets `rows`, ids from `row-id-field`, and `total`), `columns` (`{ key, label, type?, sortable?, align?, width?, minWidth?, cell?, cellValue?, cellProps?, cellFields?, cellMap?, cellChildren?, cellText?, cellHref?, cellAction?, cellTooltip?, headerCheckbox?, render? }[]`; `cell` names an element that draws the column's cells, as plain data, see below; `render(value, row)` returns what a script-set cell shows: text, a node or a Lit template such as a `<pf-badge>`; sorting, filtering and export still use the value), `rows` (`{ id, [key]: value }[]`; setting either replaces the markup's), `selected` (ids), `filter`, `filters` (a `FilterGroup` from `pf-filter-form`; field keys are column keys, values compare as shown), `visibleRows` (read only: filtered and sorted), `shownColumns` (read only: the columns shown, in order), `columnWidths` (pixels by column key) |
| Widths | `resizable` puts a handle (`role="separator"`, named "Resize <column>", its value the width) at each heading's end edge: drag it, or focus it and press the arrow keys (16px, Shift 64px), Home for the column's narrowest (`data-min-width`, default 48), Enter or double-click to fit the content again. The first width fixes the other columns at their current size; from then on the table lays out by widths and long cell text wraps. Each change fires `pf-column-resize` and is announced |
| Methods | `exportRows(format)`: what the export button does; `getSelection()` (the same object as `pf-selection-change`'s detail), `selectAllMatching()`, `clearSelection()` |
| Toolbar | `column-manager` adds a Columns button opening a panel: a checkbox per column (the last one shown can't be hidden), Move up and Move down buttons, and "Show all, as written". `export` adds an Export button (or a menu for both formats): it fires `pf-export` with the columns shown and the rows that match the filter (all pages, sorted); for CSV the element downloads a file (RFC 4180, numbers unformatted, dates as ISO days) unless the page cancels the event; PDF only fires the event, for the page to make. For a reload button with an updates dot, put `<pf-reload-button slot="actions" has-updates>` in the toolbar. `page-sizes` adds a Rows per page select to the footer; choosing one goes back to page 1 |
| Sorting | A button in each sortable heading: ascending, descending, then as written; `aria-sort` on the column. Numbers and dates by value, text by the reader's language (`item 2` before `item 10`), empty cells last. Sorting and filtering go back to page 1 |
| Selection | A checkbox per row and one in the heading for the rows on the page ("Select all rows on this page", indeterminate when some are), or a radio per row (`single`); each named by the row's first cell. Selected rows get `aria-selected`. `rowSelectable` (`(row) => boolean`) disables the rows it refuses. With `multiple`, a bar above the table counts the selection ("3 projects selected", from `row-noun` and `row-noun-plural`) and offers Clear selection; when the whole page is selected and more rows match, it offers "Select all 40 projects" (`selectAllMatching()`). Client-side that picks every matching id. With `manual` the selection becomes the query itself: `scope: 'all-matching'`, no ids, the rows unticked since in `excluded`, `count` from `total` (`countIsEstimate`); send the filters and `excluded` to the server to act on it. A new filter ends it |
| Events | `pf-sort` (`{ key, direction }`, direction `null` when back to as written), `pf-filter` (`{ filter }`), `pf-page` (`{ page }`), `pf-selection-change` (`{ selected, scope, excluded, count, countIsEstimate }`: `scope` is `none`, `explicit` or `all-matching`), `pf-columns-change` (`{ hidden, order }`), `pf-page-size` (`{ pageSize }`), `pf-column-resize` (`{ key, width }`, width `null` when back to fitting), `pf-export` (`{ format, columns, rows }`, cancelable), `pf-cell-change` (`{ key, value, row, rows, previous }`, cancelable: a cell's element changed, or a heading checkbox set its column; see below), `pf-cell-action` (`{ action, key, row }`: a cell's button, a child with an `action`, a menu item chosen in a cell); all bubble |
| Slots | `actions` (in the toolbar, beside the filter), `empty` (when no row matches) |
| Accessibility | A real table; the scroll box is a focusable region named by the caption; `aria-rowcount` and `aria-rowindex` when paged; sorting and filtering are announced in a status region |
| Parts | `none` (an empty value's dash), `cell-link`, `cell-action`, `column-check` (a heading checkbox), `toolbar`, `search`, `tool` (the Columns and Export buttons), `panel` (their popovers; the column manager's is also `columns`), `resize` (the width handles), `selection-bar`, `scroll`, `table`, `header`, `sort`, `row`, `cell`, `footer`, `pager`, `page-size` |
| Reads | `--pf-table-max-height` (the body scrolls under a sticky header), `--pf-table-bg` (behind pinned cells; default the page's background), `--pf-field-bg`, `--surface1`, `--text-color`, `--subtext-color`, `--accent-pri` |
| Helpers | `table-data.ts`: `readTable()`, `sortRows()`, `filterRows()`, `compareValues()`, `parseNumber()`, `formatValue()` (shared with charts) |

**Two ways to build a table.** Write the rows as markup, in a loop (React `rows.map`, a Lit template, a server template): the table is in the server HTML, and elements in cells are markup too. Or set one config object from script, plain JSON a developer or an agent can write: the columns, with the element that draws each column's cells, and the data.

```js
table.columns = [
  { key: 'name', label: 'Volume' },
  { key: 'checked', label: 'Checked', type: 'date', cell: 'pf-relative-time', cellProps: { format: 'date' } },
  { key: 'site', label: 'Site', cell: 'pf-title-subtitle', cellValue: 'text', cellFields: { subtitle: 'building' } },
];
table.data = { items: [{ _id: 'v1', name: 'Archive', checked: '2026-02-01', site: 'North', building: 'A' }], total: 120 };
table.setAttribute('row-id-field', '_id');
```

The column's value goes to the cell element's value property: `cellValue`, else the element's static `cellValue` (`datetime` on `pf-relative-time`, `data` on `pf-chart`), else `value`. `cellProps` are the same for every cell (names with a hyphen are set as attributes); `cellFields` take properties from other fields of the row. Each cell's element is kept per row and column and updated as the data changes. Sorting, filtering and export use the values. For what plain data can't say, `render(value, row)` returns text, a node or a Lit template.

The elements made for cells know their value property (static `cellValue`): `status` on `pf-health-dot`, `rssi` on `pf-signal-strength`, `segments` on `pf-badge-count`, `text` on `pf-title-subtitle` and `pf-truncate`, `chips` on `pf-chip-list`, `checked` on `pf-checkbox`, `pf-radio` and `pf-toggle-switch`, `label` on `pf-badge`, `value` on `pf-progress-bar` and `pf-inline-edit`, `datetime` on `pf-relative-time`, `data` on `pf-chart`. More, all plain data:

```js
table.columns = [
  // Values mapped to the element's value, `*` for any other; an object sets several properties.
  { key: 'health', label: 'Health', cell: 'pf-health-dot', cellMap: { up: 'good', down: 'critical', '*': 'unknown' } },
  { key: 'state', label: 'State', cell: 'pf-badge', cellMap: { up: { label: 'Up', type: 'success' }, '*': { label: 'Not monitored', plain: true } } },
  // A capacity bar from two fields, coloured by thresholds, with a tooltip.
  { key: 'used', label: 'Disk', cell: 'pf-progress-bar', cellValue: 'used', cellFields: { total: 'size' },
    cellProps: { label: 'Disk', 'show-value': true, thresholds: { warning: 80, error: 95 } }, cellTooltip: '{used} of {size} GB' },
  // Elements inside the cell's element: a menu's items; an action fires pf-cell-action.
  { key: 'menu', label: 'Actions', cell: 'pf-menu', cellProps: { label: 'Actions' }, cellChildren: [
    { tag: 'pf-icon', slot: 'trigger', props: { name: 'overflow-menu' } },
    { tag: 'pf-menu-item', text: 'Restart {name}', action: 'restart' },
  ] },
  // Text cells: a template, a link, a button.
  { key: 'latency', label: 'Latency', cellText: '{value} ms' },
  { key: 'name', label: 'Host', cellHref: '/hosts/{id}' },
  { key: 'site', label: 'Site', cellAction: 'open-site' },
  // Editable: written back to the row; a checkbox column with a checkbox in its heading.
  { key: 'alerts', label: 'Alerts', cell: 'pf-checkbox', headerCheckbox: true, cellFields: { disabled: 'locked' } },
  { key: 'primary', label: 'Primary', cell: 'pf-radio' },
  { key: 'label', label: 'Label', cell: 'pf-inline-edit', cellFields: { readonly: 'locked' } },
];
```

- `cellMap`: a value's entry, else `*`'s, else the value. A plain value goes to the value property; an object's entries are set as properties (and put back to the element's own when the value changes). A mapped column isn't written back.
- `cellChildren`: `{ tag, slot?, text?, props?, fields?, action?, children? }[]`, made once per cell and filled from the row. `text` and the templates (`cellText`, `cellHref`, `cellTooltip`) fill in `{value}` and the row's `{field}`s; `cellHref` encodes them.
- `cellTooltip` wraps the cell in a `pf-tooltip`.
- **Editable cells.** A cell element's `pf-change` (`pf-checkbox`, `pf-radio`, `pf-toggle-switch`, `pf-inline-edit`) writes the value to its row in `rows` and fires `pf-cell-change` (`{ key, value, row, rows, previous }`); cancel it to refuse the value, and the cell goes back. The element's own `pf-change` stops at the table. In a `pf-radio` column one row is chosen: choosing one clears the others (both rows are in `rows`). `headerCheckbox` puts a checkbox in the column's heading that checks or clears the column for the rows on the page (mixed when some are; disabled when none can change), as one `pf-cell-change` with every row changed. A form control in a cell is named "<column>, <row>" (the row's first column) for screen readers, unless the column sets `label`. Disable or lock cells per row with `cellFields: { disabled: … }` or `{ readonly: … }`, or for the whole column with `cellProps`.
- An empty value shows a muted dash ("No value" for screen readers); a list is joined.
- The cell code (`table-cells.ts`) loads only when a column uses one of these.

### `pf-filter-form`

A filter builder: conditions (a field, an operator, a value) joined by "all" or "any", in groups nested up to `max-depth` levels. Apply fires `pf-submit` with the filters as a `FilterGroup` (`filter-tree.ts`): give it to `pf-table`'s `filters`, or send it to a server and show the rows with `manual`.

```html
<pf-filter-form>
  <option value="name">Name</option>
  <optgroup label="Status" data-key="status">
    <option value="live">Live</option>
    <option value="beta">Beta</option>
  </optgroup>
</pf-filter-form>
```

| | |
|---|---|
| Content | The fields, not rendered: an `<option>` is a field whose value is typed (key: its `value`, or `data-key`); an `<optgroup label>` of `<option>`s is a field whose value is picked from them (key: `data-key`, or the label). Picked fields offer "is" and "is not"; typed ones also "contains" |
| Attributes | `label` ("Filters", names the form), `max-depth` (3: the top group and two inside), `submit-label` ("Apply"), `cancel-label` ("Cancel"), `clear-label` ("Clear all"), `no-cancel` |
| Properties | `value` (a `FilterGroup`: `{ id, logic: 'and' \| 'or', children }`, the children conditions `{ id, field, operator: 'is' \| 'is-not' \| 'contains', value }` or groups; set it to start from the active filters), `fields` (`{ key, label, options? }[]`; setting it replaces the markup's) |
| Behaviour | Add condition and Add group buttons per group (Add group while under `max-depth`); a Remove button per condition and group; with two or more children a group shows "Match all/any of these". Apply stays disabled while a condition lacks a field or value (once focus has left a control they're marked `aria-invalid`); applying tidies the filters (empty groups removed, a group of one replaced by its condition). Clear all removes every condition |
| Events | `pf-submit` (`{ filters }`), `pf-change` (`{ filters }`, as edited, unfinished ones included), `pf-cancel`; all bubble |
| Helpers | `filter-tree.ts`: `matchesFilters(row, group, text?)` (case- and accent-insensitive), `describeFilter(condition, fields)` ("Status is Live", for chips), `normalizeFilters`, `removeFilter`, `allComplete`, `conditionsOf`, `emptyFilters` |
| Accessibility | A form named by `label`; each group a fieldset with a legend ("Group 2"); each condition a named group whose controls are named "Condition 1 field", "… operator", "… value"; focus goes to the new condition's field when one is added, and to the next condition (or the Add button) when one is removed; additions, removals and applying are announced |
| Parts | `form`, `group`, `logic`, `condition`, `field`, `operator`, `value`, `remove`, `add`, `footer`, `button`, `submit` |
| Reads | `--pf-field-bg`, `--pf-filter-error` (unfinished controls' border), `--pf-filter-submit-text`, `--text-color`, `--subtext-color`, `--accent-pri` |

### `pf-chart`

A chart drawn in SVG with no dependency: line, area, bar (grouped, stacked or horizontal), pie and donut, or a sparkline. The page writes a native `<table>`, so the numbers are in the server HTML; the first column holds the labels and each other column is a series. Or set `data` from script. Before the script loads the element already takes its height and the table is visually hidden (`pf-chart.css`), so nothing shifts.

```html
<pf-chart type="line">
  <table>
    <caption>Visits by source</caption>
    <thead><tr><th>Month</th><th>Organic</th><th data-color="#ec4899">Social</th></tr></thead>
    <tbody>
      <tr><td>Jan</td><td>420</td><td>80</td></tr>
      <tr><td>Feb</td><td>480</td><td></td></tr>
    </tbody>
  </table>
</pf-chart>
<pf-chart type="donut" currency="USD">…</pf-chart>
<pf-chart type="line" sparkline style="width: 6rem"></pf-chart> <!-- data set from script -->
```

| | |
|---|---|
| Content | A `<table>` read as by `pf-table` (`table-data.ts`): labels as written in the first column, numbers in the others (separators, currency signs and units ignored; an empty cell is a gap); `th` `data-color` sets a series' colour; not rendered |
| Attributes | `type` (`line`, `area`, `bar` (default), `pie`, `donut`), `label` (default: the caption), `stacked` (bar, area), `horizontal` (bar), `legend` (`auto`: shown for more than one series, for pies and with thresholds; `top`, `bottom`, `left`, `right`, `none`), `palette` (below), `sparkline` (no axes, legend, tooltip or Tab stop), `hide-grid`, `y-min`, `y-max` (default: from the data, from zero), `currency` (ISO code), `unit` (after values: `%`, `ms`), `decimals`, `thresholds` (JSON, as the property), `height` (`xs` 70px, `sm` 160px, `md` 235px, `lg` 330px, `xl` 440px; sparklines 40, 70, 120, 180px; `auto` fills its container), `palette` (`categorical`, the default; `sequential`: shades of the first colour; `alert`: severity, most urgent first; `status`: good, warning, bad, unreachable), `status` (`good`, `warning`, `bad`, `unreachable`: every series in that health colour, e.g. a sparkline), `label-format` (ISO date labels shown as `date`, `time`, `datetime` or `month`, in the page's language), `x-min`, `x-max` (with date labels: only the labels in that range are drawn), `points` (dots on lines: `auto`, up to 24 labels; `always`, sparklines too; `none`), `center-value`, `center-text` (a donut's middle: the value, default the total, and a line under it), `cutout` (a donut's hole, % of its radius, default 60), `segment-gap` (px between slices, default 2) |
| Properties | `data` (`{ labels, series: [{ name, values: (number \| null)[], color? }] }`; setting it replaces the markup's), `thresholds` (`{ label, value, color?, dashed?, stepped? }[]`: a line across at `value`, or through one value per label, sloping or `stepped`; dashed unless `dashed: false`; drawn on line, area and bar charts, in the legend, the hidden table and the announcement), `format(value, short?)`, `labelText(label)` |
| Pies | Slices are the labels, from the first series; a donut shows the total in its middle; the tooltip and announcement give each slice's share |
| Interaction | Pointing shows a tooltip with every series' value at that label (or the slice); the chart is one Tab stop: arrow keys move label to label (or slice to slice) and announce the values, Home and End jump, Enter or Space selects, Esc clears. The legend's buttons (`aria-pressed`) show and hide series (pie: slices); one always stays |
| Events | `pf-select-point` (`{ index, label, values: [{ series, value }] }`), `pf-toggle-series` (`{ series, visible }`); both bubble |
| Accessibility | The plot is `role="img"` (`aria-roledescription="chart"`), named by the label and a summary (type, labels, series); the data is also a visually hidden table in shadow DOM; key moves are announced in a status region |
| Motion | Lines draw in, bars and slices grow in; none with reduced motion |
| Palettes | `palette` picks the series colours from the chart tokens (`--chart-<palette>-<n>`): `categorical` (default; ten distinct hues, then each hue deeper and paler, so thirty before a repeat), `sequential` (nine steps of one hue, light to dark; fewer series spread over the range), `events` (critical, warning, healthy), `alert` (healthy, warning, critical, unknown), `status` (online, warning, offline, unknown, provisioning). The fixed-meaning palettes repeat past their length; order the series to match. Without `tokens.css` each falls back to literal colours (categorical: the theme's accent first) |
| Parts | `plot`, `legend`, `tooltip` |
| Reads | `--pf-chart-height` (16rem; 2.5rem for a sparkline), `--pf-chart-1` to `--pf-chart-10` (override the palette one by one), `--chart-<palette>-<n>`, `--chart-axis-line`, `--chart-label`, `--chart-title`, `--chart-tooltip-bg`, `--chart-tooltip-title`, `--chart-tooltip-body`; then `--pf-chart-alert-1` to `-5`, `--pf-chart-status-good`, `-warning`, `-bad`, `-unreachable`, `--pf-chart-point-radius` (3px), `--pf-chart-point-active-radius` (5px), `--pf-chart-point-border`, `--pf-chart-point-border-width` (2px), `--text-color`, `--subtext-color`, `--surface1`, `--body-background-color`, `--accent-pri`; the motion tokens |
| Helpers | `chart-palette.ts`: `chartColor(palette, index, count)`, `CHART_PALETTES`, `paletteSize()`; `chart-math.ts`: `chartDataFromTable()`, `niceScale()`, `niceStep()`, `stack()`, `extent()`, `pieAngles()`, `arcPath()`, `linePath()` |

### `pf-list-selector`

A list selector (dual list box): two lists side by side, and buttons that move the marked items from one to the other. The page writes plain `<option>`s (in `<optgroup>`s if it likes), as for a native select, so the choices are in the server HTML; `selected` ones start in the chosen list. Before the script loads the options are hidden and the height kept (`pf-controls.css`).

```html
<pf-list-selector label="Project team" available-label="People" chosen-label="On the team" name="team" searchable reorder max="6">
  <optgroup label="Design">
    <option value="ana" selected>Ana Silva</option>
    <option value="ben">Ben Okafor</option>
  </optgroup>
  <option value="fin" disabled>Finn Moore (away)</option>
</pf-list-selector>
```

| | |
|---|---|
| Content | `<option>`s and `<optgroup>`s (`value`, `label`, `selected`, `disabled`). Not rendered; changes are read again |
| Attributes | `label` (names the control), `available-label`, `chosen-label` (the lists' headings; default "Available", "Chosen"), `searchable` (a filter field above each list), `reorder` (move up and down buttons, Alt+arrows), `max`, `name`, `disabled`, `required` |
| Properties | `values` (the chosen values, in the order chosen), `options` (`{ value, label, disabled?, group? }[]`; setting it replaces the markup's) |
| Keyboard | Each list is one Tab stop. As in a native multiple select: Down, Up, Home and End move and mark the item reached; with Shift they extend the marking; with Ctrl (⌘) they move without marking, and Space marks or unmarks. Ctrl+A (⌘A) marks all; Enter moves the marked items (or the one at the cursor) across; Delete removes from the chosen list; with `reorder`, Alt+Up and Alt+Down move chosen items |
| Pointer | Click marks; Ctrl or ⌘ click adds to the marking; Shift click marks a range; a double click moves an item across |
| Buttons | Add marked, Add all, Remove marked, Remove all (disabled when there's nothing to move, or at `max`); Move up, Move down with `reorder`. Moved items stay marked in their new list |
| Form | Form-associated: submits `name` once per chosen value; `required` is invalid with nothing chosen; resets to the `selected` options |
| Events | `pf-change` (`{ values }`), bubbles |
| Accessibility | Two `role="listbox"`es with `aria-multiselectable`, named by the control's label and their heading; `aria-activedescendant` follows the cursor; group headings in the available list. A status region announces each move ("Ana Silva added to On the team", "2 items removed from On the team") |
| Parts | `label`, `pane`, `heading`, `search`, `listbox`, `option`, `actions`, `button` |
| Reads | `--text-color`, `--subtext-color`, `--accent-pri`, `--pf-field-bg`, `--pf-list-selector-height` (default `14rem`) |
| Helpers | `options.ts`: `readOptions()`, shared with `pf-select` |

### `pf-time-range-picker`

A time range picker: a button showing the range, and a panel (a native popover beside it) with relative presets and a custom range. The page writes the presets as `<option>`s, so they are in the server HTML; without any, the common ones are offered (`15m`, `1h`, `24h`, `7d`, `30d`, `today`, `yesterday`). The custom range uses the browser's own date and time fields. Before the script loads the options are hidden and the button's height kept (`pf-controls.css`).

```html
<form>
  <pf-time-range-picker label="Traffic for" name="period" max="2026-12-31T23:59">
    <option value="1h">Last hour</option>
    <option value="24h" selected>Last 24 hours</option>
    <option value="7d">Last 7 days</option>
    <option value="today">Today</option>
  </pf-time-range-picker>
</form>
```

| | |
|---|---|
| Content | `<option>`s: `value` a duration (`<n>m`, `h`, `d`, `w`, `mo` or `y`) or `today`, `yesterday`, `all`; the text is the label (default "Last 7 days"); `selected` marks the initial one. Not rendered |
| Attributes | `label` (visible; names the button), `hide-label`, `value` (a preset, or an absolute range as an ISO 8601 interval of local times: `2026-12-01T09:00/2026-12-02T17:00`), `min`, `max` (the earliest start and latest end of a custom range, `datetime-local` values), `no-custom` (presets only), `no-relative-input`, `range-limit` (days back at most, default 7, `0` for none: longer presets aren't offered, typed and custom ranges are checked, `all` starts there), `min-seconds` (the shortest range; default 300 for relative ranges, 60 for custom ones; shorter presets aren't offered), `show-all-time` (adds "All time", value `all`, "All time (since …)" with a limit), `error-message` (replaces the message for a typed relative range), `date-only` (the custom range is whole days in date fields; the value is `2026-12-01/2026-12-03`, end day included), `variant` (`menu`, the default; `buttons`: the presets in a row of toggle buttons and a button that opens the custom range alone), `name`, `disabled` |
| Properties | `range` (`{ start, end }` as `Date`s, resolved now: a preset ends at this moment), `presets` |
| Methods | `show(customOnly?)`, `hide()` |
| Typed relative range | Under the presets, "Last [n] [unit]" (minutes to years) with its own Apply: checked against `min-seconds`, `range-limit` and `min`; the value is the duration (`2w`, `3mo`) |
| Ends now | "End is now" in the custom range disables To; the value ends in `/now` and the button reads "… – Now" |
| Keyboard | The button opens the panel, focusing the chosen preset (or From for a custom range); Up/Down, Home/End move through the presets; Enter or Space chooses one; Enter in the custom fields or Apply applies them; Esc (or a click outside) closes. Focus returns to the button |
| Custom range | Checked on Apply: both ends, the end after the start, within `min` (or the range limit) and `max`, at least `min-seconds` long. The error shows under the fields and the wrong field gets `aria-invalid` and focus |
| Events | `pf-change` (`{ value, start, end, label }`; `start` and `end` ISO strings resolved now), bubbles |
| Form | Form-associated: submits `name` with the value (the preset, or the interval); resets to the `value` attribute or the `selected` option |
| Accessibility | The button is named by the label and the range ("Traffic for Last 24 hours"), with `aria-haspopup="dialog"` and `aria-expanded`; the panel is a dialog; presets are buttons with `aria-pressed`; the panel ends with the resolved range in words, and hovering the button shows it too (`title`). The typed range's and custom range's forms are named "Last" and "Custom range" |
| Parts | `label`, `trigger`, `segments`, `panel`, `presets`, `preset`, `relative`, `custom`, `input`, `now`, `apply`, `summary` |
| Reads | `--text-color`, `--subtext-color`, `--accent-pri`, `--text-on-accent`, `--surface1`, `--pf-field-bg`, `--pf-time-range-error` |
| Helpers | `time-range.ts`: `resolveRange()`, `presetLabel()`, `intervalValue()`, `formatRange()`, `rangeError()`, `subtract()`, `formatSeconds()`, `isDateOnly()`, `TIME_UNITS` |

### `pf-gauge`

A semicircle gauge for one value against a scale, drawn in SVG: the value arc over a faint track, an optional thin outer ring of threshold zones, and the value and a label in the middle. Use it for one percentage or ratio against a target, limit or capacity.

```html
<pf-gauge value="72" unit="%" center-text="CPU" thresholds="60, 85" status="warning"></pf-gauge>
```

| | |
|---|---|
| Attributes | `value` (clamped to the scale), `min` (0), `max` (100), `thresholds` (zone boundaries inside the scale, `60, 85` or JSON: a thin outer ring, coloured low to high), `status` (`good`, `warning`, `bad`, `unreachable`: the value arc's colour, said with the value), `center-value` (default: the value), `unit` (after it, smaller), `center-text` (a line under it), `label` (its name and the tooltip's; default `center-text`), `cutout` (the hole, % of the radius, default 70), `height` (`xs` 80, `sm` 120, `md` 160 (default), `lg` 220, `xl` 300 px, `auto`) |
| Properties | `fraction` (the value as a share of the scale, read-only) |
| Accessibility | `role="meter"` with `aria-valuenow`, `-min`, `-max` and `aria-valuetext` (the value, unit and status), named by the label; the tooltip on hover repeats it |
| Parts | `gauge`, `track`, `value`, `zones`, `center`, `tooltip` |
| Reads | `--pf-gauge-color` (no status; default `--pf-chart-1`, then `--accent-pri`), `--pf-chart-status-*` (as `pf-chart`), `--pf-gauge-zone-1` to `-5` (green, amber, red, deeper reds), `--text-color`, `--subtext-color`, `--surface1` |

### `pf-trend`

One metric as a tile: the current value large, the change over the period (an arrow and a signed amount: green when it's an improvement, red when it's a regression) and a sparkline of the recent values.

```html
<pf-trend label="p95 latency" value="182" unit="ms" data="120, 150, 140, 182"></pf-trend>
<pf-trend label="Uptime" value="99.2" unit="%" delta-direction="up-is-good" data="99.8, 99.6, 99.4, 99.2" mode="area"></pf-trend>
```

| | |
|---|---|
| Attributes | `value` (as shown), `unit` (after the value, smaller, and after the change), `data` (the recent values, `3, 5, 4` or JSON), `delta` (the change; default the last value minus the first; 0 hides it), `delta-direction` (`up-is-bad`, the default, or `up-is-good`), `label`, `mode` (`line`, `area`), `status` (the sparkline's health colour), `height` (`xs` 80 to `xl` 300 px, `auto`; default: fits its content, the sparkline filling the rest) |
| Properties | `data` (`number[]`), `change` and `regression` (read-only) |
| Accessibility | A group named by the label; screen readers get "p95 latency: 182 ms, up 62ms, worse" as one sentence, the sparkline being decoration |
| Parts | `tile`, `label`, `value`, `unit`, `delta`, `sparkline` |
| Reads | `--pf-trend-color` (no status; default `--pf-chart-1`, then `--accent-pri`), `--pf-chart-status-*`, `--pf-trend-good`, `--pf-trend-bad`, `--text-color`, `--subtext-color` |

### `pf-health-dot`

A health state as a small glyph: a circle for good, a triangle for a warning, a diamond for bad, so the shape carries the state as well as the colour.

```html
<pf-health-dot status="warning"></pf-health-dot> Switch 2
```

| | |
|---|---|
| Attributes | `status` (`good`, the default; `warning`, or `warn`; `bad`; `disabled`, a grey ring), `size` (`sm` 10px, `md` 16px, `lg` 24px), `label` (its name instead of the state's), `display` (`dot` default; `bar`: a bar down the left edge of its positioned container, such as a `pf-table` cell, still named) |
| Accessibility | An image named "Healthy", "Warning" or "Critical" (or `label`) |
| Parts | `glyph` |
| Reads | `--pf-health-good`, `--pf-health-warning`, `--pf-health-bad` (green, amber, red) |

### `pf-signal-strength`

An RSSI in dBm as one to four bars, coloured by level (or in the text colour), with the dBm after it if asked.

```html
<pf-signal-strength rssi="-62" show-value>Office AP</pf-signal-strength>
```

| | |
|---|---|
| Attributes | `rssi` (dBm: `-62` or `-62 dBm`; none is "No signal"), `thresholds` (the least dBm for one to four bars; default `-85, -75, -67, -60`), `variant` (`status`: green, amber or red by level; `mono`: the text colour), `size` (`sm` 12px, `md` 16px, `lg` 24px), `show-value` |
| Slots | default (text after the bars) |
| Properties | `level` (0 to 4, read-only) |
| Accessibility | The bars are an image named "Signal strength: Good, -62 dBm" (levels: No signal, Poor, Fair, Good, Excellent) |
| Parts | `bars`, `value` |
| Reads | `--pf-signal-good`, `--pf-signal-fair`, `--pf-signal-poor`, `--pf-signal-empty` |
| Helpers | `signalLevel(rssi, thresholds?)`, `SIGNAL_THRESHOLDS`, `SIGNAL_NAMES` |

### `pf-status-bar`

A bar split into coloured segments by share: devices by state, storage by type. The segments are the page's `<data>` elements, so they're in the server HTML.

```html
<pf-status-bar label="Devices">
  <data value="62" data-color="#16a34a" data-value="124 devices">Online</data>
  <data value="38" data-color="#dc2626">Offline</data>
</pf-status-bar>
```

| | |
|---|---|
| Content | `<data>`s: `value` (the percentage), text (the label), `data-color`, `data-value` (shown instead of the percentage, e.g. a count). Read and watched; not rendered |
| Attributes | `size` (`sm` 8px, the default; `md` 12px; `lg` 16px), `tooltip-mode` (`segment`: the hovered segment's; `summary`: one listing all), `no-tooltip`, `show-values` (each segment's label and share inside it, in dark or light text to suit its colour; the bar grows to fit), `segment-gap` (px), `label` |
| Properties | `segments` (`{ percentage, label?, color?, value? }[]`; replaces the page's) |
| Accessibility | A group named by `label`; each segment an image ("Online: 62%"). With tooltips the bar is a Tab stop whose focus shows the summary |
| Parts | `bar`, `segment`, `tooltip` |
| Reads | `--pf-chart-1` to `--pf-chart-8` (segments without a colour), `--surface1`, `--text-color`, `--accent-pri` |
| Helpers | `inkFor(color)` (dark or light text for a hex or `rgb()` background) |

### `pf-icon`

An icon from the registry, drawn as inline SVG in the text colour.

```js
import { registerIcons, BASE_ICONS } from 'pf-elements/icons';
registerIcons(BASE_ICONS);
registerIcons({ star: '<svg viewBox="0 0 24 24"><path d="…"/></svg>' });
```

```html
<pf-icon name="search"></pf-icon>
<pf-icon name="warning" size="1.5rem" label="Warning"></pf-icon>
```

| | |
|---|---|
| Attributes | `name`, `size` (a number in px, default 16; a CSS length; or `xs` 24, `sm` 48, `md` 64, `lg` 72), `label` |
| Registry (`icons.ts`) | `registerIcon(name, svg)`, `registerIcons({ name: svg })` (SVG markup, or `{ viewBox, body }`), `getIcon`, `iconNames`, `BASE_ICONS` (chevrons, arrows, close, check, add, subtract, search, menu, overflow-menu, info, warning, error, settings, external-link, filter, refresh, download, edit, trash; not registered until the app asks). An icon registered after a `pf-icon` asked for it still arrives (`pf-icon-registered` on `window`). The markup is trusted: register only the app's own icons |
| Accessibility | Hidden from screen readers unless it has a `label`, which makes it an image with that name |
| Parts | `svg` |

### `pf-dashboard`

Widgets on a 24-column grid that people drag to move and resize from their corner. A widget dropped on others pushes them down; nothing is pulled up into gaps the owner left. The widgets are the page's elements, so they're in the server HTML.

```html
<pf-dashboard label="Network">
  <section slot="traffic" data-x="0" data-y="0" data-w="12" data-h="3"><h3>Traffic</h3>…</section>
  <section slot="clients" data-x="12" data-y="0" data-w="12" data-h="3"><h3>Clients</h3>…</section>
</pf-dashboard>
```

| | |
|---|---|
| Content | Direct children with a `slot` (the widget's id) and `data-x`, `data-y`, `data-w`, `data-h` (cells; optional `data-min-w`, `data-min-h`, `data-max-w`, `data-max-h`). Widgets are at least 2 by 2. A widget's name is its `aria-label`, `data-label` or first heading |
| Attributes | `readonly` (no moving, resizing or menu), `drag-handle` (a selector: drags start only there), `no-animation`, `fixed-columns` (keep widths until 768px, then stack), `row-height` (80), `gap` (8), `label`, `edit-label`, `remove-label`, `actions-label`, `keys-hint` |
| Properties | `items` (`{ id, x, y, w, h, minW?, minH?, maxW?, maxH? }[]`; replaces the page's places; reading it gives the current layout, people's changes included; the same layout passed back changes nothing), `editable` (read-only) |
| Events | `pf-layout-change` (`{ items, item }`: after a person's move or resize, the whole layout to save and the widget they changed), `pf-item-change` (`{ item }`, one per widget whose place changed), `pf-edit`, `pf-remove` (`{ item }`, from the widget's menu; remove it yourself) |
| Pointer | Drag a widget (not from its links, buttons or fields) to move it: it follows the pointer and a placeholder shows where it lands. Drag the bottom-right corner to resize in whole cells |
| Keyboard | Each widget is a Tab stop (a group named as above, described by `keys-hint`): arrow keys move it a cell, Shift with arrow keys resize it. Each change is announced |
| Narrow screens | Below 768px wide the widgets flow in reading order onto 8 columns (4 below 480px), or stack with `fixed-columns`; the layout can't be changed there, and the full-width layout is kept |
| Parts | `grid`, `widget`, `placeholder`, `resize-handle`, `menu` |
| Reads | `--pf-dashboard-widget-bg`, `--surface1`, `--text-color`, `--accent-pri` |
| Helpers (`dashboard-layout.ts`) | `settle`, `moveItem`, `clampItem`, `collides`, `reflow` |

### `pf-chip-list`

A list of chips people can remove: filters applied, values picked. The chips are the page's `<option>`s, so they're in the server HTML (styled as chips before the script loads, by `pf-chip.css`).

```html
<pf-chip-list label="Filters">
  <option>Site: Office</option>
  <option>Status: Online</option>
  <a href="/filters">Edit filters</a>
</pf-chip-list>
```

| | |
|---|---|
| Content | `<option>`s: the chips (the text, or `label`); not rendered. Anything else goes after the chips |
| Attributes | `size` (`lg`, the default, or `sm`), `overflow` (one line; the chips that don't fit become a `+N` counter whose tooltip lists them; it follows the width), `no-clear-all`, `readonly` (no buttons; the chips stay readable), `disabled` (no buttons, dimmed), `label` (names the list), `remove-label` ("Remove"), `clear-label` ("Clear all") |
| Properties | `chips` (`string[]`; replaces the page's) |
| Events | `pf-remove` (`{ values }`: one chip, or all of them from Clear all). Bubbles and is cancelable: cancel it to keep them (a page that holds the list) |
| Accessibility | A list named by `label`; each chip's button is named "Remove <chip>"; Clear all shows with two or more chips. After a removal focus moves to the next chip's button (or the previous one's), and the removal is announced. The counter is a button named "3 more: a, b, c" |
| Parts | `list`, `chip`, `remove`, `counter`, `clear` |
| Reads | `--text-color`, `--accent-pri` |

### `pf-tree`

A tree: nodes that open and close, with one chosen node, cascading checkboxes or links. The page writes nested `<ul>`s, so the tree is in the server HTML (and shows as nested lists, closed nodes hidden, before the script loads: `pf-tree.css`); the element reads them (and watches for changes) and renders its own `role="tree"` in shadow DOM. Or set `items` from script.

```html
<pf-tree label="Project files">
  <ul>
    <li data-expanded>Design system
      <ul><li data-selected>Tokens</li><li data-value="components">Components<ul><li>Button</li></ul></li></ul>
    </li>
    <li><a href="/research">Research</a></li>
  </ul>
</pf-tree>
<pf-tree label="Files to export" selection="multiple">…</pf-tree>
```

| | |
|---|---|
| Content | A `<ul>` or `<ol>`: each `<li>` is a node, its text (less its own list) the label; `data-value` (default: the label), `data-expanded`, `data-selected`, `data-disabled`, `title` (a tooltip); an `<a href>` makes it a link; its own `<ul>` holds the children. Not rendered |
| Attributes | `label` (names the tree), `selection` (`single` (default), `multiple`: checkboxes that cascade, `none`: navigation only), `size` (`sm`, `md` (default), `lg`: row height and text size) |
| Slots | `header` (above the tree: a heading, a filter field) |
| Tooltips | A node's `tooltip` (`title` in the markup) shows beside its row while a mouse is over it or keyboard focus is on it, and describes the row (`aria-description`) |
| Properties | `items` (`{ value, label, children?, expanded?, selected?, disabled?, href?, tooltip? }[]`; setting it replaces the markup's), `value` (the chosen node's; setting it chooses and reveals the first node with that value), `values` (every checked node's, in tree order) |
| Methods | `expandAll()`, `collapseAll()` |
| Keyboard | One Tab stop (the chosen node, else the first): Down/Up move through visible nodes; Right opens, then moves to the first child; Left closes, then moves to the parent; Home/End; `*` opens the siblings; typing jumps to the next node starting with the letters; Enter and Space choose or check (Enter follows a link) |
| Checks | `multiple`: checking a node checks everything under it (disabled nodes keep theirs); a parent is checked when all its enabled children are, `mixed` when some are (`aria-checked`) |
| Events | `pf-change` (`{ value, values }`), `pf-expand` (`{ value, expanded }`); both bubble |
| Accessibility | `role="tree"` (`aria-multiselectable` for checks), `treeitem`s with `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded`, `aria-selected` or `aria-checked`, `aria-disabled`. Changes to the lists keep what's open and chosen |
| Parts | `tree`, `item`, `toggle`, `checkbox`, `label`, `tooltip` |
| Reads | `--text-color`, `--accent-pri`, `--text-on-accent`, `--pf-tooltip-bg`, `--pf-tooltip-fg`, `--pf-tooltip-max-width`, the motion tokens |
| Helpers | `tree-data.ts`: `readTree()`, `indexTree()`, `visibleIds()`, `cascade()`, `checkState()` |

### `pf-tile`

Plays a tile's entrance once it has scrolled into view, self-contained. The tile is the page's: any markup and look (the site's tile variants stay in the app). The element watches it, marks itself `in-view` once, and brings the entrance rules for the hook classes. It is `display: contents`, so it doesn't change a grid's layout; it watches its first child.

```html
<pf-tile>
  <a href="/articles/design-systems">
    <h2 class="pf-tile__enter">Design systems</h2>
    <div class="pf-tile__zoom"><img src="cover.jpg" alt="…"></div>
  </a>
</pf-tile>
```

| | |
|---|---|
| Shadow DOM | One default slot; `:host { display: contents }` |
| Slots | Default: one tile, usually a link |
| Classes | Hooks in the tile's own markup. `pf-tile__zoom`: settles from a 1.3 zoom over 4s once in view. `pf-tile__enter`: slides in from the left once in view. Shadow DOM can't style past its slot's direct children, so the element installs these rules once in the document (or the shadow root it is in), as an adopted stylesheet. They exist only once the element is defined, so nothing is left zoomed or hidden without JavaScript; reduced motion shows the settled state |
| Attributes | `threshold`: how much of the tile must be visible, 0–1 (default 0.5). `in-view` (`inView`): set once, reflected |
| Events | `pf-in-view`, once, when the tile comes into view; doesn't bubble |
| Reads | `--ease-out-expo`, `--ease-out-cubic`, `--duration-slow` |
| Before the script | `pf-tile.css` gives the tag `display: contents`; the tile shows settled |

### `pf-sidebar`

A collapsible sidebar beside the page, self-contained: the elements render their own panel, header, toggle, backdrop, resize handle, rows and submenus in shadow DOM, and the page only places the tags and its content in named slots (React re-rendering those children is safe: nothing is moved). Menus are plain navigation lists (`aria-current="page"` on the current link), not ARIA menus; submenus are `<details>`. Before the elements load, only the page shows if the host has `pf-sidebar:not(:defined) > :not([slot="page-content"]) { display: none }` (the site's `styles/index.scss` does).

```html
<pf-sidebar id="docs" open label="Docs" heading="Docs" resizable storage-key="docs-width">
  <pf-sidebar-menu label="Guides">
    <pf-sidebar-item href="/start" label="Start" badge="3" active><svg slot="icon">…</svg></pf-sidebar-item>
    <pf-sidebar-submenu label="Tokens" open>
      <pf-sidebar-item href="/tokens/colour" label="Colour"></pf-sidebar-item>
    </pf-sidebar-submenu>
  </pf-sidebar-menu>
  <pf-sidebar-menu slot="sidebar-footer">…</pf-sidebar-menu>
  <main slot="page-content">The page</main>
</pf-sidebar>

<pf-sidebar-trigger target="docs" label="Docs"></pf-sidebar-trigger>
```

| | |
|---|---|
| Slots | `sidebar-header` (beside the heading and toggle), `sidebar-content` (unslotted children go here too), `sidebar-footer`, `page-content` (the page beside it). |
| Attributes | `open` (reflected); `side` (`left`, `right`); `mode` (`push`: the page moves aside; `over`: it lies over the page); `collapsible` (`icon`: a 3.5rem rail, `offcanvas`: gone and inert, `none`); `backdrop` (with `over`: the page is inert, Esc and a click outside close it); `size` (`menu` 16rem, `xs` … `xl` 320–700px; `--pf-sidebar-width` overrides it); `label` (the nav landmark's name, default "Sidebar"); `heading`; `hide-trigger`; `flush` (no content padding); `resizable` (can be turned on and off), `min-width`, `max-width` (CSS lengths, default 12rem and 32rem; `none` for no limit), `storage-key` (localStorage; give each sidebar its own, a shared one warns) |
| Behaviour | Its header toggle, `<pf-sidebar-trigger>`s (by `target`, or inside it without one) and any element with `data-sidebar="<id>"` toggle it; it keeps their expanded state in step (`aria-expanded`, and `aria-controls` on `data-sidebar` elements). Opening it over the page, or out from off canvas, moves focus to its first focusable content; closing returns focus to the trigger that opened it. Collapsing closes submenus and expanding reopens the same ones; on the rail top-level rows get `rail` (labels hidden but named, badges as dots, a first letter where there is no icon) and a submenu opens as a flyout (Esc or a click outside closes it). A link chosen while it lies over the page closes it. Esc closes a sidebar over the page, or an off-canvas one the focus is in, unless the focus is in a dialog or popover (which owns Esc). The handle drags, or takes arrow keys (16px, 4px with Shift), Home and End; the width never exceeds the space the sidebar is in. Below 40rem a pushing sidebar starts collapsed and opens over the page with a backdrop. Sidebars nest: put one in another's `page-content`. The host gets `--pf-sidebar-left` or `--pf-sidebar-right`: the room the panel takes in px, for fixed elements in the page (which don't follow its width). |
| Methods | `show(opener?)`, `close()`, `toggle(opener?)`; `open`, `overlays`, `modal` |
| Events | `pf-toggle` (`detail.open`); `pf-resize` (`detail.width`, px). Neither bubbles. |
| Parts | `panel`, `header`, `content`, `footer`, `trigger`, `resize`, `backdrop`, `inset` |
| Reads | `--surface1`, `--surface2`, `--text-color`, `--text-color-inv`, `--subtext-color`, `--accent-pri`, `--ease-out-cubic`, `--duration-base`, `--duration-fast`; layout: `--pf-sidebar-top` (sticky offset), `--pf-sidebar-height`, `--pf-sidebar-rail`, `--pf-sidebar-width` |

The rows:

| Element | Attributes | |
|---|---|---|
| `<pf-sidebar-menu>` | `label` | A list of rows, named by its label (hidden on the rail). |
| `<pf-sidebar-item>` | `href`, `target`, `label` (or its text), `badge`, `active`; slot `icon` | A link with `href` (`aria-current="page"` when `active`), otherwise a button (listen for `click`). Links are plain links: a full page load, not client-side routing. |
| `<pf-sidebar-submenu>` | `label`, `badge`, `open` (reflected), `active`; slot `icon`, default slot for items | Fires `pf-toggle` (`detail.open`, doesn't bubble). `active` shows on the row while it is closed. |
| `<pf-sidebar-trigger>` | `target`, `label` (default "Toggle sidebar"); `expanded` and `side` are set by the sidebar | A button (part `button`; slot for your own content, the sidebar icon by default). |

### `pf-resizable`

Panels side by side, or stacked, with handles between them that drag their sizes: split views, an editor beside a preview, a list above its details. Three elements; the group owns all the behaviour, the panel and handle own their own attributes and markup (a handle adds its grip, role, label and focusability itself). Only the panels' content is yours. Before JavaScript the panels share the space equally; each takes its `default-size` as soon as the elements load.

```html
<pf-resizable direction="horizontal" storage-key="editor">
  <pf-resizable-panel id="files" default-size="25" min-size="15" max-size="40" collapsible>…</pf-resizable-panel>
  <pf-resizable-handle label="Resize files" grip></pf-resizable-handle>
  <pf-resizable-panel id="code">…</pf-resizable-panel>
</pf-resizable>
```

| | |
|---|---|
| Markup | `<pf-resizable-panel>` and `<pf-resizable-handle>` direct children, alternating, a panel first and last (it warns otherwise). A handle resizes the panels on either side of it. Groups nest: put one in a panel. |
| Group attributes | `direction` (`horizontal`, `vertical`; reflected), `storage-key` (sizes kept in localStorage) |
| Panel attributes | Sizes in percent of the group: `default-size` (leave it out and the panel takes the space left over), `min-size` (10), `max-size` (100), `collapsible`, `collapsed-size` (0). Changing them later takes effect and keeps the panel's size. Give panels a stable `id` (one is generated otherwise): sizes are remembered by it, and a panel that is removed and comes back with the same `id` keeps its size. The panel sets `role="group"` unless it has a role. |
| Handle attributes | `label` (its accessible name, e.g. "Resize files"), `grip` (a small grip in the middle) |
| Behaviour | Dragging a handle moves size between its two panels, within both panels' bounds; meanwhile the handle has `data-dragging` and `<html>` has `data-pf-resizing` (the page-wide cursor). Keys on a focused handle: arrows 5% (1% with Shift), Home (the previous panel to its minimum, or collapsed) and End (to its maximum), Enter collapses or expands the collapsible panel beside it. A double click resets both panels to their default sizes. A collapsible panel dragged within 2% of its minimum snaps shut (`data-collapsed`), and its space goes to its neighbour. The group keeps each handle's `aria-orientation` (vertical between panels side by side), `aria-controls` and `aria-valuenow`/`min`/`max` (the previous panel's size). Panels added or removed later are picked up. |
| Properties and methods | Group: `sizes` (every panel's `{ id, size, collapsed, collapsible, minSize, maxSize }`, in order), `collapse(id)`, `expand(id)`. Panel: `size`, `collapsed`, `collapse()`, `expand()`. |
| Events | Group: `pf-resize` (`detail.panels`, as `sizes`) on any change; `pf-collapse` (`detail.id`, `detail.collapsed`). Panel: `pf-resize` (`detail.size`), `pf-collapse` (`detail.collapsed`). None bubbles. |
| Reads | `--surface2`, `--surface3`, `--accent-pri`, `--duration-fast`, `--ease-out-cubic` |

The size math is `resize-controller.ts` (no DOM, no Lit), exported as `ResizeController` for other layouts.

On purpose: a collapsed panel's space goes to its neighbour, rather than leaving a gap; panels shrink to make room for the handles, so a `flex: 0 0 <n>%` layout doesn't overflow by the handles' width; and a handle between panels side by side has `aria-orientation="vertical"`, which is what ARIA means by it (not the group's direction).

### `pf-canvas` and `pf-canvas-tile`

A canvas of tiles: an answer, a report or a dashboard, in one column or a grid. Self-contained (shadow DOM); the tiles are the page's own children. It sizes to its container, not the screen: the canvas is a CSS container named `pf-canvas` and each tile one named `pf-canvas-tile`, so the same tiles fit a chat message, a wide panel or a phone, and what a tile holds can follow the tile's width (`@container pf-canvas-tile (min-width: 30rem) { … }`). For tiles the visitor drags and resizes, use `pf-dashboard`.

```html
<pf-canvas heading="What has been built for data-heavy products?" layout="grid" loading>
  <pf-canvas-tile heading="Monitoring dashboard" span="2">…</pf-canvas-tile>
  <pf-canvas-tile heading="Data tables">…</pf-canvas-tile>
  <p slot="empty">Answers show here.</p>
</pf-canvas>
```

| | |
|---|---|
| `pf-canvas` | `heading` (names the region; or the `title` slot), `label` (its name without a heading, default "Answer"), `layout` (`column` default, `grid`: as many columns as fit, each at least `--pf-canvas-tile-min`), `loading` (more tiles are coming: `aria-busy`, a status "Loading the answer", `placeholders` placeholder tiles after the tiles so far, default 2). Slots: default (tiles), `title`, `actions`, `empty` (shown with no tiles and nothing loading). Parts `canvas`, `header`, `title`, `actions`, `tiles`, `placeholder`. Reads `--pf-canvas-gap` (1rem), `--pf-canvas-tile-min` (16rem) |
| `pf-canvas-tile` | `heading` (names the `article`; or the `title` slot), `span` (`1` default, `2` where two columns fit in a 34rem canvas, `full` the row), `flush` (no padding: an image or chart edge to edge). Fades in when it arrives (not with reduced motion). Slots: default, `title`, `actions`. Parts `tile`, `header`, `title`, `actions`, `body`. Reads `--pf-canvas-tile-bg`, `--pf-canvas-tile-padding` (1rem), `--token-surface-1`, `--token-border-muted`, `--token-radius-md` |
| Streaming | Append tiles as they arrive and keep `loading` on until the last; the placeholders follow the tiles. |
| A chat answer | In a `pf-prompt-container`, put the canvas in the answer's slot: `<pf-canvas slot="message-<id>">`. For a canvas beside the thread, put it in a `pf-resizable` panel next to the container, in a `resizable` `pf-side-panel` widened with `width`. The demo is Storybook's "Prompt/Chat panel" and the example app's Prompt page (mock data). |

### Prompt: `pf-prompt-container`, `pf-prompt-thread`, `pf-prompt-input`, `pf-prompt-message`

A conversation with an assistant. The container is the whole thing (New thread button, thread, message box); the thread, box and message work on their own too. An assistant's text is Markdown, rendered by `markdown.ts` into Lit templates: nothing in the text becomes HTML, and links keep only `http(s)`, `mailto` and same-site addresses, so no sanitiser is needed.

```html
<pf-prompt-container assistant-name="Guide" editable>
  <p slot="empty">Ask about the components.</p>
</pf-prompt-container>
<script type="module">
  const chat = document.querySelector('pf-prompt-container');
  chat.addEventListener('pf-submit', async ({ detail }) => {
    chat.loading = true;
    const stream = await ask(detail.value);           // the page's own call
    chat.loading = false;
    await chat.addMessage('assistant', '');
    for await (const chunk of stream) await chat.appendToLastMessage(chunk);
  });
</script>
```

| | |
|---|---|
| Message | `PromptMessage`: `{ id, role: 'user' \| 'assistant', content, name?, timestamp?, loading?, error?, errorMessage?, score?: -1 \| 0 \| 1 }` |
| `pf-prompt-container` | `messages` (property), `placeholder`, `assistant-name`, `error-text`, `loading` (the assistant types; the box's button stops), `disabled`, `no-new-thread`, `new-thread-label`, `max-message-length` (2000), `no-vote`, `no-copy`, `editable`, `animation`. Methods `addMessage(role, content)`, `appendToLastMessage(content)` (false unless the last message is the assistant's), `newThread()`, `setSendEnabled(enabled)`, `focusInput()`. Sending adds the user's message and holds the next send until the answer starts or `loading` ends (a held send keeps its text). Events `pf-submit {value}`, `pf-stop`, `pf-new-thread`, and the messages' events; an edit puts the text back in the box. Slots `header`, `footer`, `empty`, and `message-<id>` (passed on to the thread). Parts `header`, `thread`, `input` |
| `pf-prompt-thread` | `messages`, `loading`, `no-auto-scroll`, `assistant-name` ("Assistant"), `no-vote`, `no-copy`, `editable`, `animation` (`words` default, `fade`, `none`), `conversation-id` (change it with a different saved conversation, so its history doesn't animate). The first `messages` (and the first after `conversation-id` changes) is history and shows at once; later assistant messages use `animation`. Votes are kept in `messages`. Methods `scrollToBottom()`, `scrollLastMessageToTop()`. Messages are a `role="log"`. Slots `empty`, default (the page's own messages, after), `message-<id>` (the page's own content inside the message with that `id`, before its text: a rich answer such as a `pf-canvas`; it stays the page's, so a framework keeps rendering it). Parts `scroller`, `messages`. Reads `--pf-prompt-thread-gap` |
| `pf-prompt-input` | `label` (or the `label` slot), `accessible-label` (else the placeholder names it), `hint-text`, `info-text`, `error-text`, `placeholder`, `max-height` (240px; it grows to it), `max-length` (2000, `0` none; over it the box is invalid and won't send), `in-progress` (the button stops), `value`, `disabled`. Enter sends, Shift+Enter breaks the line. `send()`. Events `pf-change {value}`, `pf-submit {value}` (cancelable: cancelled, the text stays), `pf-stop`. Slots `label`, `actions-start`, `actions-end`, `footer`. Parts `box`, `textarea`, `send`, `error`. Reads `--pf-prompt-input-bg` |
| `pf-prompt-message` | `sender` (`user` default, `assistant`), `content` (set it again with more text to stream: added words join the reveal, other text starts again), `name`, `loading` (typing), `error`, `error-message`, `score`, `votable`, `copyable` (assistant), `editable` (user), `message-id`, `animation` (`words`, `fade`, `none`; reduced motion shows text at once). Events, bubbling and composed: `pf-copy {messageId, content}` (before the clipboard write; "Copied" shows when it worked), `pf-vote {messageId, score}` (the new score; the current vote again clears it), `pf-retry {messageId}`, `pf-edit {messageId, content}`. Default slot: the page's own content, in the server HTML or a rich answer (the thread's `message-<id>` slots land here). An assistant's message with no `content` has no copy button. Parts `message`, `name`, `bubble`, `content`, `actions`, `error`. Reads `--pf-prompt-bubble` (default `--token-surface-1`), `--pf-tooltip-bg`, `--pf-tooltip-fg` (the action labels) |

## Helpers

| Export | File | |
|---|---|---|
| `PfEnhancer` | `base.ts` | Base class for light-DOM elements (`pf-resizable`): reactive properties, no template |
| `cssVar(el, name)` | `env.ts` (also from `base.ts`) | Reads a CSS variable (`""` when unset) |
| `prefersReducedMotion()` | `env.ts` (also from `base.ts`) | |
| `setSoundPlayer(fn)`, `playThemeSound(el, variable, sound?)` | `sound.ts` | The host's sound player, and a themed call to it |
| `nextIndex(key, index, count, { cols, ctrl })` | `keys.ts` | Arrow, Home and End navigation for one-Tab-stop groups |
| `placeBeside(...)`, `placePanel(trigger, panel, side, align, gap)`, `hasAnchorPositioning()` | `place.ts` | Placing a popover or tooltip beside its trigger where CSS anchor positioning is missing |
| `rangeProgress(input)` | `pf-slider-progress.ts` | The `--pf-progress` value for a range input (safe on the server) |
| `clampPosition({ x, y })` | `pf-joystick.ts` | |
| `ResizeController` | `resize-controller.ts` | The size math of `pf-resizable` (drags, nudges, collapsing, localStorage), with no DOM |
| `easing`, `duration`, `cssEasing`, `cssDuration`, `motionCssVars` | `motion.ts` | Motion tokens; the site re-exports them from `lib/tokens/motion.ts` |
| `renderMarkdown(text)`, `renderInline(text)`, `safeHref(url)` | `markdown.ts` | Markdown to Lit templates with no HTML from the text (the assistant's messages) |
| `copyText(text)` | `pf-prompt-message.ts` | Copies to the clipboard, with the hidden-textarea fallback |

## Adding a component

- Extend `PfComponent` (`component.ts`): the element renders its markup and styles in shadow DOM, and the page's content goes in through slots. Read settings from attributes and CSS variables, never from the app.
- Keep a CSS file here only for the tag before its script loads (`:not(:defined)`); the site imports it in `pages/_app.tsx`.
- Choosing between a theme's variants (which tile, which footer) is the app's job, not the library's.
- Write its section above (markup, classes, attributes, events, variables) and add its JSX type to `types/pf-elements.d.ts` (the app's typing, not the library's).
- Add an element only for behaviour HTML and CSS can't give.

## Design tokens

The elements read design tokens: CSS custom properties named `--token-*` (and `--chart-*` for chart colours), in three tiers.

- **Primitives** are raw values with no usage context: the colour palette (`--token-color-base-<hue>-<step>`), the font families, the pixel space scale (`--token-space-<n>`). Elements never read them directly.
- **Semantic** tokens say where a value is used: text (`--token-text-foreground`, `-muted`, `-error` …), surfaces (`--token-surface-background`, `-foreground`, `-0` to `-2`, `-overlay`), states (`--token-state-<success|warning|error|active|info|disabled>-<foreground|background|accent>`), borders, radii, shadows, type sizes, weights, transitions, z-index. Dark mode reassigns these.
- **Component** tokens belong to one kind of element and refer to semantic ones: input, button, card, menu, sidebar, feedback, table, chart.

`tokens.css` declares them: light values on `:root`, dark ones under `[data-theme='dark']` (on any element: everything referring to another token is declared again there, so it resolves against the dark values wherever the attribute sits), `.density-sm` and `.density-md` (input heights for every field inside), and `[data-theme-switching]` (no transitions while set, so a theme swap paints in one step). It is written from the catalogue in `tokens.ts` by `yarn tokens:css`; `tests/unit/element-tokens.test.ts` fails while it's stale, a reference points at a missing token, or a name repeats.

The elements read a token first and the site's theme variable after it (`var(--token-text-foreground, var(--text-color, …))`). A page that loads `tokens.css` (the example app, Storybook) gets the tokens; the site doesn't load it, so it keeps its CMS theme.

| Theme variable | Token |
|---|---|
| `--text-color` | `--token-text-foreground` |
| `--subtext-color` | `--token-text-muted` |
| `--accent-pri` | `--token-state-active-accent` |
| `--accent-sec` | `--token-color-brand-primary` |
| `--body-background-color` | `--token-surface-background` |
| `--surface1` | `--token-surface-1` |
| `--surface2` | `--token-surface-0` |
| `--surface3` (lines) | `--token-border-muted` |
| `--text-on-accent` | `--token-color-brand-primary-foreground` |
| `--text-color-inv` | `--token-text-inv` |
| `--text-accent` | `--token-text-active` |
| `--button-primary-bg`, `--button-primary-text` | `--token-button-primary-background`, `--token-button-foreground-inv` |
| `--button-secondary-bg`, `--button-secondary-text` | `--token-surface-1`, `--token-text-foreground` |
| `--button-default-bg`, `--button-default-text` | `--token-surface-foreground`, `--token-text-foreground` |

Component tokens, read with the current values as fallbacks:

| Element | Tokens |
|---|---|
| Fields (`pf-field`, the inputs (`pf-input` and the rest), and the field box of `pf-select`, `pf-search`, `pf-time-range-picker`, `pf-list-selector`, `pf-table`'s filter) | `--token-input-background`, `-border-color`, `-radius`, `-color`, `-focus-border-color`, `-disabled-bg`, `-disabled-color`; `pf-field` also `--token-input-height` and `--token-input-py` (so `.density-sm` and `.density-md` resize it; textareas and multiple selects keep their own height), `--token-input-px-lg`, `--token-border-error` |
| `pf-button` | `--token-button-radius`, `--token-button-py-<sm\|md\|lg>`, `--token-button-px-<sm\|md\|lg>`, `--token-button-primary-background`, `--token-button-foreground-inv` |
| `pf-card` | `--token-card-background`, `--token-card-radius`, `--token-card-border` (outline), `--token-shadow-1` |
| `pf-menu` | `--token-menu-background`, `--token-menu-radius`, `--token-menu-item-radius`, `--token-shadow-lg` |
| `pf-sidebar` | `--token-sidebar-background`, `-foreground`, `-border`, `-active-background`, `-active-foreground`, `-item-padding` |
| `pf-message` | `--token-feedback-<type>-background`, `-foreground`, `-accent` (the icon), `--token-message-radius` |
| `pf-badge` | `--token-state-<type>-accent` (high), `-background` and `-foreground` (low), `--token-state-disabled-*`, `--token-badge-radius` |
| `pf-table` | `--token-table-row-selected-background` |
| `pf-dialog`, `pf-popover`, `pf-tooltip`, `pf-toaster`, `pf-time-range-picker` | `--token-surface-foreground`, `--token-surface-overlay` and `--token-text-inv` (tooltip), `--token-shadow-2`, `-3`, `-lg` |
| `pf-chart` | the chart palettes and chrome (below) |

### `pf-token-editor`

An editor for the tokens' values: every token from the catalogue, grouped by tier and group, with a control by type (a colour picker and the value for colours, a weight select, a text field for sizes, shadows and the rest; every value field suggests references to tokens of the same type). It changes values only: tokens are not added, renamed or moved.

```html
<pf-token-editor></pf-token-editor>
```

| | |
|---|---|
| Attributes | `target` (a selector for the element the Light/Dark and density switches set; default `html`), `storage-key` (where changes persist; default "pf-token-overrides"; empty: not kept), `label` ("Design tokens") |
| Properties | `overrides` (`{ light, dark }`: changed values by token name) |
| Methods | `importJson(text)` |
| Live | Changes go in a stylesheet after `tokens.css` (`:root` for light, `[data-theme='dark']` for dark), so every element on the page follows at once. Light and Dark edit their own values (dark falls back to light where dark mode leaves a token alone) and set `data-theme` on the target; LG, MD and SM set the density class |
| Finding | A search over names and values (opening every group with a match), "Changed only", a reset button on each changed token and Reset all |
| Contrast | The main text and background pairs (text on the background and on cards, inputs, buttons, brand, each message type, the active state), measured from the page's resolved colours against WCAG AA (4.5:1); failures are marked |
| Export | Copy CSS, Copy JSON, Download JSON (W3C Design Tokens: a group per scheme, references as `{token-…}` aliases), Import JSON (the same, or `{ light, dark }`; unknown tokens are skipped and counted) |
| Events | `pf-change` (`{ overrides }`; bubbles) |
| Where | The example app's Tokens button opens it at the side; in Storybook, the toolbar's Token editor shows it beside any story, with Scheme and Density beside it |
| Parts | `header`, `toolbar`, `contrast`, `group`, `row`, `name`, `value`, `swatch`, `reset`, `footer` |
| Reads | `--pf-token-editor-bg`, `--pf-token-editor-fg` (default: the surface and text tokens) |
