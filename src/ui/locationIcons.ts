import {
  Box,
  Building2,
  Cpu,
  Gamepad2,
  Layers,
  Lightbulb,
  MapPin,
  Telescope,
} from 'lucide-react';
import {
  isDistrict,
  type DistrictId,
  type MuseumLocation,
} from '../content/museum';

const districtIcons = {
  gallery: Building2,
  ai: Cpu,
  graphics: Gamepad2,
  software: Layers,
  product: Lightbulb,
  research: Telescope,
} satisfies Record<DistrictId, typeof Building2>;

export function locationIcon(location: MuseumLocation) {
  if (location === 'plaza') return MapPin;
  return isDistrict(location) ? districtIcons[location] : Box;
}
