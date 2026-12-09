import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Box3, Ray, Vector3 } from 'three';
import type { Object3D } from 'three';
import {
  districtProjects,
  isDistrict,
  museumLocations,
} from '../content/museum';
import type { DistrictId, MuseumLocation } from '../content/museum';
import { useNavigation } from '../navigation/store';
import {
  campusDistricts,
  districtLayout,
  exhibitPosition,
  toWorld,
} from '../navigation/waypoints';
import type { Position } from '../navigation/waypoints';
import { SpatialMarker } from '../ui/SpatialMarker';

const mapLabels: Record<DistrictId, string> = {
  gallery: 'Central Gallery',
  ai: 'AI & ML Lab',
  graphics: 'Graphics Studio',
  software: 'Systems Center',
  product: 'Innovation Hub',
  research: 'Research Center',
};

// Low-resolution bounds hide labels behind other pavilions without testing
// every rendered mesh or letting the building hide its own entrance label.
const pavilionHeights: Record<DistrictId, number> = {
  gallery: 10.3,
  ai: 5.45,
  graphics: 6.15,
  software: 5.95,
  product: 4.15,
  research: 6.75,
};
const pavilionBounds = campusDistricts.map((district) => {
  const { width, front, floor } = districtLayout[district];
  const halfWidth = width * 0.42;
  const back = district === 'gallery' ? -14.2 : -5.3;
  return {
    district,
    box: new Box3(
      new Vector3(...toWorld(district, [-halfWidth, floor, back])),
      new Vector3(
        ...toWorld(district, [
          halfWidth,
          pavilionHeights[district],
          front - 0.55,
        ]),
      ),
    ),
  };
});

function CampusLabel({
  district,
  marker,
  label,
  onSelect,
}: {
  district: DistrictId;
  marker: Position;
  label: string;
  onSelect: () => void;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [ray, endpoint, intersection] = useMemo(
    () => [new Ray(), new Vector3(...marker), new Vector3()] as const,
    [marker],
  );

  useFrame(({ camera }) => {
    if (!anchor.current) return;
    camera.getWorldPosition(ray.origin);
    ray.direction.subVectors(endpoint, ray.origin);
    const length = ray.direction.length();
    ray.direction.normalize();
    const occluded = pavilionBounds.some(({ district: other, box }) => {
      if (other === district || !ray.intersectBox(box, intersection))
        return false;
      return ray.origin.distanceTo(intersection) < length - 0.15;
    });
    if (anchor.current.hidden !== occluded) anchor.current.hidden = occluded;
  });

  return (
    <Html center position={marker} zIndexRange={[4, 1]}>
      <div ref={anchor} data-museum-district={district}>
        <SpatialMarker label={label} onSelect={onSelect} />
      </div>
    </Html>
  );
}

function WorldStop({
  destination,
  hit,
  size,
  marker,
  label,
  showMarker,
}: {
  destination: MuseumLocation;
  hit: Position;
  size: Position;
  marker: Position;
  label: string;
  showMarker: boolean;
}) {
  const navigate = useNavigation((state) => state.navigate);
  return (
    <>
      <mesh
        position={hit}
        onClick={(event) => {
          if (event.delta >= 5) return;
          event.stopPropagation();
          navigate(destination);
        }}
      >
        <boxGeometry args={size} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {showMarker &&
        (isDistrict(destination) ? (
          <CampusLabel
            district={destination}
            marker={marker}
            label={label}
            onSelect={() => navigate(destination)}
          />
        ) : (
          <Html center position={marker} zIndexRange={[4, 1]}>
            <SpatialMarker
              label={label}
              onSelect={() => navigate(destination)}
            />
          </Html>
        ))}
    </>
  );
}

export function DestinationMarkers({
  compact,
  exteriorReady,
  interior,
}: {
  compact: boolean;
  exteriorReady: (district: DistrictId) => boolean;
  interior?: Object3D;
}) {
  const { arrived, motion, overlayOpen } = useNavigation();
  if (motion !== 'none' || overlayOpen || arrived == null) return null;

  if (arrived === 'plaza') {
    return campusDistricts.filter(exteriorReady).map((district) => {
      const { floor, front, width } = districtLayout[district];
      return (
        <WorldStop
          key={district}
          destination={district}
          label={mapLabels[district]}
          hit={toWorld(district, [0, floor + 3.1, front])}
          marker={toWorld(district, [0, floor + 2.25, front + 1.1])}
          size={[width, district === 'gallery' ? 9.25 : 6.25, 0.35]}
          showMarker={!compact || district === 'gallery'}
        />
      );
    });
  }

  if (!isDistrict(arrived)) return null;

  return districtProjects[arrived].map((project, index) => {
    const local = exhibitPosition(project, arrived);
    if (!local) return null;
    const named = interior?.getObjectByName(`EXHIBIT_${project}`);
    const position =
      named?.getWorldPosition(new Vector3()).toArray() ??
      toWorld(arrived, local);
    const markerOffset = project === 'exhibit' ? 0.11 : 0.41;
    const [x, y, z] = position;
    return (
      <WorldStop
        key={project}
        destination={project}
        label={
          project === 'exhibit'
            ? 'Inspect exhibit'
            : museumLocations[project].name
        }
        hit={[x, project === 'exhibit' ? y - 2 : y - 0.45, z]}
        marker={[x, y + markerOffset, z]}
        size={project === 'exhibit' ? [5.5, 3.4, 3.8] : [2.4, 2.02, 1.7]}
        showMarker={!compact || index === 0}
      />
    );
  });
}
