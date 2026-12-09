import { Group, Mesh, Quaternion, Sphere, Vector3 } from 'three';
import type { DistrictId } from '../content/museum';
import { toWorld } from '../navigation/waypoints';
import type { Position } from '../navigation/waypoints';
import { Fabrication, fabricationPalette } from './museumKineticHardware';

export type KineticLocation = DistrictId | 'plaza';

type Mechanism = {
  name: string;
  position: Position;
  radius: number;
  boundsOffset?: Position;
  stationary: Fabrication;
  moving: Fabrication;
  pose: (part: Group, seconds: number) => void;
};

const yAxis = new Vector3(0, 1, 0);
const cycle = (seconds: number, period: number, offset = 0) =>
  Math.sin(seconds * ((2 * Math.PI) / period) + offset);

function plaza(): Mechanism {
  const axis = new Vector3(0.28, 0.93, -0.3).normalize();
  const vertical = axis.toArray();
  const initial = new Quaternion().setFromUnitVectors(yAxis, axis);
  const stationary = new Fabrication();
  const moving = new Fabrication();
  stationary.pin('frame', [-0.043, -0.14, 0.046], [0.043, 0.14, -0.046], 0.082);
  stationary.ring('bronze', [0, 0, 0], 0.103, 0.018, vertical);
  moving.ring('bronze', [0, 0, 0], 0.69, 0.027, [0, 1, 0]);
  moving.pin('steel', [-0.69, 0, 0], [0.69, 0, 0], 0.026);
  for (const side of [-1, 1]) {
    moving.pin(
      'bronze',
      [side * 0.61, -0.042, 0],
      [side * 0.61, 0.042, 0],
      0.063,
      8,
    );
    moving.pin(
      'amber',
      [side * 0.61, 0.043, 0],
      [side * 0.61, 0.057, 0],
      0.039,
      8,
    );
  }
  return {
    name: 'Plaza Kinetic Armature',
    position: [7, 2.44, 19],
    radius: 0.78,
    stationary,
    moving,
    pose(part, seconds) {
      part.quaternion.copy(initial);
      part.rotateY(0.48 + seconds * 0.18);
    },
  };
}

function gallery(): Mechanism {
  // The reading head moves along the existing cutaway sample tray.
  const stationary = new Fabrication();
  const moving = new Fabrication();
  for (const side of [-1, 1]) {
    const x = side * 0.284;
    stationary.pin('bronze', [x, 0.041, -1.12], [x, 0.041, 1.12], 0.014);
    for (const z of [-1.08, 0, 1.08]) {
      stationary.box('frame', [x, 0.023, z], [0.081, 0.047, 0.062]);
    }
    moving.box('frame', [x, 0.128, 0], [0.112, 0.193, 0.096]);
    moving.pin('bronze', [x, 0.155, 0.048], [x, 0.155, 0.056], 0.019, 8);
  }
  moving.box('steel', [0, 0.228, 0], [0.638, 0.048, 0.082]);
  moving.box('frame', [0, 0.193, 0], [0.104, 0.036, 0.114]);
  moving.box('amber', [0, 0.192, 0.057], [0.077, 0.015, 0.011]);
  return {
    name: 'Central Gallery material reader',
    position: [-2, 2.296, -7.6],
    radius: 1.22,
    stationary,
    moving,
    pose(part, seconds) {
      part.position.z = 0.938 * cycle(seconds, 11.2, 0.7);
    },
  };
}

function ai(): Mechanism {
  // A traversal instrument references image restoration without visualizing results.
  const stationary = new Fabrication();
  const moving = new Fabrication();
  for (const x of [-1.115, 1.115]) {
    stationary.box('frame', [x, -0.021, -0.055], [0.036, 1.34, 0.051]);
    stationary.box('bronze', [x, -0.679, -0.055], [0.106, 0.039, 0.104]);
  }
  for (const y of [-0.66, 0.654]) {
    stationary.pin('bronze', [-1.137, y, 0], [1.137, y, 0], 0.013);
    for (const side of [-1, 1]) {
      stationary.box('frame', [side * 1.116, y, -0.031], [0.059, 0.052, 0.101]);
    }
    moving.box('frame', [0, y, 0], [0.105, 0.053, 0.061]);
  }
  moving.box('steel', [0, 0, 0], [0.026, 1.307, 0.032]);
  moving.box('frame', [0, 0.182, 0.017], [0.087, 0.169, 0.045]);
  moving.box('cool', [0, 0.177, 0.041], [0.014, 0.113, 0.011]);
  return {
    name: 'AI Lab optical carriage',
    position: [-3.75, 1.85, -2.555],
    radius: 1.36,
    stationary,
    moving,
    pose(part, seconds) {
      part.position.x = 1.015 * cycle(seconds, 10.8, -0.64);
    },
  };
}

