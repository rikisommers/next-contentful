import React from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Color } from 'three';
import { EffectComposer } from '@react-three/postprocessing';
import { useThemeContext } from '../../context/themeContext';
import { renderEffectElements, type EffectConfig } from '../effects/postprocessing-effects';

export interface GradientCanvasProps extends React.HTMLAttributes<HTMLDivElement> {
  effects?: ReadonlyArray<EffectConfig | null | undefined>;
}

/**
 * A plane that fills the view, shaded top to bottom from `from` to `to` (vertex colours), for the
 * effects to post-process. The orthographic camera measures in pixels, so the plane takes the
 * viewport's size and follows it on resize.
 */
const GradientPlane = ({ from, to }: { from: string; to: string }) => {
  const { width, height } = useThree((state) => state.viewport);
  const colors = React.useMemo(() => {
    const top = new Color(from);
    const bottom = new Color(to);
    // planeGeometry(1, 1) vertices: top left, top right, bottom left, bottom right.
    return new Float32Array([top, top, bottom, bottom].flatMap((c) => [c.r, c.g, c.b]));
  }, [from, to]);
  return (
    <mesh scale={[width, height, 1]}>
      <planeGeometry args={[1, 1]}>
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </planeGeometry>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </mesh>
  );
};

/**
 * Gradient Canvas Component - Canvas-based gradient background
 * A full-size plane shaded from the theme's gradStart (top) to gradStop (bottom), for the
 * post-processing effects to work on.
 */
const GradientCanvas = ({
  effects = [],
  className = '',
  style = {},
  ...props
}: GradientCanvasProps) => {
  const { currentTheme } = useThemeContext();

  // Filter to only valid effects (non-null with a type)
  const validEffects = React.useMemo(
    () => effects.filter((e): e is EffectConfig => e != null && !!e.type),
    [effects]
  );

  const gradStart = (currentTheme?.data?.gradStart as string | undefined) || '#ff6b6b';
  const gradStop = (currentTheme?.data?.gradStop as string | undefined) || gradStart;

  return (
    <div className={`absolute inset-0 w-full h-full ${className}`} style={style} {...props}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 1], fov: 75 }}
        style={{ width: '100%', height: '100%' }}
        gl={{ preserveDrawingBuffer: true }}
        orthographic
      >
        <GradientPlane from={gradStart} to={gradStop} />
        {validEffects.length > 0 && (
          <EffectComposer>
            {renderEffectElements(validEffects)}
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};

export default GradientCanvas;
