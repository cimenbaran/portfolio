import { useThree } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ACESFilmicToneMapping, NoToneMapping } from 'three';
import type { Object3D } from 'three';
import { EngineBoundary } from '../app/EngineBoundary';
import type { DistrictId } from '../content/museum';
import { CameraDirector } from '../navigation/CameraDirector';
import { districtOf } from '../navigation/route';
import { useNavigation } from '../navigation/store';
import { campusDistricts, districtLayout } from '../navigation/waypoints';
import { districtModel, models } from '../runtime/assets';
import { AdaptiveQuality } from '../runtime/quality';
import { Basin } from './Basin';
import { Bloom } from './Bloom';
import { CampusSearchlights } from './CampusSearchlights';
import { DestinationMarkers } from './DestinationMarkers';
import { Dusk } from './Dusk';
import { FountainSound } from './FountainSound';
import { DistrictLighting, Lighting } from './Lighting';
import { createModelTextureLoader, Model } from './Model';
import { MuseumKinetics } from './MuseumKinetics';

type MountedModels = Record<string, Object3D | undefined>;
const campusModels = campusDistricts.filter(
  (district) => district !== 'gallery',
);
const campusRooms = campusDistricts.map((district) => ({
  district,
  url: districtModel(district, 'interior'),
}));
const overviewRefinementOrder: DistrictId[] = [
  'ai',
  'product',
  'graphics',
  'research',
  'software',
];

