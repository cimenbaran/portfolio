import * as THREE from 'three';
import { ZONES } from './data.js';

// ── Animation state (module-level) ────────────────────────────────────────────
let _windmillBladeGroups = [];
let _windmillSpeed = 0.5;
let _windmillBoostTimer = 0;

let _cloudGroups = [];

let _riverCurve = null;
let _riverMesh  = null;

let _waterfallSlabs = [];
let _waterfallTop   = 6;
let _waterfallBot   = 0.22;
let _wfX = -36, _wfZ = -26;

let _boatGroup    = null;
let _boatProgress = 0.05;

let _lampEntries = []; // { glowMesh, on }

let _orbitSpheres = []; // { mesh, radius, speed, phase, pivotY }

// ── Exports for main.js ───────────────────────────────────────────────────────
export function setWindmillBoost() { _windmillBoostTimer = 5; }
export function toggleLamp(entry) {
  entry.on = !entry.on;
  entry.glowMesh.material.emissive.setHex(entry.on ? 0x6B4A00 : 0x000000);
  entry.glowMesh.material.color.setHex(entry.on ? 0xFFD080 : 0x886644);
  return entry.on;
}
export function getLamps() { return _lampEntries; }

// ── Material helpers ──────────────────────────────────────────────────────────
const mat   = (color, emissive = 0) =>
  new THREE.MeshPhongMaterial({ color, emissive, flatShading: true });
const matT  = (color, opacity = 0.82) =>
  new THREE.MeshPhongMaterial({ color, flatShading: false, transparent: true, opacity, side: THREE.DoubleSide });

// ── Ground ────────────────────────────────────────────────────────────────────
function buildGround(scene) {
  const geo = new THREE.PlaneGeometry(100, 100, 28, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const d = Math.sqrt(x * x + y * y);
    if (d > 20) pos.setZ(i, (Math.random() - 0.5) * 0.6);
  }
  geo.computeVertexNormals();
  const groundMat = new THREE.MeshPhongMaterial({
    color: 0x8AAE68,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
  const mesh = new THREE.Mesh(geo, groundMat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// ── Paths ─────────────────────────────────────────────────────────────────────
function buildPaths(scene) {
  const pathMat = mat(0xC4A882);
  // Four diagonal paths from center to each zone
  const angles = [Math.PI * 0.75, Math.PI * 0.25, -Math.PI * 0.75, -Math.PI * 0.25];
  angles.forEach(angle => {
    const geo = new THREE.BoxGeometry(1.4, 0.06, 19);
    const mesh = new THREE.Mesh(geo, pathMat);
    mesh.rotation.y = angle;
    mesh.position.set(Math.cos(angle + Math.PI / 2) * 9.5, 0.08, Math.sin(angle + Math.PI / 2) * 9.5);
    scene.add(mesh);
  });
}

// ── Zone platform ─────────────────────────────────────────────────────────────
function zonePlatform(color) {
  const geo  = new THREE.BoxGeometry(13, 0.25, 13);
  const mesh = new THREE.Mesh(geo, mat(color));
  mesh.position.y = 0.125; // bottom face sits exactly on ground — no penetration
  mesh.receiveShadow = true;
  return mesh;
}

// ── River ─────────────────────────────────────────────────────────────────────
function buildRiver(scene) {
  _riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-42, 0.22, -28),
    new THREE.Vector3(-28, 0.22, -22),
    new THREE.Vector3(-25, 0.22, -10),
    new THREE.Vector3(-23, 0.22,  0),
    new THREE.Vector3(-25, 0.22,  12),
    new THREE.Vector3(-28, 0.22,  22),
    new THREE.Vector3(-24, 0.22,  42),
  ]);

  const segments = 80;
  const pts = _riverCurve.getPoints(segments);
  const positions = [], indices = [];

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const next = pts[Math.min(i + 1, pts.length - 1)];
    const prev = pts[Math.max(i - 1, 0)];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const right   = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const w = 2.2 + Math.sin(i * 0.3) * 0.4;

    positions.push(
      p.x - right.x * w, p.y, p.z - right.z * w,
      p.x + right.x * w, p.y, p.z + right.z * w
    );
    if (i > 0) {
      const b = (i - 1) * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  _riverMesh = new THREE.Mesh(geo, matT(0x4A9EC8, 0.88));
  _riverMesh.receiveShadow = true;
  scene.add(_riverMesh);
}

// ── Waterfall ─────────────────────────────────────────────────────────────────
function buildWaterfall(scene) {
  const wx = -36, wz = -26;
  _waterfallTop = 6;
  _waterfallBot = 0.12;
  const height  = _waterfallTop - _waterfallBot;

  // Rock cliff behind waterfall
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 3), mat(0x9A8878));
  cliff.position.set(wx - 1, 3.5, wz - 2);
  cliff.castShadow = true;
  scene.add(cliff);
  const cliff2 = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 2), mat(0x8A7868));
  cliff2.position.set(wx + 1.5, 2.5, wz - 1);
  scene.add(cliff2);

  // Mist pool at base
  const mistPool = new THREE.Mesh(new THREE.CircleGeometry(2.5, 8), matT(0xA8D8F0, 0.55));
  mistPool.rotation.x = -Math.PI / 2;
  mistPool.position.set(wx, 0.25, wz + 0.5);
  scene.add(mistPool);

  // Horizontal slab waterfall — each slab travels top→bottom and loops
  _wfX = wx; _wfZ = wz;
  const SLABS = 28;
  const slabColors = [0xC8EEFF, 0xAADDFF, 0xBBE8FF];
  for (let i = 0; i < SLABS; i++) {
    const w  = 1.8 + (i % 3) * 0.2;
    const dz = (i % 3) * 0.15;
    const geo = new THREE.BoxGeometry(w, 0.22, 0.1 + dz);
    const slabMat = new THREE.MeshPhongMaterial({
      color: slabColors[i % 3],
      emissive: 0x0A3050,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.55 + (i % 4) * 0.1,
      flatShading: true,
      depthWrite: false,
    });
    const slab = new THREE.Mesh(geo, slabMat);
    slab.userData.wfPhase   = i / SLABS;          // stagger start positions
    slab.userData.wfBaseOp  = slabMat.opacity;
    slab.userData.wfXWobble = (Math.random() - 0.5) * 0.18;
    scene.add(slab);
    _waterfallSlabs.push(slab);
  }

  // Foam rocks at base
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25 + Math.random() * 0.2, 0), mat(0xCCBBAA));
    r.position.set(wx + (Math.random() - 0.5) * 3, 0.28, wz + (Math.random() - 0.5) * 2 + 0.5);
    scene.add(r);
  }
}

