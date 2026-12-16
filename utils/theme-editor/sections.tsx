/** Theme editor sections: folders of controls, with breakpoint tabs for hero/header positions. */
import React from "react";
import { renderControl } from "./controls";
import type { ControlGroup, EditorContext } from "./types";

// Helper to render individual controls
export const renderControlGroup = (controls: ControlGroup, ctx: EditorContext) => {
  const { currentTheme } = ctx;
  return (
    <div className="flex flex-col gap-2">
      {Object.entries(controls).map(([key, config]) => {
        if (!config || typeof config === "string") return null; // Skip notes and missing configs
        if (config.isFolder) {
          return renderSection(key, config, ctx);
        }
        return renderControl(key, config, currentTheme.data[key], ctx);
      })}
    </div>
  );
};

// Helper to render a section
export const renderSection = (sectionName: string, sectionConfig: ControlGroup | undefined, ctx: EditorContext): React.ReactNode => {
  const { currentTheme } = ctx;
  if (!sectionConfig) return null; // Guard for undefined/null

  // Special handling for HeroTextPosition section with responsive breakpoint organization
  if (sectionName === "HeroTextPosition") {
    const smBreakpointControls = {
      heroTextPositionSm: sectionConfig.heroTextPositionSm,
      heroTextColSpanSm: sectionConfig.heroTextColSpanSm,
      heroTextRowSpanSm: sectionConfig.heroTextRowSpanSm,
      heroSubTextPositionSm: sectionConfig.heroSubTextPositionSm,
      heroSubTextColSpanSm: sectionConfig.heroSubTextColSpanSm,
      heroSubTextRowSpanSm: sectionConfig.heroSubTextRowSpanSm,
      heroBgPositionSm: sectionConfig.heroBgPositionSm,
      heroBgColSpanSm: sectionConfig.heroBgColSpanSm,
      heroBgRowSpanSm: sectionConfig.heroBgRowSpanSm,
    };

    const mdBreakpointControls = {
      heroTextPositionMd: sectionConfig.heroTextPositionMd,
      heroTextColSpanMd: sectionConfig.heroTextColSpanMd,
      heroTextRowSpanMd: sectionConfig.heroTextRowSpanMd,
      heroSubTextPositionMd: sectionConfig.heroSubTextPositionMd,
      heroSubTextColSpanMd: sectionConfig.heroSubTextColSpanMd,
      heroSubTextRowSpanMd: sectionConfig.heroSubTextRowSpanMd,
      heroBgPositionMd: sectionConfig.heroBgPositionMd,
      heroBgColSpanMd: sectionConfig.heroBgColSpanMd,
      heroBgRowSpanMd: sectionConfig.heroBgRowSpanMd,
    };

    const lgBreakpointControls = {
      heroTextPositionLg: sectionConfig.heroTextPositionLg,
      heroTextColSpanLg: sectionConfig.heroTextColSpanLg,
      heroTextRowSpanLg: sectionConfig.heroTextRowSpanLg,
      heroSubTextPositionLg: sectionConfig.heroSubTextPositionLg,
      heroSubTextColSpanLg: sectionConfig.heroSubTextColSpanLg,
      heroSubTextRowSpanLg: sectionConfig.heroSubTextRowSpanLg,
      heroBgPositionLg: sectionConfig.heroBgPositionLg,
      heroBgColSpanLg: sectionConfig.heroBgColSpanLg,
      heroBgRowSpanLg: sectionConfig.heroBgRowSpanLg,
    };

    const xlBreakpointControls = {
      heroTextPositionXl: sectionConfig.heroTextPositionXl,
      heroTextColSpanXl: sectionConfig.heroTextColSpanXl,
      heroTextRowSpanXl: sectionConfig.heroTextRowSpanXl,
      heroSubTextPositionXl: sectionConfig.heroSubTextPositionXl,
      heroSubTextColSpanXl: sectionConfig.heroSubTextColSpanXl,
      heroSubTextRowSpanXl: sectionConfig.heroSubTextRowSpanXl,
      heroBgPositionXl: sectionConfig.heroBgPositionXl,
      heroBgColSpanXl: sectionConfig.heroBgColSpanXl,
      heroBgRowSpanXl: sectionConfig.heroBgRowSpanXl,
    };

    const buttonGroupOptions = [
      {
        value: 'sm',
        label: 'SM',
        content: renderControlGroup(smBreakpointControls, ctx)
      },
      {
        value: 'md',
        label: 'MD',
        content: renderControlGroup(mdBreakpointControls, ctx)
      },
      {
        value: 'lg',
        label: 'LG',
        content: renderControlGroup(lgBreakpointControls, ctx)
      },
      {
        value: 'xl',
        label: 'XL',
        content: renderControlGroup(xlBreakpointControls, ctx)
      }
    ];

    return (
      <fieldset
        key={sectionName}
        className="flex flex-col gap-2 rounded-lg bg-[var(--body-background-color)] mb-4 p-2 w-full"
      >
        <legend className="mb-2 uppercase text-xs text-[var(--text-accent)]">
          {sectionName}
        </legend>
        <pf-tabs label="Breakpoint" value="sm">
          {buttonGroupOptions.map((option) => (
            <pf-tab-panel key={option.value} value={option.value} label={option.label} active={option.value === "sm"}>
              {option.content}
            </pf-tab-panel>
          ))}
        </pf-tabs>
      </fieldset>
    );
  }

  // Special handling for HeaderTextPosition section with responsive breakpoint organization
  if (sectionName === "HeaderTextPosition") {
    const smBreakpointControls = {
      headerTextPositionSm: sectionConfig.headerTextPositionSm,
      headerTextColSpanSm: sectionConfig.headerTextColSpanSm,
    };

    const mdBreakpointControls = {
      headerTextPositionMd: sectionConfig.headerTextPositionMd,
      headerTextColSpanMd: sectionConfig.headerTextColSpanMd,
    };

    const lgBreakpointControls = {
      headerTextPositionLg: sectionConfig.headerTextPositionLg,
      headerTextColSpanLg: sectionConfig.headerTextColSpanLg,
    };

    const xlBreakpointControls = {
      headerTextPositionXl: sectionConfig.headerTextPositionXl,
      headerTextColSpanXl: sectionConfig.headerTextColSpanXl,
    };

    const buttonGroupOptions = [
      {
        value: 'sm',
        label: 'SM',
        content: renderControlGroup(smBreakpointControls, ctx)
      },
      {
        value: 'md',
        label: 'MD',
        content: renderControlGroup(mdBreakpointControls, ctx)
      },
      {
        value: 'lg',
        label: 'LG',
        content: renderControlGroup(lgBreakpointControls, ctx)
      },
      {
        value: 'xl',
        label: 'XL',
        content: renderControlGroup(xlBreakpointControls, ctx)
      }
    ];

    return (
      <fieldset
        key={sectionName}
        className="flex flex-col gap-2 rounded-lg bg-[var(--body-background-color)] mb-4 p-2 w-full"
      >
        <legend className="mb-2 uppercase text-xs text-[var(--text-accent)]">
          {sectionName}
        </legend>
        <pf-tabs label="Breakpoint" value="sm">
          {buttonGroupOptions.map((option) => (
            <pf-tab-panel key={option.value} value={option.value} label={option.label} active={option.value === "sm"}>
              {option.content}
            </pf-tab-panel>
          ))}
        </pf-tabs>
      </fieldset>
    );
  }

  // Special handling for ArticlesGridColumns section with responsive breakpoint organization
  if (sectionName === "ArticlesGridColumns") {
    const smBreakpointControls = {
      gridColumnsSm: sectionConfig.gridColumnsSm,
    };
    const mdBreakpointControls = {
      gridColumnsMd: sectionConfig.gridColumnsMd,
    };
    const lgBreakpointControls = {
      gridColumnsLg: sectionConfig.gridColumnsLg,
    };
    const xlBreakpointControls = {
      gridColumnsXl: sectionConfig.gridColumnsXl,
    };

    const buttonGroupOptions = [
      {
        value: 'sm',
        label: 'SM',
        content: renderControlGroup(smBreakpointControls, ctx)
      },
      {
        value: 'md',
        label: 'MD',
        content: renderControlGroup(mdBreakpointControls, ctx)
      },
      {
        value: 'lg',
        label: 'LG',
        content: renderControlGroup(lgBreakpointControls, ctx)
      },
      {
        value: 'xl',
        label: 'XL',
        content: renderControlGroup(xlBreakpointControls, ctx)
      }
    ];

    return (
      <fieldset
        key={sectionName}
        className="flex flex-col gap-2 rounded-lg bg-[var(--body-background-color)] mb-4 p-2 w-full"
      >
        <legend className="mb-2 uppercase text-xs text-[var(--text-accent)]">
          Grid Columns
        </legend>
        <pf-tabs label="Breakpoint" value="lg">
          {buttonGroupOptions.map((option) => (
            <pf-tab-panel key={option.value} value={option.value} label={option.label} active={option.value === "lg"}>
              {option.content}
            </pf-tab-panel>
          ))}
        </pf-tabs>
      </fieldset>
    );
  }

  // Default section rendering for other sections
  return (
    <fieldset
      key={sectionName}
      className="flex flex-col gap-2 rounded-lg bg-[var(--body-background-color)] mb-4 p-2 w-full"
    >
      <legend className="mb-2 uppercase text-xs text-[var(--text-accent)]">
        {sectionName}
      </legend>
      <div className="flex flex-col gap-2">
        {Object.entries(sectionConfig).map(([key, config]) => {
          if (typeof config === "string") return null; // `_description` note
          if (!config) {
            console.warn(`Missing config for key: ${key} in section: ${sectionName}`);
            return null; // Guard against undefined config
          }
          if (config.isFolder) {
            // Nested folder
            return renderSection(key, config, ctx);
          }
          return renderControl(key, config, currentTheme.data[key], ctx);
        })}
      </div>
    </fieldset>
  );
};

/** A theme-editor section as a component, so the editor's context is passed as a prop. */
export function ThemeSection({ name, config, ctx }: { name: string; config: ControlGroup | undefined; ctx: EditorContext }) {
  return <>{renderSection(name, config, ctx)}</>;
}
