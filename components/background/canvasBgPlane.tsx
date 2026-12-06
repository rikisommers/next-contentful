import { useRef } from "react";
import { useFrame, extend, type ThreeElement } from "@react-three/fiber";
import { shaderMaterial } from "@react-three/drei";
import { useControls } from "../../utils/dev-controls";
import * as THREE from "three";
import { vertexShader } from './shaders/water/vertex';
import { fragmentShader } from './shaders/water/fragment';
import { useThemeContext } from '../context/themeContext';

const WaterMaterial = shaderMaterial(
  {
    uBigWavesElevation: 0.12,
    uBigWavesFrequency: new THREE.Vector2(2.15, 1.5),
    uTime: 0,
    uBigWavesSpeed: 0.75,
    uDepthColor: new THREE.Color("#6600ff"),
    uSurfaceColor: new THREE.Color("#ffa200"),
    uColorOffset: 0.074,
    uColorMultiplier: 6.45,
    uSmallWavesElevation: 0.32,
    uSmallWavesFrequency: 0.29,
    uSmallWavesSpeed: 0.20,
    uSmallIterations: 0.8,
  },
  vertexShader,
  fragmentShader
);

extend({ WaterMaterial });

declare module "@react-three/fiber" {
  interface ThreeElements {
    waterMaterial: ThreeElement<typeof WaterMaterial>;
  }
}

function Water() {
  const waterMaterial = useRef<InstanceType<typeof WaterMaterial>>(null);
  const { currentTheme } = useThemeContext();

  // Get geometry values from theme with fallbacks to defaults
  const planeWidth = (currentTheme?.data?.canvasPlaneWidth as number | undefined) ?? 10;
  const planeHeight = (currentTheme?.data?.canvasPlaneHeight as number | undefined) ?? 10;
  const planeWidthSegments = (currentTheme?.data?.canvasPlaneWidthSegments as number | undefined) ?? 60;
  const planeHeightSegments = (currentTheme?.data?.canvasPlaneHeightSegments as number | undefined) ?? 60;
  const {
    uBigWavesElevation,
    uBigWavesFrequencyX,
    uBigWavesFrequencyY,
    uBigWavesSpeed,
    uColorOffset,
    uColorMultiplier,
    uSmallWavesElevation,
    uSmallWavesFrequency,
    uSmallWavesSpeed,
    uSmallIterations,
  } = useControls({
    uBigWavesElevation: { value: 0.07, min: 0, max: 1, step: 0.001 },
    uBigWavesFrequencyX: { value: 0.44, min: 0, max: 10, step: 0.001 },
    uBigWavesFrequencyY: { value: 0.4, min: 0, max: 10, step: 0.001 },
    uBigWavesSpeed: { value: 0.20, min: 0, max: 4, step: 0.001 },
    uColorOffset: { value: 0.07, min: 0, max: 1, step: 0.001 },
    uColorMultiplier: { value: 2.98, min: 0, max: 10, step: 0.001 },
    uSmallWavesElevation: { value: 0.31, min: 0, max: 5, step: 0.001 },
    uSmallWavesFrequency: { value: 1.74, min: 0, max: 30, step: 0.001 },
    uSmallWavesSpeed: { value: 0.1, min: 0, max: 4, step: 0.001 },
    uSmallIterations: { value: 1.2, min: 0, max: 5, step: 0.1 },
  });

  useFrame((_state, delta) => {
    const material = waterMaterial.current;
    if (!material) return;
    const depthColor = (currentTheme?.data?.gradStart as string | undefined) || "#6600ff";
    const surfaceColor = (currentTheme?.data?.gradStop as string | undefined) || "#ffa200";

    material.uTime += delta;
    material.uDepthColor.set(depthColor);
    material.uSurfaceColor.set(surfaceColor);
    material.uBigWavesElevation = uBigWavesElevation;
    material.uBigWavesFrequency.set(uBigWavesFrequencyX, uBigWavesFrequencyY);
    material.uBigWavesSpeed = uBigWavesSpeed;
    material.uColorOffset = uColorOffset;
    material.uColorMultiplier = uColorMultiplier;
    material.uSmallWavesElevation = uSmallWavesElevation;
    material.uSmallWavesFrequency = uSmallWavesFrequency;
    material.uSmallWavesSpeed = uSmallWavesSpeed;
    material.uSmallIterations = uSmallIterations;
  });

  return (
    <mesh rotation-x={-Math.PI/4} 
          rotation-y={0} 
          rotation-z={0}>
      <planeGeometry args={[planeWidth, planeHeight, planeWidthSegments, planeHeightSegments]} />
      <waterMaterial ref={waterMaterial} side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function CanvasBgPlane() {
  return <Water />;
}