// ── Boat ──────────────────────────────────────────────────────────────────────
function buildBoat(scene) {
  _boatGroup = new THREE.Group();

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 2.4), mat(0xB87848));
  hull.position.y = 0.22;
  _boatGroup.add(hull);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.5), mat(0x8A5830));
  rim.position.y = 0.5;
  _boatGroup.add(rim);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), mat(0x7A5828));
  mast.position.y = 1.5;
  _boatGroup.add(mast);

  const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), matT(0xF5E8C8, 0.9));
  sail.position.set(0.4, 1.6, 0);
  sail.rotation.y = Math.PI / 2;
  _boatGroup.add(sail);

  _boatGroup.userData.interactable  = true;
  _boatGroup.userData.interactType  = 'boat';
  _boatGroup.userData.interactLabel = 'Boat';
  _boatGroup.traverse(c => {
    if (c.isMesh) {
      c.userData.interactable  = true;
      c.userData.interactType  = 'boat';
      c.userData.groupRef      = _boatGroup;
    }
  });

  scene.add(_boatGroup);
}

// ── Windmill ──────────────────────────────────────────────────────────────────
function buildWindmill(scene, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 5.5, 6), mat(0xD4B896));
  tower.position.y = 2.75;
  tower.castShadow = true;
  group.add(tower);

  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.32, 5, 4), mat(0xB89060));
  hub.position.y = 5.6;
  group.add(hub);

  // Blade group
  const bladeGroup = new THREE.Group();
  bladeGroup.position.y = 5.6;
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 0.1), mat(0xF0E4C8));
    blade.position.y = 1.35;
    arm.add(blade);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.08), mat(0xD4C8A0));
    tip.position.y = 2.7;
    arm.add(tip);
    bladeGroup.add(arm);
  }
  group.add(bladeGroup);
  _windmillBladeGroups.push(bladeGroup);

  // Base stone
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.4, 6), mat(0xAA9880));
  base.position.y = 0.2;
  group.add(base);

  group.userData.interactable  = true;
  group.userData.interactType  = 'windmill';
  group.userData.interactLabel = 'Windmill';
  group.traverse(c => {
    if (c.isMesh) {
      c.userData.interactable = true;
      c.userData.interactType = 'windmill';
      c.userData.groupRef     = group;
      c.castShadow = true;
    }
  });

  scene.add(group);
}

