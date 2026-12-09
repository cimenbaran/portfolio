import { useLoader, useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import {
  LoadingManager,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Texture,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import basisScript from 'three/addons/libs/basis/basis_transcoder.js?url';
import basisWasm from 'three/addons/libs/basis/basis_transcoder.wasm?url';
import type { Position } from '../navigation/waypoints';
import { finishExteriorPaving } from './stoneFinish';

const retiring = new Map<string, number>();

export function createModelTextureLoader(gl: WebGLRenderer) {
  const manager = new LoadingManager().setURLModifier((url) => {
    if (url === 'basis_transcoder.js') return basisScript;
    if (url === 'basis_transcoder.wasm') return basisWasm;
    return url;
  });
  return new KTX2Loader(manager).setWorkerLimit(2).detectSupport(gl);
}

function disposeModel(scene: Object3D) {
  const geometries = new Set<Mesh['geometry']>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value);
      }
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}

function configureModel(scene: Object3D, hideOriginalCliff: boolean) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    // The central pavilion and its original plaza sit on the campus-wide landform.
    if (hideOriginalCliff && object.name.startsWith('Plateau'))
      object.visible = false;
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    const opaque = materials.every((material) => !material.transparent);
    materials.forEach((material) => {
      if (material.transparent) material.forceSinglePass = true;
      if (material instanceof MeshStandardMaterial)
        finishExteriorPaving(material);
    });
    object.castShadow =
      opaque &&
      !materials.some((material) =>
        /Light|Lighting|LED|Meadow/i.test(material.name),
      );
    object.receiveShadow = opaque;
  });
}

interface Props {
  url: string;
  origin?: Position;
  onReady: (url: string, scene: Object3D) => void;
  onRelease?: (url: string, scene: Object3D) => void;
  textureLoader: KTX2Loader;
  evict?: boolean;
  hideOriginalCliff?: boolean;
}

export function Model({
  url,
  origin,
  onReady,
  onRelease,
  textureLoader,
  evict = false,
  hideOriginalCliff = false,
}: Props) {
  const { scene } = useLoader(GLTFLoader, url, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(textureLoader);
  });
  const gl = useThree((state) => state.gl);
  useLayoutEffect(() => {
    const pending = retiring.get(url);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      retiring.delete(url);
    }
    configureModel(scene, hideOriginalCliff);
    gl.shadowMap.needsUpdate = true;
    onReady(url, scene);
    return () => {
      onRelease?.(url, scene);
      gl.shadowMap.needsUpdate = true;
      if (evict) {
        const release = () => {
          retiring.delete(url);
          useLoader.clear(GLTFLoader, url);
          disposeModel(scene);
        };
        const constrained = (navigator as Navigator & { deviceMemory?: number })
          .deviceMemory;
        retiring.set(
          url,
          window.setTimeout(
            release,
            constrained && constrained <= 4 ? 0 : 14000,
          ),
        );
      }
    };
  }, [evict, gl, hideOriginalCliff, onReady, onRelease, scene, url]);

  return (
    <group position={origin}>
      <primitive object={scene} />
    </group>
  );
}
