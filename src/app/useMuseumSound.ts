import { useEffect, useState } from 'react';
import { districtOf } from '../navigation/route';
import { useNavigation } from '../navigation/store';
import { museumSound } from '../runtime/museumSound';

const soundKey = 'museum-sound';

export function useMuseumSound() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return window.localStorage.getItem(soundKey) === 'on';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!enabled) return;
    const activate = (event: Event) => {
      if (event.isTrusted) museumSound.enableFromGesture();
    };
    document.addEventListener('click', activate, true);
    document.addEventListener('keydown', activate, true);
    return () => {
      document.removeEventListener('click', activate, true);
      document.removeEventListener('keydown', activate, true);
    };
  }, [enabled]);

  useEffect(() => {
    const onVisibility = () => museumSound.syncVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    const unsubscribe = useNavigation.subscribe((state, previous) => {
      if (state.overlayOpen && !previous.overlayOpen) {
        void museumSound.play('select');
      }
      if (state.location !== previous.location) {
        const trip =
          state.motion === 'travel' &&
          districtOf(previous.arrived) !== districtOf(state.location);
        void museumSound.play(trip ? 'travel' : 'select');
      }
      if (
        previous.motion === 'travel' &&
        state.motion === 'none' &&
        state.arrived !== previous.arrived &&
        districtOf(state.arrived) !== districtOf(previous.arrived)
      )
        void museumSound.play('arrival');
    });
    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
      museumSound.release();
    };
  }, []);

  function changeSound(value: boolean) {
    if (value) museumSound.enableFromGesture();
    else museumSound.disable();
    setEnabled(value);
    try {
      window.localStorage.setItem(soundKey, value ? 'on' : 'off');
    } catch {
      // The toggle continues to work without storage.
    }
  }

  return { soundEnabled: enabled, onSoundChange: changeSound };
}
