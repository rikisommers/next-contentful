"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { themes } from "./theme";
import { useThemeContext } from "../components/context/themeContext";
import { toCamelCase } from "../components/utils/toCamelCase";
import { useToast } from "../lib/toast";
import { themeControlConfig } from "./themeControlConfig";
import { ThemeSection } from "./theme-editor/sections";
import { mergeWithDefaults } from "./theme-editor/theme-helpers";
import type { ThemeEditorData } from "./theme-editor/types";

/** A theme as the editor holds it. Saved (custom) themes also carry their Contentful `sys.id`. */
interface EditorTheme {
  name?: string;
  data: ThemeEditorData;
  sys?: { id: string };
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Development-only theme editor panel: pick, tweak, save and delete themes. */
export default function ThemeEditor({ customThemes }: { customThemes?: EditorTheme[] }) {
  const { currentTheme, updateTheme } = useThemeContext();
  const [themeName, setThemeName] = useState("");
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  // <pf-dialog> opens, closes and asks to close by itself; the page only mirrors its state.
  // The editor's form controls are elements; load them with the (dev-only) editor. React sets
  // their object props (a select's options) as properties only on defined elements, so the
  // controls render once these are registered.
  const [controlsReady, setControlsReady] = useState(false);
  useEffect(() => {
    Promise.all([
      import("pf-elements/pf-input"),
      import("pf-elements/pf-select"),
      import("pf-elements/pf-checkbox"),
      import("pf-elements/pf-input-color"),
    ]).then(() => setControlsReady(true));
  }, []);

  useEffect(() => {
    import("pf-elements/pf-dialog");
    import("pf-elements/pf-tabs");
    import("pf-elements/pf-slider");
    import("pf-elements/pf-grid-picker");
    import("pf-elements/pf-joystick");
  }, []);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const presetThemes = themes;
  const toast = useToast();


  const handleCloseSaveModal = () => {
    setIsSaveModalOpen(false);
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
  };

  // Ref use to manage live updates to currentTheme for save to CMS
  const currentThemeRef = useRef<EditorTheme>(currentTheme as EditorTheme);

  //  Update the ref whenever currentTheme changes
  // TODO: Align theme format This needs to use dataa from custom or defaut
  useEffect(() => {
    // Make a deep copy to avoid reference issues
    currentThemeRef.current = JSON.parse(JSON.stringify(currentTheme));
  }, [currentTheme]);

  // State for slider values

  const setSingleStyleProperty = (key: string, value: unknown) => {
    const root = document.documentElement;
    const cssVar = `--${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`;

    // Set the CSS variable regardless of the value type
    root.style.setProperty(cssVar, String(value));
  };

  // Live udates to the current theme.
  // These changes will be lost on global theme change
  // Save as custom thmeme to retain changes
  const updateThemeProp = useCallback(
    (key: string, value: unknown) => {
      // This ref is used to store temp/live changes until save
      const { data, ...rest } = currentThemeRef.current; // Destructure to get data and rest

      const mergedTheme = {
        ...rest, // Keep the existing properties except for data
        data: {
          ...data, // Spread the existing data properties
          [key]: value, // Update the specific key with the new value
        },
      };

      currentThemeRef.current = mergedTheme; // Update the ref with the new merged theme
      setSingleStyleProperty(key, value); // Update the specific style property
      updateTheme(mergedTheme); // Update the theme in your state or context
    },
    [updateTheme]
  );

  const handleThemeChange = (e: string, target: Record<string, EditorTheme> | EditorTheme[]) => {
    const selectedThemeKey = e;

    // Check localStorage for saved theme data
    const localThemeData = localStorage.getItem(
      `themeData_${selectedThemeKey}`
    );
    let selectedTheme: EditorTheme | undefined;
    if (localThemeData) {
      // Use the locally saved theme data
      selectedTheme = {
        name: selectedThemeKey,
        data: JSON.parse(localThemeData),
      };
    } else {
      // Fallback to static theme
      selectedTheme = Object.values(target).find(
        (theme: EditorTheme) => theme.data.key === selectedThemeKey
      );
    }

    if (selectedTheme) {
      // Create a deep copy to avoid reference issues
      const newTheme = JSON.parse(JSON.stringify(selectedTheme));

      // Merge with all defaults to ensure no fields are missing
      newTheme.data = mergeWithDefaults(newTheme.data);

      updateTheme(newTheme);
      currentThemeRef.current = newTheme;
    }
  };

  // Save current theme as a new theme
  const saveNewTheme = async () => {
    try {
      const customKey = toCamelCase(themeName); // Convert name to camelCase and remove spaces

      // Create a clean copy of the theme data

      // `key` is dropped from the saved data.
      const { key: _key, ...rest } = currentThemeRef.current.data;

      // Create a new object for saving with all defaults merged
      const themeToSave = {
        name: themeName, // Use the latest theme name
        data: mergeWithDefaults({
          ...rest, // Include all properties except the key
          key: customKey, // Set the new key
        }),
      };

      // Attempt to save the theme
      const response = await fetch("/api/save-new-theme", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(themeToSave), // Send the updated theme data
      });

      if (!response.ok) throw new Error("Failed to save theme");
      toast.showSuccess(`Theme "${themeToSave.name}" saved successfully`);
      // Optionally, refresh the theme list or update state here
    } catch (error) {
      console.error("Error saving theme:", error);
      toast.showError(`Error saving theme: ${errorMessage(error)}`);
    }
  };

