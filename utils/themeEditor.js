"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { themes } from "./theme";
import { useThemeContext } from "../components/context/themeContext";
import { toCamelCase } from "../components/utils/toCamelCase";
import Modal, { ModalDirection, ModalPosition, ModalWidth } from "../components/base/modal";
import Button, { ButtonType, ButtonSize } from "../components/base/button/button";
import { useToast } from "../components/context/toastContext";
import { themeControlConfig } from "./themeControlConfig";
import SelectInput from "../components/base/form/select-input";
import BlockTags from "../components/blocks/block-tags";
import { renderSection } from "./theme-editor/sections";
import { getBestTheme, mergeWithDefaults } from "./theme-editor/theme-helpers";

export default function ThemeEditor({ customThemes }) {
  const { currentTheme, updateTheme } = useThemeContext();
  const [themeName, setThemeName] = useState("");
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const presetThemes = themes;
  const toast = useToast();

  const [value, setValue] = useState(0);

  const handleCloseSaveModal = () => {
    setIsSaveModalOpen(false);
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
  };

  // Ref use to manage live updates to currentTheme for save to CMS
  const currentThemeRef = useRef(currentTheme);

  //  Update the ref whenever currentTheme changes
  // TODO: Align theme format This needs to use dataa from custom or defaut
  useEffect(() => {
    // Make a deep copy to avoid reference issues
    currentThemeRef.current = JSON.parse(JSON.stringify(currentTheme));
  }, [currentTheme]);

  // State for slider values
  const [colorWeight, setColorWeight] = useState(5);
  const [vibranceWeight, setVibrancyWeight] = useState(5);
  const [funkynessWeight, setFunkynessWeight] = useState(5);

  const setSingleStyleProperty = (key, value) => {
    const root = document.documentElement;
    const cssVar = `--${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`;

    // Set the CSS variable regardless of the value type
    root.style.setProperty(cssVar, value);
  };

  // Live udates to the current theme.
  // These changes will be lost on global theme change
  // Save as custom thmeme to retain changes
  const updateThemeProp = useCallback(
    (key, value) => {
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

  const handleThemeChange = (e, target) => {
    const selectedThemeKey = e;

    // Check localStorage for saved theme data
    const localThemeData = localStorage.getItem(
      `themeData_${selectedThemeKey}`
    );
    let selectedTheme;
    if (localThemeData) {
      // Use the locally saved theme data
      selectedTheme = {
        name: selectedThemeKey,
        data: JSON.parse(localThemeData),
      };
    } else {
      // Fallback to static theme
      selectedTheme = Object.values(target).find(
        (theme) => theme.data.key === selectedThemeKey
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

      const { key, ...rest } = currentThemeRef.current.data; // Destructure from currentThemeRef.current.data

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
      toast.showError(`Error saving theme: ${error.message}`);
    }
  };

  // Delete a theme from Contentful
  const deleteTheme = async () => {
    try {
      const entryIdToDelete = currentThemeRef.current.sys.id; // Get the entry ID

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
      toast.showError(`Error deleting theme: ${error.message}`);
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
        toast.showError(`Failed to save theme: ${errorData.message}`);
        const errorData = await response.json();
        throw new Error(`Failed to save theme: ${errorData.message}`);
      }
      toast.showSuccess("Theme saved to Contentful successfully");
    } catch (error) {
      console.error("Error saving theme to Contentful:", error.message);
      toast.showError(`Error saving theme to Contentful: ${error.message}`);
    }
  };

  const handleApply = () => {
    saveThemeToContentful();
  };

  const handleWeightChange = (metricType, value) => {
    switch (metricType) {
      case "color":
        setColorWeight(value);
        break;
      case "vibrance":
        setVibrancyWeight(value); // Ensure this updates the state
        break;
      case "funkyness":
        setFunkynessWeight(value); // Ensure this updates the state
        break;
      default:
        console.warn(`Unknown metric type: ${metricType}`);
    }

    const bestTheme = getBestTheme(metricType, value);
    if (bestTheme) {
      updateTheme(bestTheme); // Ensure this is called for vibrancy and funkyness
      currentThemeRef.current = bestTheme;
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

  return (
    <div className="flex flex-col gap-2 p-2">
      {/* <div className="flex fixed top-3 left-3 flex-col p-3 text-sm text-white bg-red-400 z-nav">
        <span>REF: {currentThemeRef.current?.data?.key}</span>
        <span>CUR: {currentTheme.data.key}</span>
        <span>NAM: {themeName}</span>
      </div> */}

      <Modal
        isOpen={isSaveModalOpen}
        onClose={handleCloseSaveModal}
        direction={ModalDirection.BOTTOM}
        width={ModalWidth.PANEL_SM}
        position={ModalPosition.CENTER}
        bodyClass="custom-modal-body"
      >
        <h3 className="text-md">Save theme</h3>

        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <input
            type="text"
            value={themeName}
            onChange={(e) => setThemeName(e.target.value)} // Update state on input change
            placeholder="Enter theme name"
          />

          <div className="flex gap-1">
            <Button
              type={ButtonType.PRIMARY}
              size={ButtonSize.SM}
              onClick={() => setIsSaveModalOpen(false)}
              label="Cancel"
            />
            <Button
              type={ButtonType.PRIMARY}
              size={ButtonSize.SM}
              onClick={handleSave}
              label="Save Theme"
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseDeleteModal}
        direction={ModalDirection.BOTTOM}
        width={ModalWidth.PANEL_SM}
        position={ModalPosition.CENTER}
        bodyClass="custom-modal-body"
      >
        <h3 className="text-md">Delete theme</h3>

        <form onSubmit={handleDelete} className="flex flex-col gap-3">
          <h1>{currentThemeRef.current?.data?.key}</h1>

          <div className="flex gap-1">
            <Button
              type={ButtonType.PRIMARY}
              size={ButtonSize.SM}
              onClick={() => setIsDeleteModalOpen(false)}
              label="Cancel"
            />
            <Button
              type={ButtonType.PRIMARY}
              size={ButtonSize.SM}
              onClick={handleDelete}
              label="Delete Theme"
            />
          </div>
        </form>
      </Modal>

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
          <SelectInput
            value={currentTheme.data.key}
            options={Object.keys(presetThemes).map((key) => ({
              value: key,
              label: key,
            }))}
            onChange={(val) => handleThemeChange(val, presetThemes)}
          />
          {customThemes && customThemes.length > 0 && (
            <SelectInput
              value={currentTheme.data.key}
              options={customThemes.map((theme) => ({
                value: theme.data.key,
                label: theme.data.key,
              }))}
              onChange={(val) => handleThemeChange(val, customThemes)}
            />
          )}
        </div>
      </div>
      {/* Action Buttons */}
      <div className="flex gap-2 mb-0">
        {/* Save theme as */}
        <Button
          type={ButtonType.PRIMARY}
          size={ButtonSize.SM}
          onClick={() => {
            setIsSaveModalOpen(true);
          }}
          label="Save theme as"
        />
        <Button
          type={ButtonType.PRIMARY}
          size={ButtonSize.SM}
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
          label="Save theme"
        />
      </div>

      {/* Tabset for theme categories using BlockTags */}
    
      {/* <BlockTags
        data={categoryTabs}
        selected={activeCategory}
        handleTagClick={setActiveCategory}
      /> */}

      <SelectInput
      value={activeCategory}
      options={categoryTabs.map((key) => ({
          value: key,
          label: key,
        }))}
        onChange={(val) => setActiveCategory(val, presetThemes)}
      />


      {/* Theme Controls for selected category */}
      <form className="flex flex-col gap-2 w-full">
        {activeCategory === "All"
          ? Object.entries(themeControlConfig).map(
              ([sectionName, sectionConfig]) =>
                renderSection(sectionName, sectionConfig, controlCtx)
            )
          : renderSection(activeCategory, themeControlConfig[activeCategory], controlCtx)}
      </form>

    </div>
  );
}
