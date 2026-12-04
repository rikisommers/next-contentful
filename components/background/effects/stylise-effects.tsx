/** LEGO brick, pixelation and film-noise effects. */
import { Noise, Pixelation } from '@react-three/postprocessing';
import { BlendFunction, Effect } from 'postprocessing';
import * as THREE from 'three';

// Custom LEGO Effect  
export class LEGOEffect extends Effect {
  pixelSize: number;

  constructor(options: { pixelSize?: number } = {}) {
    const { pixelSize = 16.0 } = options;
    
    super('LEGOEffect', `
      uniform float pixelSize;
      
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 normalizedPixelSize = pixelSize / resolution.xy;
        vec2 pixelatedUv = normalizedPixelSize * floor(uv / normalizedPixelSize);
        vec4 color = texture2D(inputBuffer, pixelatedUv);
        
        // LEGO brick pattern
        vec2 center = fract(uv / normalizedPixelSize) - 0.5;
        float dist = length(center);
        
        // Create raised circular studs like LEGO bricks
        float stud = 1.0 - smoothstep(0.15, 0.25, dist);
        float brick = 1.0 - step(0.35, max(abs(center.x), abs(center.y)));
        
        // Enhanced brick effect with more pronounced studs
        float brickEffect = max(brick * 0.8, stud);
        vec3 finalColor = mix(color.rgb * 0.6, color.rgb, brickEffect);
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

/**
 * Custom Pixelation Effect
 */
export const PixelationEffect = ({ pixelSize = 8.0 }: { pixelSize?: number }) => {
  return (
    <Pixelation
      granularity={pixelSize}
    />
  );
};

/**
 * Custom Noise Effect
 * TODO: `intensity` is accepted (postprocessing-effects passes it) but not applied yet.
 */
export const NoiseEffect = (_props: { intensity?: number }) => {
  return (
    <Noise
      blendFunction={BlendFunction.OVERLAY}
      premultiply={false}
    />
  );
};
