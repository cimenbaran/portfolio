import { describe, expect, it } from 'vitest';
import { locationHref, parentOf, readLocation } from '../src/navigation/route';
import { museumLocations } from '../src/content/museum';

describe('museum deep links', () => {
  it('round-trips every location beneath a GitHub Pages project path', () => {
    const parent = { pathname: '/portfolio/', search: '?stats=1' };
    for (const location of ['plaza', 'gallery', 'exhibit'] as const) {
      const url = new URL(
        locationHref(location, parent),
        'https://example.test',
      );
      expect(url.pathname).toBe('/portfolio/');
      expect(url.search).toBe('?stats=1');
      expect(readLocation(url.hash)).toBe(location);
    }
  });

  it('returns visitors with an unknown destination to the plaza', () => {
    expect(readLocation('#/district/unknown')).toBe('plaza');
    expect(readLocation('')).toBe('plaza');
  });

  it('takes older Professional History links to the software district', () => {
    expect(readLocation('#/project/professional-history')).toBe('software');
  });

  it('returns from a project through its physical gallery', () => {
    const path = museumLocations.exhibit.path;
    expect(parentOf(readLocation(path))).toBe('gallery');
    expect(parentOf('gallery')).toBe('plaza');
    expect(parentOf('plaza')).toBeNull();
  });
});
