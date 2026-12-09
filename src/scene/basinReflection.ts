import { Color, Light, Matrix4, Plane, Vector3, Vector4 } from 'three';
import type {
  Object3D,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

const reflectionLayer = 7;
const surfaceNormal = new Vector3(0, 1, 0);

/** Frame the pool from the viewer's position without depending on their gaze. */
export function frameBasinReflection(
  view: PerspectiveCamera,
  eye: Vector3,
  basin: Vector3,
  radius: number,
) {
  const distance = Math.max(eye.distanceTo(basin), radius + 0.01);
  const paddedRadius = Math.min(radius * 1.17, distance * 0.97);
  view.position.copy(eye);
  view.lookAt(basin);
  view.fov = Math.max(4, (360 / Math.PI) * Math.asin(paddedRadius / distance));
  view.updateProjectionMatrix();
  view.updateMatrixWorld();
}

/** Mirror the view across horizontal water and clip out geometry below it. */
export function aimBasinReflection(
  source: PerspectiveCamera,
  reflected: PerspectiveCamera,
  height: number,
): boolean {
  const eye = source.getWorldPosition(new Vector3());
  if (eye.y <= height + source.near) return false;

  reflected.position.set(eye.x, 2 * height - eye.y, eye.z);
  reflected.up
    .setFromMatrixColumn(source.matrixWorld, 1)
    .reflect(surfaceNormal);
  const direction = source
    .getWorldDirection(new Vector3())
    .reflect(surfaceNormal);
  reflected.lookAt(direction.add(reflected.position));
  reflected.updateMatrixWorld();
  reflected.near = source.near;
  reflected.far = source.far;
  reflected.layers.set(reflectionLayer);

  const projection = reflected.projectionMatrix.copy(source.projectionMatrix);
  const plane = new Plane(surfaceNormal.clone(), -height).applyMatrix4(
    reflected.matrixWorldInverse,
  );
  // Lengyel's oblique near-plane method keeps screen coordinates unchanged.
  const clip = new Vector4(
    plane.normal.x,
    plane.normal.y,
    plane.normal.z,
    plane.constant,
  );
  const farCorner = new Vector4(
    Math.sign(clip.x),
    Math.sign(clip.y),
    1,
    1,
  ).applyMatrix4(new Matrix4().copy(projection).invert());
  const alignment = clip.dot(farCorner);
  if (!Number.isFinite(alignment) || alignment <= 0.00001) return false;
  clip.multiplyScalar(2 / alignment);
  const p = projection.elements;
  p[2] = clip.x - p[3];
  p[6] = clip.y - p[7];
  p[10] = clip.z - p[11];
  p[14] = clip.w - p[15];
  reflected.projectionMatrixInverse.copy(projection).invert();
  return true;
}

/** Capture a subset of the museum in linear HDR with a transparent background. */
export function captureBasinReflection(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  target: WebGLRenderTarget,
  surfaces: readonly Object3D[],
) {
  const targetBefore = renderer.getRenderTarget();
  const faceBefore = renderer.getActiveCubeFace();
  const mipBefore = renderer.getActiveMipmapLevel();
  const clearColor = renderer.getClearColor(new Color());
  const clearAlpha = renderer.getClearAlpha();
  const { autoClear, autoClearColor, autoClearDepth } = renderer;
  const xrEnabled = renderer.xr.enabled;
  const shadowUpdate = renderer.shadowMap.autoUpdate;
  const shadowPending = renderer.shadowMap.needsUpdate;
  const renderStats = { ...renderer.info.render };
  const background = scene.background;
  const masks = new Map<Object3D, number>();

  function include(object: Object3D) {
    if (masks.has(object)) return;
    masks.set(object, object.layers.mask);
    object.layers.enable(reflectionLayer);
  }

  try {
    surfaces.forEach(include);
    scene.traverseVisible((object) => {
      if (object instanceof Light) include(object);
    });
    scene.background = null;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = false;
    renderer.autoClear = true;
    renderer.autoClearColor = true;
    renderer.autoClearDepth = true;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  } finally {
    masks.forEach((mask, object) => {
      object.layers.mask = mask;
    });
    scene.background = background;
    renderer.xr.enabled = xrEnabled;
    renderer.shadowMap.autoUpdate = shadowUpdate;
    renderer.shadowMap.needsUpdate = shadowPending;
    renderer.autoClear = autoClear;
    renderer.autoClearColor = autoClearColor;
    renderer.autoClearDepth = autoClearDepth;
    renderer.setClearColor(clearColor, clearAlpha);
    renderer.setRenderTarget(targetBefore, faceBefore, mipBefore);
    Object.assign(renderer.info.render, renderStats);
  }
}
