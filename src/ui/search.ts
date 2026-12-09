import {
  districtIds,
  locations,
  projectContent,
  projectIds,
  type MuseumLocation,
} from './model';

export type SearchEntry = {
  scene: MuseumLocation;
  title: string;
  context: string;
  keywords: string;
};

export function buildSearchEntries(): SearchEntry[] {
  const places: SearchEntry[] = (['plaza', ...districtIds] as const).map(
    (scene) => ({
      scene,
      title: locations[scene].name,
      context: scene === 'plaza' ? 'Museum destination' : 'Museum district',
      keywords: locations[scene].description,
    }),
  );

  const projects: SearchEntry[] = projectIds.map((scene) => {
    const exhibit = projectContent[scene];
    return {
      scene,
      title: exhibit.title,
      context: `Exhibit · ${locations[locations[scene].parent].name}`,
      keywords: [
        exhibit.summary,
        exhibit.description,
        exhibit.status ?? '',
        ...(exhibit.tags ?? []),
        ...exhibit.sections.flatMap(({ title, body }) => [title, body]),
      ].join(' '),
    };
  });

  return [...projects, ...places];
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i');
}

function matches(text: string, word: string) {
  return word.length > 2 || word === '&'
    ? text.includes(word)
    : text.split(/[^\p{Letter}\p{Number}+#]+/u).includes(word);
}

export function searchMuseum(
  entries: SearchEntry[],
  query: string,
): SearchEntry[] {
  const phrase = normalize(query.trim());
  if (!phrase) return entries;

  const words = phrase.split(/\s+/);
  const matchesByScore = entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const context = normalize(entry.context);
    const keywords = normalize(entry.keywords);
    let score = title === phrase ? 100 : title.startsWith(phrase) ? 40 : 0;

    for (const word of words) {
      if (matches(title, word)) score += 10;
      else if (matches(context, word)) score += 5;
      else if (matches(keywords, word)) score += 1;
      else return [];
    }

    return [{ entry, score }];
  });

  return matchesByScore
    .sort((first, second) => second.score - first.score)
    .map(({ entry }) => entry);
}
