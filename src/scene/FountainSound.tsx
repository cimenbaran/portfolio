import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { MathUtils, Vector3 } from 'three';
import { useNavigation } from '../navigation/store';
import { museumSound } from '../runtime/museumSound';

const basin = new Vector3(7, 0.3, 19);

export function FountainSound() {
  const state = useMemo(
    () => ({ direct: new Vector3(), right: new Vector3(), sampleAt: 0 }),
    [],
  );
  useEffect(() => () => museumSound.setFountain(0, 0), []);
  useFrame(({ camera, clock }) => {
    if (!museumSound.running || clock.elapsedTime < state.sampleAt) return;
    state.sampleAt = clock.elapsedTime + 0.1;

    const { arrived } = useNavigation.getState();
    const offset = state.direct.copy(basin).sub(camera.position);
    const distance = offset.length();
    const gain =
      arrived === 'plaza' || arrived === null
        ? 1 - MathUtils.smoothstep(distance, 4, 36)
        : 0;
    state.right.setFromMatrixColumn(camera.matrixWorld, 0);
    const pan = 0.68 * state.right.dot(offset.normalize());
    museumSound.setFountain(gain, pan);
  });
  return null;
}
