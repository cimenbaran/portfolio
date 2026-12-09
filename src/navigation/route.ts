import { museumLocations } from '../content/museum';
import type { DistrictId, MuseumLocation } from '../content/museum';

const routes = new Map<string, MuseumLocation>(
  (Object.keys(museumLocations) as MuseumLocation[]).map((location) => [
    museumLocations[location].path,
    location,
  ]),
);
routes.set('#/project/professional-history', 'software');

export function readLocation(hash: string): MuseumLocation {
  return routes.get(hash) ?? 'plaza';
}

export function locationHref(
  location: MuseumLocation,
  page: Pick<Location, 'pathname' | 'search'>,
) {
  return page.pathname + page.search + museumLocations[location].path;
}

export function parentOf(location: MuseumLocation): MuseumLocation | null {
  return museumLocations[location].parent;
}

export function districtOf(location: MuseumLocation | null): DistrictId | null {
  if (location === null || location === 'plaza') return null;
  const destination = museumLocations[location];
  return destination.kind === 'project'
    ? destination.parent
    : (location as DistrictId);
}

const entryFocus = {
  ai: 'ai',
  graphics: 'graphics',
  software: 'software',
  product: 'product',
} as const;

export function readEntryFocus(query: string): DistrictId | null {
  const hint = new URLSearchParams(query).get('focus');
  return hint && Object.hasOwn(entryFocus, hint)
    ? entryFocus[hint as keyof typeof entryFocus]
    : null;
}
