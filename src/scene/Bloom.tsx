import { useFrame, useThree } from '@react-three/fiber';
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectAttribute,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import { HalfFloatType, Uniform } from 'three';
import { useLayoutEffect, useMemo } from 'react';
import contactShadow from './contact.frag?raw';

export function Bloom() {
  const { gl, scene, camera } = useThree();
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const composer = useMemo(() => {
    const pipeline = new EffectComposer(gl, {
      multisampling: 4,
      frameBufferType: HalfFloatType,
    });
    pipeline.addPass(new RenderPass(scene, camera));
    const contact = new Effect('MuseumContactShadows', contactShadow, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map([
        [
          'museumInverseProjection',
          new Uniform(camera.projectionMatrixInverse),
        ],
      ]),
    });
    pipeline.addPass(
      new EffectPass(
        camera,
        contact,
        new BloomEffect({
          blendFunction: BlendFunction.SCREEN,
          mipmapBlur: true,
          luminanceThreshold: 1.05,
          luminanceSmoothing: 0.39,
          intensity: 0.24,
          radius: 0.72,
        }),
        new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      ),
    );
    return pipeline;
  }, [camera, gl, scene]);

  useLayoutEffect(() => {
    composer.setSize(size.width, size.height, false);
  }, [composer, dpr, size.height, size.width]);

  useLayoutEffect(() => () => composer.dispose(), [composer]);
  useFrame((_, delta) => composer.render(delta), 1);
  return null;
}