  // Delete a theme from Contentful
  const deleteTheme = async () => {
    try {
      const entryIdToDelete = currentThemeRef.current.sys?.id;
      if (!entryIdToDelete) throw new Error("Only saved custom themes can be deleted"); // Get the entry ID

      // Use the entry ID in the URL
      const deleteResponse = await fetch(
        `/api/delete-theme?id=${entryIdToDelete}`, // Send the entry ID as a query parameter
        { method: "DELETE" }
      );

      // Log the response status and body
      const responseBody = await deleteResponse.json();

      if (!deleteResponse.ok) {
        toast.showError(`Failed to delete theme: ${responseBody.message}`);
        throw new Error(`Failed to delete theme: ${responseBody.message}`);
      }

      toast.showSuccess(`Theme "${currentThemeRef.current?.name ?? "theme"}" deleted successfully`);

      // Optionally refresh the theme list or update state here
    } catch (error) {
      console.error("Error deleting theme:", error);
      toast.showError(`Error deleting theme: ${errorMessage(error)}`);
    }
  };

  const saveThemeToContentful = async () => {
    try {
      // Merge with defaults before saving to ensure all fields are present
      const themeToSave = {
        ...currentThemeRef.current,
        data: mergeWithDefaults(currentThemeRef.current.data),
      };
      const response = await fetch("/api/save-theme", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(themeToSave),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        toast.showError(`Failed to save theme: ${errorData.message}`);
        throw new Error(`Failed to save theme: ${errorData.message}`);
      }
      toast.showSuccess("Theme saved to Contentful successfully");
    } catch (error) {
      console.error("Error saving theme to Contentful:", error);
      toast.showError(`Error saving theme to Contentful: ${errorMessage(error)}`);
    }
  };



  const handleSave = () => {
    //  event.preventDefault(); // Prevent default form submission
    saveNewTheme();
    setIsSaveModalOpen(false);
  };

  const handleDelete = () => {
    //    event.preventDefault(); // Prevent default form submission
    deleteTheme();
    setIsDeleteModalOpen(false);
  };

  const controlCtx = { currentTheme, updateThemeProp };

  const categoryTabs = ["All", ...Object.keys(themeControlConfig)];
  const [activeCategory, setActiveCategory] = React.useState(categoryTabs[0]);

