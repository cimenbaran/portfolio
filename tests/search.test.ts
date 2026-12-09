import { describe, expect, it } from 'vitest';
import {
  districtIds,
  districtProjects,
  museumLocations,
  projectContent,
  projectIds,
} from '../src/content/museum';
import { buildSearchEntries, searchMuseum } from '../src/ui/search';

const entries = buildSearchEntries();

describe('museum search', () => {
  it('puts an exact destination title ahead of exhibits in the same district', () => {
    const results = searchMuseum(entries, 'Central Gallery');
    expect(results[0]).toMatchObject({
      title: 'Central Gallery',
      scene: 'gallery',
    });
    expect(results).toContainEqual(
      expect.objectContaining({ scene: 'exhibit' }),
    );
  });

  it('finds technical research across all districts through case-insensitive keywords', () => {
    expect(searchMuseum(entries, 'brainflow udp')).toEqual([
      expect.objectContaining({ scene: 'gaze-eeg' }),
    ]);
    expect(searchMuseum(entries, 'mux flutter')).toEqual([
      expect.objectContaining({ scene: 'dotspot' }),
    ]);
  });

  it('finds the About exhibit without requiring accents in the query', () => {
    expect(searchMuseum(entries, '  Baran Cimen  ')[0]).toMatchObject({
      scene: 'about',
    });
  });

  it('finds roles and academic projects from the CV through search', () => {
    expect(searchMuseum(entries, 'magnolia publisher')[0]).toMatchObject({
      scene: 'gaming',
    });
    expect(
      searchMuseum(entries, 'co-founder & software engineer clearframe'),
    ).toContainEqual(expect.objectContaining({ scene: 'startup' }));
    expect(searchMuseum(entries, 'trendyol angular')[0]).toMatchObject({
      scene: 'full-stack-development',
    });
    expect(searchMuseum(entries, 'warp full duplex')[0]).toMatchObject({
      scene: 'full-duplex-mac',
    });
  });

  it('returns no matches if part of a query is absent', () => {
    expect(searchMuseum(entries, 'gallery quantum')).toEqual([]);
  });
});

describe('collection metadata', () => {
  it('assigns every project to its canonical district and provides all six districts', () => {
    expect(districtIds).toHaveLength(6);
    for (const project of projectIds) {
      const district = museumLocations[project].parent;
      expect(districtProjects[district]).toContain(project);
      expect(projectContent[project].title).toEqual(
        museumLocations[project].name,
      );
    }
  });

  it('lists cross-district projects in Software & Systems without duplicating them', () => {
    expect(districtProjects.software).toEqual([
      'full-stack-development',
      'gaming',
      'startup',
      'frostline',
      'cloud-file-storage',
      'full-duplex-mac',
    ]);
    expect(museumLocations.frostline.parent).toEqual('graphics');
    expect(museumLocations.dotspot.parent).toEqual('product');
    expect(districtProjects.product).toContain('dotspot');
    expect(entries.filter((entry) => entry.scene === 'frostline')).toHaveLength(
      1,
    );
  });
});
