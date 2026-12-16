/**
 * Theme editor form controls. `ctx` is `{ currentTheme, updateThemeProp }` from ThemeEditor.
 */
import React from "react";
import { heroShaderEffectThemes } from "../theme";
import { themeControlConfig } from "../themeControlConfig";
import TextInput from "../../components/base/form/TextInput";
import SelectInput from "../../components/base/form/select-input";
import CheckboxInput from "../../components/base/form/checkbox-input";
import ColorInputContrast from "../../components/base/form/color-input-contrast";
import { PositionPicker, PositionWithSpans } from "./position";
import GradientStopsInput from "./gradient-stops";
import FontCatalogue from "./font-catalogue";
import { FONTS, isFontKey } from "../themes/fonts";
import { shouldDisplayField } from "./field-visibility";
import { getContrastPair, getContrastLabel } from "./contrast";
import type { ControlConfig, EditorContext, SelectOption } from "./types";

interface SpanInfo {
  key: string;
  label: string;
  color: string;
  positionKey: string;
  colSpanKey: string;
  colSpan: number;
  rowSpanKey: string | null;
  rowSpan: number;
}

const toOptions = (options: unknown): SelectOption[] | null => {
  if (Array.isArray(options)) {
    return options.map((opt) => (typeof opt === "object" ? opt : { value: opt, label: opt }));
  }
  if (options && typeof options === "object") {
    return Object.entries(options as Record<string, string>).map(([value, label]) => ({ value, label: label || value }));
  }
  return null;
};

// Helper to render a control based on config
/** The `options` of a span control in the HeroTextPosition section. */
const positionOption = (controlKey: string): unknown => {
  const config = themeControlConfig.HeroTextPosition?.[controlKey];
  return typeof config === "object" ? config.options : undefined;
};