function graphics(): Mechanism {
  // A camera head travels above the linked world frames on a compact aluminum rail.
  const stationary = new Fabrication();
  const moving = new Fabrication();
  stationary.box('frame', [0, 0.052, 0], [2.94, 0.057, 0.087]);
  stationary.pin('steel', [-1.44, 0.044, 0.045], [1.44, 0.044, 0.045], 0.012);
  for (const x of [-1.37, 1.37]) {
    stationary.pin('bronze', [x, -1.24, -0.41], [x, 0.015, -0.41], 0.025);
    stationary.pin('frame', [x, 0.015, -0.41], [x, 0.053, 0], 0.019);
    stationary.box('frame', [x, -1.248, -0.41], [0.146, 0.043, 0.101]);
  }
  moving.box('frame', [0, 0.017, 0], [0.205, 0.12, 0.136]);
  moving.box('bronze', [0, -0.1, 0.02], [0.152, 0.105, 0.121]);
  moving.pin('steel', [0, -0.109, 0.061], [0, -0.128, 0.125], 0.053);
  moving.pin('cool', [0, -0.127, 0.124], [0, -0.131, 0.131], 0.037);

  // A second carriage reads the point-sample display in the opposite sightline.
  const scanner = [7.72, -0.064, -2.65] as const;
  const at = (x: number, y: number, z: number): Position => [
    scanner[0] + x,
    scanner[1] + y,
    scanner[2] + z,
  ];
  stationary.box('frame', at(0, 0.052, -0.03), [2.59, 0.059, 0.088]);
  stationary.pin(
    'bronze',
    at(-1.23, 0.048, 0.056),
    at(1.23, 0.048, 0.056),
    0.015,
  );
  for (const x of [-1.085, 1.085]) {
    stationary.box('steel', at(x, 0.043, -0.186), [0.076, 0.046, 0.45]);
  }
  moving.box('frame', at(0, 0.036, 0.029), [0.226, 0.117, 0.16]);
  moving.box('steel', at(0, -0.046, 0.046), [0.156, 0.09, 0.119]);
  moving.pin('cool', at(0, -0.073, 0.053), at(0, -0.104, 0.059), 0.044);
  moving.box('cool', at(0, -0.023, 0.105), [0.104, 0.024, 0.013]);
  return {
    name: 'Graphics Studio tracking camera',
    position: [-5.8, 2.358, -1.368],
    radius: 5.57,
    boundsOffset: [3.86, -0.21, -1.325],
    stationary,
    moving,
    pose(part, seconds) {
      part.position.x = 1.145 * cycle(seconds, 13.8, 0.46);
    },
  };
}

function software(): Mechanism {
  // The engraved bus ties the chassis together. The indicator is illustrative.
  const stationary = new Fabrication();
  const moving = new Fabrication();
  stationary.box('frame', [0, 0.018, 0], [3.97, 0.06, 0.147]);
  for (const z of [-0.061, 0.062]) {
    stationary.pin('bronze', [-1.98, 0.052, z], [1.98, 0.052, z], 0.012);
  }
  for (const x of [-1.89, -1.43, 0, 1.43, 1.89]) {
    stationary.box('bronze', [x, -0.042, 0], [0.062, 0.086, 0.166]);
  }
  moving.box('frame', [0, 0.073, 0], [0.36, 0.066, 0.129]);
  moving.box('steel', [0, 0.129, 0], [0.305, 0.056, 0.113]);
  moving.box('cool', [-0.043, 0.159, 0.026], [0.177, 0.009, 0.039]);
  moving.box('cool', [0, 0.131, 0.064], [0.203, 0.029, 0.015]);
  return {
    name: 'Software Center routing indicator',
    position: [-5.1, 1.185, -1.634],
    radius: 2.07,
    stationary,
    moving,
    pose(part, seconds) {
      part.position.x = 1.77 * cycle(seconds, 10.6, -0.71);
    },
  };
}

