/** ASCII-art post-processing effects (character textures and shader variants). */
import React from 'react';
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

// Custom ASCII Effect using the original shader
export class ASCIIEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = [8, 1], showBackground = false } = options;
    
    super('ASCIIEffect', asciiFragmentShader, {
      uniforms: new Map([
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
    this.uniforms.get('pixelSize').value = this.pixelSize;
    this.uniforms.get('asciiTexture').value = this.asciiTexture;
    this.uniforms.get('charCount').value.set(this.charCount[0], this.charCount[1]);
    this.uniforms.get('showBackground').value = this.showBackground;
  }
}

// ASCII Texture Creation Utility
export const createASCIITexture = (chars = './ノハメラマ木', pixelSize = 12) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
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
export const _asciiTextureCache = new Map();

/**
 * Get or create a cached ASCII texture
 * @param {string} chars - Character set for the texture atlas
 * @param {number} pixelSize - Pixel size for rendering
 * @returns {THREE.CanvasTexture} Cached texture instance
 */
export const getASCIITextureCached = (chars, pixelSize) => {
  const safePixelSize = typeof pixelSize === 'number' && Number.isFinite(pixelSize) ? pixelSize : 12;
  const key = `${chars}__${safePixelSize}`;
  if (_asciiTextureCache.has(key)) return _asciiTextureCache.get(key);
  const tex = createASCIITexture(chars, safePixelSize);
  _asciiTextureCache.set(key, tex);
  return tex;
};

// ============ NEW EFECTO-INSPIRED EFFECT CLASSES ============

// ASCII Standard Effect
export class ASCIIStandardEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = [10, 1], showBackground = false } = options;
    
    super('ASCIIStandardEffect', asciiStandardShader, {
      uniforms: new Map([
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
    if (this.uniforms?.get('pixelSize')) this.uniforms.get('pixelSize').value = this.pixelSize;
    if (this.uniforms?.get('asciiTexture')) this.uniforms.get('asciiTexture').value = this.asciiTexture;
    if (this.uniforms?.get('charCount') && this.charCount) {
      const v = this.uniforms.get('charCount').value;
      if (v?.set) v.set(this.charCount[0], this.charCount[1]);
      else this.uniforms.get('charCount').value = new THREE.Vector2(this.charCount[0], this.charCount[1]);
    }
    if (this.uniforms?.get('showBackground')) this.uniforms.get('showBackground').value = this.showBackground;
  }
}

// ASCII Dense Effect
export class ASCIIDenseEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = [60, 1], showBackground = false } = options;
    
    super('ASCIIDenseEffect', asciiDenseShader, {
      uniforms: new Map([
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
    if (this.uniforms?.get('pixelSize')) this.uniforms.get('pixelSize').value = this.pixelSize;
    if (this.uniforms?.get('asciiTexture')) this.uniforms.get('asciiTexture').value = this.asciiTexture;
    if (this.uniforms?.get('charCount') && this.charCount) {
      const v = this.uniforms.get('charCount').value;
      if (v?.set) v.set(this.charCount[0], this.charCount[1]);
      else this.uniforms.get('charCount').value = new THREE.Vector2(this.charCount[0], this.charCount[1]);
    }
    if (this.uniforms?.get('showBackground')) this.uniforms.get('showBackground').value = this.showBackground;
  }
}

// ASCII Minimal Effect
export class ASCIIMinimalEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = [4, 1], showBackground = false } = options;
    
    super('ASCIIMinimalEffect', asciiMinimalShader, {
      uniforms: new Map([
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
    if (this.uniforms?.get('pixelSize')) this.uniforms.get('pixelSize').value = this.pixelSize;
    if (this.uniforms?.get('asciiTexture')) this.uniforms.get('asciiTexture').value = this.asciiTexture;
    if (this.uniforms?.get('charCount') && this.charCount) {
      const v = this.uniforms.get('charCount').value;
      if (v?.set) v.set(this.charCount[0], this.charCount[1]);
      else this.uniforms.get('charCount').value = new THREE.Vector2(this.charCount[0], this.charCount[1]);
    }
    if (this.uniforms?.get('showBackground')) this.uniforms.get('showBackground').value = this.showBackground;
  }
}

// ASCII Blocks Effect
export class ASCIIBlocksEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0 } = options;
    
    super('ASCIIBlocksEffect', asciiBlocksShader, {
      uniforms: new Map([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// ASCII Braille Effect
export class ASCIIBrailleEffect extends Effect {
  constructor(options = {}) {
    const {
      pixelSize = 12.0,
      showBackground = false,
      contrast = 100
    } = options;

    super('ASCIIBrailleEffect', asciiBrailleShader, {
      uniforms: new Map([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['showBackground', new THREE.Uniform(showBackground ? 1.0 : 0.0)],
        ['contrast', new THREE.Uniform(contrast / 100)]
      ])
    });
  }
}

// ASCII Technical Effect
export class ASCIITechnicalEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0, asciiTexture, charCount = [16, 1], showBackground = false } = options;
    
    super('ASCIITechnicalEffect', asciiTechnicalShader, {
      uniforms: new Map([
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
    if (this.uniforms?.get('pixelSize')) this.uniforms.get('pixelSize').value = this.pixelSize;
    if (this.uniforms?.get('asciiTexture')) this.uniforms.get('asciiTexture').value = this.asciiTexture;
    if (this.uniforms?.get('charCount') && this.charCount) {
      const v = this.uniforms.get('charCount').value;
      if (v?.set) v.set(this.charCount[0], this.charCount[1]);
      else this.uniforms.get('charCount').value = new THREE.Vector2(this.charCount[0], this.charCount[1]);
    }
    if (this.uniforms?.get('showBackground')) this.uniforms.get('showBackground').value = this.showBackground;
  }
}

// Wrap custom Effects so they register consistently in EffectComposer (matches ascii.jsx pattern)
export const ASCIIStandardEffectWrapped = wrapEffect(ASCIIStandardEffect);
export const ASCIIDenseEffectWrapped = wrapEffect(ASCIIDenseEffect);
export const ASCIIMinimalEffectWrapped = wrapEffect(ASCIIMinimalEffect);
export const ASCIITechnicalEffectWrapped = wrapEffect(ASCIITechnicalEffect);

// ASCII Matrix Effect
export class ASCIIMatrixEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0 } = options;
    
    super('ASCIIMatrixEffect', asciiMatrixShader, {
      uniforms: new Map([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['time', new THREE.Uniform(0)]
      ])
    });
  }
  
  update(renderer, inputBuffer, deltaTime) {
    this.uniforms.get('time').value += deltaTime;
  }
}

// ASCII Hatching Effect
export class ASCIIHatchingEffect extends Effect {
  constructor(options = {}) {
    const { pixelSize = 12.0 } = options;
    
    super('ASCIIHatchingEffect', asciiHatchingShader, {
      uniforms: new Map([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

/**
 * ASCII Braille Effect Component
 */
export const ASCIIBrailleEffectComponent = ({ pixelSize = 12.0, showBackground = false, contrast = 100 }) => {
  return React.createElement(
    'primitive',
    {
      object: new ASCIIBrailleEffect({ pixelSize, showBackground, contrast })
    }
  );
};
