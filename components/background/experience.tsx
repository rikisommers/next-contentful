import {
    shaderMaterial,
  Center,
} from "@react-three/drei";
import { fragmentShader } from "./shaders/fragmentShader";
import { vertexShader } from "./shaders/vertexShader";
import { useThemeContext } from '../context/themeContext';

import * as THREE from 'three'
import { useRef } from 'react'
import { useFrame, extend, type ThreeElement } from '@react-three/fiber'

const PortalMaterial = shaderMaterial(
    {
        time: 0
    },
    vertexShader,
    fragmentShader
)
extend({ PortalMaterial })

declare module '@react-three/fiber' {
    interface ThreeElements {
        portalMaterial: ThreeElement<typeof PortalMaterial>
    }
}

/** Sphere rendered with the animated portal shader; geometry comes from the theme. */
export default function Experience() {
    const { currentTheme } = useThemeContext();

    // Get geometry values from theme with fallbacks to defaults
    const sphereRadius = (currentTheme?.data?.canvasExpSphereRadius as number | undefined) ?? 8;
    const sphereWidthSegments = (currentTheme?.data?.canvasExpSphereWidthSegments as number | undefined) ?? 32;
    const sphereHeightSegments = (currentTheme?.data?.canvasExpSphereHeightSegments as number | undefined) ?? 32;

    const portalMaterial = useRef<InstanceType<typeof PortalMaterial>>(null)
    useFrame((_state, delta) =>
    {
        if (portalMaterial.current) portalMaterial.current.time += delta * .6
    })


  return (
    <>
      <Center>
      <mesh position={[0, 0, 0]} scale={1}>
          <sphereGeometry args={[sphereRadius, sphereWidthSegments, sphereHeightSegments]} />
          <portalMaterial

            ref={ portalMaterial }
            side={THREE.DoubleSide}
            fragmentShader={fragmentShader}
            vertexShader={vertexShader}
          />
        </mesh>
      </Center>
    </>
  );
}
    