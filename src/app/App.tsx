import { lazy, Suspense, useEffect, useState } from 'react';
import { preload } from 'react-dom';
import { contactLinks } from '../content/museum';
import { readEntryFocus } from '../navigation/route';
import { useNavigation, watchNavigation } from '../navigation/store';
import { assetUrl, models } from '../runtime/assets';
import { MuseumInterface } from '../ui/MuseumInterface';
import type { MuseumPhase } from '../ui/MuseumInterface';
import { EngineBoundary } from './EngineBoundary';
import { useMuseumSound } from './useMuseumSound';
import './app.css';

const MuseumCanvas = lazy(() => import('../scene/MuseumCanvas'));
const featuredDistrict = window.location.hash
  ? undefined
  : (readEntryFocus(window.location.search) ?? undefined);
const profile = {
  name: 'Baran Çimen',
  summary:
    'Software engineer in London working across real-time graphics, games, and backend systems. MSc in Computer Graphics, Vision and Imaging from UCL.',
};

function disableEngine() {
  useNavigation.getState().setEngine('unavailable');
}

function supportsWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function App() {
  const {
    location,
    motion,
    arrived,
    engine,
    reducedMotion,
    navigate,
    back,
    skip,
    cancel,
    setOverlayOpen,
    setReducedMotion,
  } = useNavigation();
  const { soundEnabled, onSoundChange } = useMuseumSound();
  const [startsAtEntrance] = useState(() => motion === 'intro');
  const showEntrance = startsAtEntrance && engine !== 'unavailable';

  useEffect(() => {
    if (supportsWebGL2()) {
      for (const url of [models.exterior, models.landform]) {
        preload(url, { as: 'fetch', crossOrigin: 'anonymous' });
      }
    } else {
      disableEngine();
    }
    return watchNavigation();
  }, []);

  let phase: MuseumPhase = 'ready';
  if (engine === 'unavailable') phase = 'fallback';
  else if (engine === 'loading') phase = 'loading';
  else if (motion === 'intro') phase = 'intro';
  else if (motion !== 'none') phase = 'travel';

  return (
    <main className="museum-app" data-renderer={engine}>
      <MuseumInterface
        scene={phase === 'fallback' ? location : (arrived ?? location)}
        phase={phase}
        onNavigate={navigate}
        onBack={back}
        onSkip={skip}
        allowSkip={motion === 'intro'}
        onCancelTravel={cancel}
        reducedMotion={reducedMotion}
        onReducedMotionChange={setReducedMotion}
        soundEnabled={soundEnabled}
        onSoundChange={onSoundChange}
        onOverlayChange={setOverlayOpen}
        links={contactLinks}
        profile={profile}
        featuredDistrict={featuredDistrict}
      />
      <div className="museum-background">
        <picture>
          {showEntrance && (
            <source
              media="(max-aspect-ratio: 17/20)"
              srcSet={assetUrl('museum-arrival-portrait.jpg')}
            />
          )}
          <img
            src={assetUrl(
              showEntrance ? 'museum-arrival.jpg' : 'museum-poster.jpg',
            )}
            alt=""
            className="museum-background__poster"
            fetchPriority="high"
          />
        </picture>
        {engine !== 'unavailable' && (
          <div className="museum-background__live">
            <EngineBoundary onError={disableEngine}>
              <Suspense fallback={null}>
                <MuseumCanvas />
              </Suspense>
            </EngineBoundary>
          </div>
        )}
      </div>
    </main>
  );
}
