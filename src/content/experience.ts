import type { MuseumRole } from './schema';

export const careerExhibitIds = [
  'full-stack-development',
  'gaming',
  'startup',
] as const;

export type CareerExhibitId = (typeof careerExhibitIds)[number];

type ProfessionalRole = MuseumRole & { careerExhibit?: CareerExhibitId };

export const professionalExperience: readonly ProfessionalRole[] = [
  {
    employer: 'ClearFrame',
    title: 'Co-Founder & Software Engineer',
    dates: 'Aug 2024 – Aug 2025',
    employment: 'Full-time',
    careerExhibit: 'startup',
    summary:
      'Built virtual tour software for businesses and architecture firms, and led company strategy, partnerships, and business development.',
    related: ['clearframe'],
  },
  {
    employer: 'Digivega',
    title: 'Unity & Unreal Engine Developer',
    dates: 'Sep 2023 – Jun 2024',
    employment: 'Full-time',
    careerExhibit: 'gaming',
    summary:
      'Developed Teknosa Virtual Universe in Unity WebGL and led CEO Tycoon across Steam, iOS, and Android. Built in-house analytics services, prototyped AR in Unity, and optimized Unreal VR prototypes for Oculus Quest 2.',
    related: ['teknosa', 'ceo-tycoon'],
  },
  {
    employer: 'Frostline Games',
    title: 'Unreal Engine Developer',
    dates: 'Dec 2022 – May 2023',
    employment: 'Full-time',
    careerExhibit: 'gaming',
    summary:
      'Developed multiplayer networking and gameplay for a MOBA in Unreal Engine 5 using C++ and the Gameplay Ability System. Worked on low-level optimization and built a .NET matchmaking service using WebSockets.',
    related: ['frostline'],
  },
  {
    employer: 'Trendyol',
    title: 'Associate Software Developer',
    dates: 'Jun 2022 – Sep 2022',
    employment: 'Full-time',
    careerExhibit: 'full-stack-development',
    summary:
      'Worked in a six-person agile team using AngularJS, .NET, Go, and SQL. Released an internal application and helped maintain more than 50 services and web applications.',
  },
  {
    employer: 'Magnolia Games',
    title: 'Junior Game Developer',
    dates: 'Jan 2022 – May 2022',
    employment: 'Full-time',
    careerExhibit: 'gaming',
    summary:
      'Prototyped hypercasual mobile games and built development tools in Unity and C#. Integrated publisher SDKs and maintained documentation for coding standards and gameplay systems.',
  },
  {
    employer: 'KocFinans',
    title: 'Software Engineer',
    dates: 'Feb 2021 – Sep 2021',
    employment: 'Part-time',
    careerExhibit: 'full-stack-development',
    summary:
      'Developed more than 10 services and web applications and helped maintain more than 100. Coordinated with teams on software and customer data, tracked KPIs, and managed software implementation projects.',
  },
  {
    employer: 'Sabancı University',
    title: 'Learning Assistant',
    dates: 'Sep 2019 – Sep 2021',
    summary:
      'Led weekly recitations for Computational Approaches to Problem Solving in the Faculty of Engineering and Natural Sciences. Taught Python and problem-solving algorithms to a class of 30 undergraduates.',
  },
];

export const rolesOutsideCareerExhibits = professionalExperience.filter(
  (role) => !role.careerExhibit,
);

export function rolesForCareerExhibit(project: string) {
  return professionalExperience.filter(
    (role) => role.careerExhibit === project,
  );
}
