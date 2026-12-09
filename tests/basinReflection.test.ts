import {
  Color,
  Mesh,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { WebGLRenderer } from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  aimBasinReflection,
  captureBasinReflection,
  frameBasinReflection,
} from '../src/scene/basinReflection';

describe('basin reflection camera', () => {
  it('mirrors the eye and forward direction and clips geometry below water', () => {
    const source = new PerspectiveCamera(47, 1.6, 0.07, 360);
    source.position.set(8, 3.6, 24);
    source.lookAt(5, 1.5, 8);
    source.rotateZ(0.18);
    const reflected = new PerspectiveCamera();

    expect(aimBasinReflection(source, reflected, 0.05)).toBe(true);
    expect(reflected.position.toArray()).toEqual([8, -3.5, 24]);
    const forward = source.getWorldDirection(new Vector3());
    expect(
      reflected
        .getWorldDirection(new Vector3())
        .distanceTo(new Vector3(forward.x, -forward.y, forward.z)),
    ).toBeLessThan(1e-9);

    const aboveWater = new Vector3(7, 0.2, 19).project(reflected);
    const belowWater = new Vector3(7, -0.2, 19).project(reflected);
    expect(aboveWater.z).toBeGreaterThan(-1);
    expect(aboveWater.z).toBeLessThan(1);
    expect(belowWater.z).toBeLessThan(-1);
  });

  it('rejects cameras underneath the surface or inside its near plane', () => {
    const source = new PerspectiveCamera(47, 1.6, 0.07, 360);
    const reflected = new PerspectiveCamera();
    for (const height of [-0.25, 0.05, 0.075]) {
      source.position.set(0, height, 5);
      expect(aimBasinReflection(source, reflected, 0.05)).toBe(false);
    }
  });

  it('frames the whole basin from an eye position without using view rotation', () => {
    const framed = new PerspectiveCamera(12, 1.6, 0.07, 360);
    const reflected = new PerspectiveCamera();
    const center = new Vector3(7, 0.05, 19);
    const eyes = [new Vector3(-25, 44, 117), new Vector3(11, 2.9, 26)];
    for (const eye of eyes) {
      frameBasinReflection(framed, eye, center, 5.49);
      expect(aimBasinReflection(framed, reflected, center.y)).toBe(true);
      expect(center.clone().project(reflected).toArray().slice(0, 2)).toEqual(
        expect.arrayContaining([expect.closeTo(0, 6), expect.closeTo(0, 6)]),
      );
      for (let index = 0; index < 24; index += 1) {
        const angle = (index / 24) * Math.PI * 2;
        const point = center
          .clone()
          .add(new Vector3(Math.cos(angle) * 5.49, 0, Math.sin(angle) * 5.49));
        const projected = point.project(reflected);
        expect(Math.abs(projected.x)).toBeLessThan(1);
        expect(Math.abs(projected.y)).toBeLessThan(1);
      }
    }
  });
});

describe('basin capture renderer state', () => {
  it('restores renderer and scene state even if a capture fails', () => {
    const scene = new Scene();
    const background = new Color('#233444');
    scene.background = background;
    const included = new Mesh();
    const excluded = new Mesh();
    const light = new PointLight();
    included.layers.set(2);
    scene.add(included, excluded, light);
    const camera = new PerspectiveCamera();
    camera.layers.set(7);
    const previousTarget = new WebGLRenderTarget(16, 8);
    const target = new WebGLRenderTarget(8, 4);
    const setClearColor = vi.fn();
    const setRenderTarget = vi.fn();
    const counters = {
      calls: 41,
      triangles: 100,
      points: 0,
      lines: 0,
      frame: 67,
    };
    const clearColor = new Color('#129cb7');
    const renderer = {
      autoClear: false,
      autoClearColor: false,
      autoClearDepth: false,
      xr: { enabled: true },
      shadowMap: { autoUpdate: true, needsUpdate: true },
      info: { render: { ...counters } },
      getRenderTarget: () => previousTarget,
      getActiveCubeFace: () => 2,
      getActiveMipmapLevel: () => 1,
      getClearColor: (output: Color) => output.copy(clearColor),
      getClearAlpha: () => 0.8,
      setClearColor,
      setRenderTarget,
      render: vi.fn(() => {
        expect(scene.background).toBeNull();
        expect(camera.layers.test(included.layers)).toBe(true);
        expect(camera.layers.test(excluded.layers)).toBe(false);
        expect(camera.layers.test(light.layers)).toBe(true);
        expect(renderer.shadowMap.needsUpdate).toBe(false);
        renderer.info.render.calls = 8;
        throw new Error('Reflection render failed');
      }),
    };

    expect(() =>
      captureBasinReflection(
        renderer as unknown as WebGLRenderer,
        scene,
        camera,
        target,
        [included],
      ),
    ).toThrow('Reflection render failed');

    expect(setRenderTarget.mock.calls).toEqual([
      [target],
      [previousTarget, 2, 1],
    ]);
    expect(setClearColor.mock.calls).toEqual([
      [0x000000, 0],
      [clearColor, 0.8],
    ]);
    expect(included.layers.mask).toBe(4);
    expect(light.layers.mask).toBe(1);
    expect(scene.background).toBe(background);
    expect(renderer.info.render).toEqual(counters);
    expect(renderer.xr.enabled).toBe(true);
    expect(renderer.shadowMap).toEqual({ autoUpdate: true, needsUpdate: true });
    expect(renderer.autoClear).toBe(false);
    expect(renderer.autoClearColor).toBe(false);
    expect(renderer.autoClearDepth).toBe(false);
  });
});
