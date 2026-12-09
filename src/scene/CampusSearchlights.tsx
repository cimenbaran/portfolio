import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  Matrix4,
  Quaternion,
  Sphere,
  TorusGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry, InstancedMesh } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useNavigation } from '../navigation/store';
import type { Position } from '../navigation/waypoints';
import beamVertex from './searchlight.vert?raw';
import beamFragment from './searchlight.frag?raw';

type Sweep = readonly [amplitude: number, speed: number, phase: number];

type Projector = {
  ground: Position;
  aim: Position;
  distance: number;
  radius: number;
  xSweep: Sweep;
  zSweep: Sweep;
};

const lamps: Projector[] = [
  {
    ground: [-24.1, -0.097, 22.8],
    aim: [-0.126, 1, 0.08],
    distance: 35,
    radius: 1.43,
    xSweep: [0.145, 0.37, 0.42],
    zSweep: [0.091, 0.23, 2.11],
  },
  {
    ground: [24.4, 0.015, 23.9],
    aim: [0.188, 1, 0.1],
    distance: 38,
    radius: 1.61,
    xSweep: [0.112, 0.28, 2.63],
    zSweep: [0.136, 0.41, 0.23],
  },
  {
    ground: [-18.9, -0.097, -31.1],
    aim: [-0.17, 1, -0.1],
    distance: 42,
    radius: 1.82,
    xSweep: [0.162, 0.43, 4.17],
    zSweep: [0.11, 0.32, 1.27],
  },
  {
    ground: [20.8, 0.163, -34.6],
    aim: [0.085, 1, -0.17],
    distance: 35,
    radius: 1.52,
    xSweep: [0.133, 0.31, 5.42],
    zSweep: [0.121, 0.27, 4.7],
  },
];
const lampColor = new Color('#fff0db');
const up = new Vector3(0, 1, 0);
const forward = new Vector3(0, 0, 1);
const opening = 0.221;
const lensHeight = 0.267;
const emitterOffset = lensHeight + 0.014;
const pivotHeight = 0.57;
const unitScale = new Vector3(1, 1, 1);
const pivots = lamps.map(({ ground }) =>
  new Vector3(...ground).addScaledVector(up, pivotHeight),
);

function sweepOffset([amplitude, speed, phase]: Sweep, time: number) {
  return amplitude * Math.sin(time * speed + phase);
}

function mount(
  geometry: BufferGeometry,
  position: Vector3,
  rotation?: Quaternion,
) {
  if (rotation) geometry.applyQuaternion(rotation);
  geometry.translate(position.x, position.y, position.z);
  return geometry;
}

function batch(parts: BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!geometry) throw new Error('Unable to merge campus searchlights');
  return geometry;
}

function beamProxy() {
  const geometry = new CylinderGeometry(1, 1, 1, 20);
  const dimensions = lamps.flatMap(({ distance, radius }) => [
    distance,
    opening,
    radius,
  ]);
  geometry.setAttribute(
    'dimensions',
    new InstancedBufferAttribute(new Float32Array(dimensions), 3),
  );
  // The shader extends each proxy from its pivot. Cover its full reach
  // regardless of the current direction.
  geometry.boundingSphere = new Sphere(
    new Vector3(),
    Math.max(
      ...lamps.map(({ distance, radius }) =>
        Math.hypot(distance + emitterOffset, radius),
      ),
    ),
  );
  return geometry;
}

function installSearchlights() {
  const fittings: BufferGeometry[] = [];
  lamps.forEach(({ ground, aim }, index) => {
    const pivot = pivots[index];
    const base = new Vector3(...ground);
    const lateral = new Vector3(...aim).cross(up).normalize();
    const tangent = new Quaternion().setFromUnitVectors(up, lateral);
    fittings.push(
      mount(
        new BoxGeometry(0.9, 0.16, 0.77),
        base.clone().addScaledVector(up, 0.037),
      ),
      mount(
        new CylinderGeometry(0.32, 0.34, 0.13, 16),
        base.clone().addScaledVector(up, 0.146),
      ),
      mount(
        new CylinderGeometry(0.21, 0.251, 0.218, 16),
        base.clone().addScaledVector(up, 0.283),
      ),
    );
    for (const side of [-1, 1]) {
      const bracket = base
        .clone()
        .addScaledVector(lateral, side * 0.278)
        .addScaledVector(up, 0.407);
      fittings.push(
        mount(new BoxGeometry(0.17, 0.34, 0.119), bracket),
        mount(
          new CylinderGeometry(0.089, 0.089, 0.15, 12),
          pivot.clone().addScaledVector(lateral, side * 0.275),
          tangent,
        ),
      );
    }
  });
  const lens = new Vector3(0, lensHeight, 0);
  return {
    fittings: batch(fittings),
    heads: batch([
      mount(
        new CylinderGeometry(0.248, 0.2, 0.41, 24),
        new Vector3(0, 0.042, 0),
      ),
      mount(
        new TorusGeometry(0.239, 0.023, 8, 28),
        lens,
        new Quaternion().setFromUnitVectors(forward, up),
      ),
    ]),
    lenses: mount(new CylinderGeometry(opening, opening, 0.022, 26), lens),
    shafts: beamProxy(),
  };
}

