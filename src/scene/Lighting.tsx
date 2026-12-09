import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Object3D,
} from 'three';
import type { DistrictId } from '../content/museum';
import { districtOf } from '../navigation/route';
import { useNavigation } from '../navigation/store';
import { campusDistricts, districtLayout } from '../navigation/waypoints';
import type { Position } from '../navigation/waypoints';

const ambient = {
  outdoorSky: new Color('#c4d2e6'),
  outdoorGround: new Color('#61554b'),
  interiorSky: new Color('#ddd8cf'),
  interiorGround: new Color('#68584b'),
};

type LocalLight = {
  position: Position;
  color: string;
  intensity: number;
  distance: number;
};

// Keys reveal the selected artifact materials and low-strength rims distinguish rooms.
const districtFixtures: Record<Exclude<DistrictId, 'gallery'>, LocalLight[]> = {
  ai: [
    {
      position: [-3.65, 3.58, -1.18],
      color: '#ffe0b9',
      intensity: 49,
      distance: 9,
    },
    {
      position: [3.25, 3.3, -1.72],
      color: '#b7dce4',
      intensity: 43,
      distance: 9,
    },
    {
      position: [0.95, 3.65, -4.46],
      color: '#a9c8e9',
      intensity: 28,
      distance: 7,
    },
  ],
  graphics: [
    {
      position: [-4.95, 3.41, -0.1],
      color: '#ffce9d',
      intensity: 51,
      distance: 10,
    },
    {
      position: [0.65, 3.25, -3.34],
      color: '#a7d8da',
      intensity: 38,
      distance: 8,
    },
    {
      position: [5.15, 3.27, 0.1],
      color: '#ffd2b0',
      intensity: 36,
      distance: 8,
    },
  ],
  software: [
    {
      position: [-3.5, 3.42, -0.8],
      color: '#f4d9b3',
      intensity: 55,
      distance: 10,
    },
    {
      position: [3.84, 3.43, -1.54],
      color: '#b4d4e7',
      intensity: 43,
      distance: 10,
    },
    {
      position: [-0.38, 3.22, -4.88],
      color: '#f2c8a2',
      intensity: 26,
      distance: 8,
    },
  ],
  product: [
    {
      position: [-3.65, 3.56, -1.22],
      color: '#ffe1bc',
      intensity: 55,
      distance: 10,
    },
    {
      position: [4, 3.12, -1.34],
      color: '#ffc59a',
      intensity: 42,
      distance: 10,
    },
    {
      position: [1.52, 3.61, -3.1],
      color: '#bfd8d1',
      intensity: 17,
      distance: 8,
    },
  ],
  research: [
    {
      position: [-3.57, 3.03, 0.1],
      color: '#ffdab7',
      intensity: 41,
      distance: 9,
    },
    {
      position: [0.95, 4.71, -1.02],
      color: '#b4cdee',
      intensity: 52,
      distance: 10,
    },
    {
      position: [4.1, 3.52, -0.43],
      color: '#f5d5b4',
      intensity: 37,
      distance: 8,
    },
  ],
};

export function Lighting({ shadows }: { shadows: boolean }) {
  const coolFill = useRef<DirectionalLight>(null);
  const bounce = useRef<HemisphereLight>(null);
  useFrame((_, delta) => {
    const indoors = districtOf(useNavigation.getState().arrived) !== null;
    if (coolFill.current) {
      coolFill.current.intensity = MathUtils.damp(
        coolFill.current.intensity,
        indoors ? 0.12 : 0.5,
        4.5,
        delta,
      );
    }
    if (bounce.current) {
      const blend = 1 - Math.exp(-3.8 * delta);
      bounce.current.color.lerp(
        indoors ? ambient.interiorSky : ambient.outdoorSky,
        blend,
      );
      bounce.current.groundColor.lerp(
        indoors ? ambient.interiorGround : ambient.outdoorGround,
        blend,
      );
    }
  });
  const lightAim = useMemo(() => {
    const exhibit = new Object3D();
    exhibit.position.set(-4.8, 2.0, -7.7);
    const facade = new Object3D();
    facade.position.set(-11.9, 3.5, 3.9);
    return { exhibit, facade };
  }, []);

  useLayoutEffect(() => {
    lightAim.exhibit.updateMatrixWorld();
    lightAim.facade.updateMatrixWorld();
  }, [lightAim]);

  return (
    <>
      <hemisphereLight
        ref={bounce}
        color={ambient.outdoorSky}
        groundColor={ambient.outdoorGround}
        intensity={0.67}
      />
      <directionalLight
        position={[64, 22, -72]}
        color="#ffdbb3"
        intensity={1.51}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-68}
        shadow-camera-right={68}
        shadow-camera-top={65}
        shadow-camera-bottom={-78}
        shadow-camera-near={2}
        shadow-camera-far={255}
        shadow-normalBias={0.045}
        shadow-bias={-0.00022}
        shadow-radius={3}
      />
      <directionalLight
        ref={coolFill}
        position={[-31, 26, 43]}
        color="#a9bdd7"
        intensity={0.5}
      />
      <spotLight
        position={[-14, 1.5, 7.8]}
        color="#ffd099"
        intensity={108}
        distance={15}
        decay={2}
        angle={0.76}
        penumbra={0.92}
        target={lightAim.facade}
      />
      <spotLight
        position={[-4.2, 7.1, -7]}
        color="#ffdfb6"
        intensity={165}
        distance={15}
        decay={2}
        angle={0.8}
        penumbra={0.89}
        target={lightAim.exhibit}
      />
      <pointLight
        position={[-4.56, 5.25, -10.8]}
        color="#d3c3ae"
        intensity={34}
        distance={12}
        decay={2}
      />
      <pointLight
        position={[5.0, 5.0, -5.7]}
        color="#ffc58f"
        intensity={79}
        distance={16}
        decay={2}
      />
      <pointLight
        position={[1.5, 4.4, 0]}
        color="#ffcf9c"
        intensity={48}
        distance={14}
        decay={2}
      />
      <pointLight
        position={[12.3, 2.0, 4.4]}
        color="#ffc084"
        intensity={40}
        distance={9}
        decay={2}
      />
      {shadows &&
        campusDistricts
          .filter((district) => district !== 'gallery')
          .map((district) => (
            <group key={district} position={districtLayout[district].origin}>
              <pointLight
                position={[0, 2.8, 2.25]}
                color="#ffc598"
                intensity={70}
                distance={14}
                decay={2}
              />
            </group>
          ))}
    </>
  );
}

export function DistrictLighting({
  district,
}: {
  district: DistrictId | null;
}) {
  if (!district || district === 'gallery') return null;
  return (
    <group position={districtLayout[district].origin}>
      {districtFixtures[district].map((fixture) => (
        <pointLight key={fixture.color} {...fixture} decay={2} />
      ))}
    </group>
  );
}
