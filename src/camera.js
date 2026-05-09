import * as THREE from 'three';

const OFFSET = new THREE.Vector3(55, 55, 55);
const MAP_LIMIT = 32;

export function setupCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  const d = 24;

  const camera = new THREE.OrthographicCamera(
    -d * aspect, d * aspect, d, -d, 0.1, 500
  );

  const state = {
    d,
    current: new THREE.Vector3(0, 0, 0),
    desired: new THREE.Vector3(0, 0, 0),
  };

  camera.position.copy(state.current).add(OFFSET);
  camera.lookAt(state.current);

  return { camera, state };
}

export function tickCamera(camera, state) {
  state.current.lerp(state.desired, 0.07);
  camera.position.copy(state.current).add(OFFSET);
  camera.lookAt(state.current);
}

export function focusZone(state, pos) {
  state.desired.set(pos.x, 0, pos.z);
}

export function resetCamera(state) {
  state.desired.set(0, 0, 0);
}

// Drag panning — call with raw pixel deltas each mousemove
export function panCamera(camera, state, dx, dy) {
  // Camera right/up projected onto the XZ ground plane
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up    = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  right.y = 0; right.normalize();
  up.y    = 0; up.normalize();

  const scaleX = (camera.right - camera.left) / window.innerWidth;
  const scaleY = (camera.top - camera.bottom)  / window.innerHeight;

  state.desired.addScaledVector(right, -dx * scaleX);
  state.desired.addScaledVector(up,    dy * scaleY);

  // Clamp to map bounds
  state.desired.x = THREE.MathUtils.clamp(state.desired.x, -MAP_LIMIT, MAP_LIMIT);
  state.desired.z = THREE.MathUtils.clamp(state.desired.z, -MAP_LIMIT, MAP_LIMIT);
}

export function onResize(camera, state) {
  const aspect = window.innerWidth / window.innerHeight;
  camera.left   = -state.d * aspect;
  camera.right  =  state.d * aspect;
  camera.top    =  state.d;
  camera.bottom = -state.d;
  camera.updateProjectionMatrix();
}
