/** Dithering effects: error diffusion (Floyd-Steinberg, Atkinson, Sierra...), ordered (Bayer), colour quantisation and blue noise. */
import { Noise } from '@react-three/postprocessing';
import { BlendFunction, Effect } from 'postprocessing';
import * as THREE from 'three';
import floydSteinbergShader from '../shaders/dither/floyd-steinberg.glsl';
import atkinsonShader from '../shaders/dither/atkinson.glsl';
import jarvisJudiceNinkeShader from '../shaders/dither/jarvis-judice-ninke.glsl';
import stuckiShader from '../shaders/dither/stucki.glsl';
import burkesShader from '../shaders/dither/burkes.glsl';
import sierraShader from '../shaders/dither/sierra.glsl';
import sierra2Shader from '../shaders/dither/sierra-2.glsl';
import sierraLiteShader from '../shaders/dither/sierra-lite.glsl';

/** Options shared by the error-diffusion dithering effects. */
export interface DitherEffectOptions {
  colorLevels?: number;
  pixelSize?: number;
}

// Custom Color Quantization Dither Effect
export class ColorQuantDitherEffect extends Effect {
  levels: number;

  constructor(options: { levels?: number } = {}) {
    const { levels = 4 } = options;
    
    super('ColorQuantDitherEffect', `
      uniform float levels;
      
      float dither4x4(vec2 position, float brightness) {
        int x = int(mod(position.x, 4.0));
        int y = int(mod(position.y, 4.0));
        int index = x + y * 4;
        float limit = 0.0;
        
        // Bayer 4x4 dithering matrix
        if (index == 0) limit = 0.0625;
        else if (index == 1) limit = 0.5625; 
        else if (index == 2) limit = 0.1875;
        else if (index == 3) limit = 0.6875;
        else if (index == 4) limit = 0.8125;
        else if (index == 5) limit = 0.3125;
        else if (index == 6) limit = 0.9375;
        else if (index == 7) limit = 0.4375;
        else if (index == 8) limit = 0.25;
        else if (index == 9) limit = 0.75;
        else if (index == 10) limit = 0.125;
        else if (index == 11) limit = 0.625;
        else if (index == 12) limit = 1.0;
        else if (index == 13) limit = 0.5;
        else if (index == 14) limit = 0.875;
        else if (index == 15) limit = 0.375;
        
        // Quantize to levels and apply dithering
        float quantized = floor(brightness * levels) / levels;
        float error = brightness - quantized;
        
        return quantized + (error > limit ? 1.0/levels : 0.0);
      }
      
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec4 color = texture2D(inputBuffer, uv);
        vec2 position = uv * resolution.xy;
        
        float r = dither4x4(position, color.r);
        float g = dither4x4(position, color.g);  
        float b = dither4x4(position, color.b);
        
        outputColor = vec4(r, g, b, color.a);
      }
    `, {
      uniforms: new Map<string, THREE.Uniform>([
        ['levels', new THREE.Uniform(levels)]
      ])
    });
    
    this.levels = levels;
  }
  
  update() {
    this.uniforms.get('levels')!.value = this.levels;
  }
}

// Floyd-Steinberg Dithering Effect
export class FloydSteinbergEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('FloydSteinbergEffect', floydSteinbergShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Atkinson Dithering Effect
export class AtkinsonEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('AtkinsonEffect', atkinsonShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Jarvis-Judice-Ninke Dithering Effect
export class JarvisJudiceNinkeEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('JarvisJudiceNinkeEffect', jarvisJudiceNinkeShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Stucki Dithering Effect
export class StuckiEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('StuckiEffect', stuckiShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Burkes Dithering Effect
export class BurkesEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('BurkesEffect', burkesShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Sierra Dithering Effect
export class SierraEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('SierraEffect', sierraShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Sierra 2 Dithering Effect
export class Sierra2Effect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('Sierra2Effect', sierra2Shader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

// Sierra Lite Dithering Effect
export class SierraLiteEffect extends Effect {
  constructor(options: DitherEffectOptions = {}) {
    const { colorLevels = 4, pixelSize = 1.0 } = options;
    
    super('SierraLiteEffect', sierraLiteShader, {
      uniforms: new Map<string, THREE.Uniform>([
        ['colorLevels', new THREE.Uniform(colorLevels)],
        ['pixelSize', new THREE.Uniform(pixelSize)]
      ])
    });
  }
}

/**
 * Blue Noise Dither Effect
 */
export const BlueNoiseDitherEffect = () => {
  return (
    <Noise
      blendFunction={BlendFunction.COLOR_BURN}
      premultiply={false}
    />
  );
};

// Custom Ordered Dither Effect with proper Bayer matrix
interface OrderedDitherOptions {
  intensity?: number;
  ditherSize?: number;
}

export class OrderedDitherEffectShader extends Effect {
  intensity: number;
  ditherSize: number;

  constructor(options: OrderedDitherOptions = {}) {
    const { intensity = 1.0, ditherSize = 4 } = options;
    
    super('OrderedDitherEffect', `
      uniform float intensity;
      uniform float ditherSize;
      
      float getDitherThreshold(vec2 position, int size) {
        // Bayer matrix values for different sizes
        if (size == 2) {
          // 2x2 Bayer matrix
          int x = int(mod(position.x, 2.0));
          int y = int(mod(position.y, 2.0));
          int index = x + y * 2;
          if (index == 0) return 0.0;
          else if (index == 1) return 0.5;
          else if (index == 2) return 0.75;
          else return 0.25;
        } else {
          // 4x4 Bayer matrix (default)
          int x = int(mod(position.x, 4.0));
          int y = int(mod(position.y, 4.0));
          int index = x + y * 4;
          if (index == 0) return 0.0;
          else if (index == 1) return 0.5;
          else if (index == 2) return 0.125;
          else if (index == 3) return 0.625;
          else if (index == 4) return 0.75;
          else if (index == 5) return 0.25;
          else if (index == 6) return 0.875;
          else if (index == 7) return 0.375;
          else if (index == 8) return 0.1875;
          else if (index == 9) return 0.6875;
          else if (index == 10) return 0.0625;
          else if (index == 11) return 0.5625;
          else if (index == 12) return 0.9375;
          else if (index == 13) return 0.4375;
          else if (index == 14) return 0.8125;
          else return 0.3125;
        }
      }
      
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec4 color = texture2D(inputBuffer, uv);
        vec2 position = uv * resolution.xy;
        
        // Apply ordered dithering to each color channel
        float threshold = getDitherThreshold(position, int(ditherSize));
        
        float r = floor(color.r + threshold - 0.5);
        float g = floor(color.g + threshold - 0.5);
        float b = floor(color.b + threshold - 0.5);
        
        // Mix original and dithered based on intensity
        vec3 dithered = vec3(r, g, b);
        vec3 final = mix(color.rgb, dithered, intensity);
        
        outputColor = vec4(final, color.a);
      }
    `, {
      uniforms: new Map<string, THREE.Uniform>([
        ['intensity', new THREE.Uniform(intensity)],
        ['ditherSize', new THREE.Uniform(ditherSize)]
      ])
    });
    
    this.intensity = intensity;
    this.ditherSize = ditherSize;
  }
  
  update() {
    this.uniforms.get('intensity')!.value = this.intensity;
    this.uniforms.get('ditherSize')!.value = this.ditherSize;
  }
}

/**
 * Ordered Dither Effect
 */
export const OrderedDitherEffect = ({ intensity = 1.0, ditherSize = 4 }: OrderedDitherOptions) => {
  return <primitive object={new OrderedDitherEffectShader({ intensity, ditherSize })} />;
};
