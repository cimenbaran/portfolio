import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import {
  museumLocations,
  projectContent,
  type ProjectId,
} from '../content/museum';
import { MuseumLink } from '../ui/MuseumLink';
import { DemoLauncher } from './demo/DemoLauncher';

interface ExhibitPanelProps {
  project: ProjectId;
  reducedMotion: boolean;
  onBack: () => void;
  onNavigate: (project: ProjectId) => void;
}

export function ExhibitPanel({
  project,
  reducedMotion,
  onBack,
  onNavigate,
}: ExhibitPanelProps) {
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const exhibit = projectContent[project];
  const district = museumLocations[museumLocations[project].parent];

  useEffect(
    () => titleRef.current?.focus({ preventScroll: true }),
    [exhibit.title],
  );

  return (
    <aside className="museum-exhibit" aria-labelledby={titleId}>
      <header className="museum-exhibit__top">
        <p>{district.name}</p>
        <button
          className="museum-icon-button"
          type="button"
          aria-label="Close exhibit"
          onClick={onBack}
        >
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      <div
        className="museum-exhibit__content"
        role="region"
        aria-label="Exhibit case study"
        tabIndex={0}
      >
        <div className={exhibit.logo ? 'museum-exhibit__heading' : undefined}>
          {exhibit.logo && (
            <img
              className="museum-exhibit__logo"
              src={exhibit.logo.src}
              alt={exhibit.logo.alt}
              width={128}
              height={128}
            />
          )}
          <h1 ref={titleRef} tabIndex={-1} id={titleId}>
            {exhibit.title}
          </h1>
        </div>
        {exhibit.status && (
          <p className="museum-exhibit__status">{exhibit.status}</p>
        )}
        <p className="museum-exhibit__summary">{exhibit.summary}</p>
        {exhibit.media && (
          <figure>
            <img
              src={
                reducedMotion
                  ? (exhibit.media.still ?? exhibit.media.src)
                  : exhibit.media.src
              }
              alt={exhibit.media.alt}
            />
            {exhibit.media.caption && (
              <figcaption>{exhibit.media.caption}</figcaption>
            )}
          </figure>
        )}
        <p>{exhibit.description}</p>
        {exhibit.demo && <DemoLauncher manifest={exhibit.demo} />}
        {exhibit.diagram && (
          <section className="museum-exhibit__diagram">
            <h2>{exhibit.diagram.title}</h2>
            <ol>
              {exhibit.diagram.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p>{exhibit.diagram.caption}</p>
          </section>
        )}
        {exhibit.sections.map(({ title, body }) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        {exhibit.links && exhibit.links.length > 0 && (
          <ul className="museum-exhibit__links" aria-label="Project links">
            {exhibit.links.map((link) => (
              <li key={link.href}>
                <MuseumLink link={link} />
              </li>
            ))}
          </ul>
        )}
        {exhibit.related && exhibit.related.length > 0 && (
          <section className="museum-exhibit__related">
            <h2>Related exhibits</h2>
            <ul>
              {exhibit.related.map((location) => (
                <li key={location}>
                  <button
                    className="museum-button"
                    type="button"
                    onClick={() => onNavigate(location)}
                  >
                    {museumLocations[location].name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}
