/**
 * Maps effect configs (from the theme / createEffect()) to postprocessing elements.
 * The effects themselves live in ascii-, dither-, halftone- and stylise-effects.js.
 */
import React from 'react';
import { Noise, Pixelation, DotScreen } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import {
  ASCIIEffect,
  getASCIITextureCached,
  ASCIIBlocksEffect,
  ASCIIBrailleEffect,
  ASCIIStandardEffectWrapped,
  ASCIIDenseEffectWrapped,
  ASCIIMinimalEffectWrapped,
  ASCIITechnicalEffectWrapped,
  ASCIIMatrixEffect,
  ASCIIHatchingEffect,
} from './ascii-effects';
import {
  LEGOEffect,
  NoiseEffect,
} from './stylise-effects';
import {
  RectHalftoneEffect,
  HalftoneDotsNewEffect,
  HalftoneCirclesEffect,
  HalftoneSquaresEffect,
  HalftoneLinesEffect,
  HalftoneCrosshatchEffect,
  HalftoneNewspaperEffect,
  HalftoneDotsEffect,
} from './halftone-effects';
import {
  FloydSteinbergEffect,
  AtkinsonEffect,
  JarvisJudiceNinkeEffect,
  StuckiEffect,
  BurkesEffect,
  SierraEffect,
  Sierra2Effect,
  SierraLiteEffect,
} from './dither-effects';

/**
 * Creates a single effect React element based on effect configuration.
 * This is a pure function (no hooks) so it can be called directly inside
 * EffectComposer's children, ensuring effects are direct children of the composer.
 *
 * @param {Object} effect - Effect configuration object with type and parameters
 * @param {number} index - Array index for React key generation
 * @returns {React.ReactElement|null} The effect element or null
 */
