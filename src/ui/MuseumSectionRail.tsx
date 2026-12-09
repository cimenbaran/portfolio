import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  districtIds,
  districtProjects,
  museumLocations,
  type DistrictId,
  type MuseumLocation,
} from '../content/museum';
import { locationIcon } from './locationIcons';

interface MuseumSectionRailProps {
  scene: MuseumLocation;
  activeDistrict: DistrictId | null;
  featuredDistrict: DistrictId;
  reducedMotion: boolean;
  onNavigate: (scene: MuseumLocation) => void;
}

export function MuseumSectionRail({
  scene,
  activeDistrict,
  featuredDistrict,
  reducedMotion,
  onNavigate,
}: MuseumSectionRailProps) {
  const railId = useId();
  const track = useRef<HTMLUListElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollAhead, setCanScrollAhead] = useState(true);

  function updateScroll(element: HTMLUListElement) {
    setCanScrollBack(element.scrollLeft > 1);
    setCanScrollAhead(
      element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
    );
  }

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const startAt =
      element.children[districtIds.indexOf(activeDistrict ?? featuredDistrict)];
    let positioned = false;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === 0) return;
      if (!positioned && startAt instanceof HTMLElement) {
        element.scrollLeft = startAt.offsetLeft;
        positioned = true;
      }
      updateScroll(element);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeDistrict, featuredDistrict]);

  function scroll(direction: -1 | 1) {
    const element = track.current;
    const nextCard = element?.children[1];
    if (element && nextCard instanceof HTMLElement) {
      element.scrollBy({
        left: nextCard.offsetLeft * direction,
        behavior: reducedMotion ? 'instant' : 'smooth',
      });
    }
  }

  return (
    <section className="museum-sections" aria-labelledby={`${railId}-title`}>
      <header className="museum-sections__head">
        <h3 id={`${railId}-title`}>Museum sections</h3>
        <div
          className="museum-sections__controls"
          aria-label="Scroll museum sections"
          role="group"
        >
          <button
            className="museum-icon-button"
            type="button"
            aria-label="Previous museum section"
            aria-controls={railId}
            disabled={!canScrollBack}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={19} aria-hidden="true" />
          </button>
          <button
            className="museum-icon-button"
            type="button"
            aria-label="Next museum section"
            aria-controls={railId}
            disabled={!canScrollAhead}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={19} aria-hidden="true" />
          </button>
        </div>
      </header>
      <ul
        id={railId}
        className="museum-sections__rail"
        ref={track}
        tabIndex={0}
        aria-label="Swipeable museum sections"
        onScroll={(event) => updateScroll(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            scroll(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
      >
        {districtIds.map((district) => {
          const location = museumLocations[district];
          const Icon = locationIcon(district);
          return (
            <li
              key={district}
              className="museum-section-card"
              data-current={district === activeDistrict || undefined}
            >
              <Icon
                className="museum-section-card__icon"
                size={21}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <h4>
                <button
                  className="museum-section-card__destination"
                  type="button"
                  aria-current={
                    district === activeDistrict ? 'location' : undefined
                  }
                  onClick={() => onNavigate(district)}
                >
                  <span>{location.name}</span>
                  <ArrowRight size={16} strokeWidth={1.65} aria-hidden="true" />
                </button>
              </h4>
              <p>{location.description}</p>
              <ul
                className="museum-section-card__projects"
                aria-label={`Exhibits in ${location.name}`}
              >
                {districtProjects[district].map((project) => (
                  <li key={project}>
                    <button
                      type="button"
                      aria-current={
                        scene === project && district === activeDistrict
                          ? 'page'
                          : undefined
                      }
                      onClick={() => onNavigate(project)}
                    >
                      {museumLocations[project].name}
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
