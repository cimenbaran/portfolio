import { isDistrict, museumLocations } from '../content/museum';
import type { DistrictId, MuseumLocation, ProjectId } from '../content/museum';
import layout from './campus-layout.json';
import { districtOf } from './route';

export type Position = readonly [number, number, number];

export interface View {
  eye: Position;
  aim: Position;
  fov?: number;
}

export const portraitAspect = 0.85;

interface DistrictLayout {
  origin: Position;
  front: number;
  floor: number;
  width: number;
}

export const campusDistricts = Object.keys(layout.districts) as DistrictId[];
export const districtLayout = layout.districts as unknown as Record<
  DistrictId,
  DistrictLayout
>;

export function toWorld(district: DistrictId, point: Position): Position {
  const [x, y, z] = districtLayout[district].origin;
  return [x + point[0], y + point[1], z + point[2]];
}

function worldView(district: DistrictId, view: View): View {
  return {
    ...view,
    eye: toWorld(district, view.eye),
    aim: toWorld(district, view.aim),
  };
}

const intro: View = {
  eye: [-11.9, 2.85, 21.9],
  aim: [-4.35, 3.8, 0],
  fov: 48,
};
const portraitIntro: View = {
  eye: [-10.9, 2.8, 29.3],
  aim: [-7.7, 3.6, 0],
  fov: 48,
};

export function introView(portrait: boolean) {
  return portrait ? portraitIntro : intro;
}

const introMid: View = { eye: [-20.5, 6.3, 34], aim: [-1.5, 3.3, 5] };
const introRise: View = { eye: [-28, 22, 71], aim: [-1, 3.1, 15] };
const plaza: View = { eye: [-25, 44, 117], aim: [0, 2.1, 25], fov: 45 };
// The higher, wider portrait shot leaves room for the outer district labels.
const portraitPlaza: View = { eye: [-5, 141, 110], aim: [0, 3, 15], fov: 78 };

export const exhibits: Partial<Record<ProjectId, Position>> = {
  exhibit: [-4.8, 4.96, -7.7],
  about: [6.75, 2.7, -6.5],
  'image-deblurring': [-3.75, 1.72, -2.65],
  'ct-segmentation': [3.75, 1.72, -2.65],
  teknosa: [-5.8, 2.35, -1.5],
  'ceo-tycoon': [5.73, 2.26, -1.4],
  frostline: [-1.8, 2.43, -4.15],
  'gaussian-splatting': [1.92, 2.6, -4.15],
  'professional-history': [-3.5, 2.75, -2.7],
  clearframe: [-3.85, 1.65, -2.85],
  dotspot: [4, 1.65, -2.85],
  'gaze-eeg': [-4.2, 1.68, -1.4],
  education: [4.2, 1.68, -1.4],
};

const crossLinks: Partial<
  Record<DistrictId, Partial<Record<ProjectId, Position>>>
> = {
  software: { dotspot: [3.9, 2.42, -2.7] },
};

export function exhibitPosition(project: ProjectId, district: DistrictId) {
  if (districtOf(project) === district) return exhibits[project];
  return crossLinks[district]?.[project];
}

const landscapeRoomViews: Record<DistrictId, View> = {
  gallery: { eye: [0.45, 3.2, 1.25], aim: [-2.25, 3.05, -8] },
  ai: { eye: [0, 2.3, 5.11], aim: [0, 2.14, -2], fov: 54 },
  graphics: { eye: [0, 2.45, 5.27], aim: [0, 2.04, -2], fov: 65 },
  software: { eye: [0, 2.35, 5.15], aim: [0, 1.98, -2.3], fov: 53 },
  product: { eye: [0, 2.27, 4.96], aim: [0, 2.06, -2.13], fov: 52 },
  research: { eye: [0, 2.28, 5.0], aim: [0, 2.75, -1.8], fov: 57 },
};

const portraitRoomViews: Record<
  DistrictId,
  { eye: Position; aim: Position; horizontalFov: number }
> = {
  gallery: {
    eye: [0, 3.25, 3.42],
    aim: [0.1, 2.21, -8],
    horizontalFov: 84,
  },
  ai: { eye: [0, 2.35, 5.32], aim: [0, 1.52, -2.9], horizontalFov: 70 },
  graphics: {
    eye: [0, 2.42, 5.36],
    aim: [-0.04, 1.47, -2.85],
    horizontalFov: 94,
  },
  software: {
    eye: [0, 2.32, 5.36],
    aim: [0.12, 1.66, -2.72],
    horizontalFov: 75,
  },
  product: {
    eye: [0, 2.3, 5.32],
    aim: [0.07, 1.55, -2.9],
    horizontalFov: 71,
  },
  research: { eye: [0, 2.31, 5.32], aim: [0, 1.52, -1.55], horizontalFov: 84 },
};

