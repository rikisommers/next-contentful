import { describe, it, expect } from "vitest";
import { cssEasing, cssDuration, motionCssVars, easing, duration } from "../../lib/tokens/motion";
import { dtcgColor, tokenCssVars, tokensCss, tokensJson } from "../../lib/tokens";
import { getThemeCssVars } from "../../utils/styleUtils";

const theme = { name: "test", data: { accentPri: "#ff0000", textColor: "#123", navShadowColor: "default", fontFamilyPrimary: "'Inter', sans-serif" } };

describe("motion tokens", () => {
  it("formats easings and durations for CSS", () => {
    expect(cssEasing(easing.outExpo)).toBe("cubic-bezier(0.16, 1, 0.3, 1)");
    expect(cssDuration(duration.base)).toBe("300ms");
    expect(motionCssVars()).toMatchObject({ "--ease-in-out-cubic": "cubic-bezier(0.65, 0, 0.35, 1)", "--duration-slower": "1000ms" });
  });

  it("are part of the site's own theme variables", () => {
    expect(getThemeCssVars(theme)["--ease-out-expo"]).toBe("cubic-bezier(0.16, 1, 0.3, 1)");
  });
});

describe("dtcgColor", () => {
  it("converts hex to sRGB components", () => {
    expect(dtcgColor("#ff0000")).toEqual({ colorSpace: "srgb", components: [1, 0, 0], hex: "#ff0000" });
    expect(dtcgColor("#fff8")).toEqual({ colorSpace: "srgb", components: [1, 1, 1], alpha: 0.533, hex: "#ffffff" });
  });

  it("leaves out values that aren't hex", () => {
    expect(dtcgColor("red")).toBeNull();
    expect(dtcgColor("default")).toBeNull();
  });
});

describe("theme tokens", () => {
  it("keeps the visual variables and motion, not behaviour or placeholders", () => {
    const vars = tokenCssVars(theme);
    expect(vars["--accent-pri"]).toBe("#ff0000");
    expect(vars["--duration-fast"]).toBe("200ms");
    expect(vars["--nav-shadow-color"]).toBeUndefined();
    expect(vars["--audio-enabled"]).toBeUndefined();
    expect(vars["--nav-position"]).toBeUndefined();
  });

  it("writes a stylesheet that turns durations off for reduced motion", () => {
    const css = tokensCss(theme);
    expect(css).toContain("--accent-pri: #ff0000;");
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*--duration-base: 0ms;/);
    expect(css).not.toMatch(/[<>]/);
  });

  it("writes DTCG JSON", () => {
    const json = tokensJson(theme);
    expect(json.color["accent-pri"]).toEqual({ $type: "color", $value: { colorSpace: "srgb", components: [1, 0, 0], hex: "#ff0000" } });
    expect(json.color["text-color"].$value).toMatchObject({ hex: "#112233" });
    expect(json.color["nav-shadow-color"]).toBeUndefined();
    expect(json.fontFamily.primary).toEqual({ $type: "fontFamily", $value: ["Inter", "sans-serif"] });
    expect(json.easing.outExpo).toEqual({ $type: "cubicBezier", $value: [0.16, 1, 0.3, 1] });
    expect(json.duration.base).toEqual({ $type: "duration", $value: { value: 300, unit: "ms" } });
  });
});
