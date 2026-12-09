import type { ProjectId } from './museum';
import type { DemoManifest } from '../exhibits/demo/session';

export interface MuseumLink {
  label: string;
  href: string;
  download?: boolean;
  keywords?: string;
}

export interface MuseumExhibit {
  title: string;
  summary: string;
  description: string;
  tags?: readonly string[];
  status?: string;
  related?: readonly ProjectId[];
  logo?: { src: string; alt: string };
  sections: { title: string; body: string }[];
  diagram?: {
    title: string;
    steps: readonly string[];
    caption: string;
  };
  media?: { src: string; alt: string; caption?: string; still?: string };
  links?: MuseumLink[];
  demo?: DemoManifest;
}

export interface MuseumProfile {
  name: string;
  summary?: string;
}

export interface MuseumRole {
  employer: string;
  title: string;
  dates: string;
  employment?: 'Full-time' | 'Part-time';
  summary: string;
  related?: readonly ProjectId[];
}
