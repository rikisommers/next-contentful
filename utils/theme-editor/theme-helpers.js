import { themes, themeContent } from "../theme";

export const getBestTheme = (weightType, sliderValue) => {
  let bestTheme = null;
  let closestScoreDiff = Infinity; // Start with a large difference

  for (const [themeName, metrics] of Object.entries(themes)) {
    // Get the weight based on the specified type
    const themeWeight = metrics.weights[weightType];

    // Calculate the difference between the theme weight and the slider value
    const scoreDiff = Math.abs(themeWeight - sliderValue);

    // Check if this theme is closer to the slider value than the previous best
    if (scoreDiff < closestScoreDiff) {
      closestScoreDiff = scoreDiff;
      bestTheme = themeName;
    }
  }

  return bestTheme ? themes[bestTheme] : null; // Return the theme object instead of just the name
};

// Utility function to merge theme data with all defaults
export const mergeWithDefaults = (themeData) => {
  return {
    ...themeContent, // All defaults first
    ...themeData, // Theme data overrides defaults
  };
};