const createEffectElement = (effect, index) => {
  if (!effect || !effect.type) return null;

  try {
  switch (effect.type) {
    case 'halftone-dots':
    case 'halftone_dots':
      return (
        <HalftoneDotsEffect
          key={`${effect.type}-${index}`}
          pixelSize={effect.pixelSize || 6.0}
          intensity={effect.intensity || 1.0}
        />
      );

    case 'halftone-ascii':
    case 'halftone_ascii':
    {
      const asciiTexture = getASCIITextureCached('ノハメラマ木', effect.pixelSize || 12.0);
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new ASCIIEffect({
            pixelSize: effect.pixelSize || 12.0,
            asciiTexture,
            charCount: [8, 1],
            showBackground: false
          })
        }
      );
    }

    case 'halftone-led':
    case 'halftone_led':
      return (
        <DotScreen
          key={`${effect.type}-${index}`}
          blendFunction={BlendFunction.NORMAL}
          angle={0}
          scale={effect.pixelSize || 8.0}
        />
      );

    case 'halftone-lego':
    case 'halftone_lego':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new LEGOEffect({ pixelSize: effect.pixelSize || 16.0 })
        }
      );

    case 'halftone-rect':
    case 'halftone_rect':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new RectHalftoneEffect({ pixelSize: effect.pixelSize || 10.0 })
        }
      );

    case 'pixelation':
      return (
        <Pixelation
          key={`${effect.type}-${index}`}
          granularity={effect.pixelSize || 8.0}
        />
      );

    case 'noise':
      return (
        <NoiseEffect
          key={`${effect.type}-${index}`}
          intensity={effect.intensity || 0.1}
        />
      );

    case 'dither-blue-noise':
    case 'dither_blue_noise':
      return (
        <Noise
          key={`${effect.type}-${index}`}
          blendFunction={BlendFunction.COLOR_BURN}
          premultiply={false}
        />
      );

    case 'dither-ordered':
    case 'dither_ordered':
      return (
        <Noise
          key={`${effect.type}-${index}`}
          blendFunction={BlendFunction.COLOR_BURN}
          premultiply={false}
        />
      );

    case 'dither-color-quant':
    case 'dither_color_quant':
      return (
        <DotScreen
          key={`${effect.type}-${index}`}
          blendFunction={BlendFunction.NORMAL}
          angle={0}
          scale={effect.pixelSize || 8.0}
        />
      );

    // ============ ASCII VARIANTS ============
    case 'ascii-standard':
    case 'ascii_standard':
    {
      const stdChars = effect.asciiChars || ' .:-=+*#%@';
      const asciiStdTexture = getASCIITextureCached(stdChars, effect.pixelSize || 12.0);
      return (
        <ASCIIStandardEffectWrapped
          key={`${effect.type}-${index}`}
          pixelSize={effect.pixelSize || 12.0}
          showBackground={effect.showBackground || false}
          asciiTexture={asciiStdTexture}
          charCount={[stdChars.length, 1]}
        />
      );
    }

    case 'ascii-dense':
    case 'ascii_dense':
    {
      const denseChars = effect.asciiChars || " .'`^\\\",:;Il!i><~+_-?][}{1)(|\\\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
      const asciiDenseTexture = getASCIITextureCached(denseChars, effect.pixelSize || 12.0);
      return (
        <ASCIIDenseEffectWrapped
          key={`${effect.type}-${index}`}
          pixelSize={effect.pixelSize || 12.0}
          showBackground={effect.showBackground || false}
          asciiTexture={asciiDenseTexture}
          charCount={[denseChars.length, 1]}
        />
      );
    }

    case 'ascii-minimal':
    case 'ascii_minimal':
    {
      const minimalChars = effect.asciiChars || ' .o0@';
      const asciiMinimalTexture = getASCIITextureCached(minimalChars, effect.pixelSize || 12.0);
      return (
        <ASCIIMinimalEffectWrapped
          key={`${effect.type}-${index}`}
          pixelSize={effect.pixelSize || 12.0}
          showBackground={effect.showBackground || false}
          asciiTexture={asciiMinimalTexture}
          charCount={[minimalChars.length, 1]}
        />
      );
    }

    case 'ascii-blocks':
    case 'ascii_blocks':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new ASCIIBlocksEffect({
            pixelSize: effect.pixelSize || 12.0,
            showBackground: effect.showBackground || false,
            contrast: effect.contrast || 100
          })
        }
      );

    case 'ascii-braille':
    case 'ascii_braille':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new ASCIIBrailleEffect({
            pixelSize: effect.pixelSize || 12.0,
            showBackground: effect.showBackground || false,
            contrast: effect.contrast || 100
          })
        }
      );

    case 'ascii-technical':
    case 'ascii_technical':
    {
      const technicalChars = effect.asciiChars || '0123456789ABCDEF';
      const asciiTechnicalTexture = getASCIITextureCached(technicalChars, effect.pixelSize || 12.0);
      return (
        <ASCIITechnicalEffectWrapped
          key={`${effect.type}-${index}`}
          pixelSize={effect.pixelSize || 12.0}
          showBackground={effect.showBackground || false}
          asciiTexture={asciiTechnicalTexture}
          charCount={[technicalChars.length, 1]}
        />
      );
    }

    case 'ascii-matrix':
    case 'ascii_matrix':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new ASCIIMatrixEffect({
            pixelSize: effect.pixelSize || 12.0
          })
        }
      );

    case 'ascii-hatching':
    case 'ascii_hatching':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new ASCIIHatchingEffect({
            pixelSize: effect.pixelSize || 12.0
          })
        }
      );

    // ============ DITHERING ALGORITHMS ============
    case 'dither-floyd-steinberg':
    case 'dither_floyd_steinberg':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new FloydSteinbergEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-atkinson':
    case 'dither_atkinson':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new AtkinsonEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-jarvis-judice-ninke':
    case 'dither_jarvis_judice_ninke':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new JarvisJudiceNinkeEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-stucki':
    case 'dither_stucki':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new StuckiEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-burkes':
    case 'dither_burkes':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new BurkesEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-sierra':
    case 'dither_sierra':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new SierraEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-sierra2':
    case 'dither_sierra2':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new Sierra2Effect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    case 'dither-sierra-lite':
    case 'dither_sierra_lite':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new SierraLiteEffect({
            colorLevels: effect.colorLevels || 4,
            pixelSize: effect.pixelSize || 1.0
          })
        }
      );

    // ============ HALFTONE VARIANTS ============
    case 'halftone-dots-new':
    case 'halftone_dots_new':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new HalftoneDotsNewEffect({
            pixelSize: effect.pixelSize || 8.0
          })
        }
      );

    case 'halftone-circles':
    case 'halftone_circles':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new HalftoneCirclesEffect({
            pixelSize: effect.pixelSize || 8.0,
            angle: effect.angle ?? 45,
            contrast: effect.contrast ?? 100,
            spread: effect.spread ?? 50,
            paperColor: effect.paperColor,
            inkColor: effect.inkColor,
            inverted: effect.inverted ?? false
          })
        }
      );

    case 'halftone-squares':
    case 'halftone_squares':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new HalftoneSquaresEffect({
            pixelSize: effect.pixelSize || 8.0
          })
        }
      );

    case 'halftone-lines':
    case 'halftone_lines':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new HalftoneLinesEffect({
            pixelSize: effect.pixelSize || 8.0
          })
        }
      );

    case 'halftone-crosshatch':
    case 'halftone_crosshatch':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new HalftoneCrosshatchEffect({
            pixelSize: effect.pixelSize || 8.0
          })
        }
      );

    case 'halftone-newspaper':
    case 'halftone_newspaper':
      return React.createElement(
        'primitive',
        {
          key: `${effect.type}-${index}`,
          object: new HalftoneNewspaperEffect({
            pixelSize: effect.pixelSize || 8.0
          })
        }
      );

    default:
      console.warn(`Unknown effect type: ${effect.type}`);
      return null;
  }
  } catch (err) {
    console.error(`[PostProcessing] FAILED to create effect "${effect.type}":`, err);
    return null;
  }
};

/**
 * Renders an array of effect configuration objects into React elements.
 * Returns an array of elements suitable for use as direct children of EffectComposer.
 *
 * IMPORTANT: Call this as a function inside EffectComposer's JSX, NOT as a component.
 * Effects must be direct children of EffectComposer for proper discovery.
 *
 * @example
 * <EffectComposer>
 *   {renderEffectElements(effects)}
 * </EffectComposer>
 *
 * @param {Array} effects - Array of effect config objects from createEffect()
 * @returns {Array<React.ReactElement>} Array of effect elements (nulls filtered out)
 */
export const renderEffectElements = (effects = []) => {
  return effects
    .map((effect, index) => createEffectElement(effect, index))
    .filter(Boolean);
};

/**
 * Effect Router Component - legacy wrapper, prefer renderEffectElements() for new code.
 * Kept for backward compatibility but delegates to renderEffectElements.
 */
export const EffectRouter = ({ effects = [] }) => {
  return <>{renderEffectElements(effects)}</>;
};
