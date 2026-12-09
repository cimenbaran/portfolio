import type { DistrictId } from '../content/museum';
import versions from './asset-versions.json' with { type: 'json' };

const fingerprints: Partial<Record<string, string>> = versions;

export function assetUrl(file: string) {
  const version = fingerprints[file];
  return (
    (import.meta.env?.BASE_URL ?? './') +
    'assets/' +
    file +
    (version ? '?v=' + version : '')
  );
}

export const models = {
  exterior: assetUrl('exterior.glb'),
  gallery: assetUrl('gallery.glb'),
  landform: assetUrl('campus-landform.glb'),
};

export function districtModel(
  district: DistrictId,
  part: 'exterior' | 'interior' | 'lod',
) {
  if (district === 'gallery')
    return part === 'exterior' ? models.exterior : models.gallery;
  return assetUrl(`district-${district}-${part}.glb`);
}