export const renderControl = (key: string, config: ControlConfig, value: any, ctx: EditorContext) => {
  const { currentTheme, updateThemeProp } = ctx;
  // Check if this field should be displayed based on conditional logic
  if (!shouldDisplayField(key, currentTheme.data)) {
    return null;
  }

  // Special handling for hero and header position controls to show column spans
  if (key.includes('heroTextPosition') || key.includes('heroSubTextPosition') || key.includes('headerTextPosition') || key.includes('heroBgPosition')) {
    const positionOptions = config.options;

    // Extract breakpoint from key (e.g., 'heroTextPositionMd' -> 'Md')
    const breakpointMatch = key.match(/(Sm|Md|Lg|Xl)$/);
    const currentBreakpoint = breakpointMatch ? breakpointMatch[1] : '';

    // Determine if this is a hero, header, or bg control
    const isHeader = key.includes('headerTextPosition');
    const isHero = key.includes('heroTextPosition') || key.includes('heroSubTextPosition');
    const isBg = key.includes('heroBgPosition');

    // Build spans array based on control type
    const spans: SpanInfo[] = [];
    let editableSpanKey: string | null = null;
    let colSpanOptions: SelectOption[] | null = null;
    let rowSpanOptions: SelectOption[] | null = null;

    if (isHeader) {
      // For header, only show text span
      const textColSpanKey = `headerTextColSpan${currentBreakpoint}`;
      spans.push({
        key: 'text',
        label: 'Text',
        color: '#3b82f6', // blue-500
        positionKey: 'headerTextPosition',
        colSpanKey: 'headerTextColSpan',
        colSpan: currentTheme.data[textColSpanKey] || 3,
        rowSpanKey: null, // Header doesn't use row span
        rowSpan: 1,
      });
    } else if (isHero) {
      // For hero text/subtext, show both spans
      const textColSpanKey = `heroTextColSpan${currentBreakpoint}`;
      const textRowSpanKey = `heroTextRowSpan${currentBreakpoint}`;
      const subtextColSpanKey = `heroSubTextColSpan${currentBreakpoint}`;
      const subtextRowSpanKey = `heroSubTextRowSpan${currentBreakpoint}`;
      spans.push({
        key: 'text',
        label: 'Text',
        color: '#3b82f6', // blue-500
        positionKey: 'heroTextPosition',
        colSpanKey: 'heroTextColSpan',
        colSpan: currentTheme.data[textColSpanKey] || 6,
        rowSpanKey: 'heroTextRowSpan',
        rowSpan: currentTheme.data[textRowSpanKey] || 1,
      });
      spans.push({
        key: 'subtext',
        label: 'Subtext',
        color: '#22c55e', // green-500
        positionKey: 'heroSubTextPosition',
        colSpanKey: 'heroSubTextColSpan',
        colSpan: currentTheme.data[subtextColSpanKey] || 4,
        rowSpanKey: 'heroSubTextRowSpan',
        rowSpan: currentTheme.data[subtextRowSpanKey] || 1,
      });
      // Determine which span is editable based on the key
      const isTextPosition = key.includes('heroTextPosition') && !key.includes('heroSubTextPosition');
      const isSubtextPosition = key.includes('heroSubTextPosition');
      if (isTextPosition) {
        editableSpanKey = 'text';
        colSpanOptions = toOptions(positionOption(`heroTextColSpan${currentBreakpoint}`));
        rowSpanOptions = toOptions(positionOption(`heroTextRowSpan${currentBreakpoint}`));
      } else if (isSubtextPosition) {
        editableSpanKey = 'subtext';
        colSpanOptions = toOptions(positionOption(`heroSubTextColSpan${currentBreakpoint}`));
        rowSpanOptions = toOptions(positionOption(`heroSubTextRowSpan${currentBreakpoint}`));
      }
    } else if (isBg) {
      // For bg, show bg span with text/subtext spans for reference
      const bgColSpanKey = `heroBgColSpan${currentBreakpoint}`;
      const bgRowSpanKey = `heroBgRowSpan${currentBreakpoint}`;
      spans.push({
        key: 'bg',
        label: 'Bg',
        color: '#a855f7', // purple-500
        positionKey: 'heroBgPosition',
        colSpanKey: 'heroBgColSpan',
        colSpan: currentTheme.data[bgColSpanKey] || 12,
        rowSpanKey: 'heroBgRowSpan',
        rowSpan: currentTheme.data[bgRowSpanKey] || 5,
      });
      // Also show text/subtext spans for reference
      const textColSpanKey = `heroTextColSpan${currentBreakpoint}`;
      const textRowSpanKey = `heroTextRowSpan${currentBreakpoint}`;
      const subtextColSpanKey = `heroSubTextColSpan${currentBreakpoint}`;
      const subtextRowSpanKey = `heroSubTextRowSpan${currentBreakpoint}`;
      spans.push({
        key: 'text',
        label: 'Text',
        color: '#3b82f6', // blue-500
        positionKey: 'heroTextPosition',
        colSpanKey: 'heroTextColSpan',
        colSpan: currentTheme.data[textColSpanKey] || 6,
        rowSpanKey: 'heroTextRowSpan',
        rowSpan: currentTheme.data[textRowSpanKey] || 1,
      });
      spans.push({
        key: 'subtext',
        label: 'Subtext',
        color: '#22c55e', // green-500
        positionKey: 'heroSubTextPosition',
        colSpanKey: 'heroSubTextColSpan',
        colSpan: currentTheme.data[subtextColSpanKey] || 4,
        rowSpanKey: 'heroSubTextRowSpan',
        rowSpan: currentTheme.data[subtextRowSpanKey] || 1,
      });
      // Make bg colspan and rowspan editable
      editableSpanKey = 'bg';
      colSpanOptions = toOptions(positionOption(`heroBgColSpan${currentBreakpoint}`));
      rowSpanOptions = toOptions(positionOption(`heroBgRowSpan${currentBreakpoint}`));
    }

    return (
      <PositionWithSpans
        key={key}
        label={config.label}
        value={value ?? ((positionOptions && positionOptions[0]) || "")}
        options={positionOptions || []}
        onChange={(val: unknown) => updateThemeProp(key, val)}
        currentTheme={currentTheme}
        spans={spans}
        currentBreakpoint={currentBreakpoint}
        componentType={isHeader ? 'header' : 'hero'}
        onColSpanChange={editableSpanKey && colSpanOptions ? (spanKey: string, val: unknown) => {
          let colSpanKey: string | undefined;
          if (spanKey === 'bg') {
            colSpanKey = `heroBgColSpan${currentBreakpoint}`;
          } else if (spanKey === 'text') {
            colSpanKey = `heroTextColSpan${currentBreakpoint}`;
          } else if (spanKey === 'subtext') {
            colSpanKey = `heroSubTextColSpan${currentBreakpoint}`;
          }
          if (colSpanKey) {
            updateThemeProp(colSpanKey, val);
          }
        } : null}
        colSpanOptions={colSpanOptions}
        colSpanValue={editableSpanKey ? (() => {
          if (editableSpanKey === 'bg') {
            return currentTheme.data[`heroBgColSpan${currentBreakpoint}`];
          } else if (editableSpanKey === 'text') {
            return currentTheme.data[`heroTextColSpan${currentBreakpoint}`];
          } else if (editableSpanKey === 'subtext') {
            return currentTheme.data[`heroSubTextColSpan${currentBreakpoint}`];
          }
          return null;
        })() : null}
        onRowSpanChange={editableSpanKey && rowSpanOptions ? (spanKey: string, val: unknown) => {
          let rowSpanKey: string | undefined;
          if (spanKey === 'bg') {
            rowSpanKey = `heroBgRowSpan${currentBreakpoint}`;
          } else if (spanKey === 'text') {
            rowSpanKey = `heroTextRowSpan${currentBreakpoint}`;
          } else if (spanKey === 'subtext') {
            rowSpanKey = `heroSubTextRowSpan${currentBreakpoint}`;
          }
          if (rowSpanKey) {
            updateThemeProp(rowSpanKey, val);
          }
        } : null}
        rowSpanOptions={rowSpanOptions}
        rowSpanValue={editableSpanKey ? (() => {
          if (editableSpanKey === 'bg') {
            return currentTheme.data[`heroBgRowSpan${currentBreakpoint}`];
          } else if (editableSpanKey === 'text') {
            return currentTheme.data[`heroTextRowSpan${currentBreakpoint}`];
          } else if (editableSpanKey === 'subtext') {
            return currentTheme.data[`heroSubTextRowSpan${currentBreakpoint}`];
          }
          return null;
        })() : null}
        editableSpanKey={editableSpanKey}
      />
    );
  }
  switch (config.type) {
    case "text":
      return (
        <TextInput
          key={key}
          label={config.label}
          value={value ?? ""}
          onChange={(val: unknown) => updateThemeProp(key, val)}
        />
      );
    case "select":
      // options can be array or object
      let options = config.options;
      if (key === 'effectVariant') {
        const effectCategoryMap: Record<string, string[]> = {
          custom: [
            'halftone_dots',
            'halftone_ascii',
            'halftone_led',
            'halftone_lego',
            'halftone_rect',
            'noise',
            'pixelation',
            'dither_blue_noise',
            'dither_ordered',
            'dither_color_quant',
          ],
          ascii: [
            'ascii_standard',
            'ascii_dense',
            'ascii_minimal',
            'ascii_blocks',
            'ascii_braille',
            'ascii_technical',
            'ascii_matrix',
            'ascii_hatching',
          ],
          dithering: [
            'dither_floyd_steinberg',
            'dither_atkinson',
            'dither_jarvis_judice_ninke',
            'dither_stucki',
            'dither_burkes',
            'dither_sierra',
            'dither_sierra2',
            'dither_sierra_lite',
          ],
          halftone: [
            'halftone_dots_new',
            'halftone_circles',
            'halftone_squares',
            'halftone_lines',
            'halftone_crosshatch',
            'halftone_newspaper',
          ],
        };
        const selectedType = currentTheme.data.effectType;
        if (selectedType === 'none' || !selectedType) {
          options = { none: 'none' };
        } else {
          const allowedKeys = effectCategoryMap[selectedType] || [];
          const effects = heroShaderEffectThemes as Record<string, string>;
          options = allowedKeys.reduce<Record<string, string>>((acc, keyName) => {
            if (effects[keyName]) {
              acc[keyName] = effects[keyName];
            }
            return acc;
          }, {});
        }
      }
      if (options && !Array.isArray(options)) {
        options = Object.keys(options).map((optKey) => ({
          value: optKey,
          label: optKey,
        }));
      } else if (options && Array.isArray(options)) {
        options = options.map((opt) =>
          typeof opt === "object" ? opt : { value: opt, label: opt }
        );
      }
      return (
        <SelectInput
          key={key}
          label={config.label}
          value={value ?? ((options && options[0]?.value) || "")}
          options={options || []}
          onChange={(val: unknown) => updateThemeProp(key, val)}
        />
      );
    case "font":
      // A registry font, or one added from the catalogue (which joins the registry).
      return (
        <div key={key} className="flex min-w-0 flex-col gap-1">
          <SelectInput
            label={config.label}
            value={value ?? ""}
            options={toOptions(config.options) ?? []}
            onChange={(val: unknown) => updateThemeProp(key, val)}
          />
          {isFontKey(value) && FONTS[value].license === "trial" && (
            <p className="text-xs opacity-70">
              A trial font: shown in development only. The live site uses a fallback font in its place.
            </p>
          )}
          <FontCatalogue label={config.label} onAdd={(fontKey) => updateThemeProp(key, fontKey)} />
        </div>
      );
    case "position":
      // Always convert object to array of values (strings)
      let positionOptions = config.options;
      if (
        positionOptions &&
        typeof positionOptions === "object" &&
        !Array.isArray(positionOptions)
      ) {
        positionOptions = Object.values(positionOptions);
      }
      return (
        <PositionPicker
          key={key}
          label={config.label}
          value={value ?? ((positionOptions && positionOptions[0]) || "")}
          options={positionOptions || []}
          onChange={(val: unknown) => updateThemeProp(key, val)}
        />
      );
    case "boolean":
      return (
        <CheckboxInput
          key={key}
          label={config.label}
          checked={!!value}
          onChange={(val: unknown) => updateThemeProp(key, val)}
        />
      );
    case "color":
      return (
        <ColorInputContrast
          key={key}
          label={config.label}
          value={value ?? "#000000"}
          onChange={(val: unknown) => updateThemeProp(key, val)}
          contrastAgainst={getContrastPair(key, currentTheme) ?? undefined}
          contrastLabel={getContrastLabel(key) ?? undefined}
        />
      );
    case "slider":
      return (
        <pf-slider
          key={key}
          label={config.label}
          value={Number.isFinite(Number(value)) && value !== "" && value != null ? Number(value) : 0}
          min={config.min ?? 0}
          max={config.max ?? 100}
          step={config.step ?? 1}
          onpf-change={(e: CustomEvent<{ value: number }>) => updateThemeProp(key, e.detail.value)}
        />
      );
    case "joystick": {
      const { x = 50, y = 50 } = typeof value === "object" && value ? (value as { x?: number; y?: number }) : {};
      return (
        <pf-joystick
          key={key}
          label={config.label || "Position"}
          hide-label={!config.label}
          x={x}
          y={y}
          onpf-change={(e: CustomEvent<{ x: number; y: number }>) => updateThemeProp(key, e.detail)}
        />
      );
    }
    case "preset": {
      // Applies a bundle of values (e.g. hero layout: positions, spans and alignment per breakpoint).
      const presets = (config.presets ?? {}) as Record<string, { label: string; values: Record<string, unknown> }>;
      return (
        <SelectInput
          key={key}
          label={config.label}
          value={typeof value === "string" && value in presets ? value : ""}
          options={[
            ...(typeof value === "string" && value in presets ? [] : [{ value: "", label: "Custom" }]),
            ...Object.entries(presets).map(([name, preset]) => ({ value: name, label: preset.label })),
          ]}
          onChange={(name: unknown) => {
            const preset = presets[String(name)];
            if (!preset) return;
            for (const [k, v] of Object.entries(preset.values)) updateThemeProp(k, v);
            updateThemeProp(key, name);
          }}
        />
      );
    }
    case "gradientStops":
      return (
        <GradientStopsInput
          key={key}
          label={config.label}
          value={value}
          spread={Number(currentTheme.data.heroCssGradientSpread ?? 62)}
          onChange={(stops) => updateThemeProp(key, stops)}
        />
      );
    case "display":
      return (
        <div key={key} className="flex flex-col gap-1">
          <label className="text-sm text-gray-600 dark:text-gray-400">
            {config.label}
          </label>
          <div className="px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono">
            {typeof value === "number"
              ? value.toFixed(config.decimals ?? 2)
              : value ?? "N/A"}
          </div>
        </div>
      );
    default:
      return null;
  }
};