// ── Lampposts ─────────────────────────────────────────────────────────────────
function buildLamppost(scene, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.5, 6), mat(0x706050));
  post.position.y = 1.75;
  post.castShadow = true;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), mat(0x706050));
  arm.position.set(0, 3.6, 0.35);
  group.add(arm);

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 6), mat(0x504030));
  shade.rotation.x = Math.PI;
  shade.position.set(0, 3.55, 0.7);
  group.add(shade);

  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), new THREE.MeshPhongMaterial({
    color: 0xFFD080,
    emissive: 0x6B4A00,
    flatShading: true,
  }));
  glow.position.set(0, 3.35, 0.7);
  group.add(glow);

  const entry = { glowMesh: glow, on: true };
  _lampEntries.push(entry);

  group.userData.interactable  = true;
  group.userData.interactType  = 'lamppost';
  group.userData.interactLabel = 'Lamppost';
  group.userData.lampEntry     = entry;
  group.traverse(c => {
    if (c.isMesh) {
      c.userData.interactable = true;
      c.userData.interactType = 'lamppost';
      c.userData.groupRef     = group;
    }
  });

  scene.add(group);
}

// ── Bench ─────────────────────────────────────────────────────────────────────
function buildBench(scene, x, z, ry = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = ry;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.55), mat(0xB8905A));
  seat.position.y = 0.55;
  group.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.1), mat(0xA8804A));
  back.position.set(0, 0.9, -0.22);
  group.add(back);

  [-0.7, 0.7].forEach(ox => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.5), mat(0x887050));
    leg.position.set(ox, 0.25, 0);
    group.add(leg);
  });

  group.userData.interactable  = true;
  group.userData.interactType  = 'bench';
  group.userData.interactLabel = 'Bench';
  group.traverse(c => {
    if (c.isMesh) {
      c.userData.interactable = true;
      c.userData.interactType = 'bench';
      c.userData.groupRef     = group;
      c.castShadow = true;
    }
  });

  scene.add(group);
}

// ── Mailbox ───────────────────────────────────────────────────────────────────
function buildMailbox(scene, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), mat(0x705040));
  post.position.y = 0.45;
  group.add(post);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.38), mat(0xD04030));
  body.position.y = 1.1;
  group.add(body);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 0.2, 6, 1, false, 0, Math.PI), mat(0xB83020));
  top.rotation.z = Math.PI / 2;
  top.rotation.y = Math.PI / 2;
  top.position.y = 1.3;
  group.add(top);

  // Flag
  const flagPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 4), mat(0x886644));
  flagPost.position.set(0.3, 1.25, 0);
  group.add(flagPost);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.03), mat(0xF0A030));
  flag.position.set(0.42, 1.48, 0);
  flag.name = 'flag';
  group.add(flag);

  group.userData.interactable  = true;
  group.userData.interactType  = 'mailbox';
  group.userData.interactLabel = 'Mailbox';
  group.traverse(c => {
    if (c.isMesh) {
      c.userData.interactable = true;
      c.userData.interactType = 'mailbox';
      c.userData.groupRef     = group;
      c.castShadow = true;
    }
  });

  scene.add(group);
}

// ── Clouds ────────────────────────────────────────────────────────────────────
function buildClouds(scene) {
  const cloudDefs = [
    { x: -18, y: 22, z: -25, sx: 1.2, startX: -18 },
    { x:  10, y: 20, z: -30, sx: 1.0, startX:  10 },
    { x:  22, y: 24, z:  -8, sx: 1.4, startX:  22 },
    { x:  -5, y: 21, z:  20, sx: 0.9, startX:  -5 },
  ];

  cloudDefs.forEach(def => {
    const group = new THREE.Group();
    const cloudMat = new THREE.MeshPhongMaterial({ color: 0xFFFBF0, flatShading: true });
    const blobs = [[0,0,0,1.6],[1.8,0.3,0,1.2],[-1.6,0.2,0.2,1.1],[0.5,0.7,0,1.0],[-0.6,0.5,-0.3,0.9]];
    blobs.forEach(([bx,by,bz,r]) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * def.sx, 0), cloudMat);
      m.position.set(bx * def.sx, by * def.sx, bz * def.sx);
      group.add(m);
    });
    group.position.set(def.x, def.y, def.z);
    group.userData.startX = def.startX;
    group.userData.driftSpeed = 0.6 + Math.random() * 0.4;
    scene.add(group);
    _cloudGroups.push(group);
  });
}

