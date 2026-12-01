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
import SliderInput from "../../components/base/form/slider-input";
import PositionInput from "../../components/base/form/position-input";
import PositionInputWithSpan from "../../components/base/form/position-input-with-span";
import JoystickInput from "../../components/base/form/joystick-input";
import { shouldDisplayField } from "./field-visibility";
import { getContrastPair, getContrastLabel } from "./contrast";

// Helper to render a control based on config
export const renderControl = (key, config, value, ctx) => {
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
    const spans = [];
    let editableSpanKey = null;
    let colSpanOptions = null;
    let rowSpanOptions = null;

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
        const colSpanConfig = themeControlConfig.HeroTextPosition?.[`heroTextColSpan${currentBreakpoint}`];
        if (colSpanConfig && colSpanConfig.options) {
          if (typeof colSpanConfig.options === 'object' && !Array.isArray(colSpanConfig.options)) {
            colSpanOptions = Object.keys(colSpanConfig.options).map((optKey) => ({
              value: optKey,
              label: colSpanConfig.options[optKey] || optKey,
            }));
          } else if (Array.isArray(colSpanConfig.options)) {
            colSpanOptions = colSpanConfig.options.map((opt) =>
              typeof opt === "object" ? opt : { value: opt, label: opt }
            );
          }
        }
        const rowSpanConfig = themeControlConfig.HeroTextPosition?.[`heroTextRowSpan${currentBreakpoint}`];
        if (rowSpanConfig && rowSpanConfig.options) {
          if (typeof rowSpanConfig.options === 'object' && !Array.isArray(rowSpanConfig.options)) {
            rowSpanOptions = Object.keys(rowSpanConfig.options).map((optKey) => ({
              value: optKey,
              label: rowSpanConfig.options[optKey] || optKey,
            }));
          } else if (Array.isArray(rowSpanConfig.options)) {
            rowSpanOptions = rowSpanConfig.options.map((opt) =>
              typeof opt === "object" ? opt : { value: opt, label: opt }
            );
          }
        }
      } else if (isSubtextPosition) {
        editableSpanKey = 'subtext';
        const colSpanConfig = themeControlConfig.HeroTextPosition?.[`heroSubTextColSpan${currentBreakpoint}`];
        if (colSpanConfig && colSpanConfig.options) {
          if (typeof colSpanConfig.options === 'object' && !Array.isArray(colSpanConfig.options)) {
            colSpanOptions = Object.keys(colSpanConfig.options).map((optKey) => ({
              value: optKey,
              label: colSpanConfig.options[optKey] || optKey,
            }));
          } else if (Array.isArray(colSpanConfig.options)) {
            colSpanOptions = colSpanConfig.options.map((opt) =>
              typeof opt === "object" ? opt : { value: opt, label: opt }
            );
          }
        }
        const rowSpanConfig = themeControlConfig.HeroTextPosition?.[`heroSubTextRowSpan${currentBreakpoint}`];
        if (rowSpanConfig && rowSpanConfig.options) {
          if (typeof rowSpanConfig.options === 'object' && !Array.isArray(rowSpanConfig.options)) {
            rowSpanOptions = Object.keys(rowSpanConfig.options).map((optKey) => ({
              value: optKey,
              label: rowSpanConfig.options[optKey] || optKey,
            }));
          } else if (Array.isArray(rowSpanConfig.options)) {
            rowSpanOptions = rowSpanConfig.options.map((opt) =>
              typeof opt === "object" ? opt : { value: opt, label: opt }
            );
          }
        }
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
      const colSpanConfig = themeControlConfig.HeroTextPosition?.[`heroBgColSpan${currentBreakpoint}`];
      if (colSpanConfig && colSpanConfig.options) {
        // Convert options to array format if needed
        if (typeof colSpanConfig.options === 'object' && !Array.isArray(colSpanConfig.options)) {
          colSpanOptions = Object.keys(colSpanConfig.options).map((optKey) => ({
            value: optKey,
            label: colSpanConfig.options[optKey] || optKey,
          }));
        } else if (Array.isArray(colSpanConfig.options)) {
          colSpanOptions = colSpanConfig.options.map((opt) =>
            typeof opt === "object" ? opt : { value: opt, label: opt }
          );
        }
      }
      const rowSpanConfig = themeControlConfig.HeroTextPosition?.[`heroBgRowSpan${currentBreakpoint}`];
      if (rowSpanConfig && rowSpanConfig.options) {
        // Convert options to array format if needed
        if (typeof rowSpanConfig.options === 'object' && !Array.isArray(rowSpanConfig.options)) {
          rowSpanOptions = Object.keys(rowSpanConfig.options).map((optKey) => ({
            value: optKey,
            label: rowSpanConfig.options[optKey] || optKey,
          }));
        } else if (Array.isArray(rowSpanConfig.options)) {
          rowSpanOptions = rowSpanConfig.options.map((opt) =>
            typeof opt === "object" ? opt : { value: opt, label: opt }
          );
        }
      }
    }

    return (
      <PositionInputWithSpan
        key={key}
        label={config.label}
        value={value ?? ((positionOptions && positionOptions[0]) || "")}
        options={positionOptions || []}
        onChange={(val) => updateThemeProp(key, val)}
        currentTheme={currentTheme}
        spans={spans}
        currentBreakpoint={currentBreakpoint}
        componentType={isHeader ? 'header' : 'hero'}
        onColSpanChange={editableSpanKey && colSpanOptions ? (spanKey, val) => {
          let colSpanKey;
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
        onRowSpanChange={editableSpanKey && rowSpanOptions ? (spanKey, val) => {
          let rowSpanKey;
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
          onChange={(val) => updateThemeProp(key, val)}
        />
      );
    case "select":
      // options can be array or object
      let options = config.options;
      if (key === 'effectVariant') {
        const effectCategoryMap = {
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
          options = allowedKeys.reduce((acc, keyName) => {
            if (heroShaderEffectThemes[keyName]) {
              acc[keyName] = heroShaderEffectThemes[keyName];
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
          onChange={(val) => updateThemeProp(key, val)}
        />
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
        <PositionInput
          key={key}
          label={config.label}
          value={value ?? ((positionOptions && positionOptions[0]) || "")}
          options={positionOptions || []}
          onChange={(val) => updateThemeProp(key, val)}
        />
      );
    case "boolean":
      return (
        <CheckboxInput
          key={key}
          label={config.label}
          checked={!!value}
          onChange={(val) => updateThemeProp(key, val)}
        />
      );
    case "color":
      return (
        <ColorInputContrast
          key={key}
          label={config.label}
          value={value ?? "#000000"}
          onChange={(val) => updateThemeProp(key, val)}
          contrastAgainst={getContrastPair(key, currentTheme)}
          contrastLabel={getContrastLabel(key)}
        />
      );
    case "slider":
      return (
        <>
          <SliderInput
            key={key}
            label={config.label}
            value={typeof value === "number" ? value : 0}
            min={config.min}
            max={config.max}
            step={config.step}
            onChange={(val) => updateThemeProp(key, val)}
            className="my-slider"
          />
        </>
      );
    case "joystick":
      return (
        <JoystickInput
          key={key}
          label={config.label}
          value={typeof value === "object" && value ? value : { x: 50, y: 50 }}
          onChange={(val) => updateThemeProp(key, val)}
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
