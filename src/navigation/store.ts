import { create } from 'zustand';
import { districtIds, districtProjects, isProject } from '../content/museum';
import type { MuseumLocation } from '../content/museum';
import { locationHref, parentOf, readLocation } from './route';

const introKey = 'museum-intro-seen';
const motionKey = 'museum-reduced-motion';

type EngineStatus = 'loading' | 'available' | 'unavailable';
type NavigationMotion = 'intro' | 'travel' | 'cut' | 'none';

function readSetting(storage: 'sessionStorage' | 'localStorage', key: string) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}

function writeSetting(
  storage: 'sessionStorage' | 'localStorage',
  key: string,
  value: string,
) {
  try {
    window[storage].setItem(key, value);
  } catch {
    // The current visit continues when storage is disabled.
  }
}

const initialLocation = readLocation(window.location.hash);
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const persistedMotion = readSetting('localStorage', motionKey);
const initialReducedMotion =
  persistedMotion == null ? motionPreference.matches : persistedMotion === '1';

interface NavigationState {
  location: MuseumLocation;
  arrived: MuseumLocation | null;
  request: number;
  motion: NavigationMotion;
  reducedMotion: boolean;
  engine: EngineStatus;
  overlayOpen: boolean;
  demoOpen: boolean;
  setEngine: (status: EngineStatus) => void;
  navigate: (location: MuseumLocation) => void;
  syncHistory: () => void;
  back: () => void;
  skip: () => void;
  cancel: () => void;
  finish: (request: number) => void;
  setReducedMotion: (reduced: boolean, remember?: boolean) => void;
  setOverlayOpen: (open: boolean) => void;
  setDemoOpen: (open: boolean) => void;
}

export const useNavigation = create<NavigationState>((set, get) => {
  function requestLocation(location: MuseumLocation, motion: NavigationMotion) {
    set((state) => ({
      location,
      request: state.request + 1,
      motion:
        state.reducedMotion || state.engine !== 'available' ? 'cut' : motion,
    }));
  }

  return {
    location: initialLocation,
    arrived: null,
    request: 0,
    motion:
      initialLocation === 'plaza' &&
      !window.location.hash &&
      !initialReducedMotion &&
      !readSetting('sessionStorage', introKey)
        ? 'intro'
        : 'cut',
    reducedMotion: initialReducedMotion,
    engine: 'loading',
    overlayOpen: false,
    demoOpen: false,
    setEngine: (engine) => set({ engine }),
    navigate: (location) => {
      const previous = get().location;
      if (location === previous) {
        if (get().motion === 'intro') get().skip();
        return;
      }
      window.history.pushState(
        { museumFrom: previous },
        '',
        locationHref(location, window.location),
      );
      if (get().motion === 'intro')
        writeSetting('sessionStorage', introKey, '1');
      requestLocation(location, 'travel');
    },
    syncHistory: () => {
      const location = readLocation(window.location.hash);
      if (location !== get().location) requestLocation(location, 'travel');
    },
    back: () => {
      const location = get().location;
      const from = window.history.state?.museumFrom;
      const priorDistrict = districtIds.find((district) => district === from);
      const parent =
        priorDistrict &&
        isProject(location) &&
        districtProjects[priorDistrict].includes(location)
          ? priorDistrict
          : parentOf(location);
      if (!parent) {
        get().skip();
        return;
      }
      if (from === parent) {
        window.history.back();
      } else {
        window.history.replaceState(
          null,
          '',
          locationHref(parent, window.location),
        );
        requestLocation(parent, 'travel');
      }
    },
    skip: () => {
      if (get().motion === 'intro') {
        writeSetting('sessionStorage', introKey, '1');
        requestLocation('plaza', 'cut');
      } else if (get().motion === 'travel') {
        requestLocation(get().location, 'cut');
      }
    },
    cancel: () => {
      const { arrived, location, motion } = get();
      if (motion === 'none' || arrived === location || arrived == null) {
        get().skip();
        return;
      }
      if (window.history.state?.museumFrom === arrived) {
        window.history.back();
      } else {
        window.history.replaceState(
          null,
          '',
          locationHref(arrived, window.location),
        );
      }
      requestLocation(arrived, 'cut');
    },
    finish: (request) => {
      const state = get();
      if (request !== state.request) return;
      if (state.motion === 'intro')
        writeSetting('sessionStorage', introKey, '1');
      set({ arrived: state.location, motion: 'none' });
    },
    setReducedMotion: (reduced, remember = true) => {
      if (remember)
        writeSetting('localStorage', motionKey, reduced ? '1' : '0');
      if (get().reducedMotion === reduced) return;
      set({ reducedMotion: reduced });
      if (reduced && get().motion !== 'none') get().skip();
    },
    setOverlayOpen: (overlayOpen) => set({ overlayOpen }),
    setDemoOpen: (demoOpen) => set({ demoOpen }),
  };
});

export function watchNavigation() {
  const sync = () => useNavigation.getState().syncHistory();
  const updateMotion = (event: MediaQueryListEvent) => {
    if (readSetting('localStorage', motionKey) == null) {
      useNavigation.getState().setReducedMotion(event.matches, false);
    }
  };
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  motionPreference.addEventListener('change', updateMotion);
  return () => {
    window.removeEventListener('hashchange', sync);
    window.removeEventListener('popstate', sync);
    motionPreference.removeEventListener('change', updateMotion);
  };
}