// ── Orbiting spheres (hub accent) ─────────────────────────────────────────────
function buildOrbitSpheres(scene) {
  const colors = [0xFFB347, 0xFF7A7A, 0x7AD4FF];
  // Mirror the ring definitions in buildHub exactly:
  //   ring i → radius 2.5+i*0.4, rotation.x = π/2+i*0.3, rotation.z = i*0.5
  colors.forEach((c, i) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), mat(c, 0x110800));
    mesh.name = 'orbit';
    scene.add(mesh);
    _orbitSpheres.push({
      mesh,
      radius:  2.5 + i * 0.4,          // matches ring torus radius
      speed:   0.7 + i * 0.28,
      phase:   (i / 3) * Math.PI * 2,
      hubY:    6.2,                     // matches ring position.y in buildHub
      ringRotX: Math.PI / 2 + i * 0.12, // matches ring rotation.x
      ringRotZ: i * 0.22,              // matches ring rotation.z
    });
  });
}

// ── Trees ─────────────────────────────────────────────────────────────────────
function buildTrees(scene) {
  const positions = [
    [-5,-20],[3,-22],[-22,3],[-20,-5],[22,-4],[20,5],
    [-4,22],[5,20],[-8,-8],[8,-8],[-8,8],[8,8],
    [-30,5],[30,-6],[0,-30],[0,30],
    [-12,0],[12,0],[0,-12],[0,12],
    [-32,12],[-32,-10],[32,10],[32,-12],
    [-10,28],[10,-28],[-28,10],[28,-10],
    [-18,-22],[18,22],
  ];
  positions.forEach(([x,z]) => {
    const s = 0.7 + Math.random() * 0.65;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.2, 5), mat(0x8B6040));
    trunk.position.set(x, 0.72, z);
    trunk.castShadow = true;
    scene.add(trunk);
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.9*s, 2.2*s, 5), mat(0x5E8C4A));
    foliage.position.set(x, 1.3+1.1*s, z);
    foliage.castShadow = true;
    scene.add(foliage);
    const foliage2 = new THREE.Mesh(new THREE.ConeGeometry(0.65*s, 1.6*s, 5), mat(0x4E7840));
    foliage2.position.set(x, 2+1.7*s, z);
    scene.add(foliage2);
  });
}

// ── Rocks ─────────────────────────────────────────────────────────────────────
function buildRocks(scene) {
  const rockSpots = [[-30,-18,-20,-14],[-24,-10,-26,-6],[-26,14,-28,22],[18,-24,22,-20]];
  rockSpots.forEach(([x1,z1,x2,z2]) => {
    for (let i = 0; i < 4; i++) {
      const x = x1 + Math.random()*(x2-x1);
      const z = z1 + Math.random()*(z2-z1);
      const s = 0.2 + Math.random()*0.35;
      const r = new THREE.Mesh(new THREE.IcosahedronGeometry(s,0), mat(0xAA9888));
      r.position.set(x, s*0.5, z);
      r.rotation.set(Math.random(),Math.random(),Math.random());
      r.castShadow = true;
      scene.add(r);
    }
  });
}

// ── Zone meta ─────────────────────────────────────────────────────────────────
function setZoneMeta(group, zone) {
  group.userData.zoneId     = zone.id;
  group.userData.zoneLabel  = zone.label;
  group.userData.zoneTarget = new THREE.Vector3(zone.position.x, 0, zone.position.z);
  group.traverse(child => {
    if (child.isMesh) {
      child.userData.zoneId     = zone.id;
      child.userData.zoneLabel  = zone.label;
      child.userData.zoneTarget = group.userData.zoneTarget;
      child.castShadow = true;
    }
  });
}

// ── Zone buildings (unchanged designs, kept compact) ─────────────────────────
function buildHub(scene, zone) {
  const group = new THREE.Group();
  group.position.set(zone.position.x, 0, zone.position.z);

  const plat = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, 0.5, 8), mat(0xF2D399));
  plat.receiveShadow = true;
  group.add(plat);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 5, 6), mat(0xD4943A));
  pillar.position.y = 2.75;
  group.add(pillar);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), mat(0xFFB347, 0x221100));
  gem.position.y = 6.2;
  gem.name = 'gem';
  group.add(gem);

  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5+i*0.4, 0.06, 4, 16), mat(0xD4943A));
    ring.rotation.x = Math.PI/2 + i*0.12;
    ring.rotation.z = i*0.22;
    ring.position.y = 6.2;
    group.add(ring);
  }

  setZoneMeta(group, zone);
  scene.add(group);
  return group;
}

