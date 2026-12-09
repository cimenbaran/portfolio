import { useCallback, useEffect, useRef, useState } from 'react';
import { CornerUpLeft, MapPin, Mouse, Orbit, Search } from 'lucide-react';
import {
  districtProjects,
  isDistrict,
  isProject,
  type DistrictId,
} from '../content/museum';
import { ExhibitPanel } from '../exhibits/ExhibitPanel';
import { MuseumNavigator, type NavigatorTab } from './MuseumNavigator';
import {
  locations,
  type MuseumLink as Link,
  type MuseumLocation,
  type MuseumPhase,
  type MuseumProfile,
} from './model';
import './museum.css';

export type {
  MuseumExhibit,
  MuseumLink,
  MuseumLocation,
  MuseumPhase,
  MuseumProfile,
} from './model';

interface MuseumInterfaceProps {
  scene: MuseumLocation;
  phase: MuseumPhase;
  onNavigate: (scene: MuseumLocation) => void;
  onBack: () => void;
  onSkip: () => void;
  allowSkip: boolean;
  reducedMotion: boolean;
  onReducedMotionChange: (value: boolean) => void;
  soundEnabled: boolean;
  onSoundChange: (value: boolean) => void;
  featuredDistrict?: DistrictId;
  links: Link[];
  profile?: MuseumProfile;
  onCancelTravel?: () => void;
  onOverlayChange?: (open: boolean) => void;
}

const defaultProfile = { name: 'Baran Çimen' };

export function MuseumInterface({
  scene,
  phase,
  onNavigate,
  onBack,
  onSkip,
  allowSkip,
  reducedMotion,
  onReducedMotionChange,
  soundEnabled,
  onSoundChange,
  featuredDistrict = 'gallery',
  links,
  profile = defaultProfile,
  onCancelTravel,
  onOverlayChange,
}: MuseumInterfaceProps) {
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [tab, setTab] = useState<NavigatorTab>('museum');
  const searchInput = useRef<HTMLInputElement>(null);
  const openSearch = useCallback(() => {
    setTab('museum');
    setOverlayOpen(true);
    if (searchInput.current) {
      requestAnimationFrame(() => searchInput.current?.focus());
    }
  }, []);
  const canExplore = phase === 'ready' || phase === 'fallback';
  const intro = phase === 'intro' || phase === 'loading';
  const atPlaza = scene === 'plaza';
  const inGallery = isDistrict(scene);
  const inExhibit = isProject(scene);
  const searchShortcut = /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? '⌘ K'
    : 'Ctrl K';

  useEffect(
    () => onOverlayChange?.(overlayOpen),
    [onOverlayChange, overlayOpen],
  );

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }

      if (event.key !== 'Escape' || overlayOpen) return;

      if (phase === 'travel') (onCancelTravel ?? onBack)();
      else if (phase === 'intro') onSkip();
      else if (scene !== 'plaza') onBack();
    }

    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [onBack, onCancelTravel, onSkip, openSearch, overlayOpen, phase, scene]);

  function travel(location: MuseumLocation) {
    setOverlayOpen(false);
    onNavigate(location);
  }

  return (
    <div
      className="museum-interface"
      data-location={scene}
      data-location-kind={locations[scene].kind}
      data-phase={phase}
      data-reduced-motion={reducedMotion || undefined}
    >
      <header className="museum-masthead">
        <div className="museum-brand">
          <div className="museum-brand__mark">
            <Orbit size={25} strokeWidth={1.25} aria-hidden="true" />
          </div>
          <div className="museum-brand__wordmark">
            {intro || atPlaza ? (
              <h1>The Engineering Museum</h1>
            ) : (
              <span>The Engineering Museum</span>
            )}
            <span className="museum-brand__author">{profile.name}</span>
          </div>
        </div>
        {!intro && !inExhibit && (
          <div className="museum-location">
            {inGallery && canExplore ? (
              <button
                className="museum-icon-button museum-location__back"
                type="button"
                aria-label="Back to plaza"
                onClick={onBack}
              >
                <CornerUpLeft size={19} strokeWidth={1.65} aria-hidden="true" />
              </button>
            ) : (
              <MapPin size={15} aria-hidden="true" />
            )}
            {inGallery ? (
              <h1 aria-live="polite">{locations[scene].name}</h1>
            ) : (
              <span aria-live="polite">{locations[scene].name}</span>
            )}
          </div>
        )}
        <nav className="museum-nav" aria-label="Museum tools">
          <button
            className="museum-button museum-nav__search"
            type="button"
            aria-label="Search"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              openSearch();
            }}
          >
            <Search size={17} aria-hidden="true" />
            <span>Search</span>
            <kbd aria-hidden="true">{searchShortcut}</kbd>
          </button>
        </nav>
      </header>

      {intro && (
        <div className="museum-intro-controls">
          {phase === 'loading' && <p role="status">Preparing the museum</p>}
          {allowSkip && (
            <button className="museum-button" type="button" onClick={onSkip}>
              Skip intro
            </button>
          )}
        </div>
      )}
      {phase === 'ready' && atPlaza && (
        <p className="museum-controls-hint">
          <Mouse size={17} strokeWidth={1.65} aria-hidden="true" />
          <span>
            Drag to orbit <span aria-hidden="true">·</span> Scroll to zoom
          </span>
        </p>
      )}
      {phase === 'fallback' && !inExhibit && (
        <p className="museum-fallback-note" role="status">
          Static view · Find exhibits in Search
        </p>
      )}
      {phase === 'travel' && (
        <div className="museum-travel">
          <p role="status">Moving through the museum</p>
          {onCancelTravel && (
            <button
              className="museum-button"
              type="button"
              onClick={onCancelTravel}
            >
              Cancel
            </button>
          )}
        </div>
      )}
      {canExplore && inGallery && !overlayOpen && (
        <nav
          className="museum-room-exhibits"
          aria-label={`Exhibits in ${locations[scene].name}`}
        >
          <ul className="museum-room-exhibits__list">
            {districtProjects[scene].map((project) => (
              <li key={project}>
                <button
                  type="button"
                  className="museum-button"
                  onClick={() => travel(project)}
                >
                  {locations[project].name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {canExplore && inExhibit && (
        <ExhibitPanel
          key={scene}
          project={scene}
          reducedMotion={reducedMotion}
          onBack={onBack}
          onNavigate={travel}
        />
      )}
      {overlayOpen && (
        <MuseumNavigator
          tab={tab}
          searchInput={searchInput}
          scene={scene}
          links={links}
          profile={profile}
          featuredDistrict={featuredDistrict}
          reducedMotion={reducedMotion}
          onReducedMotionChange={onReducedMotionChange}
          soundEnabled={soundEnabled}
          onSoundChange={onSoundChange}
          onTabChange={setTab}
          onNavigate={travel}
          onClose={() => setOverlayOpen(false)}
        />
      )}
    </div>
  );
}
