import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Frustum,
  HalfFloatType,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Sphere,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { Object3D, ShaderMaterial, Texture } from 'three';
import { useNavigation } from '../navigation/store';
import {
  aimBasinReflection,
  captureBasinReflection,
  frameBasinReflection,
} from './basinReflection';
import fragmentShader from './water.frag?raw';
import vertexShader from './water.vert?raw';

const waterHeight = 0.05;
const center = new Vector3(7, waterHeight, 19);
const radius = 5.49;
const basinBounds = new Sphere(center, radius);
const blendDuration = 0.21;

function reflectionBuffer(compact: boolean) {
  return {
    projection: new Matrix4(),
    target: new WebGLRenderTarget(compact ? 320 : 512, compact ? 208 : 320, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      stencilBuffer: false,
    }),
  };
}

interface Props {
  reflections?: boolean;
  compact?: boolean;
  facade?: Object3D;
  gallery?: Object3D;
}

export function Basin({
  reflections = false,
  compact = false,
  facade,
  gallery,
}: Props) {
  const material = useRef<ShaderMaterial>(null);
  const initialUniforms = useMemo(
    () => ({
      time: { value: 0 },
      reflectedScene: { value: null as Texture | null },
      previousScene: { value: null as Texture | null },
      reflectionProjection: { value: new Matrix4() },
      previousProjection: { value: new Matrix4() },
      reflectionMix: { value: 0 },
      hasReflection: { value: false },
      hasPrevious: { value: false },
    }),
    [],
  );
  const surfaces = useMemo(() => {
    const list: Object3D[] = [];
    facade?.traverse((object) => {
      if (
        object instanceof Mesh &&
        /^(Architecture|Curtain glazing|Plaza)/.test(object.name) &&
        !object.name.includes('Silver basalt paving')
      ) {
        list.push(object);
      }
    });
    gallery?.traverse((object) => {
      if (
        object instanceof Mesh &&
        /Luminous porcelain|Porcelain maquette|Warm architectural diffuser/.test(
          object.name,
        )
      ) {
        list.push(object);
      }
    });
    return list;
  }, [facade, gallery]);
  const reflection = useMemo(
    () =>
      reflections
        ? {
            buffers: [
              reflectionBuffer(compact),
              reflectionBuffer(compact),
            ] as const,
            index: null as 0 | 1 | null,
            camera: new PerspectiveCamera(),
            framedView: new PerspectiveCamera(
              12,
              compact ? 320 / 208 : 512 / 320,
              0.07,
              360,
            ),
            frustum: new Frustum(),
            viewProjection: new Matrix4(),
            eye: new Vector3(),
            capturedEye: new Vector3(),
            capturedSurfaces: null as Object3D[] | null,
            capturedAt: -Infinity,
            readyAt: null as number | null,
            failed: false,
          }
        : null,
    [compact, reflections],
  );

  useEffect(() => {
    const uniforms = material.current?.uniforms;
    return () => {
      if (!reflection) return;
      if (uniforms) {
        uniforms.reflectedScene.value = null;
        uniforms.previousScene.value = null;
        uniforms.hasReflection.value = false;
        uniforms.hasPrevious.value = false;
      }
      reflection.buffers.forEach(({ target }) => target.dispose());
    };
  }, [reflection]);

  useFrame(({ camera, clock, gl, scene }, delta) => {
    const uniforms = material.current?.uniforms;
    if (!uniforms) return;
    const { reducedMotion, overlayOpen } = useNavigation.getState();
    if (!reducedMotion) uniforms.time.value += Math.min(delta, 0.05);

    if (
      !reflection ||
      reflection.failed ||
      !facade ||
      !surfaces.length ||
      !(camera instanceof PerspectiveCamera)
    ) {
      return;
    }

    const age = clock.elapsedTime - reflection.capturedAt;
    uniforms.reflectionMix.value = MathUtils.smoothstep(age, 0, blendDuration);

    // Give the primary view time to prepare shared materials before the first capture.
    reflection.readyAt ??= clock.elapsedTime + 0.32;
    if (clock.elapsedTime < reflection.readyAt) return;

    camera.getWorldPosition(reflection.eye);
    if (reflection.eye.y <= waterHeight + camera.near) return;
    reflection.viewProjection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    reflection.frustum.setFromProjectionMatrix(reflection.viewProjection);
    if (!reflection.frustum.intersectsSphere(basinBounds)) return;

    const moved = reflection.eye.distanceTo(reflection.capturedEye);
    const distance = reflection.eye.distanceTo(center);
    const animated =
      !compact && !overlayOpen && !reducedMotion && distance < 45 && age > 0.55;
    const stale =
      surfaces !== reflection.capturedSurfaces ||
      moved > Math.max(0.19, distance * 0.012) ||
      animated;

    if (!stale || age < (compact ? 0.34 : 0.24)) return;
    frameBasinReflection(reflection.framedView, reflection.eye, center, radius);
    if (
      !aimBasinReflection(reflection.framedView, reflection.camera, waterHeight)
    )
      return;

    const previous =
      reflection.index === null ? null : reflection.buffers[reflection.index];
    const index = reflection.index === 0 ? 1 : 0;
    const fresh = reflection.buffers[index];
    const included = [...surfaces];
    scene
      .getObjectByName('Plaza Kinetic Armature')
      ?.traverseVisible((object) => {
        if (object instanceof Mesh) included.push(object);
      });
    try {
      captureBasinReflection(
        gl,
        scene,
        reflection.camera,
        fresh.target,
        included,
      );
    } catch (error) {
      reflection.failed = true;
      uniforms.reflectionMix.value = 1;
      console.warn('Basin reflection capture is unavailable.', error);
      return;
    }

    fresh.projection.multiplyMatrices(
      reflection.camera.projectionMatrix,
      reflection.camera.matrixWorldInverse,
    );
    uniforms.reflectedScene.value = fresh.target.texture;
    uniforms.reflectionProjection.value.copy(fresh.projection);
    uniforms.hasReflection.value = true;
    uniforms.hasPrevious.value = previous !== null;
    if (previous) {
      uniforms.previousScene.value = previous.target.texture;
      uniforms.previousProjection.value.copy(previous.projection);
    }
    uniforms.reflectionMix.value = 0;
    reflection.index = index;
    reflection.capturedEye.copy(reflection.eye);
    reflection.capturedSurfaces = surfaces;
    reflection.capturedAt = clock.elapsedTime;
  });

  return (
    <mesh position={center} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[radius, 80]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={initialUniforms}
      />
    </mesh>
  );
}
