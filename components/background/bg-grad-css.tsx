import type { CSSProperties } from "react";
import { useThemeContext } from "../context/themeContext";
import { cssGradient } from "../../utils/css-gradient";

/** Static CSS gradient background, built from the theme's hero gradient settings. */
export default function BackgroundCssGrad() {
    const { currentTheme } = useThemeContext();
    const data = currentTheme.data;
    // Get contrast and brightness values, defaulting to 100% if not set
    const contrast = (data.imageTextureContrast as string | undefined) || "100%";
    const brightness = (data.imageTextureBrightness as string | undefined) || "100%";
    const texture = (data.imageTexture as string | undefined) || "none";
    const backgroundGradient = cssGradient(data);

    // Complete inline style object
    const gradientStyle = {
        background: backgroundGradient,
        '--image-texture-contrast': contrast,
        '--image-texture-brightness': brightness,
        '--mix-blend-mode': data.mixBlendMode as string | undefined,
        filter: texture === 'noise' ? `contrast(${contrast}) brightness(${brightness})` : 'none'
    } as CSSProperties;

    // Simple class without gradient logic
    const baseClassName = texture === 'noise'
        ? 'absolute top-0 left-0 w-full h-full grainy-gradient'
        : 'absolute top-0 left-0 w-full h-full';

    return <div className={baseClassName} style={gradientStyle} />;
}