function buildGameStudio(scene, zone) {
  const group = new THREE.Group();
  group.position.set(zone.position.x, 0, zone.position.z);
  group.add(zonePlatform(0xC45A2E));

  const dark  = mat(0x252535);
  const mid   = mat(0x353548);
  const light = mat(0x484860);

  // ── Left grip ──────────────────────────────────────────────────────
  const gripL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.5, 2.8), dark);
  gripL.position.set(-2.8, 2.875, 0);
  gripL.castShadow = true;
  group.add(gripL);

  // ── Right grip ─────────────────────────────────────────────────────
  const gripR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.5, 2.8), dark);
  gripR.position.set(2.8, 2.875, 0);
  gripR.castShadow = true;
  group.add(gripR);

  // ── Main body (wide upper section) ────────────────────────────────
  const body = new THREE.Mesh(new THREE.BoxGeometry(9, 3.8, 2.8), dark);
  body.position.set(0, 6.9, 0);
  body.castShadow = true;
  group.add(body);

  // Front faceplate (slightly lighter panel)
  const face = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.2, 0.12), mid);
  face.position.set(0, 6.9, 1.42);
  group.add(face);

  // ── Shoulder bumpers ───────────────────────────────────────────────
  const bumpL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 2.8), mid);
  bumpL.position.set(-2.6, 8.9, 0);
  group.add(bumpL);
  const bumpR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 2.8), mid);
  bumpR.position.set(2.6, 8.9, 0);
  group.add(bumpR);

  // Trigger ridges on bumpers
  const trigL = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 0.95), light);
  trigL.position.set(-2.6, 9.42, -0.8);
  group.add(trigL);
  const trigR = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 0.95), light);
  trigR.position.set(2.6, 9.42, -0.8);
  group.add(trigR);

  // ── Front face elements (all at fz, facing +Z toward camera) ──────
  const fz = 1.5;

  // D-pad cross (left)
  const dH = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.62, 0.24), light);
  dH.position.set(-2.5, 6.9, fz);
  group.add(dH);
  const dV = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.0, 0.24), light);
  dV.position.set(-2.5, 6.9, fz);
  group.add(dV);

  // Left analog stick
  const stickGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.28, 10);
  const stickL2 = new THREE.Mesh(stickGeo, light);
  stickL2.rotation.x = Math.PI / 2;
  stickL2.position.set(-1.1, 5.85, fz);
  group.add(stickL2);

  // Right analog stick
  const stickR2 = new THREE.Mesh(stickGeo, light);
  stickR2.rotation.x = Math.PI / 2;
  stickR2.position.set(1.5, 5.85, fz);
  group.add(stickR2);

  // ABXY buttons — diamond layout (right side)
  const btnDefs = [
    { x: 2.5,  y: 6.3,  c: 0x38B838 }, // A  bottom  green
    { x: 3.15, y: 6.9,  c: 0xC02828 }, // B  right   red
    { x: 1.85, y: 6.9,  c: 0x2860C0 }, // X  left    blue
    { x: 2.5,  y: 7.5,  c: 0xC8B820 }, // Y  top     yellow
  ];
  btnDefs.forEach(({ x, y, c }) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 9), mat(c));
    btn.rotation.x = Math.PI / 2;
    btn.position.set(x, y, fz);
    group.add(btn);
  });

  // Center home button (orange, blinking)
  const home = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 9), mat(0xE8734A, 0x441500));
  home.rotation.x = Math.PI / 2;
  home.position.set(0, 6.9, fz);
  home.name = 'blink';
  group.add(home);

  // Menu / Select small buttons
  [-0.75, 0.75].forEach(ox => {
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 7), mid);
    sm.rotation.x = Math.PI / 2;
    sm.position.set(ox, 7.55, fz);
    group.add(sm);
  });

  // LED row on top of body
  for (let i = -2; i <= 2; i++) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.1, 4, 4), mat(0xE8734A, 0x551500));
    led.position.set(i * 0.85, 8.82, 0.6);
    led.name = 'blink';
    group.add(led);
  }

  setZoneMeta(group, zone);
  scene.add(group);
  return group;
}

