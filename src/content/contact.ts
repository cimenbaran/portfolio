import type { MuseumLink } from './schema';

export const approvedCvPath = 'cv/baran-cimen.pdf';

export function createMuseumContact(hasApprovedCv: boolean, baseUrl = './') {
  const cv: MuseumLink = hasApprovedCv
    ? { label: 'Download CV', href: baseUrl + approvedCvPath, download: true }
    : {
        label: 'Request CV',
        href: 'mailto:cimenbaran@gmail.com?subject=CV%20request',
      };

  const links: MuseumLink[] = [
    cv,
    { label: 'Email Baran', href: 'mailto:cimenbaran@gmail.com' },
    { label: 'GitHub', href: 'https://github.com/cimenbaran' },
    { label: 'LinkedIn', href: 'https://uk.linkedin.com/in/cimenbaran' },
  ];

  return {
    links,
    aboutCopy: hasApprovedCv
      ? 'Download the CV for a summary of experience, or email Baran about a project.'
      : 'Email Baran about a project or request a current CV.',
  };
}
