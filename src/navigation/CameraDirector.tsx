import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  Euler,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
} from 'three';
import type { Camera } from 'three';
import { isDistrict } from '../content/museum';
import type { DistrictId } from '../content/museum';
import {
  campusAnchor,
  campusOrbitBounds,
  districtAtZoom,
  travelDuration,
} from './campusNavigation';
import { useNavigation } from './store';
import {
  campusDistricts,
  introPath,
  locationView,
  portraitAspect,
  travelViews,
} from './waypoints';
import type { View } from './waypoints';

const ACTION = CameraControlsImpl.ACTION;

function applyView(controls: CameraControlsImpl, view: View) {
  void controls.setLookAt(...view.eye, ...view.aim, false);
}

function applyFieldOfView(camera: Camera, fov: number) {
  if (
    camera instanceof PerspectiveCamera &&
    Math.abs(camera.fov - fov) >= 0.015
  ) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

export function CameraDirector({ scenesReady }: { scenesReady: boolean }) {
  const controlsRef = useRef<CameraControlsImpl>(null);
  const previousPortrait = useRef<boolean | null>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const inputSurface = useThree((state) => state.events.connected) ?? canvas;
  const camera = useThree((state) => state.camera);
  const getThree = useThree((state) => state.get);
  const aspect = useThree(({ size }) => size.width / Math.max(1, size.height));
  const portrait = aspect < portraitAspect;
  const {
    location,
    arrived,
    request,
    motion,
    engine,
    overlayOpen,
    reducedMotion,
  } = useNavigation();
  const ready = engine === 'available' && (location === 'plaza' || scenesReady);
  const canExplore = motion === 'none' && !overlayOpen;
  const showPlaza = arrived === 'plaza';
  const pointer = useMemo(
    () => ({
      desired: new Vector2(),
      angle: new Vector2(),
      dragging: false,
      zoomUntil: 0,
      wheel: {
        ray: new Raycaster(),
        screen: new Vector2(),
        previousScreen: new Vector2(),
        anchor: new Vector3(),
        hit: new Vector3(),
        eye: new Vector3(),
        aim: new Vector3(),
        correction: new Vector3(),
        district: null as DistrictId | null,
        last: -Infinity,
      },
      target: new Vector3(),
      turn: new Quaternion(),
      rotation: new Euler(0, 0, 0, 'YXZ'),
    }),
    [],
  );

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.mouseButtons.wheel = ACTION.NONE;

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      pointer.desired.set(
        MathUtils.clamp((2 * event.clientX) / window.innerWidth - 1, -1, 1),
        MathUtils.clamp(1 - (2 * event.clientY) / window.innerHeight, -1, 1),
      );
    }
    function down(event: PointerEvent) {
      if (event.pointerType === 'mouse') pointer.dragging = true;
    }
    function up() {
      pointer.dragging = false;
    }
    function clear() {
      up();
      pointer.desired.set(0, 0);
      pointer.zoomUntil = 0;
      pointer.wheel.last = -Infinity;
    }
    function zoom(event: WheelEvent) {
      const state = useNavigation.getState();
      if (
        !controls ||
        !event.deltaY ||
        state.arrived !== 'plaza' ||
        state.motion !== 'none' ||
        state.overlayOpen
      )
        return;
      event.preventDefault();
      const now = performance.now();
      pointer.zoomUntil = event.deltaY < 0 ? now + 850 : 0;
      const { wheel } = pointer;
      const bounds = canvas.getBoundingClientRect();
      wheel.screen.set(
        (2 * (event.clientX - bounds.left)) / bounds.width - 1,
        1 - (2 * (event.clientY - bounds.top)) / bounds.height,
      );
      if (
        now - wheel.last > 300 ||
        wheel.screen.distanceToSquared(wheel.previousScreen) > 0.002
      ) {
        wheel.ray.setFromCamera(wheel.screen, camera);
        const marker =
          event.target instanceof Element
            ? event.target
                .closest('[data-museum-district]')
                ?.getAttribute('data-museum-district')
            : undefined;
        wheel.district = campusAnchor(
          wheel.ray.ray,
          wheel.anchor,
          wheel.hit,
          campusDistricts.find((district) => district === marker),
        );
        wheel.previousScreen.copy(wheel.screen);
      }
      wheel.last = now;

      // Keep the picked point beneath the pointer as the orbit rig moves.
      controls.getPosition(wheel.eye);
      controls.getTarget(wheel.aim);
      const radius = wheel.eye.distanceTo(wheel.aim);
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 18
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? bounds.height
            : 1;
      const requested = Math.exp(
        MathUtils.clamp(event.deltaY * unit, -490, 490) * 0.00116,
      );
      const scale = MathUtils.clamp(
        requested,
        controls.minDistance / radius,
        controls.maxDistance / radius,
      );
      wheel.eye.sub(wheel.anchor).multiplyScalar(scale).add(wheel.anchor);
      wheel.aim.sub(wheel.anchor).multiplyScalar(scale).add(wheel.anchor);
      campusOrbitBounds.clampPoint(wheel.aim, wheel.correction).sub(wheel.aim);
      wheel.eye.add(wheel.correction);
      wheel.aim.add(wheel.correction);
      void controls.setLookAt(
        ...wheel.eye.toArray(),
        ...wheel.aim.toArray(),
        !state.reducedMotion,
      );
    }

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', clear);
    canvas.addEventListener('pointerdown', down, { passive: true });
    inputSurface.addEventListener('pointerleave', clear);
    inputSurface.addEventListener('wheel', zoom as EventListener, {
      passive: false,
    });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', clear);
      canvas.removeEventListener('pointerdown', down);
      inputSurface.removeEventListener('pointerleave', clear);
      inputSurface.removeEventListener('wheel', zoom as EventListener);
    };
  }, [camera, canvas, inputSurface, pointer]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (canExplore && showPlaza && performance.now() <= pointer.zoomUntil) {
      const approached = districtAtZoom(
        camera.position,
        pointer.wheel.district,
      );
      if (approached) {
        pointer.zoomUntil = 0;
        useNavigation.getState().navigate(approached);
      }
    }

    const before = pointer.angle.lengthSq();
    const track = canExplore && !reducedMotion && !pointer.dragging;
    pointer.angle.set(
      MathUtils.damp(
        pointer.angle.x,
        track ? -pointer.desired.x * 0.037 : 0,
        6.7,
        delta,
      ),
      MathUtils.damp(
        pointer.angle.y,
        track ? pointer.desired.y * 0.027 : 0,
        6.7,
        delta,
      ),
    );
    if (before < 0.0000001 && pointer.angle.lengthSq() < 0.0000001) return;
    controls.getTarget(pointer.target, false);
    camera.lookAt(pointer.target);
    pointer.turn.setFromEuler(
      pointer.rotation.set(pointer.angle.y, pointer.angle.x, 0),
    );
    camera.quaternion.multiply(pointer.turn);
    camera.updateMatrixWorld();
  }, -0.5);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !ready) return;

    controls.setBoundary();
    controls.minDistance = 0.2;
    controls.maxDistance = 250;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI - 0.05;

    const { width, height } = getThree().size;
    const end = locationView(location, width / Math.max(1, height));
    const startingFov = camera instanceof PerspectiveCamera ? camera.fov : 47;
    const endingFov = end.fov ?? 47;
    const resized =
      previousPortrait.current !== null &&
      previousPortrait.current !== portrait;
    previousPortrait.current = portrait;
    if (motion === 'none') {
      if (resized) {
        applyView(controls, end);
        applyFieldOfView(camera, endingFov);
      }
      if (location === 'plaza') {
        controls.setBoundary(campusOrbitBounds);
        controls.minDistance = 1.2;
        controls.maxDistance = 205;
        controls.minPolarAngle = 0.32;
        controls.maxPolarAngle = 1.4;
      }
      return;
    }
    if (motion === 'cut' || (arrived == null && motion !== 'intro')) {
      applyView(controls, end);
      applyFieldOfView(camera, endingFov);
      useNavigation.getState().finish(request);
      return;
    }

    const activeControls = controls;
    const position = controls.getPosition(new Vector3(), false);
    const target = controls.getTarget(new Vector3(), false);
    const current = { eye: position.toArray(), aim: target.toArray() };
    const shots =
      motion === 'intro'
        ? introPath(portrait)
        : travelViews(current, arrived, location, end);
    const eye = new CatmullRomCurve3(
      shots.map((shot) => new Vector3(...shot.eye)),
    );
    const aim = new CatmullRomCurve3(
      shots.map((shot) => new Vector3(...shot.aim)),
    );
    const progress = { value: 0 };

    function update() {
      applyFieldOfView(
        camera,
        MathUtils.lerp(startingFov, endingFov, progress.value),
      );
      // Length-weight the long runs while reserving time for doorway shots.
      // Positions and look-at targets remain paired along the two splines.
      const distance = MathUtils.lerp(
        progress.value,
        eye.getUtoTmapping(progress.value, 0),
        motion === 'intro' ? 1 : 0.63,
      );
      const nextPosition = eye.getPoint(distance, position);
      const nextTarget = aim.getPoint(distance, target);
      void activeControls.setLookAt(
        nextPosition.x,
        nextPosition.y,
        nextPosition.z,
        nextTarget.x,
        nextTarget.y,
        nextTarget.z,
        false,
      );
    }

    update();
    const timeline = gsap.timeline({
      onComplete: () => useNavigation.getState().finish(request),
    });
    timeline.to(progress, {
      value: 1,
      duration: motion === 'intro' ? 5.55 : travelDuration(arrived, location),
      delay: motion === 'intro' ? 0.72 : 0,
      ease: 'power2.inOut',
      onUpdate: update,
    });
    const updateVisibility = () => timeline.paused(document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    updateVisibility();

    return () => {
      timeline.kill();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, [arrived, camera, getThree, location, motion, portrait, ready, request]);

  useLayoutEffect(() => {
    if (ready && motion === 'none' && portrait)
      applyFieldOfView(camera, locationView(location, aspect).fov ?? 47);
  }, [aspect, camera, location, motion, portrait, ready]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !canExplore) return;

    if (showPlaza) {
      const setButton = (event: KeyboardEvent) => {
        controls.mouseButtons.left = event.shiftKey
          ? ACTION.TRUCK
          : ACTION.ROTATE;
      };
      const resetButton = () => {
        controls.mouseButtons.left = ACTION.ROTATE;
      };
      window.addEventListener('keydown', setButton);
      window.addEventListener('keyup', setButton);
      window.addEventListener('blur', resetButton);
      return () => {
        resetButton();
        window.removeEventListener('keydown', setButton);
        window.removeEventListener('keyup', setButton);
        window.removeEventListener('blur', resetButton);
      };
    }

    if (arrived == null || !isDistrict(arrived)) return;
    const { width, height } = getThree().size;
    const defaultView = locationView(arrived, width / Math.max(1, height));
    const eye = new Vector3();
    const direction = new Vector3();
    const baseYaw = Math.atan2(
      defaultView.aim[0] - defaultView.eye[0],
      defaultView.eye[2] - defaultView.aim[2],
    );
    let drag: {
      id: number;
      x: number;
      y: number;
      yaw: number;
      pitch: number;
      distance: number;
    } | null = null;

    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      controls.getPosition(eye, false);
      controls.getTarget(direction, false).sub(eye);
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        yaw: Math.atan2(direction.x, -direction.z),
        pitch: Math.atan2(direction.y, Math.hypot(direction.x, direction.z)),
        distance: direction.length(),
      };
      if (event.isTrusted && !canvas.hasPointerCapture(event.pointerId))
        canvas.setPointerCapture(event.pointerId);
    };

    const move = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      const turnPerPixel = portrait
        ? 2.2 / Math.max(1, canvas.clientWidth)
        : 0.004;
      const yaw = drag.yaw + (drag.x - event.clientX) * turnPerPixel;
      drag.yaw = portrait
        ? yaw
        : MathUtils.clamp(yaw, baseYaw - 0.43, baseYaw + 0.43);
      drag.pitch = MathUtils.clamp(
        drag.pitch + (event.clientY - drag.y) * 0.003,
        portrait ? -0.68 : -0.23,
        portrait ? 0.58 : 0.26,
      );
      drag.x = event.clientX;
      drag.y = event.clientY;
      const horizontal = drag.distance * Math.cos(drag.pitch);
      void controls.setLookAt(
        eye.x,
        eye.y,
        eye.z,
        eye.x + Math.sin(drag.yaw) * horizontal,
        eye.y + Math.sin(drag.pitch) * drag.distance,
        eye.z - Math.cos(drag.yaw) * horizontal,
        false,
      );
    };
    const up = (event: PointerEvent) => {
      if (drag?.id === event.pointerId) drag = null;
    };
    const blur = () => {
      drag = null;
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('lostpointercapture', up);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', blur);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('lostpointercapture', up);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', blur);
    };
  }, [arrived, canExplore, canvas, getThree, portrait, showPlaza]);

  return (
    <CameraControls
      ref={controlsRef}
      enabled={canExplore && showPlaza}
      smoothTime={0.24}
      draggingSmoothTime={0.13}
      dollySpeed={0.45}
      azimuthRotateSpeed={0.57}
      polarRotateSpeed={0.46}
      truckSpeed={0.45}
      dollyToCursor
    />
  );
}
