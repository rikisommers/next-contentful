import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { renderEffectElements, type EffectConfig } from '../effects/postprocessing-effects';
import type { Theme } from '../../../utils/themes/config/default-theme';

/** How the image is scaled to the viewport, as in CSS `object-fit`. */
export type ImageFit = 'cover' | 'contain' | 'fill';

interface ImagePlaneProps {
  src: string;
  onLoad?: () => void;
  onError?: (error: unknown) => void;
  fit?: ImageFit;
}

/**
 * Three.js Image Plane Component
 */
function ImagePlane({ src, onLoad, onError, fit = 'cover' }: ImagePlaneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!src) return;

    const loader = new THREE.TextureLoader();
    loader.load(
      src,
      (loadedTexture) => {
        loadedTexture.minFilter = THREE.LinearFilter;
        loadedTexture.magFilter = THREE.LinearFilter;
        setTexture(loadedTexture);
        onLoad?.();
      },
      undefined,
      (error) => {
        console.error('Failed to load image:', error);
        onError?.(error);
      }
    );
  }, [src, onLoad, onError]);

  // Calculate scale based on fit mode
  const getScale = useCallback((): [number, number, number] => {
    if (!texture) return [1, 1, 1];

    const image = texture.image as { width: number; height: number };
    const imageAspect = image.width / image.height;
    const viewportAspect = viewport.width / viewport.height;

    let scaleX = 1;
    let scaleY = 1;

    switch (fit) {
      case 'cover':
        if (imageAspect > viewportAspect) {
          scaleX = viewport.height * imageAspect;
          scaleY = viewport.height;
        } else {
          scaleX = viewport.width;
          scaleY = viewport.width / imageAspect;
        }
        break;
      case 'contain':
        if (imageAspect > viewportAspect) {
          scaleX = viewport.width;
          scaleY = viewport.width / imageAspect;
        } else {
          scaleX = viewport.height * imageAspect;
          scaleY = viewport.height;
        }
        break;
      case 'fill':
      default:
        scaleX = viewport.width;
        scaleY = viewport.height;
        break;
    }

    return [scaleX, scaleY, 1];
  }, [texture, viewport, fit]);

  if (!texture) return null;

  return (
    <mesh ref={meshRef} scale={getScale()}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

export interface ImageCanvasProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onLoad' | 'onError'> {
  src: string;
  effects?: ReadonlyArray<EffectConfig | null | undefined>;
  /** Used for the error fallback colours. */
  theme?: Theme;
  onLoad?: () => void;
  onError?: (error: unknown) => void;
  fit?: ImageFit;
}

/**
 * Image Canvas Component - Three.js implementation
 */
const ImageCanvas = ({
  src,
  effects = [],
  theme,
  className = '',
  style = {},
  onLoad,
  onError,
  fit = 'cover',
  ...props
}: ImageCanvasProps) => {
  const [error, setError] = useState<unknown>(null);

  // Filter to only valid effects (non-null with a type)
  const validEffects = React.useMemo(
    () => effects.filter((e): e is EffectConfig => e != null && !!e.type),
    [effects]
  );

  // Stable, so ImagePlane does not reload the texture on every render.
  const handleError = useCallback(
    (err: unknown) => {
      setError(err);
      onError?.(err);
    },
    [onError]
  );

  if (error) {
    return (
      <div
        className={`absolute inset-0 w-full h-full flex items-center justify-center ${className}`}
        style={{
          backgroundColor: (theme?.data?.backgroundColor as string | undefined) || '#000000',
          color: (theme?.data?.textColor as string | undefined) || '#ffffff',
          fontSize: '12px',
          ...style
        }}
      >
        Image Canvas Error: {(error as { message?: string }).message}
      </div>
    );
  }

  return (
    <div className={`absolute inset-0 w-full h-full ${className}`} style={style} {...props}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 75 }}
        style={{ width: '100%', height: '100%' }}
        gl={{ preserveDrawingBuffer: true, antialias: false }}
      >
        <ImagePlane
          src={src}
          onLoad={onLoad}
          onError={handleError}
          fit={fit}
        />
        {validEffects.length > 0 && (
          <EffectComposer multisampling={0}>
            {renderEffectElements(validEffects)}
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};

export default ImageCanvas;
