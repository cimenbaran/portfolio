import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Frustum, Matrix4 } from 'three';
import { districtOf } from '../navigation/route';
import { useNavigation } from '../navigation/store';
import { campusDistricts } from '../navigation/waypoints';
import { createKineticModel } from './museumKineticModels';
import type { KineticLocation } from './museumKineticModels';

const locations: KineticLocation[] = ['plaza', ...campusDistricts];

function Fixtures() {
  const fixtures = useMemo(
    () =>
      locations.map((location) => ({
        location,
        model: createKineticModel(location),
        elapsed: 0,
      })),
    [],
  );
  const culling = useMemo(
    () => ({ frustum: new Frustum(), projection: new Matrix4() }),
    [],
  );
  useEffect(
    () => () => {
      for (const { model } of fixtures) model.dispose();
    },
    [fixtures],
  );

  useFrame(({ camera }, delta) => {
    const { arrived, reducedMotion, overlayOpen, demoOpen } =
      useNavigation.getState();
    if (reducedMotion) {
      for (const fixture of fixtures) {
        if (fixture.elapsed === 0) continue;
        fixture.elapsed = 0;
        fixture.model.pose(0);
      }
      return;
    }
    // The canvas itself suspends frames when the tab is hidden or a demo is open.
    if (overlayOpen || demoOpen) return;
    const active = districtOf(arrived);
    culling.projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    culling.frustum.setFromProjectionMatrix(culling.projection);
    for (const fixture of fixtures) {
      const { location, model } = fixture;
      const limit = location === 'plaza' ? 168 : location === active ? 32 : 18;
      if (camera.position.distanceToSquared(model.bounds.center) > limit ** 2)
        continue;
      if (!culling.frustum.intersectsSphere(model.bounds)) continue;
      fixture.elapsed += Math.min(delta, 0.064);
      model.pose(fixture.elapsed);
    }
  });

  return fixtures.map(({ model }) => (
    <primitive key={model.root.name} object={model.root} />
  ));
}

export function MuseumKinetics({ plazaReady }: { plazaReady: boolean }) {
  return plazaReady && <Fixtures />;
}