function buildStartup(scene, zone) {
  const group = new THREE.Group();
  group.position.set(zone.position.x, 0, zone.position.z);
  group.add(zonePlatform(0xC8A030));

  const main = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.5, 5), mat(0xF0C94A));
  main.position.set(0, 1.875, 0);
  group.add(main);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 5.5), mat(0xC8A030));
  roof.position.set(0, 3.75, 0);
  group.add(roof);

  for (let i = 0; i < 3; i++) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 5.1), mat(0xFFE090));
    glass.position.set(0, 0.8+i*1.2, 0);
    group.add(glass);
  }

  const annex = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2, 3.5), mat(0xE8B840));
  annex.position.set(-3.5, 1.125, 0.5);
  group.add(annex);

  const headsetBody = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.9), mat(0xD4943A));
  headsetBody.position.set(1.5, 5.2, 0);
  headsetBody.name = 'float';
  group.add(headsetBody);

  [-1, 0, 1].filter((_,i) => i !== 1).forEach(side => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,0.3,8), mat(0x1A1010,0x111111));
    lens.rotation.x = Math.PI/2;
    lens.position.set(1.5 + side*0.5, 5.2, -0.6);
    lens.name = 'float';
    group.add(lens);
  });

  setZoneMeta(group, zone);
  scene.add(group);
  return group;
}

function buildEnterprise(scene, zone) {
  const group = new THREE.Group();
  group.position.set(zone.position.x, 0, zone.position.z);
  group.add(zonePlatform(0x7A5CA0));

  const base = new THREE.Mesh(new THREE.BoxGeometry(6.5,1,6.5), mat(0x8A6AB0));
  base.position.y = 0.625;
  group.add(base);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(4,9,4), mat(0xA07CC5));
  tower.position.y = 5.625;
  group.add(tower);

  const top = new THREE.Mesh(new THREE.BoxGeometry(3,2,3), mat(0x8A6AB0));
  top.position.y = 11.125;
  group.add(top);

  const annex = new THREE.Mesh(new THREE.BoxGeometry(3,5.5,3), mat(0x9070BB));
  annex.position.set(-3.2, 3.875, 0.5);
  group.add(annex);

  const light = new THREE.Mesh(new THREE.SphereGeometry(0.18,5,5), mat(0xCC2222, 0x440000));
  light.position.y = 12.5;
  light.name = 'blink';
  group.add(light);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.7,0.08), mat(0xFFE8A0, 0x332200));
      win.position.set(-0.4+col*1.2, 2+row*2, 2.05);
      group.add(win);
    }
  }

  setZoneMeta(group, zone);
  scene.add(group);
  return group;
}

function buildAcademia(scene, zone) {
  const group = new THREE.Group();
  group.position.set(zone.position.x, 0, zone.position.z);
  group.add(zonePlatform(0x52A87A));

  const hall = new THREE.Mesh(new THREE.BoxGeometry(7.5,3,5.5), mat(0x7BC9A0));
  hall.position.set(0, 1.625, 0);
  group.add(hall);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(3,2.2,4), mat(0x6AB890));
  wingL.position.set(-4.8, 1.225, 0.2);
  group.add(wingL);

  const wingR = wingL.clone();
  wingR.position.set(4.8, 1.225, 0.2);
  group.add(wingR);

  const clockTower = new THREE.Mesh(new THREE.CylinderGeometry(1,1.1,8,8), mat(0x5AAA80));
  clockTower.position.set(0, 5.125, 0);
  group.add(clockTower);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5,2.5,8), mat(0x3A8060));
  cone.position.set(0, 9.625, 0);
  group.add(cone);

  const face = new THREE.Mesh(new THREE.CircleGeometry(0.7,12), mat(0xF5EDD8));
  face.position.set(0, 5.5, 1.05);
  group.add(face);

  for (let i = -1; i <= 1; i++) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(1.2,2.5,0.15), mat(0x5AAA80));
    arch.position.set(i*2, 1.25, 2.83);
    group.add(arch);
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,0.15,8,1,false,0,Math.PI), mat(0x5AAA80));
    archTop.rotation.x = Math.PI/2;
    archTop.position.set(i*2, 2.55, 2.83);
    group.add(archTop);
  }

  setZoneMeta(group, zone);
  scene.add(group);
  return group;
}

