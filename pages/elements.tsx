import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import TextInput from "../components/base/form/TextInput";
import CheckboxInput from "../components/base/form/checkbox-input";
import SelectInput from "../components/base/form/select-input";
import ColorInput from "../components/base/form/color-input";
import ColorInputContrast from "../components/base/form/color-input-contrast";
import type { ResizablePanelEntry } from "../elements/components/pf-resizable";
import { useToast } from "../lib/toast";
import PostTileReone from "../components/tile/post-tile-reone";
import PostTileMonks from "../components/tile/post-tile-monks";
import PostTileCs from "../components/tile/post-tile-cs";
import PostTileFunky from "../components/tile/post-tile-funky";
import PostTileImg from "../components/tile/post-tile-img";
import PostTileColabs from "../components/tile/post-tile-colabs";
import PostTileFormFun from "../components/tile/post-tile-formfun";
import PostTileMount from "../components/tile/post-tile-mount";
import PostTileOnto from "../components/tile/post-tile-onto";
import PostTileOnto2 from "../components/tile/post-tile-onto2";
import PostTileListImg from "../components/tile/post-tile-list-img";
import PostTileText from "../components/tile/post-tile-text";
import PostTileProjects from "../components/tile/post-tile-projects";
import type { PostTileProps } from "../components/tile/types";
import type { GetStaticProps } from "next";
import Layout from "../components/layout";
import ScrollContainer from "../components/utils/scroll-container";
import SEOMeta from "../components/seo/seo-meta";
import { getGlobalProps } from "../lib/contentful/global";
import { getTaggedArticles } from "../lib/contentful/api";
import { catalogId } from "../lib/a2ui/catalog";
import { sampleMessages } from "../lib/a2ui/sample";
import type { A2uiMessage, Issue } from "../lib/a2ui/surface";
import type { ArticleSummary } from "../lib/blocks/types";

interface ElementsPreviewProps {
  messages: A2uiMessage[];
  articles: Record<string, ArticleSummary>;
  id: string;
}

const TYPES = ["default", "primary", "secondary", "transparent"] as const;
const SIZES = ["sm", "md", "lg"] as const;