export function CampusSearchlights({ economical }: { economical: boolean }) {
  const geometry = useMemo(installSearchlights, []);
  const heads = useRef<InstancedMesh>(null);
  const lenses = useRef<InstancedMesh>(null);
  const shafts = useRef<InstancedMesh>(null);
  const motion = useMemo(
    () => ({
      elapsed: 0,
      posed: false,
      axis: new Vector3(),
      rotation: new Quaternion(),
      matrix: new Matrix4(),
    }),
    [],
  );
  const uniforms = useMemo(
    () => ({
      lampColor: { value: lampColor },
      emitterOffset: { value: emitterOffset },
      economical: { value: economical ? 1 : 0 },
    }),
    [economical],
  );
  useEffect(
    () => () => {
      for (const part of Object.values(geometry)) part.dispose();
    },
    [geometry],
  );
  useLayoutEffect(() => {
    heads.current?.instanceMatrix.setUsage(DynamicDrawUsage);
    lenses.current?.instanceMatrix.setUsage(DynamicDrawUsage);
    shafts.current?.instanceMatrix.setUsage(DynamicDrawUsage);
  }, []);

  useFrame((_, delta) => {
    const fixtures = heads.current;
    const apertures = lenses.current;
    const beams = shafts.current;
    if (!fixtures || !apertures || !beams) return;

    const { reducedMotion } = useNavigation.getState();
    if (reducedMotion && motion.posed) return;
    if (!reducedMotion) motion.elapsed += Math.min(delta, 0.064);

    const { axis, elapsed, matrix, rotation } = motion;
    lamps.forEach(({ aim, xSweep, zSweep }, index) => {
      axis
        .set(
          aim[0] + sweepOffset(xSweep, elapsed),
          aim[1],
          aim[2] + sweepOffset(zSweep, elapsed),
        )
        .normalize();
      rotation.setFromUnitVectors(up, axis);
      matrix.compose(pivots[index], rotation, unitScale);
      fixtures.setMatrixAt(index, matrix);
      apertures.setMatrixAt(index, matrix);
      beams.setMatrixAt(index, matrix);
    });
    fixtures.instanceMatrix.needsUpdate = true;
    apertures.instanceMatrix.needsUpdate = true;
    beams.instanceMatrix.needsUpdate = true;
    motion.posed = true;
  });

  return (
    <group name="Campus Searchlights">
      <mesh name="Outdoor searchlight housings" geometry={geometry.fittings}>
        <meshStandardMaterial
          color="#555455"
          roughness={0.34}
          metalness={0.7}
        />
      </mesh>
      <instancedMesh
        ref={heads}
        name="Outdoor searchlight heads"
        args={[geometry.heads, undefined, lamps.length]}
      >
        <meshStandardMaterial
          color="#555455"
          roughness={0.34}
          metalness={0.7}
        />
      </instancedMesh>
      <instancedMesh
        ref={lenses}
        name="Outdoor ivory apertures"
        args={[geometry.lenses, undefined, lamps.length]}
      >
        <meshStandardMaterial
          color={lampColor}
          emissive={lampColor}
          emissiveIntensity={1.35}
          roughness={0.34}
        />
      </instancedMesh>
      <instancedMesh
        ref={shafts}
        name="Outdoor ivory light shafts"
        args={[geometry.shafts, undefined, lamps.length]}
      >
        <shaderMaterial
          vertexShader={beamVertex}
          fragmentShader={beamFragment}
          uniforms={uniforms}
          side={BackSide}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
          toneMapped={false}
          forceSinglePass
        />
      </instancedMesh>
    </group>
  );
}
