/** ASCII-art post-processing effects (character textures and shader variants). */
import { wrapEffect } from '@react-three/postprocessing';
import { Effect } from 'postprocessing';
import * as THREE from 'three';
import asciiFragmentShader from '../shaders/halftone/ascii.glsl';
import asciiStandardShader from '../shaders/halftone/ascii-standard.glsl';
import asciiDenseShader from '../shaders/halftone/ascii-dense.glsl';
import asciiMinimalShader from '../shaders/halftone/ascii-minimal.glsl';
import asciiBlocksShader from '../shaders/halftone/ascii-blocks.glsl';
import asciiBrailleShader from '../shaders/halftone/ascii-braille.glsl';
import asciiTechnicalShader from '../shaders/halftone/ascii-technical.glsl';
import asciiMatrixShader from '../shaders/halftone/ascii-matrix.glsl';
import asciiHatchingShader from '../shaders/halftone/ascii-hatching.glsl';

/** [columns, rows] of characters in an ASCII texture atlas. */
export type CharCount = [number, number];

/** Options for the ASCII effects that sample a character texture atlas. */
export interface ASCIITextureEffectOptions {
  pixelSize?: number;
  asciiTexture?: THREE.Texture;
  charCount?: CharCount;
  showBackground?: boolean;
}

/** Options for the procedural ASCII effects (no texture atlas). */
export interface ASCIIProceduralEffectOptions {
  pixelSize?: number;
  showBackground?: boolean;
  /** 0-100 */
  contrast?: number;
}

// Custom ASCII Effect using the original shader
export class ASCIIEffect extends Effect {
  pixelSize: number;
  asciiTexture: THREE.Texture | undefined;
  charCount: CharCount;
  showBackground: boolean;

  constructor(options: ASCIITextureEffectOptions = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = [8, 1], showBackground = false } = options;

    super('ASCIIEffect', asciiFragmentShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['asciiTexture', new THREE.Uniform(asciiTexture)],
        ['charCount', new THREE.Uniform(new THREE.Vector2(charCount[0], charCount[1]))],
        ['showBackground', new THREE.Uniform(showBackground)]
      ])
    });

    this.pixelSize = pixelSize;
    this.asciiTexture = asciiTexture;
    this.charCount = charCount;
    this.showBackground = showBackground;
  }

  update() {
    this.uniforms.get('pixelSize')!.value = this.pixelSize;
    this.uniforms.get('asciiTexture')!.value = this.asciiTexture;
    (this.uniforms.get('charCount')!.value as THREE.Vector2).set(this.charCount[0], this.charCount[1]);
    this.uniforms.get('showBackground')!.value = this.showBackground;
  }
}

