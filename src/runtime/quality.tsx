import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';

const median = (samples: number[]) => {
  const sorted = samples.slice().sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

export function usePageVisible() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    function update() {
      setVisible(!document.hidden);
    }
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return visible;
}

const statsEnabled =
  new URLSearchParams(window.location.search).get('stats') === '1';

declare global {
  interface Window {
    museumStats?: {
      frameMedianMs: number;
      drawCalls: number;
      triangles: number;
      pixelRatio: number;
      viewport: [number, number];
      tier: 'high' | 'standard' | 'low';
    };
  }
}

export function initialPixelRatio(compact: boolean) {
  return Math.min(window.devicePixelRatio, compact ? 1.25 : 1.65);
}

export function AdaptiveQuality({
  compact,
  ready,
  pixelRatio,
  onPixelRatio,
  lowQuality,
  onLowQuality,
}: {
  compact: boolean;
  ready: boolean;
  pixelRatio: number;
  onPixelRatio: (value: number) => void;
  lowQuality: boolean;
  onLowQuality: () => void;
}) {
  const frames = useRef<number[]>([]);
  const floor = Math.min(initialPixelRatio(compact), compact ? 0.75 : 0.95);
  const ignored = useRef(35);

  useFrame(({ gl, size }, delta) => {
    if (!ready || delta > 0.22) return;
    if (ignored.current > 0) {
      ignored.current -= 1;
      return;
    }

    frames.current.push(delta * 1000);
    if (frames.current.length < 72) return;
    const frameMedianMs = median(frames.current);
    frames.current.length = 0;
    if (statsEnabled) {
      window.museumStats = {
        frameMedianMs,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        pixelRatio: gl.getPixelRatio(),
        viewport: [size.width, size.height],
        tier: lowQuality ? 'low' : compact ? 'standard' : 'high',
      };
    }

    const budget = compact ? 1000 / 30 : 1000 / 60;
    if (frameMedianMs > budget * 1.14) {
      const next = Math.max(floor, pixelRatio - 0.16);
      if (next === pixelRatio) {
        if (!lowQuality) onLowQuality();
        return;
      }
      onPixelRatio(next);
      ignored.current = 20;
    }
  });

  return null;
}