// ── Main export ───────────────────────────────────────────────────────────────
// ── Background ────────────────────────────────────────────────────────────────
function buildBackground(scene) {
  // Low-poly mountain ring around the perimeter
  const seed = [
    // [angle_fraction, dist, height, radius, segments]
    [0.00, 52, 18, 6, 4], [0.04, 56, 12, 5, 5], [0.08, 50, 22, 7, 4],
    [0.12, 55, 10, 5, 5], [0.17, 52, 16, 6, 4], [0.21, 50, 20, 7, 5],
    [0.25, 54, 13, 5, 4], [0.29, 52, 18, 6, 5], [0.33, 56, 11, 4, 4],
    [0.38, 50, 23, 8, 4], [0.42, 54, 15, 6, 5], [0.46, 52, 19, 7, 4],
    [0.50, 50, 14, 5, 5], [0.54, 55, 21, 7, 4], [0.58, 52, 12, 5, 5],
    [0.63, 50, 17, 6, 4], [0.67, 54, 22, 8, 4], [0.71, 52, 11, 4, 5],
    [0.75, 50, 19, 7, 4], [0.79, 56, 14, 5, 5], [0.83, 52, 20, 7, 4],
    [0.88, 50, 13, 5, 5], [0.92, 54, 18, 6, 4], [0.96, 52, 15, 5, 5],
  ];

  seed.forEach(([af, dist, h, r, segs], idx) => {
    const angle = af * Math.PI * 2;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    // Jagged mountain body
    const geo = new THREE.ConeGeometry(r, h, segs, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const t  = (py + h / 2) / h; // 0 at base, 1 at tip
      if (t > 0.05 && t < 0.92) {  // leave tip and base clean
        const jitter = (1 - t) * r * 0.38;
        pos.setX(i, pos.getX(i) + (((idx * 17 + i * 7) % 11) / 11 - 0.5) * jitter);
        pos.setZ(i, pos.getZ(i) + (((idx * 13 + i * 5) % 11) / 11 - 0.5) * jitter);
      }
    }
    geo.computeVertexNormals();

    const shade = idx % 3;
    const bodyColor = shade === 0 ? 0x6E9A5A : shade === 1 ? 0x7DAA68 : 0x608858;
    const body = new THREE.Mesh(geo, mat(bodyColor));
    body.position.set(x, h / 2, z);
    scene.add(body);

    // Snow cap on taller mountains
    if (h > 14) {
      const snowGeo = new THREE.ConeGeometry(r * 0.32, h * 0.22, segs, 1);
      const snow = new THREE.Mesh(snowGeo, mat(0xEEEEDD));
      snow.position.set(x, h * 0.89, z);
      scene.add(snow);
    }

    // Smaller companion peak nearby
    if (h > 16) {
      const geo2 = new THREE.ConeGeometry(r * 0.55, h * 0.65, segs, 1);
      const b2   = new THREE.Mesh(geo2, mat(bodyColor));
      b2.position.set(x + r * 0.9, h * 0.33, z + r * 0.5);
      scene.add(b2);
    }
  });

  // Sun — large low-poly sphere high in the sky
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5, 6, 5),
    mat(0xFFE060, 0x443000)
  );
  sunMesh.position.set(-38, 68, -52);
  scene.add(sunMesh);

  // Sun halo ring
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(7.5, 1.2, 5, 12),
    mat(0xFFB828, 0x221000)
  );
  halo.position.copy(sunMesh.position);
  halo.rotation.x = 0.3;
  halo.rotation.z = 0.2;
  scene.add(halo);

  // Distant low-poly hills (softer shapes between mountains and map edge)
  const hillAngles = [0.1, 0.28, 0.45, 0.62, 0.78, 0.91];
  hillAngles.forEach((af, i) => {
    const angle = af * Math.PI * 2;
    const dist  = 36 + (i % 3) * 3;
    const h     = 4 + (i % 4) * 1.5;
    const hill  = new THREE.Mesh(
      new THREE.SphereGeometry(h * 1.1, 5, 4),
      mat(i % 2 === 0 ? 0x7EAA60 : 0x6E9A52)
    );
    hill.scale.y = 0.45;
    hill.position.set(Math.cos(angle) * dist, h * 0.2, Math.sin(angle) * dist);
    scene.add(hill);
  });
}

export function createWorld(scene) {
  buildGround(scene);
  buildBackground(scene);
  buildPaths(scene);
  buildRiver(scene);
  buildWaterfall(scene);
  buildBoat(scene);
  buildClouds(scene);
  buildOrbitSpheres(scene);

  // Lampposts along diagonal paths
  buildLamppost(scene, -7.5, -7.5);
  buildLamppost(scene,  7.5, -7.5);
  buildLamppost(scene, -7.5,  7.5);
  buildLamppost(scene,  7.5,  7.5);

  // Windmill near academia
  buildWindmill(scene, 20, 22);

  // Bench + mailbox near hub
  buildBench(scene,  4.5, 4, -Math.PI * 0.25);
  buildBench(scene, -4.5, 4,  Math.PI * 0.25);
  buildMailbox(scene, 6.5, -1);

  buildTrees(scene);
  buildRocks(scene);

  const zoneMap = {};
  ZONES.forEach(zone => {
    let group;
    if      (zone.id === 'hub')        group = buildHub(scene, zone);
    else if (zone.id === 'gameStudio') group = buildGameStudio(scene, zone);
    else if (zone.id === 'startup')    group = buildStartup(scene, zone);
    else if (zone.id === 'enterprise') group = buildEnterprise(scene, zone);
    else if (zone.id === 'academia')   group = buildAcademia(scene, zone);
    if (group) zoneMap[zone.id] = group;
  });

  return { zoneMap };
}