// ASCII Texture Creation Utility
export const createASCIITexture = (chars = './ノハメラマ木', pixelSize = 12): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  canvas.width = pixelSize * chars.length;
  canvas.height = pixelSize;

  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'white';
  ctx.font = `${pixelSize}px monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  chars.split('').forEach((char, i) => {
    ctx.fillText(char, (i + 0.5) * pixelSize, pixelSize / 2);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;

  return texture;
};

// Module-level ASCII texture cache (shared across all renders)
export const _asciiTextureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Get or create a cached ASCII texture
 * @param {string} chars - Character set for the texture atlas
 * @param {number} pixelSize - Pixel size for rendering
 * @returns {THREE.CanvasTexture} Cached texture instance
 */
export const getASCIITextureCached = (chars: string, pixelSize?: number): THREE.CanvasTexture => {
  const safePixelSize = typeof pixelSize === 'number' && Number.isFinite(pixelSize) ? pixelSize : 12;
  const key = `${chars}__${safePixelSize}`;
  const cached = _asciiTextureCache.get(key);
  if (cached) return cached;
  const tex = createASCIITexture(chars, safePixelSize);
  _asciiTextureCache.set(key, tex);
  return tex;
};

// ============ NEW EFECTO-INSPIRED EFFECT CLASSES ============

/**
 * Shared base for the texture-atlas ASCII variants (standard, dense, minimal, technical).
 * They differ only in name, shader and default character count.
 */
class ASCIITextureEffect extends Effect {
  pixelSize: number;
  asciiTexture: THREE.Texture | undefined;
  charCount: CharCount;
  showBackground: boolean;

  constructor(name: string, fragmentShader: string, defaultCharCount: CharCount, options: ASCIITextureEffectOptions = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = defaultCharCount, showBackground = false } = options;

    super(name, fragmentShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['asciiTexture', new THREE.Uniform(asciiTexture)],
        ['charCount', new THREE.Uniform(new THREE.Vector2(charCount[0], charCount[1]))],
        ['showBackground', new THREE.Uniform(showBackground)]
      ])
    });

    this.pixelSize = pixelSize;
    this.asciiTexture = asciiTexture;
    this.charCount = charCount;
    this.showBackground = showBackground;
  }

  update() {
    const pixelSize = this.uniforms.get('pixelSize');
    if (pixelSize) pixelSize.value = this.pixelSize;
    const asciiTexture = this.uniforms.get('asciiTexture');
    if (asciiTexture) asciiTexture.value = this.asciiTexture;
    const charCount = this.uniforms.get('charCount');
    if (charCount && this.charCount) {
      const v = charCount.value as THREE.Vector2 | undefined;
      if (v?.set) v.set(this.charCount[0], this.charCount[1]);
      else charCount.value = new THREE.Vector2(this.charCount[0], this.charCount[1]);
    }
    const showBackground = this.uniforms.get('showBackground');
    if (showBackground) showBackground.value = this.showBackground;
  }
}

// ASCII Standard Effect
export class ASCIIStandardEffect extends ASCIITextureEffect {
  constructor(options: ASCIITextureEffectOptions = {}) {
    super('ASCIIStandardEffect', asciiStandardShader, [10, 1], options);
  }
}

// ASCII Dense Effect
export class ASCIIDenseEffect extends ASCIITextureEffect {
  constructor(options: ASCIITextureEffectOptions = {}) {
    super('ASCIIDenseEffect', asciiDenseShader, [60, 1], options);
  }
}

// ASCII Minimal Effect
export class ASCIIMinimalEffect extends ASCIITextureEffect {
  constructor(options: ASCIITextureEffectOptions = {}) {
    super('ASCIIMinimalEffect', asciiMinimalShader, [4, 1], options);
  }
}

// ASCII Blocks Effect
export class ASCIIBlocksEffect extends Effect {
  constructor(options: ASCIIProceduralEffectOptions = {}) {
    const { pixelSize = 12.0 } = options;

    super('ASCIIBlocksEffect', asciiBlocksShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// ASCII Braille Effect
export class ASCIIBrailleEffect extends Effect {
  constructor(options: ASCIIProceduralEffectOptions = {}) {
    const {
      pixelSize = 12.0,
      showBackground = false,
      contrast = 100
    } = options;

    super('ASCIIBrailleEffect', asciiBrailleShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['showBackground', new THREE.Uniform(showBackground ? 1.0 : 0.0)],
        ['contrast', new THREE.Uniform(contrast / 100)]
      ])
    });
  }
}

// ASCII Technical Effect
export class ASCIITechnicalEffect extends ASCIITextureEffect {
  constructor(options: ASCIITextureEffectOptions = {}) {
    super('ASCIITechnicalEffect', asciiTechnicalShader, [16, 1], options);
  }
}

// Wrap custom Effects so they register consistently in EffectComposer (matches ascii.jsx pattern)
export const ASCIIStandardEffectWrapped = wrapEffect(ASCIIStandardEffect);
export const ASCIIDenseEffectWrapped = wrapEffect(ASCIIDenseEffect);
export const ASCIIMinimalEffectWrapped = wrapEffect(ASCIIMinimalEffect);
export const ASCIITechnicalEffectWrapped = wrapEffect(ASCIITechnicalEffect);

// ASCII Matrix Effect
export class ASCIIMatrixEffect extends Effect {
  constructor(options: { pixelSize?: number } = {}) {
    const { pixelSize = 12.0 } = options;

    super('ASCIIMatrixEffect', asciiMatrixShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['time', new THREE.Uniform(0)]
      ])
    });
  }

  update(_renderer: THREE.WebGLRenderer, _inputBuffer: THREE.WebGLRenderTarget, deltaTime = 0) {
    this.uniforms.get('time')!.value += deltaTime;
  }
}

// ASCII Hatching Effect
export class ASCIIHatchingEffect extends Effect {
  constructor(options: { pixelSize?: number } = {}) {
    const { pixelSize = 12.0 } = options;

    super('ASCIIHatchingEffect', asciiHatchingShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

/**
 * ASCII Braille Effect Component
 */
export const ASCIIBrailleEffectComponent = ({ pixelSize = 12.0, showBackground = false, contrast = 100 }: ASCIIProceduralEffectOptions) => {
  return <primitive object={new ASCIIBrailleEffect({ pixelSize, showBackground, contrast })} />;
};
