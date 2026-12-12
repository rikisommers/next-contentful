/** Which theme-editor fields to show for the current theme (e.g. gradient angle only for linear/conic gradients). */

/** Hero backgrounds drawn by the shader canvas, whose camera has orbit controls. */
export const ORBIT_CANVASES = ['canvasPlaneShader', 'canvasSphereShader', 'canvasPerlinBlob', 'canvasExp'];

// Helper function to check if a field should be displayed based on conditions
export const shouldDisplayField = (key: string, data: Record<string, unknown> = {}): boolean => {
  const bgType = data.heroBackground;
  const gradientType = data.heroCssGradient;
  const effectType = data.effectType;

  // Hide bg colspan and rowspan controls when they're shown as part of bg position control
  if (key.includes('heroBgColSpan') || key.includes('heroBgRowSpan')) {
    return false; // These are now shown inline with bg position controls
  }
  
  // Hide text/subtext rowspan controls when they're shown as part of position controls
  if (key.includes('heroTextRowSpan') || key.includes('heroSubTextRowSpan')) {
    return false; // These are now shown inline with position controls
  }

  // Conditional display logic
  switch (key) {
    case 'textHighlightGradientStart':
    case 'textHighlightGradientEnd':
    case 'textHighlightGradientAngle':
      return data.textHighlight === 'gradient';

    case 'heroCssGradientAngle':
      // Only show if gradient type is linear or conic
      return bgType === 'cssgradient' && (gradientType === 'linear' || gradientType === 'conic');

    case 'heroShaderEffect':
      // Legacy control (hidden in config, but keep for fallback)
      return bgType === 'canvasImage' || bgType === 'canvasPlaneShader' || bgType === 'canvasPerlinBlob' || bgType === 'canvasSphereShader' || bgType === 'canvasExp' || bgType === 'canvasGradient';

    case 'effectVariant':
      // Only show variants when a category is selected
      return Boolean(effectType) && effectType !== 'none';

    // Custom (legacy) controls
    case 'halftoneSize':
    case 'asciiSize':
    case 'ditherLevels':
    case 'ditherSize':
    case 'pixelationSize':
    case 'noiseIntensity':
      return effectType === 'custom';

    // ASCII controls
    case 'asciiPixelSize':
    case 'asciiShowBackground':
    case 'asciiContrast':
      return effectType === 'ascii';

    // Dithering controls
    case 'ditherCellSize':
    case 'ditherColorLevels':
    case 'ditherContrast':
    case 'ditherInverted':
      return effectType === 'dithering';

    // Halftone controls
    case 'halftoneDotSize':
    case 'halftoneAngle':
    case 'halftoneContrast':
    case 'halftoneSpread':
    case 'halftoneShape':
    case 'halftoneColorMode':
    case 'halftoneInverted':
      return effectType === 'halftone';

    case 'heroCssGradient':
    case 'heroCssGradientSpread':
    case 'heroCssGradientStops':
      // Only show if background type is cssgradient
      return bgType === 'cssgradient';

    case 'heroCssGradientRadialPosition':
      // Only show if background type is cssgradient and gradient type is radial
      return bgType === 'cssgradient' && gradientType === 'radial';

    // Canvas Camera controls - only show if background type is any canvas type
    // The camera and orbit controls belong to the 3D shader canvases (the gradient and image canvases
    // use a fixed camera).
    case 'canvasCameraPositionX':
    case 'canvasCameraPositionY':
    case 'canvasCameraPositionZ':
    case 'canvasCameraFov':
    case 'canvasOrbitControlsEnabled':
      return ORBIT_CANVASES.includes(String(bgType));

    // Locks for single gestures, while orbit controls are on.
    case 'canvasOrbitLockRotate':
    case 'canvasOrbitLockZoom':
    case 'canvasOrbitLockPan':
      return ORBIT_CANVASES.includes(String(bgType)) && data.canvasOrbitControlsEnabled !== false;

    // Canvas Plane Geometry controls - only show if background type is plane shader
    case 'canvasPlaneWidth':
    case 'canvasPlaneHeight':
    case 'canvasPlaneWidthSegments':
    case 'canvasPlaneHeightSegments':
      return bgType === 'canvasPlaneShader';

    // Canvas Sphere Geometry controls - only show if background type is sphere shader
    case 'canvasSphereRadius':
    case 'canvasSphereWidthSegments':
    case 'canvasSphereHeightSegments':
      return bgType === 'canvasSphereShader';

    // Canvas Experience Geometry controls - only show if background type is experience shader
    case 'canvasExpSphereRadius':
    case 'canvasExpSphereWidthSegments':
    case 'canvasExpSphereHeightSegments':
      return bgType === 'canvasExp';

    // Canvas Perlin Blob Geometry controls - only show if background type is perlin blob
    case 'canvasPerlinBlobRadius':
    case 'canvasPerlinBlobWidthSegments':
    case 'canvasPerlinBlobHeightSegments':
      return bgType === 'canvasPerlinBlob';

    // Audio controls - only show if audio is enabled
    case 'audioVolume':
    case 'audioInit':
    case 'audioInternalLinkHover':
    case 'audioPrimaryButton':
    case 'audioSecondaryButton':
    case 'audioInternalLink':
    case 'audioExternalLink':
    case 'audioPageTransitionStart':
    case 'audioPageTransitionEnd':
    case 'audioModalOpen':
    case 'audioModalClose':
      // Only show if audioEnabled is true
      return data.audioEnabled === true;

    default:
      // Show all other fields by default
      return true;
  }
};
