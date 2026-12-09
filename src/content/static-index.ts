import { createMuseumContact } from './contact';
import {
  rolesForCareerExhibit,
  rolesOutsideCareerExhibits,
} from './experience';
import {
  districtIds,
  districtProjects,
  museumLocations,
  projectContent,
} from './museum';
import type { Plugin } from 'vite';

function htmlText(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function exhibitsMarkup() {
  return districtIds
    .map((district) => {
      const { name, path, description } = museumLocations[district];
      const exhibits = districtProjects[district].filter(
        (id) => museumLocations[id].parent === district,
      );
      return [
        `<section><h2><a href="./${htmlText(path)}">${htmlText(name)}</a></h2>`,
        `<p>${htmlText(description)}</p><ul>`,
        ...exhibits.map((project) => {
          const projectPath = htmlText(museumLocations[project].path);
          const { title, summary } = projectContent[project];
          const experience =
            project === 'about'
              ? rolesOutsideCareerExhibits
              : rolesForCareerExhibit(project);
          const roles =
            experience.length > 0
              ? `<ul>${experience
                  .map(
                    ({ employer, title, dates }) =>
                      `<li>${htmlText(title)} · ${htmlText(employer)} · ${htmlText(dates)}</li>`,
                  )
                  .join('')}</ul>`
              : '';
          return `<li><a href="./${projectPath}">${htmlText(title)}</a><p>${htmlText(summary)}</p>${roles}</li>`;
        }),
        '</ul></section>',
      ].join('\n');
    })
    .join('\n');
}

export function staticMuseumIndex(hasApprovedCv: boolean): Plugin {
  let { links } = createMuseumContact(hasApprovedCv);
  return {
    name: 'static-museum-index',
    configResolved(config) {
      links = createMuseumContact(hasApprovedCv, config.base).links;
    },
    transformIndexHtml(html) {
      const contact = links
        .map(
          (link) =>
            `<a href="${htmlText(link.href)}"${link.download ? ' download' : ''}>${htmlText(link.label)}</a>`,
        )
        .join(' · ');
      return html.replace(
        '<!-- MUSEUM_EXHIBITIONS -->',
        () => `${exhibitsMarkup()}\n<p>${contact}</p>`,
      );
    },
  };
}