/** A small arrow for the slot examples. */
function ArrowIcon({ flip = false, slot }: { flip?: boolean; slot?: string }) {
  return (
    <svg slot={slot} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={flip ? { scale: "-1 1" } : undefined}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** Every Button type, size and effect, as links and buttons. */
function ButtonSection() {
  return (
    <section aria-labelledby="buttons" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="buttons" className="text-2xl font-bold">Button</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-button&gt;</code> renders a native <code>&lt;button&gt;</code> (an action) or, with <code>mode=&quot;link&quot;</code>, an{" "}
        <code>&lt;a&gt;</code> (goes somewhere; same-site links go through the router). It plays the theme&apos;s click sound (turn on Audio in the theme editor).
      </p>
      {[
        { title: "Types", effect: undefined },
        { title: "Types with the wipe", effect: "wipe" as const },
      ].map(({ title, effect }) => (
        <div key={title} className="flex flex-col gap-2">
          <h3 className="text-sm text-[var(--subtext-color)]">{title}</h3>
          <div className="flex flex-wrap gap-3 items-center">
            {TYPES.map((type) => (
              <pf-button key={type} variant={type} effect={effect}>{type}</pf-button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm text-[var(--subtext-color)]">Slots: icon, label, children, iconAfter</h3>
        <div className="flex flex-wrap gap-3 items-center">
          <pf-button variant="primary"><ArrowIcon slot="icon" flip />Icon before</pf-button>
          <pf-button variant="secondary">Icon after<ArrowIcon slot="icon-after" /></pf-button>
          <pf-button effect="wipe" variant="primary"><ArrowIcon slot="icon" flip />Both<ArrowIcon slot="icon-after" /></pf-button>
          <pf-button label="Next" variant="default"><ArrowIcon slot="icon" /></pf-button>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm text-[var(--subtext-color)]">Sizes</h3>
        <div className="flex flex-wrap gap-3 items-center">
          {SIZES.map((size) => (
            <pf-button key={size} size={size} variant="primary">{`Size ${size}`}</pf-button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm text-[var(--subtext-color)]">Links, disabled, own sound</h3>
        <div className="flex flex-wrap gap-3 items-center">
          <pf-button mode="link" href="/elements#buttons" variant="secondary" effect="wipe">Link (browser)</pf-button>
          <pf-button mode="link" navigation="router" href="/elements#buttons" variant="secondary" effect="wipe">Link (router)</pf-button>
          <pf-button variant="primary" disabled>Disabled</pf-button>
          <pf-button variant="default" sound="marimba">Marimba</pf-button>
        </div>
      </div>
    </section>
  );
}

/** The form inputs: native controls in `pf-field` markup, and `<pf-slider>` (self-contained). */
function FormSection() {
  const [text, setText] = useState("Hello");
  const [on, setOn] = useState(true);
  const [choice, setChoice] = useState("medium");
  const [color, setColor] = useState("#5762ff");
  const [amount, setAmount] = useState(40);
  useEffect(() => {
    import("../elements/components/pf-slider");
  }, []);
  return (
    <section aria-labelledby="form-inputs" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="form-inputs" className="text-2xl font-bold">Form inputs</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Native controls styled by <code>pf-field</code> CSS. <code>&lt;pf-slider&gt;</code> renders its own label, filled track and value
        (a native range input in shadow DOM) and fires <code>pf-change</code>.
      </p>
      <div className="flex flex-col gap-3 max-w-sm">
        <TextInput label="Text" value={text} onChange={setText} />
        <CheckboxInput label="Checkbox" checked={on} onChange={setOn} />
        <SelectInput label="Select" value={choice} options={["small", "medium", "large"]} onChange={setChoice} />
        <ColorInput label="Colour" value={color} onChange={setColor} />
        <ColorInputContrast label="Colour with contrast" value={color} onChange={setColor} contrastAgainst="#000000" contrastLabel="body text" />
        <pf-slider label="Slider" value={amount} onpf-change={(e: CustomEvent<{ value: number }>) => setAmount(e.detail.value)} />
        <pf-slider label="With a suffix and step" value={amount} step={5} suffix="%" onpf-change={(e: CustomEvent<{ value: number }>) => setAmount(e.detail.value)} />
        <pf-slider label="Hidden label" hide-label value={amount} onpf-change={(e: CustomEvent<{ value: number }>) => setAmount(e.detail.value)} />
        <pf-slider label="Disabled" value={70} disabled />
      </div>
    </section>
  );
}

/** The theme editor's own controls: tabs, a position grid and a joystick. */
function EditorControlsSection() {
  const [position, setPosition] = useState("3-4");
  const [stick, setStick] = useState({ x: 50, y: 50 });
  const [breakpoint, setBreakpoint] = useState("sm");
  useEffect(() => {
    import("../elements/components/pf-tabs");
    import("../elements/components/pf-grid-picker");
    import("../elements/components/pf-joystick");
  }, []);
  return (
    <section aria-labelledby="editor-controls" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="editor-controls" className="text-2xl font-bold">Editor controls</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-tabs&gt;</code> renders its tab list from its <code>&lt;pf-tab-panel&gt;</code>s;{" "}
        <code>&lt;pf-grid-picker&gt;</code> renders its label, radio grid and sliding dot;{" "}
        <code>&lt;pf-joystick&gt;</code> renders its pad, knob and value, with dragging (mouse, touch, pen) and arrow keys.
      </p>
      <pf-tabs label="Breakpoint" onpf-change={(e: CustomEvent<{ value: string }>) => setBreakpoint(e.detail.value)}>
        <pf-tab-panel value="sm" label="Small" active>
          <p className="text-xs">Controls for small screens</p>
        </pf-tab-panel>
        <pf-tab-panel value="md" label="Medium">
          <p className="text-xs">Controls for medium screens</p>
        </pf-tab-panel>
        <pf-tab-panel value="lg" label="Large">
          <p className="text-xs">Controls for large screens</p>
        </pf-tab-panel>
        <pf-tab-panel value="xl" label="XL" disabled>
          <p className="text-xs">Not yet</p>
        </pf-tab-panel>
      </pf-tabs>
      <p className="text-xs text-[var(--subtext-color)]">Selected: {breakpoint}</p>
      <pf-tabs label="Mail" variant="line" size="md">
        <pf-tab-panel value="inbox" label="Inbox" active>
          <p className="text-sm">The line variant: an indicator slides to the selected tab.</p>
        </pf-tab-panel>
        <pf-tab-panel value="drafts" label="Drafts">
          <p className="text-sm">The counts come in the <code>tab-inbox</code> and <code>tab-drafts</code> slots.</p>
        </pf-tab-panel>
        <span slot="tab-inbox" className="pf-badge pf-badge--low">12</span>
        <span slot="tab-drafts" className="pf-badge pf-badge--low">2</span>
      </pf-tabs>
      <pf-tabs label="Settings" layout="vertical" size="md">
        <pf-tab-panel label="General">
          <p className="text-sm">Vertical tabs sit beside the panel; Up and Down move between them.</p>
        </pf-tab-panel>
        <pf-tab-panel label="Advanced">
          <p className="text-sm">A panel without a <code>value</code> is named by its position.</p>
        </pf-tab-panel>
      </pf-tabs>
      <div className="max-w-xs">
        <pf-grid-picker label="Text position" cols={6} rows={6} value={position} onpf-change={(e) => setPosition(e.detail.value)} />
        <p className="text-xs text-[var(--subtext-color)]">Selected: {position}</p>
      </div>
      <div className="max-w-xs">
        <pf-grid-picker
          label="Hero layout"
          cols={6}
          rows={4}
          value="1-1"
          highlights={JSON.stringify([
            { name: "Text", color: "#3b82f6", cells: ["1-1", "1-2", "1-3"], detail: "3×1" },
            { name: "Image", color: "#a855f7", cells: ["2-3", "2-4", "3-3", "3-4"], detail: "2×2" },
          ])}
        />
      </div>
      <pf-joystick label="Gradient position" x={stick.x} y={stick.y} onpf-change={(e) => setStick(e.detail)} />
    </section>
  );
}

/** Dialogs and side panels (`<pf-dialog>`, `<pf-side-panel>`: plain tags, each renders its own native <dialog>) and toasts (`<pf-toaster>`, fed by the toaster service through `useToast()`). */
function OverlaysSection() {
  const [dialog, setDialog] = useState(false);
  const [panel, setPanel] = useState(false);
  const [leftPanel, setLeftPanel] = useState(false);
  const toast = useToast();
  useEffect(() => {
    import("../elements/components/pf-dialog");
  }, []);
  return (
    <section aria-labelledby="overlays" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="overlays" className="text-2xl font-bold">Dialogs and toasts</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-dialog&gt;</code> and <code>&lt;pf-side-panel&gt;</code> render their own native <code>&lt;dialog&gt;</code>: modal (page inert, focus kept
        inside) or a panel beside the page. Toasts come from the toaster service: one <code>&lt;pf-toaster&gt;</code> per corner renders them, holds a toast while it is focused (and hovered, here), and can offer an action such as Undo with a countdown.
      </p>
      <div className="flex flex-wrap gap-3">
        <pf-button variant="primary" onClick={() => setDialog(true)}>Open dialog</pf-button>
        <pf-button variant="secondary" onClick={() => setPanel(true)}>Open side panel</pf-button>
        <pf-button variant="secondary" onClick={() => setLeftPanel(true)}>Left panel with backdrop</pf-button>
        <pf-button data-dialog="plain-dialog">Plain HTML dialog</pf-button>
        <pf-button onClick={() => toast.showSuccess("Code copied to clipboard!")}>Success toast</pf-button>
        <pf-button onClick={() => toast.showError("Failed to save theme.", { title: "Error" })}>Error toast</pf-button>
        <pf-button onClick={() => toast.showInfo("Saved as a draft.", { position: "bottom-center" })}>Info toast, bottom</pf-button>
        <pf-button
          onClick={() =>
            toast.showWarning("Theme deleted.", {
              timeout: 8000,
              showProgress: true,
              action: { label: "Undo", onTrigger: () => toast.showSuccess("Theme restored.") },
            })
          }
        >
          Toast with Undo
        </pf-button>
      </div>
      <pf-dialog
        open={dialog}
        heading="Example dialog"
        subheading="Modal: the page behind is inert"
        onpf-toggle={(e: CustomEvent<{ open: boolean }>) => setDialog(e.detail.open)}
      >
        <TextInput label="Name" value="" onChange={() => {}} />
        <div slot="footer" className="flex gap-3">
          <pf-button variant="secondary" onClick={() => setDialog(false)}>Cancel</pf-button>
          <pf-button variant="primary" onClick={() => setDialog(false)}>Done</pf-button>
        </div>
      </pf-dialog>
      <pf-side-panel
        open={panel}
        heading="Side panel"
        subheading="Modeless: the page stays usable"
        size="sm"
        onpf-toggle={(e: CustomEvent<{ open: boolean }>) => setPanel(e.detail.open)}
      >
        <p className="text-sm">Esc or the close button closes it. Long content scrolls under the header and footer.</p>
        {Array.from({ length: 20 }, (_, i) => (
          <p key={i} className="text-sm text-[var(--subtext-color)]">Line {i + 1}</p>
        ))}
        <div slot="footer">
          <pf-button variant="primary" onClick={() => setPanel(false)}>Close</pf-button>
        </div>
      </pf-side-panel>
      <pf-side-panel
        open={leftPanel}
        side="left"
        backdrop
        heading="Left, with backdrop"
        onpf-toggle={(e: CustomEvent<{ open: boolean }>) => setLeftPanel(e.detail.open)}
      >
        <p className="text-sm">A modal panel: the page behind is inert; the backdrop closes it.</p>
      </pf-side-panel>
      <pf-dialog id="plain-dialog" heading="Plain HTML">
        <p className="text-sm">No React state: a <code>data-dialog</code> button opens it and it closes itself.</p>
      </pf-dialog>
    </section>
  );
}

/** The ticker (`<pf-ticker>`) and popovers (`<pf-popover>`) on every side. */
function DisplaySection() {
  useEffect(() => {
    import("../elements/components/pf-ticker");
    import("../elements/components/pf-popover");
    import("../elements/components/pf-tooltip");
    import("../elements/components/pf-relative-time");
  }, []);
  const dot = <span slot="trigger" className="block w-4 h-4 rounded-full bg-[var(--accent-pri)]" aria-hidden="true" />;
  return (
    <section aria-labelledby="display" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="display" className="text-2xl font-bold">Ticker, popover, tooltip and time</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-ticker&gt;</code> scrolls its text (the tag&apos;s content, in the server HTML) and draws the pause button; it pauses on hover, focus and off screen. <code>&lt;pf-popover&gt;</code>
        draws a native popover button and panel (anchor positioning) around its <code>trigger</code> slot and content; with <code>hover</code> it also opens on hover.
      </p>
      <pf-ticker className="text-4xl font-medium uppercase py-2 bg-[var(--surface1)]" speed={15}>
        Let&apos;s make something great
      </pf-ticker>
      <div className="flex flex-wrap gap-10 items-center py-8">
        <pf-popover label="Click me (right)">{dot}<p>Opens on click, Enter or Space. Esc or a click outside closes it.</p></pf-popover>
        <pf-popover label="Hover me (top)" hover placement="top">{dot}<p>Opens on hover too.</p></pf-popover>
        <pf-popover label="Bottom" placement="bottom">{dot}<p>Below the button.</p></pf-popover>
        <pf-popover label="Left" hover placement="left">{dot}<p>Left of the button; flips when there is no room.</p></pf-popover>
      </div>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-tooltip&gt;</code> describes its <code>trigger</code> on hover and keyboard focus (Tab to them); Esc closes it.
      </p>
      <div className="flex flex-wrap gap-4 items-center py-8">
        {(["top", "right", "bottom", "left"] as const).map((position) => (
          <pf-tooltip key={position} position={position}>
            <button slot="trigger" type="button" className="px-3 py-1 text-sm rounded-md bg-[var(--surface1)]">{position}</button>
            <span>A tooltip on the {position}</span>
          </pf-tooltip>
        ))}
        <pf-tooltip align="start" delay={400}>
          <button slot="trigger" type="button" className="px-3 py-1 text-sm rounded-md bg-[var(--surface1)]">Start, 400 ms</button>
          <span>Aligned to the start, after a delay. Longer text wraps at the maximum width.</span>
        </pf-tooltip>
      </div>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-relative-time&gt;</code> says a date relative to now and keeps it current; its content is the server&apos;s absolute date.
      </p>
      <ul className="text-sm list-disc pl-5">
        <li>Fixed: <pf-relative-time datetime="2026-01-01T00:00:00Z" format="relative">Jan 1, 2026</pf-relative-time></li>
        <li>Past the 30-day threshold (auto): <pf-relative-time datetime="2025-06-01T00:00:00Z">Jun 1, 2025</pf-relative-time></li>
        <li>Unreadable date, fallback shown: <pf-relative-time datetime="soon">some day</pf-relative-time></li>
      </ul>
    </section>
  );
}

/** Messages (`<pf-message>`) of every type, and `pf-badge` classes. */
/** pf-select: one value or several, filtered by typing. */
function SelectSection() {
  const [one, setOne] = useState("banana");
  const [many, setMany] = useState<string[]>(["ts", "css"]);
  useEffect(() => {
    import("../elements/components/pf-select");
  }, []);
  return (
    <section aria-labelledby="select-element" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="select-element" className="text-2xl font-bold">Select</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        A plain select, or with <code>typeahead</code> one you type into to narrow the choices. The options are plain <code>option</code>s in the server HTML.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 items-start">
        <div className="flex flex-col gap-2">
          <pf-select label="Fruit" placeholder="Choose a fruit" hint-text="Type to narrow the choices" info-text="Stock changes with the season" typeahead clearable value={one} onpf-change={(e: CustomEvent<{ value: string }>) => setOne(e.detail.value)}>
            <option value="apple">Apple</option>
            <option value="banana">Banana</option>
            <option value="cherry" disabled>Cherry (out of season)</option>
            <option value="durian">Durian</option>
            <optgroup label="Citrus">
              <option value="lemon">Lemon</option>
              <option value="lime">Lime</option>
              <option value="yuzu">Yuzu</option>
            </optgroup>
          </pf-select>
          <span className="text-sm">Value: {one || "none"}</span>
        </div>
        <div className="flex flex-col gap-2">
          <pf-select label="Skills" placeholder="Add skills" multiple typeahead allow-custom clearable onpf-change={(e: CustomEvent<{ values: string[] }>) => setMany(e.detail.values)}>
            <option value="ts" selected>TypeScript</option>
            <option value="react">React</option>
            <option value="lit">Lit</option>
            <option value="css" selected>CSS</option>
            <option value="a11y">Accessibility</option>
            <option value="motion">Motion design</option>
            <option value="three">Three.js</option>
          </pf-select>
          <span className="text-sm">Values: {many.join(", ") || "none"}</span>
        </div>
        <pf-select label="Size" placeholder="Choose a size">
          <option value="s">Small</option>
          <option value="m" selected>Medium</option>
          <option value="l">Large</option>
        </pf-select>
        <pf-select label="Status" placeholder="Status" multiple selection-display="count">
          <option value="live" selected>Live</option>
          <option value="beta" selected>Beta</option>
          <option value="planned">Planned</option>
        </pf-select>
        <pf-select label="Region" required invalid error-text="Choose a region" placeholder="Choose a region">
          <option value="eu">Europe</option>
          <option value="us">United States</option>
        </pf-select>
        <pf-select label="Plan" readonly value="pro">
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </pf-select>
        <pf-select label="Country" placeholder="Search countries" typeahead max-rendered-options={3} menu-max-height="12rem">
          {["Australia", "Austria", "Belgium", "Brazil", "Canada", "Chile", "Denmark", "Egypt", "Finland", "France"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </pf-select>
        <pf-select label="Theme" placeholder="Choose a theme" disabled>
          <option value="dark">Dark</option>
        </pf-select>
      </div>
    </section>
  );
}

/** pf-table: a native table in the server HTML, sorted, filtered, selected and paged by the element. */
const RELEASES = [
  { id: "r1", name: "Atlas", owner: "Design", status: "Live", users: 12840, date: "2026-03-14" },
  { id: "r2", name: "Beacon", owner: "Platform", status: "Beta", users: 3120, date: "2026-07-02" },
  { id: "r3", name: "Cobalt", owner: "Growth", status: "Live", users: 48210, date: "2025-11-20" },
  { id: "r4", name: "Delta", owner: "Platform", status: "Planned", users: 0, date: "2027-01-10" },
  { id: "r5", name: "Ember", owner: "Design", status: "Live", users: 9055, date: "2026-05-28" },
  { id: "r6", name: "Fjord", owner: "Data", status: "Beta", users: 1544, date: "2026-09-09" },
  { id: "r7", name: "Garnet", owner: "Growth", status: "Live", users: 22630, date: "2026-02-01" },
  { id: "r8", name: "Harbor", owner: "Data", status: "Retired", users: 410, date: "2024-08-15" },
];

function TableSection() {
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    import("../elements/components/pf-table");
  }, []);
  return (
    <section aria-labelledby="table-element" className="flex flex-col gap-6 mx-auto w-[min(80ch,calc(100%-4rem))]">
      <h2 id="table-element" className="text-2xl font-bold">Table</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        A plain <code>table</code> in the server HTML. Sort by any heading, filter, select rows and page through them.
      </p>
      <pf-table searchable selection="multiple" page-size={5} striped onpf-selection-change={(e: CustomEvent<{ selected: string[] }>) => setSelected(e.detail.selected)}>
        <table>
          <caption>Releases</caption>
          <thead>
            <tr>
              <th>Name</th>
              <th>Owner</th>
              <th data-sortable="false">Status</th>
              <th data-type="number">Users</th>
              <th data-type="date">Released</th>
            </tr>
          </thead>
          <tbody>
            {RELEASES.map((r) => (
              <tr key={r.id} data-id={r.id}>
                <td><a className="underline" href={`#${r.id}`}>{r.name}</a></td>
                <td>{r.owner}</td>
                <td><span className="pf-badge">{r.status}</span></td>
                <td>{r.users.toLocaleString("en")}</td>
                <td data-value={r.date}>{new Date(r.date).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </pf-table>
      <span className="text-sm">Selected: {selected.join(", ") || "none"}</span>
      <pf-table density="compact" caption="Compact, sorted by users" hide-caption sort-key="users" sort-direction="descending">
        <table>
          <thead>
            <tr><th>Name</th><th>Users</th></tr>
          </thead>
          <tbody>
            {RELEASES.slice(0, 4).map((r) => (
              <tr key={r.id} data-id={r.id}><td>{r.name}</td><td>{r.users}</td></tr>
            ))}
          </tbody>
        </table>
      </pf-table>
    </section>
  );
}

/** pf-chart: SVG charts drawn from a native table in the server HTML. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];
const VISITS = { Organic: [420, 480, 510, 470, 620, 700, 760, 810], Referral: [120, 150, 140, 180, 210, 190, 240, 260], Social: [80, 60, 110, 140, 120, 160, 150, 200] };

function ChartTable({ caption, series }: { caption: string; series: Record<string, number[]> }) {
  return (
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr><th>Month</th>{Object.keys(series).map((name) => <th key={name}>{name}</th>)}</tr>
      </thead>
      <tbody>
        {MONTHS.map((month, i) => (
          <tr key={month}><td>{month}</td>{Object.values(series).map((values, j) => <td key={j}>{values[i]}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

function ChartSection() {
  const [picked, setPicked] = useState("none yet");
  useEffect(() => {
    import("../elements/components/pf-chart");
  }, []);
  const onPick = (e: CustomEvent<{ label: string; values: { series: string; value: number | null }[] }>) =>
    setPicked(`${e.detail.label}: ${e.detail.values.map((v) => `${v.series} ${v.value}`).join(", ")}`);
  return (
    <section aria-labelledby="chart-element" className="flex flex-col gap-6 mx-auto w-[min(80ch,calc(100%-4rem))]">
      <h2 id="chart-element" className="text-2xl font-bold">Charts</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        SVG charts from a plain <code>table</code> in the server HTML. Point or use the arrow keys to read values; the legend shows and hides series.
      </p>
      <div className="grid gap-8 md:grid-cols-2">
        <pf-chart type="line" onpf-select-point={onPick}><ChartTable caption="Visits by source" series={VISITS} /></pf-chart>
        <pf-chart type="area" stacked><ChartTable caption="Visits, stacked" series={VISITS} /></pf-chart>
        <pf-chart type="bar" onpf-select-point={onPick}><ChartTable caption="Visits per month" series={VISITS} /></pf-chart>
        <pf-chart type="bar" stacked><ChartTable caption="Visits per month, stacked" series={VISITS} /></pf-chart>
        <pf-chart type="bar" horizontal unit="%">
          <table>
            <caption>Share of time</caption>
            <thead><tr><th>Task</th><th>Share</th></tr></thead>
            <tbody>
              <tr><td>Design</td><td>38</td></tr>
              <tr><td>Build</td><td>27</td></tr>
              <tr><td>Research</td><td>18</td></tr>
              <tr><td>Reviews</td><td>11</td></tr>
              <tr><td>Other</td><td>6</td></tr>
            </tbody>
          </table>
        </pf-chart>
        <pf-chart type="donut" currency="USD">
          <table>
            <caption>Budget</caption>
            <thead><tr><th>Area</th><th>Spend</th></tr></thead>
            <tbody>
              <tr><td>People</td><td>$64,000</td></tr>
              <tr><td>Tools</td><td>$12,500</td></tr>
              <tr><td>Hosting</td><td>$8,200</td></tr>
              <tr><td>Travel</td><td>$5,300</td></tr>
            </tbody>
          </table>
        </pf-chart>
        <pf-chart type="pie"><ChartTable caption="Organic visits by month" series={{ Organic: VISITS.Organic }} /></pf-chart>
        <div className="flex flex-col gap-3">
          <p className="text-sm">
            Sparklines:{" "}
            <pf-chart type="line" sparkline style={{ display: "inline-block", width: "6rem", verticalAlign: "middle" }} data={{ labels: MONTHS, series: [{ name: "Organic", values: VISITS.Organic }] }} />{" "}
            <pf-chart type="bar" sparkline style={{ display: "inline-block", width: "6rem", verticalAlign: "middle" }} data={{ labels: MONTHS, series: [{ name: "Social", values: VISITS.Social }] }} />
          </p>
          <span className="text-sm">Picked: {picked}</span>
        </div>
      </div>
    </section>
  );
}

/** pf-tree: nested lists in the server HTML, shown as a tree with keys, one choice or cascading checks. */
function TreeSection() {
  const [chosen, setChosen] = useState("Tokens");
  const [checked, setChecked] = useState<string[]>([]);
  useEffect(() => {
    import("../elements/components/pf-tree");
  }, []);
  const files = (
    <ul>
      <li data-expanded>Design system
        <ul>
          <li data-selected>Tokens</li>
          <li>Components
            <ul><li>Button</li><li>Card</li><li data-disabled>Data grid (soon)</li><li>Tree</li></ul>
          </li>
          <li>Patterns<ul><li>Forms</li><li>Empty states</li></ul></li>
        </ul>
      </li>
      <li>Site<ul><li><a href="#tree-element">Home</a></li><li><a href="#tree-element">Articles</a></li></ul></li>
      <li>Research</li>
    </ul>
  );
  return (
    <section aria-labelledby="tree-element" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="tree-element" className="text-2xl font-bold">Tree</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Nested <code>ul</code>s in the server HTML. Arrow keys move and open nodes; type a letter to jump.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 items-start">
        <div className="flex flex-col gap-2">
          <pf-tree label="Project files" onpf-change={(e: CustomEvent<{ value: string }>) => setChosen(e.detail.value)}>{files}</pf-tree>
          <span className="text-sm">Chosen: {chosen || "none"}</span>
        </div>
        <div className="flex flex-col gap-2">
          <pf-tree label="Project files to export" selection="multiple" onpf-change={(e: CustomEvent<{ values: string[] }>) => setChecked(e.detail.values)}>{files}</pf-tree>
          <span className="text-sm">Checked: {checked.join(", ") || "none"}</span>
        </div>
      </div>
    </section>
  );
}

/** pf-list-selector: options in the server HTML, moved between two lists. */
function ListSelectorSection() {
  const [team, setTeam] = useState<string[]>(["ana", "kai"]);
  useEffect(() => {
    import("../elements/components/pf-list-selector");
  }, []);
  return (
    <section aria-labelledby="list-selector-element" className="flex flex-col gap-6 mx-auto w-[min(80ch,calc(100%-4rem))]">
      <h2 id="list-selector-element" className="text-2xl font-bold">List selector</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Plain <code>option</code>s in the server HTML. Mark items (Shift and Ctrl or ⌘ for several) and move them across; double click moves one.
      </p>
      <form className="flex flex-col gap-2" onSubmit={(e) => e.preventDefault()}>
        <pf-list-selector label="Project team" available-label="People" chosen-label="On the team" name="team" searchable reorder max={6}
          onpf-change={(e: CustomEvent<{ values: string[] }>) => setTeam(e.detail.values)}>
          <optgroup label="Design">
            <option value="ana" selected>Ana Silva</option>
            <option value="ben">Ben Okafor</option>
            <option value="cai">Cai Jones</option>
          </optgroup>
          <optgroup label="Engineering">
            <option value="dev">Devi Rao</option>
            <option value="eli">Eli Brooks</option>
            <option value="fin" disabled>Finn Moore (away)</option>
            <option value="kai" selected>Kai Tanaka</option>
          </optgroup>
          <optgroup label="Research">
            <option value="lia">Lia Novak</option>
            <option value="max">Max Weber</option>
          </optgroup>
        </pf-list-selector>
        <span className="text-sm">Team, in order: {team.join(", ") || "nobody"}</span>
      </form>
    </section>
  );
}

/** pf-stepper: steps with state; the page checks a step before the person leaves it. */
function StepperSection() {
  const [name, setName] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [log, setLog] = useState("Not finished");
  useEffect(() => {
    import("../elements/components/pf-stepper");
  }, []);
  // Leaving Details forward needs a name: cancel the move and mark the step.
  const onChange = (e: CustomEvent<{ value: string; previous: string | undefined }>) => {
    const order = ["cart", "details", "extras", "pay"];
    if (e.detail.previous === "details" && order.indexOf(e.detail.value) > 1 && !name.trim()) {
      e.preventDefault();
      setInvalid(true);
    }
  };
  return (
    <section aria-labelledby="stepper-element" className="flex flex-col gap-6 mx-auto w-[min(80ch,calc(100%-4rem))]">
      <h2 id="stepper-element" className="text-2xl font-bold">Stepper</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Steps with state: Next completes a step, a linear stepper opens steps in order, and the page can keep
        someone on a step (leave the name empty and press Next).
      </p>
      <pf-stepper label="Checkout" linear controls finish-label="Place order"
        onpf-change={onChange} onpf-finish={(e: CustomEvent<{ values: string[] }>) => setLog(`Finished: ${e.detail.values.join(", ")}`)}>
        <pf-step value="cart" label="Cart" description="2 items" active>
          <p className="text-sm">Two items, ready to check out.</p>
        </pf-step>
        <pf-step value="details" label="Details" description="Name and address" invalid={invalid}>
          <div className="flex flex-col gap-1 max-w-sm">
            <label className="pf-field pf-field--stack">
              <span>Name</span>
              <input className="pf-field__control" value={name} aria-invalid={invalid || undefined}
                aria-describedby={invalid ? "stepper-name-error" : undefined}
                onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) setInvalid(false); }} />
            </label>
            {invalid ? <span id="stepper-name-error" className="text-sm text-red-600">Enter a name to go on.</span> : null}
          </div>
        </pf-step>
        <pf-step value="extras" label="Extras" optional>
          <label className="pf-field"><span>Gift wrap</span><input className="pf-field__control" type="checkbox" /></label>
        </pf-step>
        <pf-step value="pay" label="Payment" description="Card or invoice">
          <p className="text-sm">Choose how to pay, then place the order.</p>
        </pf-step>
      </pf-stepper>
      <span className="text-sm" aria-live="polite">{log}</span>
      <pf-stepper label="Onboarding" orientation="vertical">
        <pf-step label="Account" complete><p className="text-sm">Signed in.</p></pf-step>
        <pf-step label="Profile" description="Photo and bio" complete><p className="text-sm">Profile saved.</p></pf-step>
        <pf-step label="Invite" description="Bring your team" active><p className="text-sm">Invite people by email.</p></pf-step>
        <pf-step label="Billing" disabled><p className="text-sm">Coming soon.</p></pf-step>
      </pf-stepper>
    </section>
  );
}

/** pf-time-range-picker: relative presets from the page's options, or a custom range. */
function TimeRangeSection() {
  const [picked, setPicked] = useState("Last 24 hours");
  useEffect(() => {
    import("../elements/components/pf-time-range-picker");
  }, []);
  return (
    <section aria-labelledby="time-range-element" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="time-range-element" className="text-2xl font-bold">Time range picker</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Presets are <code>option</code>s in the server HTML (<code>15m</code>, <code>24h</code>, <code>7d</code>, <code>today</code>); a
        custom range uses the browser&apos;s own date and time fields.
      </p>
      <div className="flex flex-wrap gap-6 items-start">
        <form className="flex flex-col gap-2" onSubmit={(e) => e.preventDefault()}>
          <pf-time-range-picker label="Traffic for" name="period" range-limit={30}
            onpf-change={(e: CustomEvent<{ label: string }>) => setPicked(e.detail.label)}>
            <option value="1h">Last hour</option>
            <option value="24h" selected>Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
          </pf-time-range-picker>
          <span className="text-sm" aria-live="polite">Showing: {picked}</span>
        </form>
        <pf-time-range-picker label="Quick range" no-custom></pf-time-range-picker>
      </div>
    </section>
  );
}

/** pf-prompt-container: a conversation with an assistant, answered here with a canned streamed reply. */
function PromptSection() {
  const ref = useRef<HTMLElement & {
    loading: boolean;
    addMessage: (role: "user" | "assistant", content: string) => Promise<void>;
    appendToLastMessage: (content: string) => Promise<boolean>;
  }>(null);
  useEffect(() => {
    import("../elements/components/pf-prompt-container");
  }, []);
  const answer = () => {
    const chat = ref.current;
    if (!chat) return;
    const words = "Give the column **`type=\"date\"`** and its header sorts by date. Click again to reverse.".match(/\s*\S+/g) ?? [];
    chat.loading = true;
    setTimeout(async () => {
      chat.loading = false;
      await chat.addMessage("assistant", "");
      const step = async () => {
        const next = words.splice(0, 3).join("");
        if (next && (await chat.appendToLastMessage(next))) setTimeout(step, 120);
      };
      step();
    }, 800);
  };
  return (
    <section aria-labelledby="prompt-element" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="prompt-element" className="text-2xl font-bold">Prompt</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        A conversation: send a message and a canned answer streams in as Markdown. Vote, copy, edit, stop and start a new thread.
      </p>
      <pf-prompt-container ref={ref} assistant-name="Guide" editable style={{ height: "28rem" }} onpf-submit={answer}>
        <p slot="empty" className="text-sm">Ask how a component works.</p>
      </pf-prompt-container>
    </section>
  );
}

/** Small elements: a menu button, removable chips, a reload button and a search field. */
function SmallElementsSection() {
  const [chosen, setChosen] = useState("none yet");
  const [chips, setChips] = useState(["TypeScript", "Lit", "CSS", "Accessibility"]);
  const [query, setQuery] = useState("");
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    import("../elements/components/pf-menu");
    import("../elements/components/pf-removable-chip");
    import("../elements/components/pf-reload-button");
    import("../elements/components/pf-search");
  }, []);
  return (
    <section aria-labelledby="small-elements" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="small-elements" className="text-2xl font-bold">Menu, chips, reload and search</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Self-contained elements; the page keeps the chip list and reads each element&apos;s event.
      </p>
      <div className="flex flex-wrap gap-4 items-center">
        <pf-menu label="Actions" onpf-select={(e: CustomEvent<{ value: string }>) => setChosen(e.detail.value)}>
          <span slot="trigger">Actions</span>
          <pf-menu-item value="edit">Edit</pf-menu-item>
          <pf-menu-item value="duplicate">Duplicate</pf-menu-item>
          <pf-menu-item value="delete" disabled>Delete</pf-menu-item>
          <hr />
          <pf-menu-item value="download">Download</pf-menu-item>
          <pf-menu-item value="share">Share</pf-menu-item>
        </pf-menu>
        <pf-menu label="More actions" onpf-select={(e: CustomEvent<{ value: string }>) => setChosen(e.detail.value)}>
          <svg slot="trigger" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor"><circle cx="3" cy="8" r="1.5" /><circle cx="8" cy="8" r="1.5" /><circle cx="13" cy="8" r="1.5" /></svg>
          <pf-menu-item>Rename</pf-menu-item>
          <pf-menu-item>Archive</pf-menu-item>
        </pf-menu>
        <pf-menu label="Edit" trigger="hover" align="end" onpf-select={(e: CustomEvent<{ value: string }>) => setChosen(e.detail.value)}>
          <span slot="trigger">Edit (hover)</span>
          <pf-menu-item value="cut">Cut<kbd slot="actions">⌘X</kbd></pf-menu-item>
          <pf-menu-item value="copy">Copy<kbd slot="actions">⌘C</kbd></pf-menu-item>
          <pf-menu-item value="paste" label="Paste"><kbd slot="actions">⌘V</kbd></pf-menu-item>
        </pf-menu>
        <pf-menu label="Sort by" menu-role="listbox" onpf-select={(e: CustomEvent<{ value: string; item: HTMLElement }>) => {
          for (const item of e.currentTarget instanceof Element ? e.currentTarget.querySelectorAll("pf-menu-item") : []) item.toggleAttribute("active", item === e.detail.item);
          setChosen(`sort by ${e.detail.value}`);
        }}>
          <span slot="trigger">Sort by</span>
          <pf-menu-item value="name" active>Name</pf-menu-item>
          <pf-menu-item value="date">Date</pf-menu-item>
          <pf-menu-item value="size">Size</pf-menu-item>
        </pf-menu>
        <pf-menu label="Columns" keep-open persistent max-height="10rem" onpf-select={(e: CustomEvent<{ value: string; item: HTMLElement }>) => {
          e.detail.item.toggleAttribute("active");
          setChosen(`toggled ${e.detail.value}`);
        }}>
          <span slot="trigger">Columns (stays open)</span>
          <pf-menu-item value="name" active>Name</pf-menu-item>
          <pf-menu-item value="owner" active>Owner</pf-menu-item>
          <pf-menu-item value="status">Status</pf-menu-item>
          <pf-menu-item value="updated">Updated</pf-menu-item>
          <pf-menu-item value="size">Size</pf-menu-item>
        </pf-menu>
        <button type="button" className="pf-button" data-menu="row-actions">Row actions (page trigger)</button>
        <pf-menu label="Row actions" trigger-id="row-actions" onpf-select={(e: CustomEvent<{ value: string }>) => setChosen(e.detail.value)}>
          <pf-menu-item>Open</pf-menu-item>
          <pf-menu-item>Move</pf-menu-item>
        </pf-menu>
        <span className="text-sm" aria-live="polite">Chosen: {chosen}</span>
      </div>
      <ul className="pf-chips" aria-label="Filters (demo)">
        {chips.map((chip) => (
          <li key={chip}>
            <pf-removable-chip
              onpf-remove={(e: CustomEvent<{ value: string }>) => {
                e.preventDefault();
                setChips((list) => list.filter((c) => c !== e.detail.value));
              }}
            >
              {chip}
            </pf-removable-chip>
          </li>
        ))}
        <li className="pf-chip">Static</li>
      </ul>
      <div className="flex flex-wrap gap-3 items-center">
        <pf-reload-button
          onpf-reload={(e: CustomEvent<{ waitUntil(work: Promise<unknown>): void }>) =>
            e.detail.waitUntil(new Promise<void>((resolve) => setTimeout(() => { setLoads((n) => n + 1); resolve(); }, 1200)))}
        >
          Refresh
        </pf-reload-button>
        <pf-reload-button
          label="Refresh (fails)"
          onpf-reload={(e: CustomEvent<{ waitUntil(work: Promise<unknown>): void }>) =>
            e.detail.waitUntil(new Promise((_, reject) => setTimeout(() => reject(new Error("offline")), 800)))}
        />
        <span className="text-sm">Loaded {loads} times</span>
      </div>
      <search className="flex flex-col gap-2 max-w-sm">
        <pf-search label="Search the demo" placeholder="Type to search" onpf-search={(e: CustomEvent<{ value: string }>) => setQuery(e.detail.value)} />
        <span className="text-sm" aria-live="polite">Searching for: {query || "nothing"}</span>
      </search>
    </section>
  );
}

/** Form controls styled by CSS alone: inputs, textarea, switch, option groups, labels, a joined bar. */
function CssFormSection() {
  return (
    <section aria-labelledby="css-forms" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="css-forms" className="text-2xl font-bold">More form controls</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        CSS on native controls (<code>pf-field.css</code>), and <code>&lt;pf-control-group&gt;</code> joining controls into a bar.
      </p>
      <form className="flex flex-col gap-4 max-w-sm" onSubmit={(e) => e.preventDefault()}>
        <label className="pf-field"><span>Number</span><input className="pf-field__control" type="number" defaultValue={12} min={0} /></label>
        <label className="pf-field"><span>Date</span><input className="pf-field__control" type="date" defaultValue="2026-12-12" /></label>
        <label className="pf-field"><span>Time</span><input className="pf-field__control" type="time" defaultValue="09:30" /></label>
        <label className="pf-field"><span>Email</span><input className="pf-field__control" type="email" placeholder="name@example.com" /></label>
        <label className="pf-field"><span>Sounds</span><input className="pf-switch" type="checkbox" role="switch" defaultChecked /></label>
        <label className="pf-field"><span>Disabled switch</span><input className="pf-switch" type="checkbox" role="switch" disabled /></label>
        <div className="flex flex-col gap-1">
          <label className="pf-label pf-label--required" htmlFor="css-message">
            <span className="pf-label__text">Message</span>
            <span className="pf-label__hint">Grows with its text.</span>
          </label>
          <textarea id="css-message" className="pf-field__control" required defaultValue="A textarea sized by field-sizing: content." />
        </div>
        <fieldset className="pf-fieldset">
          <legend className="pf-fieldset__legend">Size</legend>
          {["Small", "Medium", "Large"].map((size, i) => (
            <label key={size} className="pf-fieldset__option"><input type="radio" name="css-size" value={size} defaultChecked={i === 1} /> {size}</label>
          ))}
        </fieldset>
        <fieldset className="pf-fieldset pf-fieldset--row">
          <legend className="pf-fieldset__legend">Show</legend>
          {["Tags", "Dates", "Images"].map((item, i) => (
            <label key={item} className="pf-fieldset__option"><input type="checkbox" defaultChecked={i !== 1} /> {item}</label>
          ))}
        </fieldset>
        <pf-control-group label="Search the demo">
          <input data-grow type="search" aria-label="Search" placeholder="Search" />
          <button type="submit">Go</button>
        </pf-control-group>
        <pf-control-group label="Width">
          <input type="number" aria-label="Width" defaultValue={1280} data-grow />
          <span data-addon>px</span>
        </pf-control-group>
        <pf-control-group label="View">
          <button type="button" aria-pressed="true">Grid</button>
          <button type="button" aria-pressed="false">List</button>
          <button type="button" aria-pressed="false">Map</button>
        </pf-control-group>
        <pf-control-group label="Find a project">
          <pf-input data-grow label="Project" hide-label placeholder="Project name" />
          <pf-button variant="secondary">Find</pf-button>
        </pf-control-group>
      </form>
    </section>
  );
}

/** Display components styled by CSS alone. */
function CssDisplaySection() {
  useEffect(() => {
    import("../elements/components/pf-breadcrumb");
    import("../elements/components/pf-progress-bar");
    import("../elements/components/pf-loading");
    import("../elements/components/pf-accordion");
    import("../elements/components/pf-card");
    import("../elements/components/pf-avatar");
    import("../elements/components/pf-badge");
    import("../elements/components/pf-control-group");
    import("../elements/components/pf-header");
  }, []);
  return (
    <section aria-labelledby="css-display" className="flex flex-col gap-6 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="css-display" className="text-2xl font-bold">Layout and status</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Header, card, chips, avatars, description list, stepper, skeletons and a spinner (classes on native elements), with the breadcrumb and progress bar elements.
      </p>
      <pf-breadcrumb label="Breadcrumb (demo)">
        <pf-breadcrumb-item href="/">Home</pf-breadcrumb-item>
        <pf-breadcrumb-item href="/work">Work</pf-breadcrumb-item>
        <pf-breadcrumb-item current>This page</pf-breadcrumb-item>
      </pf-breadcrumb>
      <pf-header size="h3" eyebrow="Library" header-title="A page header" subtitle="An eyebrow, the heading, a subtitle and actions that wrap below on narrow screens." border flush>
        <pf-button slot="actions" variant="secondary">Share</pf-button>
        <pf-button slot="actions">New</pf-button>
      </pf-header>
      <pf-header size="h4" header-title="A section header" subtitle="Smaller, without the rule." flush />
      <div className="grid gap-4 sm:grid-cols-2">
        <pf-card card-title="An element card" subtitle="Title, subtitle, content and footer" href="#css-display" shadow="sm">
          <div slot="media" className="bg-[var(--accent-sec)]" aria-hidden="true" />
          <p>With <code>href</code>, the title's link covers the card.</p>
          <span slot="card-footer" className="pf-badge pf-badge--low">Element</span>
        </pf-card>
        <article className="pf-card">
          <div className="pf-card__media bg-[var(--accent-sec)]" aria-hidden="true" />
          <div className="pf-card__body">
            <h3 className="pf-card__title"><a className="pf-card__link" href="#css-display">A whole-card link</a></h3>
            <p className="text-sm">The heading&apos;s link covers the card; the chip below stays clickable.</p>
            <ul className="pf-chips" aria-label="Topics">
              <li className="pf-chip"><a href="#css-display">Lit</a></li>
              <li className="pf-chip">CSS</li>
            </ul>
          </div>
        </article>
        <article className="pf-card pf-card--outline">
          <div className="pf-card__body">
            <h3 className="pf-card__title">An outline card</h3>
            <p className="text-sm">With a footer.</p>
          </div>
          <div className="pf-card__footer">
            <div className="pf-avatar-group">
              <span className="pf-avatar pf-avatar--sm" role="img" aria-label="Ana Lima">AL</span>
              <span className="pf-avatar pf-avatar--sm [--pf-avatar-bg:var(--accent-sec)]" role="img" aria-label="Ben Ito">BI</span>
            </div>
            <span className="text-xs text-[var(--subtext-color)]">2 people</span>
          </div>
        </article>
      </div>
      <ul className="pf-chips" aria-label="Chips (demo)">
        <li className="pf-chip">Static</li>
        <li className="pf-chip pf-chip--selected">Selected</li>
        <li className="pf-chip"><button type="button">A button chip</button></li>
      </ul>
      <div className="flex gap-3 items-center">
        <span className="pf-avatar pf-avatar--sm" role="img" aria-label="Small avatar">S</span>
        <span className="pf-avatar" role="img" aria-label="Medium avatar">MD</span>
        <span className="pf-avatar pf-avatar--lg pf-avatar--square" role="img" aria-label="Large square avatar">LG</span>
        <pf-avatar size="sm" initials="AL" alt="Ana Lima" />
        <pf-avatar initials="BI" variant="primary" alt="Ben Ito" />
        <pf-avatar size="lg" shape="square" initials="ST" variant="muted" alt="Studio" />
      </div>
      <dl className="pf-dl">
        <div className="pf-dl__item"><dt>Client</dt><dd>A studio</dd></div>
        <div className="pf-dl__item"><dt>Role</dt><dd>Design and front end</dd></div>
        <div className="pf-dl__item"><dt>Stack</dt><dd>Next.js, Lit, Contentful</dd></div>
      </dl>
      <dl className="pf-dl pf-dl--grid">
        <div className="pf-dl__item"><dt>Year</dt><dd>2026</dd></div>
        <div className="pf-dl__item"><dt>Duration</dt><dd>6 weeks</dd></div>
        <div className="pf-dl__item"><dt>Team</dt><dd>3</dd></div>
      </dl>
      <ol className="pf-stepper" aria-label="Checkout (demo)">
        <li className="pf-stepper__step pf-stepper__step--done">Cart <span className="pf-visually-hidden">(done)</span></li>
        <li className="pf-stepper__step" aria-current="step">Details</li>
        <li className="pf-stepper__step">Payment</li>
      </ol>
      <ol className="pf-stepper pf-stepper--vertical" aria-label="Onboarding (demo)">
        <li className="pf-stepper__step pf-stepper__step--done">Account <span className="pf-visually-hidden">(done)</span></li>
        <li className="pf-stepper__step pf-stepper__step--done">Profile <span className="pf-visually-hidden">(done)</span></li>
        <li className="pf-stepper__step" aria-current="step">Invite</li>
      </ol>
      <div className="flex flex-col gap-3">
        <pf-progress-bar value={40}><span slot="label-before">Upload</span><span slot="label-after">40%</span></pf-progress-bar>
        <pf-progress-bar value={100} type="success" size="lg"><span slot="label-before">Done</span></pf-progress-bar>
        <pf-progress-bar indeterminate><span slot="label-before">Waiting</span></pf-progress-bar>
        <pf-progress-bar steps={3} current-step={2} label="Firmware update" />
      </div>
      <div className="flex gap-4 items-start" aria-busy="true">
        <div className="pf-skeleton pf-skeleton--circle" aria-hidden="true" />
        <div className="flex flex-col flex-1 gap-2" aria-hidden="true">
          <div className="pf-skeleton pf-skeleton--heading" />
          <div className="pf-skeleton pf-skeleton--text" />
          <div className="pf-skeleton pf-skeleton--text" />
        </div>
        <pf-loading size="sm">Loading</pf-loading>
      </div>
    </section>
  );
}

function FeedbackSection() {
  const [closed, setClosed] = useState(0);
  useEffect(() => {
    import("../elements/components/pf-message");
  }, []);
  const types = ["default", "info", "success", "warning", "error"] as const;
  return (
    <section aria-labelledby="feedback" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="feedback" className="text-2xl font-bold">Messages, badges and accordion</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>&lt;pf-message&gt;</code> draws the box, the type&apos;s icon and the close button around its text (the tag&apos;s content, in the server HTML).
        Badges are <code>&lt;pf-badge&gt;</code>, or <code>pf-badge</code> classes in server HTML. Dismissed: {closed}.
      </p>
      {types.map((type) => (
        <pf-message key={type} type={type} dismissible onpf-close={() => setClosed((n) => n + 1)}>
          <span slot="heading">{type[0].toUpperCase() + type.slice(1)}</span>
          A {type} message with a heading and a close button.
        </pf-message>
      ))}
      <pf-message type="info" impact="low">Low impact: no box.</pf-message>
      <pf-message heading="With an action">
        The heading from the attribute, and a button in the <code>actions</code> slot.
        <pf-button slot="actions" size="sm" variant="secondary">Undo</pf-button>
      </pf-message>
      <div className="flex flex-wrap gap-2 items-center">
        {types.map((type) => (
          <span key={type} className={`pf-badge pf-badge--${type}`}>{type}</span>
        ))}
        <span className="pf-badge pf-badge--disabled">disabled</span>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        {types.map((type) => (
          <span key={type} className={`pf-badge pf-badge--low pf-badge--${type}`}>{type}</span>
        ))}
        <span className="pf-badge pf-badge--low pf-badge--disabled">disabled</span>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="pf-badge pf-badge--rounded font-medium uppercase">Case study</span>
        <span className="pf-badge pf-badge--lg pf-badge--low pf-badge--success">Large</span>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        {types.map((type) => (
          <pf-badge key={type} type={type} label={type} />
        ))}
        <pf-badge impact="high" type="success" rounded label="Element, high impact" />
      </div>
      <h3 className="mt-4 text-lg font-bold">Accordion</h3>
      <p className="text-sm text-[var(--subtext-color)]">
        <code>pf-accordion</code> classes on native <code>&lt;details&gt;</code>; the shared <code>name</code> keeps one open at a time.
      </p>
      <div className="pf-accordion">
        {["What is it?", "Does it need JavaScript?", "Can several be open?"].map((question, i) => (
          <details key={question} className="pf-accordion__item" name="demo-accordion" open={i === 0}>
            <summary className="pf-accordion__trigger">{question}</summary>
            <div className="pf-accordion__content text-sm">
              {["An accordion as CSS on native details and summary.", "No: the browser opens and closes it, and find-in-page searches closed items.", "Not in this group: they share a name. Leave name off to let them open independently."][i]}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Small line icons for the sidebar demo, in the items' `icon` slot. */
const icon = (d: string) => (
  <svg slot="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  home: icon("M3 9l7-6 7 6v8H3zM8 17v-5h4v5"),
  inbox: icon("M3 11l2-7h10l2 7v5H3zM3 11h4l1 2h4l1-2h4"),
  folder: icon("M2.5 5.5h5l2 2h8v8h-15z"),
  chart: icon("M3 17h14M6 14V9M10 14V5M14 14v-3"),
  settings: icon("M10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4"),
};

/** Sidebars (`<pf-sidebar>`): an icon rail that resizes, with a second sidebar over the page inside it. Plain tags. */
function SidebarSection() {
  const [width, setWidth] = useState<number | null>(null);
  const menu = useRef<HTMLElement>(null);

  useEffect(() => {
    import("../elements/components/pf-sidebar");
    import("../elements/components/pf-sidebar-menu");
    const el = menu.current;
    if (!el) return;
    const resized = (e: Event) => {
      if (e.target === el) setWidth((e as CustomEvent<{ width: number }>).detail.width);
    };
    el.addEventListener("pf-resize", resized);
    return () => el.removeEventListener("pf-resize", resized);
  }, []);

  return (
    <section aria-labelledby="sidebar" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="sidebar" className="text-2xl font-bold">Sidebar</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Collapses to an icon rail (submenus open as flyouts there), drags or arrow-keys to resize (remembered), and nests: the
        details panel is a second sidebar over the page, with a backdrop. Below 40rem the menu lies over the page too.
      </p>
      <div className="overflow-auto h-[28rem] rounded-xl border border-[var(--surface2)]">
        <pf-sidebar
          ref={menu}
          id="demo-sidebar"
          open
          label="Workspace"
          heading="Workspace"
          resizable
          storage-key="pf-demo-sidebar"
          style={{ "--pf-sidebar-height": "28rem", minHeight: "100%" } as React.CSSProperties}
        >
          <pf-sidebar-menu>
            <pf-sidebar-item href="/elements#sidebar" label="Overview" active>{ICONS.home}</pf-sidebar-item>
            <pf-sidebar-item href="/elements#sidebar" label="Inbox" badge={3}>{ICONS.inbox}</pf-sidebar-item>
            <pf-sidebar-submenu label="Projects" open>
              {ICONS.folder}
              <pf-sidebar-item href="/elements#sidebar" label="Design tokens" />
              <pf-sidebar-item href="/elements#sidebar" label="Component library" />
              <pf-sidebar-submenu label="Archive">
                <pf-sidebar-item href="/elements#sidebar" label="2025" />
              </pf-sidebar-submenu>
            </pf-sidebar-submenu>
          </pf-sidebar-menu>
          <pf-sidebar-menu label="Insights">
            <pf-sidebar-item href="/elements#sidebar" label="Reports">{ICONS.chart}</pf-sidebar-item>
            <pf-sidebar-item label="Analytics (button)" />
          </pf-sidebar-menu>
          <pf-sidebar-menu slot="sidebar-footer">
            <pf-sidebar-item href="/elements#sidebar" label="Settings">{ICONS.settings}</pf-sidebar-item>
          </pf-sidebar-menu>

          <pf-sidebar
            slot="page-content"
            id="demo-details"
            label="Details"
            heading="Details"
            side="right"
            mode="over"
            collapsible="offcanvas"
            backdrop
            size="xs"
            style={{ "--pf-sidebar-height": "28rem", minHeight: "28rem" } as React.CSSProperties}
          >
            <p className="p-2 text-sm">Over the page with a backdrop: Esc, a click outside or the toggle closes it.</p>
            <div slot="page-content" className="flex flex-col gap-3 p-6">
              <p className="text-sm">The page. The menu pushes it aside; the details panel lies over it.</p>
              <p className="text-sm">Width: {width === null ? "not resized" : `${width}px`}</p>
              <div className="flex gap-2 items-center">
                <pf-sidebar-trigger target="demo-details" label="Details" />
                <span className="text-sm">Toggles the details from outside (<code>&lt;pf-sidebar-trigger target&gt;</code>)</span>
              </div>
              <div className="flex gap-2 items-center">
                <pf-button data-sidebar="demo-sidebar">Toggle menu</pf-button>
                <span className="text-sm">Any element with <code>data-sidebar</code></span>
              </div>
            </div>
          </pf-sidebar>
        </pf-sidebar>
      </div>
    </section>
  );
}

/** Resizable panels (`<pf-resizable>`): a collapsible file list beside an editor, with a stacked preview and console. */
function ResizableSection() {
  const [sizes, setSizes] = useState("");
  const group = useRef<HTMLElement>(null);
  const pane = "flex flex-col gap-2 p-4 text-sm";

  useEffect(() => {
    import("../elements/components/pf-resizable");
    const el = group.current;
    if (!el) return;
    const resized = (e: Event) => {
      if (e.target !== el) return;
      const panels = (e as CustomEvent<{ panels: ResizablePanelEntry[] }>).detail.panels;
      setSizes(panels.map((p) => `${p.id} ${p.size === null ? "auto" : `${Math.round(p.size)}%`}${p.collapsed ? " (collapsed)" : ""}`).join(", "));
    };
    el.addEventListener("pf-resize", resized);
    return () => el.removeEventListener("pf-resize", resized);
  }, []);

  return (
    <section aria-labelledby="resizable" className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
      <h2 id="resizable" className="text-2xl font-bold">Resizable panels</h2>
      <p className="text-sm text-[var(--subtext-color)]">
        Drag a handle, or focus it and use the arrow keys (Shift for small steps), Home and End. Enter collapses the file
        list; a double click resets the sizes. Sizes are remembered.
      </p>
      <div className="h-[22rem] rounded-lg border border-[var(--surface2)] overflow-hidden">
        <pf-resizable ref={group} storage-key="pf-demo-resizable">
          <pf-resizable-panel id="demo-files" default-size={25} min-size={15} max-size={40} collapsible className="bg-[var(--surface1)]">
            <div className={pane}><strong>Files</strong><span>Collapsible: drag it narrow and it snaps shut.</span></div>
          </pf-resizable-panel>
          <pf-resizable-handle label="Resize files" grip />
          <pf-resizable-panel id="demo-main" default-size={75} min-size={30}>
            <pf-resizable direction="vertical" storage-key="pf-demo-resizable-main">
              <pf-resizable-panel id="demo-editor" default-size={65} min-size={20}>
                <div className={pane}><strong>Editor</strong><span>{sizes || "Resize something to see the sizes."}</span></div>
              </pf-resizable-panel>
              <pf-resizable-handle label="Resize console" />
              <pf-resizable-panel id="demo-console" min-size={15} className="bg-[var(--surface1)]">
                <div className={pane}><strong>Console</strong><span>No default size: it takes the space left over.</span></div>
              </pf-resizable-panel>
            </pf-resizable>
          </pf-resizable-panel>
        </pf-resizable>
      </div>
    </section>
  );
}

/** Grid tiles by theme card layout (`cardLayout`), then the list tiles. */
const GRID_TILES: [string, React.ComponentType<PostTileProps>][] = [
  ["reone", PostTileReone], ["monks", PostTileMonks], ["formal", PostTileCs], ["funky", PostTileFunky],
  ["img", PostTileImg], ["colabs", PostTileColabs], ["formfun", PostTileFormFun], ["mount", PostTileMount],
  ["onto", PostTileOnto], ["onto2", PostTileOnto2],
];

/** Every post tile, with a published case study that has a cover image. */
function TilesSection({ articles }: { articles: Record<string, ArticleSummary> }) {
  const list = Object.values(articles);
  const post = list.find((a) => a.img?.url && !a.img.contentType?.startsWith("video/")) ?? list[0];
  if (!post) return null;
  return (
    <section aria-labelledby="tiles" className="flex flex-col gap-6 px-8">
      <h2 id="tiles" className="mx-auto w-[min(65ch,calc(100%-4rem))] text-2xl font-bold">Tiles</h2>
      <p className="mx-auto w-[min(65ch,calc(100%-4rem))] text-sm text-[var(--subtext-color)]">
        Hover or Tab to each tile: the effects are CSS. <code>&lt;pf-tile&gt;</code> settles the image from a zoom once the tile is in view
        (reone, monks, list image).
      </p>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {GRID_TILES.map(([name, Tile]) => (
          <div key={name} data-tile={name} className="flex flex-col gap-2">
            <h3 className="text-sm font-mono text-[var(--subtext-color)]">{name}</h3>
            <Tile post={post} aspect="square" />
          </div>
        ))}
      </div>
      <h3 className="text-sm font-mono text-[var(--subtext-color)]">list image, text, projects</h3>
      <PostTileListImg post={post} />
      <PostTileText post={post} />
      <PostTileProjects post={post} />
    </section>
  );
}

/**
 * The sample A2UI answer rendered by the Lit elements (`<pf-page>`), every Button variant (`<pf-button>`) and the form inputs, for comparing with the React
 * blocks at /a2ui. Development only: 404 when deployed.
 */
/** The demo sections, for the section nav (`<pf-section-nav>`) at the page's edge. */
const DEMO_SECTIONS: [id: string, label: string][] = [
  ["buttons", "Button"],
  ["form-inputs", "Form inputs"],
  ["editor-controls", "Editor controls"],
  ["overlays", "Dialogs and toasts"],
  ["display", "Ticker, popover, tooltip"],
  ["feedback", "Messages and badges"],
  ["small-elements", "Menu, chips, search"],
  ["select-element", "Select"],
  ["css-forms", "More form controls"],
  ["css-display", "Layout and status"],
  ["sidebar", "Sidebar"],
  ["resizable", "Resizable panels"],
  ["tiles", "Tiles"],
];

export default function ElementsPreview({ messages, articles, id }: ElementsPreviewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [issues, setIssues] = useState<Issue[]>([]);

  useEffect(() => {
    let page: HTMLElement | null = null;
    const onIssues = (e: Event) => setIssues((e as CustomEvent<Issue[]>).detail);
    import("../elements").then(() => {
      if (!host.current) return;
      page = Object.assign(document.createElement("pf-page"), { messages, articles, catalogId: id });
      page.addEventListener("pf-issues", onIssues);
      host.current.replaceChildren(page);
    });
    return () => {
      page?.removeEventListener("pf-issues", onIssues);
      page?.remove();
    };
  }, [messages, articles, id]);

  return (
    <Layout>
      <SEOMeta title="Lit elements preview" description="The sample A2UI answer rendered by the Lit elements." noindex />
      <ScrollContainer>
        <main id="main-content" className="flex flex-col gap-8 py-32">
          <div className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
            <h1 className="text-4xl font-bold">Lit elements preview</h1>
            <p>
              The sample answer from <Link href="/a2ui" className="underline">/a2ui</Link>, rendered by <code>&lt;pf-page&gt;</code>.
            </p>
            {issues.length > 0 && (
              <div role="status" className="p-4 rounded-lg bg-[var(--surface1)]">
                <h2 className="mb-2 text-sm text-[var(--subtext-color)]">Left out</h2>
                <ul className="pl-5 text-sm list-disc">
                  {issues.map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <pf-section-nav label="Demos" className="hidden xl:block fixed top-1/2 right-4 -translate-y-1/2 z-40">
            {DEMO_SECTIONS.map(([sectionId, label]) => (
              <a key={sectionId} href={`#${sectionId}`}>{label}</a>
            ))}
          </pf-section-nav>
          <ButtonSection />
          <FormSection />
          <EditorControlsSection />
          <OverlaysSection />
          <DisplaySection />
          <FeedbackSection />
          <SmallElementsSection />
          <SelectSection />
          <TableSection />
          <ChartSection />
          <TreeSection />
          <ListSelectorSection />
          <StepperSection />
          <TimeRangeSection />
          <PromptSection />
          <CssFormSection />
          <CssDisplaySection />
          <SidebarSection />
          <ResizableSection />
          <TilesSection articles={articles} />
          <h2 className="mx-auto w-[min(65ch,calc(100%-4rem))] text-2xl font-bold">A2UI blocks</h2>
          <div ref={host} />
        </main>
      </ScrollContainer>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<ElementsPreviewProps> = async () => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  const list = await getTaggedArticles();
  const articles = Object.fromEntries(list.filter((a) => a.slug).map((a) => [a.slug as string, a]));
  const id = catalogId();
  return { props: { messages: sampleMessages(list, id), articles, id, ...(await getGlobalProps()) } };
};