// ── Tick ──────────────────────────────────────────────────────────────────────
export function tickWorld(scene, t, delta) {
  // Windmill
  const currentSpeed = _windmillSpeed + (_windmillBoostTimer > 0 ? 2.5 : 0);
  _windmillBladeGroups.forEach(g => { g.rotation.z += currentSpeed * delta; });
  if (_windmillBoostTimer > 0) _windmillBoostTimer -= delta;

  // Hub gem + floating objects
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    if (obj.name === 'gem')   obj.rotation.y = t * 0.8;
    if (obj.name === 'float') obj.position.y += Math.sin(t * 1.5 + obj.id * 0.7) * 0.0018;
    if (obj.name === 'blink') {
      obj.material.emissive.setHex(Math.sin(t * 3) > 0 ? 0x440000 : 0x000000);
    }
  });

  // Orbiting spheres — follow each ring's tilted plane (XYZ Euler order)
  _orbitSpheres.forEach(o => {
    const angle = t * o.speed + o.phase;
    // Point in ring's default XY local space
    const lx = Math.cos(angle) * o.radius;
    const ly = Math.sin(angle) * o.radius;
    // Apply rotation.x around X axis
    const rx = o.ringRotX;
    const ax_y = ly * Math.cos(rx);
    const ax_z = ly * Math.sin(rx);
    // Apply rotation.z around Z axis (XYZ order: X before Z)
    const rz = o.ringRotZ;
    const wx = lx * Math.cos(rz) - ax_y * Math.sin(rz);
    const wy = lx * Math.sin(rz) + ax_y * Math.cos(rz);
    const wz = ax_z;
    o.mesh.position.set(wx, o.hubY + wy, wz);
  });

  // Clouds drift
  _cloudGroups.forEach(g => {
    g.position.x -= g.userData.driftSpeed * delta;
    g.position.z += g.userData.driftSpeed * 0.3 * delta;
    if (g.position.x < -55) {
      g.position.x = 55;
      g.position.z = g.userData.startX * 0.8;
    }
  });

  // River shimmer
  if (_riverMesh) {
    _riverMesh.material.emissive.setHex(0);
    const shimmer = 0.05 + Math.sin(t * 0.8) * 0.03;
    _riverMesh.material.color.setRGB(0.29 + shimmer, 0.62 + shimmer, 0.78 + shimmer);
  }

  // Waterfall slabs — travel top→bottom, loop, fade at edges
  const wfH    = _waterfallTop - _waterfallBot;
  const wfSpeed = 2.6; // units per second
  _waterfallSlabs.forEach(slab => {
    slab.userData.wfPhase = (slab.userData.wfPhase + (delta * wfSpeed) / wfH) % 1;
    const p = slab.userData.wfPhase;
    slab.position.y = _waterfallTop - p * wfH;
    slab.position.x = _wfX + slab.userData.wfXWobble * Math.sin(p * Math.PI * 2.5);
    slab.position.z = _wfZ;
    // Fade in from top, hold opaque in middle, fade out at bottom
    const fade = Math.min(p * 8, 1) * Math.min((1 - p) * 8, 1);
    slab.material.opacity = slab.userData.wfBaseOp * fade;
  });

  // Boat along river
  if (_boatGroup && _riverCurve) {
    _boatProgress = (_boatProgress + delta * 0.018) % 1;
    const bp = _riverCurve.getPoint(_boatProgress);
    const bt = _riverCurve.getTangentAt(_boatProgress);
    _boatGroup.position.set(bp.x, bp.y + 0.28 + Math.sin(t * 1.1) * 0.04, bp.z);
    _boatGroup.rotation.y = Math.atan2(bt.x, bt.z);
  }

  // Lamp pulse (subtle warm glow variation)
  _lampEntries.forEach(({ glowMesh, on }) => {
    if (on) {
      const pulse = 0.4 + Math.sin(t * 2.5 + glowMesh.id) * 0.08;
      glowMesh.material.emissiveIntensity = pulse;
    }
  });
}
