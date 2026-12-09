import { Box3, Plane, Vector3 } from 'three';
import type { Ray } from 'three';
import type { DistrictId, MuseumLocation } from '../content/museum';
import { districtOf } from './route';
import { campusDistricts, districtLayout, toWorld } from './waypoints';

export const campusOrbitBounds = new Box3(
  new Vector3(-67, 1.75, -47),
  new Vector3(67, 12, 62),
);

const roofHeights: Record<DistrictId, number> = {
  gallery: 10.3,
  ai: 5.45,
  graphics: 6.15,
  software: 8.32,
  product: 5.65,
  research: 7.65,
};

const envelopes = campusDistricts.map((district) => {
  const { width, floor, front } = districtLayout[district];
  return {
    district,
    box: new Box3(
      new Vector3(
        ...toWorld(district, [
          -width / 2,
          floor,
          district === 'gallery' ? -14.65 : -6.7,
        ]),
      ),
      new Vector3(
        ...toWorld(district, [width / 2, roofHeights[district], front]),
      ),
    ),
  };
});

const plazaGround = new Plane(new Vector3(0, 1, 0), -0.08);

export function campusAnchor(
  ray: Ray,
  anchor: Vector3,
  intersection: Vector3,
  preferred?: DistrictId,
) {
  let picked: DistrictId | null = null;
  let distance = Infinity;
  for (const { district, box } of envelopes) {
    if (preferred && district !== preferred) continue;
    if (!ray.intersectBox(box, intersection)) continue;
    const hit = intersection.distanceToSquared(ray.origin);
    if (hit < distance) {
      anchor.copy(intersection);
      distance = hit;
      picked = district;
    }
  }
  if (picked) return picked;
  if (preferred) {
    const { floor, front } = districtLayout[preferred];
    anchor.set(...toWorld(preferred, [0, floor + 2.25, front]));
    return preferred;
  }
  const floor = ray.distanceToPlane(plazaGround);
  ray.at(Math.min(floor ?? 105, 185), anchor);
  return null;
}

export function districtAtZoom(eye: Vector3, selected: DistrictId | null) {
  let closest: DistrictId | null = null;
  let distance = 6.4;
  for (const envelope of envelopes) {
    if (selected && envelope.district !== selected) continue;
    const separation = envelope.box.distanceToPoint(eye);
    if (separation < distance) {
      distance = separation;
      closest = envelope.district;
    }
  }
  return closest;
}

export function travelDuration(
  from: MuseumLocation | null,
  to: MuseumLocation,
) {
  const departure = districtOf(from);
  const destination = districtOf(to);
  if (departure && destination && departure !== destination) return 5.2;
  if (departure !== destination) return 3.7;
  return 0.93;
}
