import * as THREE from 'three';
import { setupCamera, tickCamera, focusZone, panCamera, onResize } from './camera.js';
import { createWorld, tickWorld, setWindmillBoost, toggleLamp, getLamps } from './world.js';
import { openPanel, closePanel, showHoverLabel, hideHoverLabel } from './ui.js';

// ── Scene ─────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xFFF4E0);
scene.fog = new THREE.FogExp2(0xFFF4E0, 0.0038);

// ── Renderer ──────────────────────────────────────────────────────────────────
const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ── Camera ────────────────────────────────────────────────────────────────────
const { camera, state: camState } = setupCamera();

// ── Lighting (brighter) ───────────────────────────────────────────────────────
const ambient = new THREE.AmbientLight(0xFFEECC, 1.1);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xFFD580, 1.6);
sun.position.set(25, 45, 15);
sun.castShadow = true;
sun.shadow.mapSize.width  = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.near = 1;
sun.shadow.camera.far  = 130;
sun.shadow.camera.left = sun.shadow.camera.bottom = -55;
sun.shadow.camera.right = sun.shadow.camera.top   =  55;
sun.shadow.bias = -0.001;
scene.add(sun);

const fill = new THREE.DirectionalLight(0xCCE8FF, 0.5);
fill.position.set(-20, 15, -10);
scene.add(fill);

const backFill = new THREE.DirectionalLight(0xFFD8A0, 0.3);
backFill.position.set(10, 5, 30);
scene.add(backFill);

// ── World ─────────────────────────────────────────────────────────────────────
const { zoneMap } = createWorld(scene);
const allMeshes = [];
scene.traverse(obj => { if (obj.isMesh) allMeshes.push(obj); });

// ── Toast ─────────────────────────────────────────────────────────────────────
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(msg, duration = 2800) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), duration);
}

// ── Raycasting helpers ────────────────────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const mouse     = new THREE.Vector2();

function getHitData(clientX, clientY) {
  mouse.x = (clientX / window.innerWidth)  *  2 - 1;
  mouse.y = (clientY / window.innerHeight) * -2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(allMeshes);
  for (const hit of hits) {
    let obj = hit.object;
    while (obj) {
      if (obj.userData?.zoneId || obj.userData?.interactable) return obj;
      obj = obj.parent;
    }
  }
  return null;
}

// ── Interactable handler ──────────────────────────────────────────────────────
function handleInteract(type, groupRef) {
  switch (type) {
    case 'windmill':
      setWindmillBoost();
      showToast('🌀 The windmill spins faster!');
      break;
    case 'bench':
      focusZone(camState, { x: 0, z: 0 });
      openPanel('hub');
      showToast('💼 Open to exciting opportunities');
      break;
    case 'mailbox':
      showToast('📬 cimenbaran@gmail.com', 4000);
      break;
    case 'boat':
      showToast('⛵ A peaceful sail down the river...');
      break;
    case 'lamppost': {
      const lamps = getLamps();
      const entry = groupRef?.userData?.lampEntry;
      if (entry) {
        const isOn = toggleLamp(entry);
        showToast(isOn ? '💡 Lamp switched on' : '🌑 Lamp switched off');
      }
      break;
    }
  }
}

// ── Drag state ────────────────────────────────────────────────────────────────
let isDragging   = false;
let lastMouse    = { x: 0, y: 0 };
let dragDistance = 0;
const DRAG_THRESHOLD = 5;

window.addEventListener('mousedown', e => {
  if (e.target !== canvas) return;
  isDragging   = true;
  dragDistance = 0;
  lastMouse    = { x: e.clientX, y: e.clientY };
});

window.addEventListener('mousemove', e => {
  const dx = e.clientX - lastMouse.x;
  const dy = e.clientY - lastMouse.y;

  if (isDragging) {
    dragDistance += Math.abs(dx) + Math.abs(dy);
    panCamera(camera, camState, dx, dy);
    document.body.style.cursor = 'grabbing';
  } else {
    // Hover label
    const hit = getHitData(e.clientX, e.clientY);
    if (hit?.userData?.zoneId) {
      showHoverLabel(hit.userData.zoneLabel, e.clientX, e.clientY - 16);
      document.body.style.cursor = 'pointer';
    } else if (hit?.userData?.interactable) {
      showHoverLabel(hit.userData.interactLabel ?? 'Interact', e.clientX, e.clientY - 16);
      document.body.style.cursor = 'pointer';
    } else {
      hideHoverLabel();
      document.body.style.cursor = 'grab';
    }
  }

  lastMouse = { x: e.clientX, y: e.clientY };
});

window.addEventListener('mouseup', e => {
  const wasDrag = dragDistance > DRAG_THRESHOLD;
  isDragging = false;
  document.body.style.cursor = 'grab';

  if (!wasDrag) {
    const hit = getHitData(e.clientX, e.clientY);
    if (!hit) return;

    if (hit.userData.zoneId) {
      focusZone(camState, hit.userData.zoneTarget);
      openPanel(hit.userData.zoneId);
    } else if (hit.userData.interactable) {
      handleInteract(hit.userData.interactType, hit.userData.groupRef ?? hit);
    }
  }
});

// ── Bottom nav ────────────────────────────────────────────────────────────────
document.querySelectorAll('#zone-nav button').forEach(btn => {
  btn.addEventListener('click', () => {
    const id    = btn.dataset.zone;
    const group = zoneMap[id];
    if (!group) return;
    focusZone(camState, group.userData.zoneTarget);
    openPanel(id);
  });
});

// ── Intro ─────────────────────────────────────────────────────────────────────
const intro = document.getElementById('intro');
document.getElementById('intro-enter').addEventListener('click', () => {
  intro.classList.add('fade-out');
  setTimeout(() => intro.remove(), 650);
});

// ── Default cursor ────────────────────────────────────────────────────────────
document.body.style.cursor = 'grab';

// ── Animation loop ────────────────────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const t     = clock.getElapsedTime();
  tickCamera(camera, camState);
  tickWorld(scene, t, delta);
  renderer.render(scene, camera);
}
animate();

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  onResize(camera, camState);
  renderer.setSize(window.innerWidth, window.innerHeight);
});
