import React, { Suspense, lazy } from 'react';
import { useThemeContext } from '../context/themeContext';
import type { EffectConfig } from './effects/postprocessing-effects';
import type { ShaderType } from './canvases/shader-canvas';

// Lazy load the specific canvas implementations
const ImageCanvas = lazy(() => import('./canvases/image-canvas'));
const ShaderCanvas = lazy(() => import('./canvases/shader-canvas'));
const GradientCanvas = lazy(() => import('./canvases/gradient-canvas'));

/**
 * Unified Canvas Component - Entry point for all background canvas effects
 * 
 * Supports two main types:
 * - "image": Renders images with post-processing effects
 * - "shader": Generates procedural effects (water, etc.) with post-processing
 * - "gradient": A flat theme-coloured plane with post-processing
 * 
 * @param {string} type - Canvas type: "image" or "shader"
 * @param {string} src - Image source (required for image type)
 * @param {string} shaderType - Shader variant (required for shader type): "water"
 * @param {Array} effects - Array of effect objects to apply
 * @param {string} className - Additional CSS classes
 * @param {Object} style - Inline styles
 * @param {Function} onLoad - Callback when canvas is loaded
 * @param {Function} onError - Callback for error handling
 */
export interface UnifiedCanvasProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onLoad' | 'onError'> {
  type?: CanvasType | string;
  src?: string;
  shaderType?: ShaderType | string;
  effects?: ReadonlyArray<EffectConfig | null | undefined>;
  onLoad?: () => void;
  onError?: (error: unknown) => void;
}

const UnifiedCanvas = ({
  type = 'shader',
  src,
  shaderType = 'water',
  effects = [],
  className = '',
  style = {},
  onLoad,
  onError,
  ...props
}: UnifiedCanvasProps) => {
  const { currentTheme } = useThemeContext();

  // Validation
  React.useEffect(() => {
    if (type === 'image' && !src) {
      console.error('UnifiedCanvas: src is required when type="image"');
      onError?.('Missing src for image canvas');
    }
    if (type === 'shader' && !shaderType) {
      console.error('UnifiedCanvas: shaderType is required when type="shader"');
      onError?.('Missing shaderType for shader canvas');
    }
  }, [type, src, shaderType, onError]);

  // Common props passed to every canvas type. The shader and gradient canvases spread extra
  // props onto their wrapper div, so theme/onLoad/onError only go to the image canvas.
  const commonProps = {
    effects,
    className,
    style,
    ...props
  };

  // Fallback component while loading
  const loadingFallback = (
    <div 
      className={`absolute inset-0 w-full h-full ${className}`}
      style={{
        backgroundColor: (currentTheme?.data?.backgroundColor as string | undefined) || '#000000',
        ...style
      }}
    />
  );

  // Error boundary fallback
  const renderError = (message: string) => (
    <div 
      className={`absolute inset-0 w-full h-full flex items-center justify-center ${className}`}
      style={{
        backgroundColor: (currentTheme?.data?.backgroundColor as string | undefined) || '#000000',
        color: (currentTheme?.data?.textColor as string | undefined) || '#ffffff',
        fontSize: '12px',
        ...style
      }}
    >
      Canvas Error: {message}
    </div>
  );

  // Canvas type routing
  const renderCanvas = () => {
    switch (type) {
      case 'image':
        if (!src) return renderError('No image source provided');
        return (
          <ImageCanvas
            src={src}
            theme={currentTheme}
            onLoad={onLoad}
            onError={onError}
            {...commonProps}
          />
        );

      case 'shader':
        return (
          <ShaderCanvas
            shaderType={shaderType}
            {...commonProps}
          />
        );

      case 'gradient':
        return (
          <GradientCanvas
            {...commonProps}
          />
        );

      default:
        return renderError(`Unknown canvas type: ${type}`);
    }
  };

  return (
    <Suspense fallback={loadingFallback}>
      {renderCanvas()}
    </Suspense>
  );
};

// Effect type definitions for TypeScript/documentation
export const EffectTypes = {
  // Halftone effects (from existing shaders)
  HALFTONE_DOTS: 'halftone-dots',
  HALFTONE_ASCII: 'halftone-ascii',
  HALFTONE_LED: 'halftone-led',
  HALFTONE_LEGO: 'halftone-lego',
  HALFTONE_RECT: 'halftone-rect',
  HALFTONE_LUMA: 'halftone-luma',
  
  // Processing effects
  NOISE: 'noise',
  PIXELATION: 'pixelation',
  DITHER_BLUE_NOISE: 'dither-blue-noise',
  DITHER_ORDERED: 'dither-ordered',
  DITHER_COLOR_QUANT: 'dither-color-quant',
  
  // Color effects
  HUE_SHIFT: 'hue-shift',
  SATURATION: 'saturation',
  CONTRAST: 'contrast',
  BRIGHTNESS: 'brightness'
};

// Shader type definitions
export const ShaderTypes = {
  WATER: 'water',
  SPHERE: 'sphere',
  PERLIN_BLOB: 'perlinBlob',
  EXPERIENCE: 'experience'
};

// Canvas type definitions
export const CanvasTypes = {
  IMAGE: 'image',
  SHADER: 'shader',
  GRADIENT: 'gradient'
} as const;

export type CanvasType = (typeof CanvasTypes)[keyof typeof CanvasTypes];

export default UnifiedCanvas;