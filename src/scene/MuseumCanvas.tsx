import { Canvas } from '@react-three/fiber';
import { useCallback, useState } from 'react';
import { ACESFilmicToneMapping, NoToneMapping } from 'three';
import { useNavigation } from '../navigation/store';
import {
  introView,
  locationView,
  portraitAspect,
} from '../navigation/waypoints';
import { initialPixelRatio, usePageVisible } from '../runtime/quality';
import { MuseumScene } from './MuseumScene';

export default function MuseumCanvas() {
  const visible = usePageVisible();
  const demoOpen = useNavigation((state) => state.demoOpen);
  const [compact] = useState(
    () => window.matchMedia('(pointer: coarse), (max-width: 680px)').matches,
  );
  const [lowQuality, setLowQuality] = useState(false);
  const reduceEffects = useCallback(() => setLowQuality(true), []);
  const [pixelRatio, setPixelRatio] = useState(() =>
    initialPixelRatio(compact),
  );
  const [firstView] = useState(() => {
    const { motion, location } = useNavigation.getState();
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return motion === 'intro'
      ? introView(aspect < portraitAspect)
      : locationView(location, aspect);
  });

  return (
    <Canvas
      className="museum-world-canvas"
      frameloop={visible && !demoOpen ? 'always' : 'never'}
      shadows={!compact && !lowQuality && 'percentage'}
      dpr={pixelRatio}
      gl={{
        antialias: compact,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: compact ? ACESFilmicToneMapping : NoToneMapping,
      }}
      camera={{
        position: [...firstView.eye],
        fov: firstView.fov ?? 47,
        near: 0.07,
        far: 360,
      }}
      onCreated={({ camera, gl, scene }) => {
        gl.domElement.setAttribute('aria-hidden', 'true');
        camera.lookAt(...firstView.aim);
        if (
          !gl.extensions.has('EXT_color_buffer_float') ||
          gl.capabilities.maxSamples < 2
        ) {
          gl.toneMapping = ACESFilmicToneMapping;
        }
        gl.info.autoReset = false;
        gl.shadowMap.autoUpdate = false;
        gl.domElement.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            useNavigation.getState().setEngine('unavailable');
          },
          { once: true },
        );
        scene.onBeforeRender = () => gl.info.reset();
      }}
    >
      <MuseumScene
        compact={compact}
        lowQuality={lowQuality}
        onLowQuality={reduceEffects}
        pixelRatio={pixelRatio}
        onPixelRatio={setPixelRatio}
      />
    </Canvas>
  );
}
