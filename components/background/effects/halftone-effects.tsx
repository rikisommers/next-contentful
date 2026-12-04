/** Halftone effects (dots, circles, squares, lines, crosshatch, newspaper). */
import { DotScreen } from '@react-three/postprocessing';
import { BlendFunction, Effect } from 'postprocessing';
import * as THREE from 'three';
import halftoneDotsNewShader from '../shaders/halftone/halftone-dots.glsl';
import halftoneCirclesShader from '../shaders/halftone/halftone-circles.glsl';
import halftoneSquaresShader from '../shaders/halftone/halftone-squares.glsl';
import halftoneLinesShader from '../shaders/halftone/halftone-lines.glsl';
import halftoneCrosshatchShader from '../shaders/halftone/halftone-crosshatch.glsl';
import halftoneNewspaperShader from '../shaders/halftone/halftone-newspaper.glsl';

interface PixelSizeOptions {
  pixelSize?: number;
}

export interface HalftoneCirclesOptions extends PixelSizeOptions {
  /** Degrees */
  angle?: number;
  /** 0-100 */
  contrast?: number;
  /** 0-100 */
  spread?: number;
  paperColor?: string;
  inkColor?: string;
  inverted?: boolean;
}

// Custom Rectangle Halftone Effect
export class RectHalftoneEffect extends Effect {
  pixelSize: number;

  constructor(options: PixelSizeOptions = {}) {
    const { pixelSize = 10.0 } = options;
    
    super('RectHalftoneEffect', `
      uniform float pixelSize;
      
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 normalizedPixelSize = pixelSize / resolution.xy;
        vec2 pixelatedUv = normalizedPixelSize * floor(uv / normalizedPixelSize);
        vec4 color = texture2D(inputBuffer, pixelatedUv);
        float brightness = dot(color.rgb, vec3(0.299, 0.587, 0.114));
        
        // Rectangle pattern based on brightness
        vec2 center = abs(fract(uv / normalizedPixelSize) - 0.5);
        float rectSize = brightness * 0.45;
        float rect = step(center.x, rectSize) * step(center.y, rectSize);
        
        // Create more pronounced effect
        vec3 finalColor = mix(color.rgb * 0.2, color.rgb, rect);
        outputColor = vec4(finalColor, color.a);
      }
    `, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
    
    this.pixelSize = pixelSize;
  }
  
  update() {
    this.uniforms.get('pixelSize')!.value = this.pixelSize;
  }
}

// Halftone Dots (New) Effect
export class HalftoneDotsNewEffect extends Effect {
  constructor(options: PixelSizeOptions = {}) {
    const { pixelSize = 8.0 } = options;
    
    super('HalftoneDotsNewEffect', halftoneDotsNewShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Halftone Circles Effect
export class HalftoneCirclesEffect extends Effect {
  constructor(options: HalftoneCirclesOptions = {}) {
    const {
      pixelSize = 8.0,
      angle = 45,
      contrast = 100,
      spread = 50,
      paperColor = '#ffffff',
      inkColor = '#000000',
      inverted = false
    } = options;

    super('HalftoneCirclesEffect', halftoneCirclesShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)],
        ['angle', new THREE.Uniform(angle * Math.PI / 180)], // Convert to radians
        ['contrast', new THREE.Uniform(contrast / 100)], // Normalize to 0-1
        ['spread', new THREE.Uniform(spread / 100)], // Normalize to 0-1
        ['paperColor', new THREE.Uniform(new THREE.Color(paperColor))],
        ['inkColor', new THREE.Uniform(new THREE.Color(inkColor))],
        ['inverted', new THREE.Uniform(inverted ? 1.0 : 0.0)]
      ])
    });
  }
}

// Halftone Squares Effect
export class HalftoneSquaresEffect extends Effect {
  constructor(options: PixelSizeOptions = {}) {
    const { pixelSize = 8.0 } = options;
    
    super('HalftoneSquaresEffect', halftoneSquaresShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Halftone Lines Effect
export class HalftoneLinesEffect extends Effect {
  constructor(options: PixelSizeOptions = {}) {
    const { pixelSize = 8.0 } = options;
    
    super('HalftoneLinesEffect', halftoneLinesShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Halftone Crosshatch Effect
export class HalftoneCrosshatchEffect extends Effect {
  constructor(options: PixelSizeOptions = {}) {
    const { pixelSize = 8.0 } = options;
    
    super('HalftoneCrosshatchEffect', halftoneCrosshatchShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Halftone Newspaper Effect
export class HalftoneNewspaperEffect extends Effect {
  constructor(options: PixelSizeOptions = {}) {
    const { pixelSize = 8.0 } = options;
    
    super('HalftoneNewspaperEffect', halftoneNewspaperShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

/**
 * Custom Halftone Effect using DotScreen
 */
export const HalftoneDotsEffect = ({ pixelSize = 6.0 }: PixelSizeOptions & { intensity?: number }) => {
  return (
    <DotScreen
      blendFunction={BlendFunction.NORMAL}
      angle={Math.PI * 0.5}
      scale={pixelSize}
    />
  );
};