  if (!controlsReady) return null;
  return (
    <div className="flex flex-col gap-2 p-2">
      {/* <div className="flex fixed top-3 left-3 flex-col p-3 text-sm text-white bg-red-400 z-nav">
        <span>REF: {currentThemeRef.current?.data?.key}</span>
        <span>CUR: {currentTheme.data.key}</span>
        <span>NAM: {themeName}</span>
      </div> */}

      <pf-dialog
        open={isSaveModalOpen}
        heading="Save theme"
        onpf-toggle={(e: CustomEvent<{ open: boolean }>) => !e.detail.open && handleCloseSaveModal()}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <input
            type="text"
            value={themeName}
            onChange={(e) => setThemeName(e.target.value)}
            placeholder="Enter theme name"
            aria-label="Theme name"
          />
        </form>
        <div slot="footer" className="flex gap-3">
          <pf-button variant="secondary" size="sm" onClick={() => setIsSaveModalOpen(false)}>Cancel</pf-button>
          <pf-button variant="primary" size="sm" onClick={handleSave}>Save theme</pf-button>
        </div>
      </pf-dialog>

      <pf-dialog
        open={isDeleteModalOpen}
        alert
        heading="Delete theme"
        onpf-toggle={(e: CustomEvent<{ open: boolean }>) => !e.detail.open && handleCloseDeleteModal()}
      >
        <p>
          Delete <strong>{currentTheme.data.key}</strong>? This can&apos;t be undone.
        </p>
        <div slot="footer" className="flex gap-3">
          <pf-button variant="secondary" size="sm" onClick={() => setIsDeleteModalOpen(false)}>Cancel</pf-button>
          <pf-button variant="primary" size="sm" onClick={handleDelete}>Delete theme</pf-button>
        </div>
      </pf-dialog>

      {/* <RotaryInput
        label="Rotate"
        value={value}
        onChange={setValue}
        sensitivity={0.5} // Adjust for faster/slower rotation
      /> */}

      {/* Theme Selection Controls */}
      <div className="flex flex-col gap-1">
        <div className="grid grid-cols-2 gap-4 items-center mb-0">
          <span className="mb-0 text-xs">Preset</span>
          <span className="text-xs">User</span>
        </div>
        <div className="grid grid-cols-2 gap-4 items-center mb-0">
          <pf-select
            label="Preset theme"
            hide-label
            value={currentTheme.data.key}
            options={Object.keys(presetThemes).map((key) => ({
              value: key,
              label: key,
            }))}
            onpf-change={(e) => handleThemeChange(e.detail.value, presetThemes)}
          />
          {customThemes && customThemes.length > 0 && (
            <pf-select
              label="Custom theme"
              hide-label
              value={currentTheme.data.key}
              options={customThemes.map((theme) => ({
                value: theme.data.key,
                label: theme.data.key,
              }))}
              onpf-change={(e) => handleThemeChange(e.detail.value, customThemes)}
            />
          )}
        </div>
      </div>
      {/* Action Buttons */}
      <div className="flex gap-2 mb-0">
        {/* Save theme as */}
        <pf-button
          variant="primary"
          size="sm"
          onClick={() => {
            setIsSaveModalOpen(true);
          }}
        >Save theme as</pf-button>
        <pf-button
          variant="primary"
          size="sm"
          onClick={async () => {
            const themeKey = currentTheme.data.key;
            const themeData = mergeWithDefaults(currentTheme.data);
            
            // Save to localStorage
            localStorage.setItem(
              `themeData_${themeKey}`,
              JSON.stringify(themeData)
            );
            // Save to Contentful
            await saveThemeToContentful();
          }}
        >Save theme</pf-button>
      </div>

      {/* Tabset for theme categories using BlockTags */}
    
      {/* <BlockTags
        data={categoryTabs}
        selected={activeCategory}
        handleTagClick={setActiveCategory}
      /> */}

      <pf-select
      label="Settings category"
      hide-label
      value={activeCategory}
      options={categoryTabs.map((key) => ({
          value: key,
          label: key,
        }))}
        onpf-change={(e) => setActiveCategory(e.detail.value)}
      />


      {/* Theme Controls for selected category */}
      <form className="flex flex-col gap-2 w-full">
        {activeCategory === "All"
          ? Object.entries(themeControlConfig).map(([sectionName, sectionConfig]) => (
              <ThemeSection key={sectionName} name={sectionName} config={sectionConfig} ctx={controlCtx} />
            ))
          : <ThemeSection name={activeCategory} config={themeControlConfig[activeCategory]} ctx={controlCtx} />}
      </form>

    </div>
  );
}
