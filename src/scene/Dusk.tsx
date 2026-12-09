import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  EquirectangularReflectionMapping,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { districtOf } from '../navigation/route';
import { useNavigation } from '../navigation/store';
import { assetUrl } from '../runtime/assets';
import { createCloudVolume } from './cloudVolume';
import vertexShader from './dusk.vert?raw';
import fragmentShader from './dusk.frag?raw';

const backdropVertex = /* glsl */ `
  varying vec2 frameUV;
  void main() {
    frameUV = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

const backdropFragment = /* glsl */ `
  uniform sampler2D atmosphereFrame;
  varying vec2 frameUV;
  void main() {
    gl_FragColor = texture2D(atmosphereFrame, frameUV);
    #include <colorspace_fragment>
  }
`;

export function Dusk({ economical = false }: { economical?: boolean }) {
  // The HDR lights the museum materials. The visible sky is integrated along
  // world-space rays.
  const environment = useLoader(HDRLoader, assetUrl('glasshouse-sunset.hdr'));
  const { gl, scene } = useThree();
  const [compact] = useState(
    () => window.matchMedia('(pointer: coarse), (max-width: 680px)').matches,
  );
  const low = compact || economical;
  const [atmosphere] = useState(() => {
    const density = createCloudVolume();
    const buffer = new WebGLRenderTarget(1, 1, {
      type: gl.extensions.has('EXT_color_buffer_float')
        ? HalfFloatType
        : UnsignedByteType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    const geometry = new PlaneGeometry(2, 2);
    const lightPath = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        cloudVolume: { value: density },
        clipToView: { value: new Matrix4() },
        viewToWorld: { value: new Matrix4() },
        eye: { value: new Vector3() },
        wind: { value: new Vector2() },
        steps: { value: 24 },
        detailed: { value: 1 },
      },
    });
    const pass = new Scene();
    const quad = new Mesh(geometry, lightPath);
    quad.frustumCulled = false;
    pass.add(quad);
    return {
      density,
      buffer,
      pose: new Matrix4(),
      projection: new Matrix4(),
      geometry,
      lightPath,
      pass,
      camera: new Camera(),
      lastDraw: -Infinity,
      movement: 0,
    };
  });
  const uniforms = useMemo(
    () => ({ atmosphereFrame: { value: atmosphere.buffer.texture } }),
    [atmosphere],
  );

  useEffect(() => {
    environment.mapping = EquirectangularReflectionMapping;
    scene.environment = environment;
    scene.environmentIntensity = 0.51;
    scene.environmentRotation.set(0, 0.22, 0);
    return () => {
      scene.environment = null;
    };
  }, [environment, scene]);

  useEffect(
    () => () => {
      atmosphere.density.dispose();
      atmosphere.geometry.dispose();
      atmosphere.lightPath.dispose();
      atmosphere.buffer.dispose();
    },
    [atmosphere],
  );

  useFrame(({ camera, size, clock }, delta) => {
    const { arrived, reducedMotion } = useNavigation.getState();
    const indoors = districtOf(arrived) !== null;
    scene.environmentIntensity = MathUtils.damp(
      scene.environmentIntensity,
      indoors ? 0.27 : 0.51,
      4.5,
      delta,
    );
    camera.updateMatrixWorld();
    const scale = Math.min(
      low ? 0.39 : 0.52,
      (low ? 300 : 672) / Math.max(size.width, 1),
      (low ? 325 : 420) / Math.max(size.height, 1),
    );
    const width = Math.max(1, Math.round(size.width * scale));
    const height = Math.max(1, Math.round(size.height * scale));
    const { buffer, lightPath } = atmosphere;
    const resized = buffer.width !== width || buffer.height !== height;
    if (resized) buffer.setSize(width, height);

    const elapsed = clock.elapsedTime;
    if (!reducedMotion) atmosphere.movement += Math.min(delta, 0.05) * 0.27;
    const moving =
      !atmosphere.pose.equals(camera.matrixWorld) ||
      !atmosphere.projection.equals(camera.projectionMatrixInverse);
    const cadence = indoors ? 0.35 : low ? 0.15 : 0.1;
    if (
      !moving &&
      !resized &&
      (reducedMotion || elapsed - atmosphere.lastDraw < cadence)
    )
      return;

    atmosphere.lastDraw = elapsed;
    atmosphere.pose.copy(camera.matrixWorld);
    atmosphere.projection.copy(camera.projectionMatrixInverse);
    lightPath.uniforms.clipToView.value.copy(camera.projectionMatrixInverse);
    lightPath.uniforms.viewToWorld.value.copy(camera.matrixWorld);
    lightPath.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    lightPath.uniforms.wind.value.set(
      atmosphere.movement,
      -atmosphere.movement * 0.36,
    );
    lightPath.uniforms.steps.value = low ? 13 : indoors ? 17 : 27;
    lightPath.uniforms.detailed.value = low || indoors ? 0 : 1;

    const previous = gl.getRenderTarget();
    gl.setRenderTarget(buffer);
    gl.render(atmosphere.pass, atmosphere.camera);
    gl.setRenderTarget(previous);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={backdropVertex}
        fragmentShader={backdropFragment}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