export function MuseumScene({
  compact,
  lowQuality,
  onLowQuality,
  pixelRatio,
  onPixelRatio,
}: {
  compact: boolean;
  lowQuality: boolean;
  onLowQuality: () => void;
  pixelRatio: number;
  onPixelRatio: (value: number) => void;
}) {
  const { location, arrived, motion, overlayOpen, setEngine } = useNavigation();
  const [mounted, setMounted] = useState<MountedModels>({});
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [refined, setRefined] = useState<ReadonlySet<DistrictId>>(
    () => new Set(),
  );
  const record = useCallback((url: string, scene: Object3D) => {
    setMounted((current) =>
      current[url] === scene ? current : { ...current, [url]: scene },
    );
  }, []);
  const release = useCallback((url: string, scene: Object3D) => {
    setMounted((current) => {
      if (current[url] !== scene) return current;
      const updated = { ...current };
      delete updated[url];
      return updated;
    });
  }, []);
  const markFailure = (url: string) =>
    setFailed((current) => new Set(current).add(url));

  const currentDistrict = districtOf(arrived);
  const nextDistrict = districtOf(location);
  const ready = !!mounted[models.exterior] && !!mounted[models.landform];
  const gl = useThree((state) => state.gl);
  const textureLoader = useMemo(() => createModelTextureLoader(gl), [gl]);
  useEffect(
    () => () => {
      if (textureLoader.transcoderPending) textureLoader.dispose();
    },
    [textureLoader],
  );
  const economical = compact || lowQuality;
  const canReflect = !lowQuality && gl.extensions.has('EXT_color_buffer_float');
  const canPostprocess =
    !economical && canReflect && gl.capabilities.maxSamples >= 2;
  useEffect(() => {
    gl.toneMapping = canPostprocess ? NoToneMapping : ACESFilmicToneMapping;
  }, [canPostprocess, gl]);
  const readyExterior = (district: DistrictId) =>
    !!mounted[districtModel(district, 'exterior')] ||
    (district !== 'gallery' && !!mounted[districtModel(district, 'lod')]);
  const interior = (district: DistrictId) =>
    mounted[districtModel(district, 'interior')];
  const destinationReady =
    !nextDistrict ||
    (!!mounted[districtModel(nextDistrict, 'exterior')] &&
      !!interior(nextDistrict));
  const districtFailure =
    nextDistrict &&
    (failed.has(districtModel(nextDistrict, 'exterior')) ||
      failed.has(districtModel(nextDistrict, 'interior')));

  const completed = (url: string) => !!mounted[url] || failed.has(url);
  const hasLightweightOverview =
    ready &&
    completed(models.gallery) &&
    campusModels.every((district) => completed(districtModel(district, 'lod')));
  const arrivalReady = nextDistrict
    ? destinationReady
    : hasLightweightOverview && campusRooms.every(({ url }) => completed(url));
  const refining = [...refined].some(
    (district) => !completed(districtModel(district, 'exterior')),
  );
  const nextRefinement =
    !economical &&
    arrived === 'plaza' &&
    motion === 'none' &&
    !overlayOpen &&
    hasLightweightOverview &&
    !refining
      ? overviewRefinementOrder.find(
          (district) => !completed(districtModel(district, 'exterior')),
        )
      : undefined;

  useEffect(() => {
    if (!nextRefinement) return;
    // Give the first complete overview a chance to paint, then promote one
    // silhouette at a time without competing with an active entry transition.
    const timer = window.setTimeout(
      () => setRefined((current) => new Set(current).add(nextRefinement)),
      refined.size === 0 ? 1250 : 240,
    );
    return () => window.clearTimeout(timer);
  }, [nextRefinement, refined.size]);

  useEffect(() => {
    if (districtFailure) setEngine('unavailable');
    else if (ready && arrivalReady) setEngine('available');
  }, [arrivalReady, districtFailure, ready, setEngine]);

  return (
    <>
      <color attach="background" args={['#253342']} />
      <fogExp2 attach="fog" args={['#455469', 0.0031]} />
      <Lighting shadows={!economical} />
      <DistrictLighting district={nextDistrict ?? currentDistrict} />
      <MuseumKinetics plazaReady={ready} />
      <FountainSound />
      {ready && <CampusSearchlights economical={economical} />}
      <Suspense fallback={null}>
        <Dusk economical={economical} />
        <Model
          url={models.exterior}
          textureLoader={textureLoader}
          onReady={record}
          hideOriginalCliff
        />
        <Model
          url={models.landform}
          textureLoader={textureLoader}
          onReady={record}
        />
        <Basin
          reflections={canReflect}
          compact={compact}
          facade={mounted[models.exterior]}
          gallery={mounted[models.gallery]}
        />
      </Suspense>
      {campusModels.map((district) => {
        if (!ready && district !== nextDistrict) return null;
        const detailed = districtModel(district, 'exterior');
        const simplified = districtModel(district, 'lod');
        const wantsDetail =
          district === currentDistrict ||
          district === nextDistrict ||
          (!economical && (refined.has(district) || !!mounted[detailed]));
        const showingDetail = wantsDetail && !!mounted[detailed];
        return (
          <group key={district} position={districtLayout[district].origin}>
            {ready && (
              <group visible={!showingDetail}>
                <EngineBoundary onError={() => markFailure(simplified)}>
                  <Suspense fallback={null}>
                    <Model
                      url={simplified}
                      textureLoader={textureLoader}
                      onReady={record}
                    />
                  </Suspense>
                </EngineBoundary>
              </group>
            )}
            {wantsDetail && (
              <group visible={showingDetail}>
                <EngineBoundary onError={() => markFailure(detailed)}>
                  <Suspense fallback={null}>
                    <Model
                      url={detailed}
                      textureLoader={textureLoader}
                      onReady={record}
                      onRelease={release}
                      evict
                    />
                  </Suspense>
                </EngineBoundary>
              </group>
            )}
          </group>
        );
      })}
      {campusRooms.map(({ district, url }) => (
        <EngineBoundary key={url} onError={() => markFailure(url)}>
          <Suspense fallback={null}>
            <Model
              url={url}
              textureLoader={textureLoader}
              origin={districtLayout[district].origin}
              onReady={record}
            />
          </Suspense>
        </EngineBoundary>
      ))}
      <CameraDirector scenesReady={destinationReady} />
      <DestinationMarkers
        compact={compact}
        exteriorReady={readyExterior}
        interior={currentDistrict ? interior(currentDistrict) : undefined}
      />
      <AdaptiveQuality
        compact={compact}
        ready={ready}
        pixelRatio={pixelRatio}
        onPixelRatio={onPixelRatio}
        lowQuality={lowQuality}
        onLowQuality={onLowQuality}
      />
      {canPostprocess && <Bloom />}
    </>
  );
}
