import React from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { EffectComposer } from '@react-three/postprocessing';
import { OrbitControls } from '@react-three/drei';
import { useThemeContext } from '../../context/themeContext';
import CanvasBgPlane from '../canvasBgPlane';
import CanvasBgSphere from '../canvasBgSphere';
import CanvasBgPerlinBlob from '../canvasBgPerlinBlob';
import Experience from '../experience';
import { renderEffectElements, type EffectConfig } from '../effects/postprocessing-effects';

type CameraThemeData = {
  canvasCameraPositionX: number;
  canvasCameraPositionY: number;
  canvasCameraPositionZ: number;
};

/** Gestures turned off while orbit controls are on. */
export interface OrbitLocks {
  rotate: boolean;
  zoom: boolean;
  pan: boolean;
}

interface CameraControllerProps {
  orbitControlsEnabled: boolean;
  locks: OrbitLocks;
  updateTheme?: (cameraData: CameraThemeData) => void;
}

/**
 * Camera Controller Component - Handles camera position and orbit controls
 */
const CameraController = ({ orbitControlsEnabled, locks, updateTheme }: CameraControllerProps) => {
  const { camera } = useThree();
  const saveTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedPosition = React.useRef({ x: 0, y: 1.5, z: 3 });

  // Save current camera position to theme
  const saveCameraPosition = React.useCallback(() => {
    if (camera && updateTheme) {
      const position = camera.position;
      const roundedPosition: CameraThemeData = {
        canvasCameraPositionX: Math.round(position.x * 100) / 100,
        canvasCameraPositionY: Math.round(position.y * 100) / 100,
        canvasCameraPositionZ: Math.round(position.z * 100) / 100
      };

      // Only update if position actually changed
      const lastPos = lastSavedPosition.current;
      if (lastPos.x !== roundedPosition.canvasCameraPositionX ||
          lastPos.y !== roundedPosition.canvasCameraPositionY ||
          lastPos.z !== roundedPosition.canvasCameraPositionZ) {

        updateTheme(roundedPosition);
        lastSavedPosition.current = {
          x: roundedPosition.canvasCameraPositionX,
          y: roundedPosition.canvasCameraPositionY,
          z: roundedPosition.canvasCameraPositionZ
        };
      }
    }
  }, [camera, updateTheme]);

  // Handle controls change with proper debouncing
  const handleControlsChange = React.useCallback(() => {
    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout
    saveTimeoutRef.current = setTimeout(() => {
      saveCameraPosition();
    }, 300); // Reduced timeout for more responsive updates
  }, [saveCameraPosition]);

  // Alternative: Use frame-based position tracking as backup
  React.useEffect(() => {
    if (!orbitControlsEnabled) return;

    let frameId: number;
    let lastPosition = { x: 0, y: 1.5, z: 3 };

    const trackCameraPosition = () => {
      if (camera) {
        const pos = camera.position;
        const threshold = 0.01; // Minimum change to trigger update

        if (Math.abs(pos.x - lastPosition.x) > threshold ||
            Math.abs(pos.y - lastPosition.y) > threshold ||
            Math.abs(pos.z - lastPosition.z) > threshold) {

          // Clear existing timeout and set new one
          if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
          }

          saveTimeoutRef.current = setTimeout(() => {
            saveCameraPosition();
          }, 500);

          lastPosition = { x: pos.x, y: pos.y, z: pos.z };
        }
      }

      frameId = requestAnimationFrame(trackCameraPosition);
    };

    frameId = requestAnimationFrame(trackCameraPosition);

    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [orbitControlsEnabled, camera, saveCameraPosition]);

  // Keyboard shortcut to save camera position (Ctrl+S)
  React.useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (orbitControlsEnabled && e.ctrlKey && e.key === 's') {
        e.preventDefault();
        saveCameraPosition();
      }
    };

    if (orbitControlsEnabled) {
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [orbitControlsEnabled, saveCameraPosition]);

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  if (!orbitControlsEnabled) return null;

  return (
    <OrbitControls
      enableDamping={true}
      dampingFactor={0.1}
      enableRotate={!locks.rotate}
      enableZoom={!locks.zoom}
      enablePan={!locks.pan}
      onChange={handleControlsChange}
      makeDefault
    />
  );
};

/**
 * Shader Canvas Component - Three.js implementation using experience2
 */
export type ShaderType = 'water' | 'sphere' | 'perlinBlob' | 'experience';

export interface ShaderCanvasProps extends React.HTMLAttributes<HTMLDivElement> {
  shaderType?: ShaderType | string;
  effects?: ReadonlyArray<EffectConfig | null | undefined>;
}

const ShaderCanvas = ({
  shaderType = 'water',
  effects = [],
  className = '',
  style = {},
  ...props
}: ShaderCanvasProps) => {
  const { currentTheme, updateTheme } = useThemeContext();

  // Get camera settings from theme with fallbacks to defaults
  const data = currentTheme?.data;
  const cameraPosition: [number, number, number] = [
    (data?.canvasCameraPositionX as number | undefined) ?? 0,
    (data?.canvasCameraPositionY as number | undefined) ?? 1.5,
    (data?.canvasCameraPositionZ as number | undefined) ?? 3
  ];
  const cameraFov = (data?.canvasCameraFov as number | undefined) ?? 75;
  const orbitControlsEnabled = (data?.canvasOrbitControlsEnabled as boolean | undefined) ?? true;
  const lockRotate = data?.canvasOrbitLockRotate === true;
  const lockZoom = data?.canvasOrbitLockZoom === true;
  const lockPan = data?.canvasOrbitLockPan === true;
  const locks = React.useMemo<OrbitLocks>(
    () => ({ rotate: lockRotate, zoom: lockZoom, pan: lockPan }),
    [lockRotate, lockZoom, lockPan]
  );

  // Create a function to update only camera-related theme values
  // updateTheme takes a theme, not an updater function, so merge into the current theme here.
  const updateCameraTheme = React.useCallback((cameraData: CameraThemeData) => {
    updateTheme({
      ...currentTheme,
      data: {
        ...currentTheme.data,
        ...cameraData
      }
    });
  }, [currentTheme, updateTheme]);

  // Filter to only valid effects (non-null with a type)
  const validEffects = React.useMemo(
    () => effects.filter((e): e is EffectConfig => e != null && !!e.type),
    [effects]
  );

  // Render the appropriate shader component based on shaderType
  const renderShaderComponent = () => {
    switch (shaderType) {
      case 'water':
        return <CanvasBgPlane />;
      case 'sphere':
        return <CanvasBgSphere />;
      case 'perlinBlob':
        return <CanvasBgPerlinBlob />;
      case 'experience':
        return <Experience />;
      default:
        console.warn(`Unknown shader type: ${shaderType}, falling back to water`);
        return <CanvasBgPlane />;
    }
  };

  return (
    <div className={`absolute inset-0 w-full h-full ${className}`} style={style} {...props}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: cameraPosition, fov: cameraFov }}
        style={{ width: '100%', height: '100%' }}
        gl={{ preserveDrawingBuffer: true }}
      >
        <CameraController
          orbitControlsEnabled={orbitControlsEnabled}
          locks={locks}
          // Saving the camera into the theme is a theme-editor feature: never write a visitor's theme in production.
          updateTheme={process.env.NODE_ENV === 'development' ? updateCameraTheme : undefined}
        />
        {renderShaderComponent()}
        {validEffects.length > 0 && (
          <EffectComposer>
            {renderEffectElements(validEffects)}
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};

export default ShaderCanvas;