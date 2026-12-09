import { rolesForCareerExhibit, type CareerExhibitId } from './experience';
import type { MuseumExhibit } from './schema';

type CareerExhibitDetails = Pick<
  MuseumExhibit,
  'title' | 'summary' | 'description' | 'tags' | 'related'
>;

function careerExhibit(
  id: CareerExhibitId,
  details: CareerExhibitDetails,
): MuseumExhibit {
  const roles = rolesForCareerExhibit(id);
  return {
    ...details,
    sections: roles.map(({ employer, title, dates, employment, summary }) => ({
      title: `${employer} · ${title}`,
      body: `${dates}${employment ? ` · ${employment}` : ''}. ${summary}`,
    })),
    related: [
      ...(details.related ?? []),
      ...roles.flatMap(({ related }) => related ?? []),
    ],
  };
}

export const careerExhibits = {
  'full-stack-development': careerExhibit('full-stack-development', {
    title: 'Full-Stack Development',
    summary: 'Web applications and backend services at KocFinans and Trendyol.',
    description:
      'Baran built internal tools and maintained existing systems as part of software teams in finance and e-commerce.',
    tags: ['AngularJS', '.NET', 'Go', 'SQL', 'Web Applications', 'Backend'],
    related: ['cloud-file-storage'],
  }),
  gaming: careerExhibit('gaming', {
    title: 'Gaming',
    summary:
      'Game development at Magnolia Games, Frostline Games, and Digivega.',
    description:
      'Baran worked on mobile game prototypes and competitive multiplayer systems, and led a commercial game released for desktop and mobile.',
    tags: ['Unity', 'Unreal Engine', 'C#', 'C++', 'Multiplayer', 'WebGL'],
  }),
  startup: careerExhibit('startup', {
    title: 'Startup',
    summary:
      'Co-founding ClearFrame, a company building virtual tour software.',
    description:
      'Baran developed ClearFrame’s virtual tour software while leading its business development and partnerships.',
    tags: ['Virtual Tours', 'Product Engineering', 'Business Development'],
  }),
} satisfies Record<CareerExhibitId, MuseumExhibit>;
