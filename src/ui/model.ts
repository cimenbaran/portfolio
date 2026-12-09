export {
  districtIds,
  museumLocations as locations,
  projectContent,
  projectIds,
} from '../content/museum';
export type { MuseumLocation } from '../content/museum';

export type MuseumPhase = 'loading' | 'intro' | 'travel' | 'ready' | 'fallback';

export type {
  MuseumExhibit,
  MuseumLink,
  MuseumProfile,
} from '../content/schema';