function product(): Mechanism {
  // An orbital survey head passes around the existing architectural tour maquette.
  const stationary = new Fabrication();
  const moving = new Fabrication();
  stationary.ring('bronze', [0, 0, 0], 0.94, 0.018, [0, 1, 0]);
  for (const x of [-0.945, 0.945]) {
    stationary.pin(
      'frame',
      [x * 1.31, -1.026, -0.13],
      [x * 1.22, -0.036, -0.044],
      0.024,
    );
    stationary.pin('bronze', [x * 1.22, -0.036, -0.044], [x, 0, 0], 0.019);
    stationary.box('frame', [x * 1.31, -1.011, -0.13], [0.118, 0.036, 0.127]);
  }
  moving.box('frame', [0, 0.039, 0.94], [0.174, 0.084, 0.12]);
  moving.pin('steel', [0, 0.018, 0.94], [0, -0.061, 0.905], 0.061, 12);
  moving.pin('amber', [0, -0.053, 0.906], [0, -0.067, 0.9], 0.039, 10);
  return {
    name: 'Innovation Hub survey head',
    position: [-3.85, 2.169, -2.85],
    radius: 1.48,
    stationary,
    moving,
    pose(part, seconds) {
      part.rotation.y = 0.72 + seconds * 0.29;
    },
  };
}

function research(): Mechanism {
  // A small two-axis optical stage sits on the eye-tracking concept display.
  const stationary = new Fabrication();
  const moving = new Fabrication();
  stationary.pin('frame', [0, -0.542, 0], [0, -0.375, 0], 0.098);
  stationary.pin('bronze', [0, -0.404, 0], [0, -0.045, 0], 0.036);
  stationary.pin('frame', [0, -0.06, 0], [0, 0.015, 0], 0.067);
  moving.pin('steel', [0, 0, -0.136], [0, 0, 0.101], 0.115, 18);
  moving.ring('bronze', [0, 0, 0.116], 0.103, 0.023, [0, 0, 1]);
  moving.pin('frame', [0, 0, 0.101], [0, 0, 0.121], 0.086, 18);
  moving.ring('cool', [0, 0, 0.127], 0.064, 0.009, [0, 0, 1]);
  moving.pin('steel', [0, 0, 0.122], [0, 0, 0.138], 0.029);
  return {
    name: 'Research Center optical stage',
    position: [-4.2, 2.182, -1.365],
    radius: 0.59,
    stationary,
    moving,
    pose(part, seconds) {
      part.rotation.set(
        -0.17 + 0.24 * cycle(seconds, 12, -0.26),
        0.56 * cycle(seconds, 9.5, 0.65),
        0,
      );
    },
  };
}

const mechanisms = {
  plaza,
  gallery,
  ai,
  graphics,
  software,
  product,
  research,
};

export function createKineticModel(location: KineticLocation) {
  const { name, position, radius, boundsOffset, stationary, moving, pose } =
    mechanisms[location]();
  const palette = fabricationPalette();
  const root = new Group();
  root.name = name;
  root.position.set(
    ...(location === 'plaza' ? position : toWorld(location, position)),
  );
  if (location === 'plaza') root.userData.basinReflection = true;
  const body = stationary.build(`${name} housing`, palette);
  const mover = moving.build(`${name} motion`, palette);
  root.add(body, mover);
  pose(mover, 0);
  const center = root.position.clone();
  if (boundsOffset) center.add(new Vector3(...boundsOffset));
  return {
    root,
    bounds: new Sphere(center, radius),
    pose: (seconds: number) => pose(mover, seconds),
    dispose() {
      root.traverse((part) => {
        if (part instanceof Mesh) part.geometry.dispose();
      });
      for (const material of Object.values(palette)) material.dispose();
    },
  };
}
