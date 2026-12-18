# Example app

The component library on plain HTML pages, with no framework, the way a page that only loads the
elements would use them. There is one page per category.

Pages follow the library's categories (the `@category` in each element's JSDoc, and Storybook's groups):

| Page | Components |
| --- | --- |
| `forms.html` | Actions and form controls: button, reload button, button group and switch, one form that submits (inputs, select, search, slider, grid picker, joystick, time range picker, list selector, checkboxes, radios, colour), chip list, inline edit, removable chip, control group |
| `navigation.html` | Tabs, tree, nav list, stepper (and its read-only form), section nav, sidebar, breadcrumb |
| `overlays.html` | Dialog, side panel, popover, tooltip, toaster, menu (click, hover, listbox, persistent, a trigger elsewhere on the page) |
| `data.html` | Table and filter form, charts, gauge and trend, status indicators (health dot, signal strength, status bar), icon, progress bar |
| `feedback.html` | Message, ticker, relative time, empty state, loading, badge, skeleton |
| `layout.html` | Resizable panels, tile, dashboard, list item, source and destination, layout, accordion, header, card, description list |
| `decoration.html` | Avatar and avatar group, chip |
| `prompt.html` | A conversation with an assistant: container, thread, message box, messages |

Every component is a custom element; the page it's on depends only on what it's for.

```bash
yarn examples        # http://localhost:5180
yarn build-examples  # into examples/vanilla/dist (CI builds it)
```

`src/main.ts` is the shell every page shares. It registers the library (`elements/components`),
loads its stylesheets and writes a theme's CSS variables (pick one in the header). It also keeps a
log of the `pf-*` events the components fire (bottom right). Each page holds its components'
markup as plain HTML. Where a page has to answer an event, a small module script does it: the
reload buttons' work, removing a chip, or the listbox menu's choice.

Each component on its own, with every attribute as a control, is in Storybook (`yarn storybook`).
Its behaviour in a real browser is tested by the Playwright specs beside it,
`elements/components/test/<tag>.e2e.ts` (`yarn test:elements`).