function roomView(district: DistrictId, aspect: number): View {
  if (aspect >= portraitAspect)
    return worldView(district, landscapeRoomViews[district]);

  // Three.js uses vertical FOV. Hold the horizontal framing as phone height changes.
  const { eye, aim, horizontalFov } = portraitRoomViews[district];
  const horizontalHalfAngle = (horizontalFov * Math.PI) / 360;
  const verticalHalfAngle = Math.atan(
    Math.tan(horizontalHalfAngle) / Math.max(aspect, 0.4),
  );
  return worldView(district, {
    eye,
    aim,
    fov: (verticalHalfAngle * 360) / Math.PI,
  });
}

export function locationView(location: MuseumLocation, aspect: number): View {
  const portrait = aspect < portraitAspect;
  if (location === 'plaza') return portrait ? portraitPlaza : plaza;
  if (isDistrict(location)) return roomView(location, aspect);
  if (location === 'exhibit') {
    return portrait
      ? { eye: [-1.25, 3.15, -0.9], aim: [-4.3, 3, -8.2] }
      : { eye: [0.2, 3.24, -0.79], aim: [-2.39, 3.62, -8.32] };
  }

  const district = museumLocations[location].parent;
  const position = exhibits[location];
  if (!position) return roomView(district, aspect);

  const [x, height, z] = position;
  const bespoke: Partial<Record<ProjectId, View>> = portrait
    ? {
        teknosa: { eye: [-3.25, 2.37, 4.55], aim: [-5.77, 0.65, -1.5] },
        'professional-history': {
          eye: [-2.25, 2.42, 3.3],
          aim: [-3.5, 0.76, -2.78],
        },
      }
    : {
        frostline: { eye: [-2.1, 2.4, 1.85], aim: [-0.62, 1.91, -4.2] },
        'professional-history': {
          eye: [-2.2, 2.29, 3.33],
          aim: [-2.13, 1.98, -2.86],
        },
      };
  const override = bespoke[location];
  return worldView(
    district,
    override ?? {
      eye: [x * 0.76, Math.max(2.16, height + 0.22), Math.min(4.32, z + 5.68)],
      aim: [
        x + (portrait ? 0.12 : 1.3),
        height - (portrait ? 1.2 : 0.22),
        z - 0.2,
      ],
    },
  );
}

export function entryViews(district: DistrictId) {
  const { front, floor } = districtLayout[district];
  const view = (depth: number, height: number) =>
    worldView(district, {
      eye: [0, height, depth],
      aim: [0, floor + 1.82, front - 7],
    });
  return {
    inside: view(front - 1.4, floor + 1.82),
    outside: view(front + 2.8, floor + 1.82),
    approach: view(front + 7.5, floor + 3.3),
    cruise: view(front + 14, 18),
  };
}

export function introPath(portrait: boolean) {
  return [
    introView(portrait),
    introMid,
    introRise,
    portrait ? portraitPlaza : plaza,
  ];
}

export function travelViews(
  current: View,
  from: MuseumLocation | null,
  to: MuseumLocation,
  end: View,
): View[] {
  const departure = districtOf(from);
  const destination = districtOf(to);
  if (departure === destination) {
    const bothProjects =
      from !== null &&
      museumLocations[from].kind === 'project' &&
      museumLocations[to].kind === 'project';
    return bothProjects && departure
      ? [current, worldView(departure, landscapeRoomViews[departure]), end]
      : [current, end];
  }

  const exit = departure ? entryViews(departure) : null;
  const enter = destination ? entryViews(destination) : null;
  if (!exit && enter) {
    const [x, y, z] = current.eye;
    const [doorX, , doorZ] = enter.outside.eye;
    const frontDistance = Math.hypot(x - doorX, z - doorZ);
    if (frontDistance < 13 && z >= doorZ - 1.2 && y < 13) {
      return [current, enter.outside, enter.inside, end];
    }
    if (frontDistance < 25 && y < 15) {
      const rise: View = {
        eye: [x, 18, z],
        aim: enter.cruise.aim,
      };
      return [
        current,
        rise,
        enter.cruise,
        enter.approach,
        enter.outside,
        enter.inside,
        end,
      ];
    }
  }
  return [
    current,
    ...(exit ? [exit.inside, exit.outside, exit.approach, exit.cruise] : []),
    ...(enter
      ? [enter.cruise, enter.approach, enter.outside, enter.inside]
      : []),
    end,
  ];
}
