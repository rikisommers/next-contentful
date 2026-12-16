/**
 * The theme editor's font catalogue (development only): search the open-licence catalogue, preview
 * each family in its own face, and add one to the site. Adding copies the font's files into
 * public/fonts and registers it (pages/api/fonts/add.ts), then selects it for this setting.
 */
import React, { useEffect, useMemo, useState } from "react";
import TextInput from "../../components/base/form/TextInput";
import SelectInput from "../../components/base/form/select-input";
import {
  CATALOGUE_API,
  previewUrl,
  registryLicense,
  searchCatalogue,
  type CatalogueFont,
} from "../themes/font-catalogue";

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "sans-serif", label: "Sans serif" },
  { value: "serif", label: "Serif" },
  { value: "slab-serif", label: "Slab serif" },
  { value: "display", label: "Display" },
  { value: "handwriting", label: "Handwriting" },
  { value: "monospace", label: "Monospace" },
];

/** Catalogue previews already declared, so each family is fetched once per page. */
const previewed = new Set<string>();
const previewFamily = (id: string) => `catalogue-${id}`;

/** Declares a family's preview face; the browser fetches it once the name is drawn in its face. */
function preview(font: CatalogueFont) {
  if (previewed.has(font.id) || typeof FontFace === "undefined") return;
  previewed.add(font.id);
  const face = new FontFace(previewFamily(font.id), `url(${previewUrl(font)}) format('woff2')`, { display: "swap" });
  document.fonts.add(face);
  face.load().catch(() => {});
}

let catalogue: Promise<CatalogueFont[]> | null = null;
const loadCatalogue = () => {
  catalogue ??= fetch(CATALOGUE_API).then((res) => {
    if (!res.ok) throw new Error(`The catalogue answered ${res.status}`);
    return res.json() as Promise<CatalogueFont[]>;
  });
  catalogue.catch(() => {
    catalogue = null;
  });
  return catalogue;
};

/**
 * Waits (up to 10 s) for Fast Refresh to bring in the registry with the new font, so the theme's CSS
 * gives it its fallback stack; the font is selected either way.
 */
async function registryHas(key: string) {
  for (let i = 0; i < 40; i++) {
    const { isFontKey } = await import("../themes/fonts");
    if (isFontKey(key)) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

interface FontCatalogueProps {
  /** The setting's label, for the button and list names. */
  label: string;
  /** Called with the new registry key once the font is added. */
  onAdd: (key: string) => void;
}

export default function FontCatalogue({ label, onAdd }: FontCatalogueProps) {
  const [open, setOpen] = useState(false);
  const [fonts, setFonts] = useState<CatalogueFont[] | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !fonts) {
      setStatus("Loading the catalogue…");
      loadCatalogue().then(
        (list) => {
          setFonts(list);
          setStatus("");
        },
        (error: Error) => setStatus(`Couldn't load the catalogue: ${error.message}`)
      );
    }
  };

  const add = async (font: CatalogueFont) => {
    setBusy(font.id);
    setStatus(`Adding ${font.family}…`);
    try {
      const res = await fetch("/api/fonts/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: font.id }),
      });
      const body = (await res.json()) as { key?: string; added?: boolean; message?: string };
      if (!res.ok || !body.key) throw new Error(body.message ?? `The server answered ${res.status}`);
      if (body.added) await registryHas(body.key);
      onAdd(body.key);
      setStatus(body.added ? `Added ${font.family}; its files are in public/fonts/${font.id}.` : `${font.family} was already added.`);
    } catch (error) {
      setStatus(`Couldn't add ${font.family}: ${error instanceof Error ? error.message : "unknown error"}`);
    } finally {
      setBusy(null);
    }
  };

  const results = useMemo(() => (fonts ? searchCatalogue(fonts, query, category) : []), [fonts, query, category]);
  useEffect(() => results.forEach(preview), [results]);
  const listId = `font-catalogue-${label.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <pf-button size="sm" variant="transparent" aria-expanded={open} aria-controls={listId} onClick={toggle}>
        {open ? "Close the font catalogue" : "Browse more fonts…"}
      </pf-button>
      {open && (
        <div id={listId} className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-col gap-2">
            <TextInput label="Search fonts" type="search" value={query} onChange={setQuery} />
            <SelectInput label="Category" value={category} options={CATEGORIES} onChange={setCategory} />
          </div>
          {fonts && (
            <ul aria-label={`Catalogue fonts for ${label}`} className="flex max-h-72 min-w-0 flex-col gap-1 overflow-y-auto overflow-x-hidden [contain:inline-size]">
              {results.map((font) => (
                <li key={font.id} className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg" title={font.family} style={{ fontFamily: `'${previewFamily(font.id)}', var(--font-family-primary)` }}>
                      {font.family}
                    </span>
                    <span className="block text-xs opacity-70">
                      {font.category} · {registryLicense(font.license) === "ofl" ? "OFL" : font.license}
                      {font.variable ? " · variable" : ""}
                    </span>
                  </span>
                  <pf-button size="sm" label={`Add ${font.family}`} disabled={busy !== null} onClick={() => add(font)}>
                    {busy === font.id ? "Adding…" : "Add"}
                  </pf-button>
                </li>
              ))}
              {results.length === 0 && <li className="text-xs opacity-70">No open-licence fonts match.</li>}
            </ul>
          )}
        </div>
      )}
      <p role="status" className="text-xs opacity-70">
        {status}
      </p>
    </div>
  );
}
