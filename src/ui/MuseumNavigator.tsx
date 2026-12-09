import { useId, useRef, type RefObject } from 'react';
import { professionalExperience } from '../content/experience';
import {
  isDistrict,
  isProject,
  museumLocations,
  type DistrictId,
} from '../content/museum';
import { MuseumDialog } from './MuseumDialog';
import { MuseumLink } from './MuseumLink';
import { MuseumSearch } from './MuseumSearch';
import { MuseumSectionRail } from './MuseumSectionRail';
import type {
  MuseumLink as Link,
  MuseumLocation,
  MuseumProfile,
} from './model';

export type NavigatorTab = 'museum' | 'about';

interface MuseumNavigatorProps {
  tab: NavigatorTab;
  searchInput: RefObject<HTMLInputElement | null>;
  scene: MuseumLocation;
  links: Link[];
  profile: MuseumProfile;
  featuredDistrict: DistrictId;
  reducedMotion: boolean;
  onReducedMotionChange: (value: boolean) => void;
  soundEnabled: boolean;
  onSoundChange: (value: boolean) => void;
  onTabChange: (tab: NavigatorTab) => void;
  onNavigate: (scene: MuseumLocation) => void;
  onClose: () => void;
}

const tabs = [
  { id: 'museum', label: 'Museum' },
  { id: 'about', label: 'About me' },
] as const;

const contacts = [
  { label: 'LinkedIn', source: 'LinkedIn' },
  { label: 'GitHub', source: 'GitHub' },
  { label: 'Email', source: 'Email Baran' },
] as const;

export function MuseumNavigator({
  tab,
  searchInput,
  scene,
  links,
  profile,
  featuredDistrict,
  reducedMotion,
  onReducedMotionChange,
  soundEnabled,
  onSoundChange,
  onTabChange,
  onNavigate,
  onClose,
}: MuseumNavigatorProps) {
  const id = useId();
  const tabButtons = useRef<Record<NavigatorTab, HTMLButtonElement | null>>({
    museum: null,
    about: null,
  });
  const activeDistrict = isDistrict(scene)
    ? scene
    : isProject(scene)
      ? museumLocations[scene].parent
      : null;

  return (
    <MuseumDialog title="Explore the museum" onClose={onClose}>
      <div
        className="museum-navigator__tabs"
        role="tablist"
        aria-label="Explore the museum"
      >
        {tabs.map(({ id: key, label }) => (
          <button
            key={key}
            id={`${id}-tab-${key}`}
            type="button"
            role="tab"
            tabIndex={tab === key ? 0 : -1}
            ref={(button) => {
              tabButtons.current[key] = button;
            }}
            aria-selected={tab === key}
            aria-controls={`${id}-panel-${key}`}
            onClick={() => onTabChange(key)}
            onKeyDown={(event) => {
              if (
                !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
              )
                return;
              event.preventDefault();
              const target =
                event.key === 'Home'
                  ? 'museum'
                  : event.key === 'End'
                    ? 'about'
                    : key === 'museum'
                      ? 'about'
                      : 'museum';
              onTabChange(target);
              tabButtons.current[target]?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        id={`${id}-panel-museum`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-museum`}
        hidden={tab !== 'museum'}
      >
        <MuseumSearch searchInput={searchInput} onNavigate={onNavigate}>
          <MuseumSectionRail
            scene={scene}
            activeDistrict={activeDistrict}
            featuredDistrict={featuredDistrict}
            reducedMotion={reducedMotion}
            onNavigate={onNavigate}
          />
        </MuseumSearch>
        <footer className="museum-navigator__settings">
          <label>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(event) => onReducedMotionChange(event.target.checked)}
            />
            Reduce camera motion
          </label>
          {typeof AudioContext !== 'undefined' && (
            <label>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(event) => onSoundChange(event.target.checked)}
              />
              Music and sound effects
            </label>
          )}
        </footer>
      </div>

      <div
        id={`${id}-panel-about`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-about`}
        hidden={tab !== 'about'}
      >
        <section className="museum-about" aria-label="About the engineer">
          <h3>{profile.name}</h3>
          {profile.summary && <p>{profile.summary}</p>}
          <ul className="museum-about__links" aria-label="Contact Baran">
            {contacts.map(({ label, source }) => {
              const link = links.find((item) => item.label === source);
              return (
                link && (
                  <li key={source}>
                    <MuseumLink className="museum-button" link={link}>
                      {label}
                    </MuseumLink>
                  </li>
                )
              );
            })}
          </ul>
          <section
            className="museum-about__experience"
            aria-labelledby={`${id}-experience`}
          >
            <div className="museum-about__experience-head">
              <h4 id={`${id}-experience`}>Work experience</h4>
              <button
                type="button"
                onClick={() => onNavigate('professional-history')}
              >
                View full history
              </button>
            </div>
            <ul className="museum-about__roles">
              {professionalExperience.map(({ employer, title, dates }) => (
                <li key={employer}>
                  <strong>{title}</strong>
                  <span>{employer}</span>
                  <span className="museum-about__role-dates">{dates}</span>
                </li>
              ))}
            </ul>
          </section>
        </section>
      </div>
    </MuseumDialog>
  );
}
