import { assetUrl } from './assets';

const effectLevels = { select: 0.6, travel: 0.61, arrival: 0.65 };
type Effect = keyof typeof effectLevels;
type Loop = 'ambient-score' | 'fountain';
type Track = Effect | Loop;

function createPlayback() {
  const context = new AudioContext();
  const master = context.createGain();
  const music = context.createGain();
  const water = context.createGain();
  const pan = context.createStereoPanner();
  master.gain.value = 0;
  music.gain.value = 0.39;
  water.gain.value = 0;
  music.connect(master);
  water.connect(pan).connect(master);
  master.connect(context.destination);
  return {
    context,
    master,
    music,
    water,
    pan,
    buffers: new Map<Track, Promise<AudioBuffer>>(),
    loops: new Set<Loop>(),
    effects: new Set<AudioBufferSourceNode>(),
  };
}

type Playback = ReturnType<typeof createPlayback>;

class MuseumSound {
  private playback: Playback | null = null;
  private enabled = false;
  private generation = 0;

  get running() {
    return this.enabled && this.playback?.context.state === 'running';
  }

  enableFromGesture() {
    if (this.enabled && this.running) return;
    try {
      this.playback ??= createPlayback();
    } catch {
      return;
    }
    this.enabled = true;
    this.syncVisibility();
    const playback = this.playback;
    for (const name of ['select', 'travel', 'arrival'] as const) {
      void this.buffer(playback, name).catch(() => {});
    }
    void this.loop(playback, 'ambient-score', playback.music);
    void this.loop(playback, 'fountain', playback.water);
  }

  disable() {
    this.enabled = false;
    this.syncVisibility();
  }

  syncVisibility() {
    const playback = this.playback;
    if (!playback) return;
    const { context, master, effects } = playback;
    const audible = this.enabled && !document.hidden;
    if (audible) {
      master.gain.setTargetAtTime(0.9, context.currentTime, 0.1);
      void context.resume().catch(() => {});
      return;
    }
    this.generation += 1;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setValueAtTime(0, context.currentTime);
    for (const source of effects) source.stop();
    effects.clear();
    void context.suspend().catch(() => {});
  }

  async play(name: Effect) {
    const playback = this.playback;
    if (!playback || !this.enabled || document.hidden) return;
    const generation = this.generation;
    const requested = performance.now();
    try {
      const buffer = await this.buffer(playback, name);
      if (
        !this.running ||
        generation !== this.generation ||
        performance.now() - requested > 650
      )
        return;
      const { context, effects } = playback;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      gain.gain.value = effectLevels[name];
      source.connect(gain).connect(playback.master);
      effects.add(source);
      source.onended = () => {
        effects.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      source.start();
    } catch {
      // Sound is optional, and navigation must remain available if a clip fails.
    }
  }

  setFountain(gain: number, pan: number) {
    const playback = this.playback;
    if (!playback) return;
    const now = playback.context.currentTime;
    playback.water.gain.setTargetAtTime(gain * 0.23, now, 0.18);
    playback.pan.pan.setTargetAtTime(pan, now, 0.14);
  }

  release() {
    this.disable();
    const context = this.playback?.context;
    this.playback = null;
    void context?.close().catch(() => {});
  }

  private buffer(playback: Playback, name: Track) {
    const stored = playback.buffers.get(name);
    if (stored) return stored;
    const pending = fetch(assetUrl(`audio/${name}.mp3`))
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load ${name}`);
        return response.arrayBuffer();
      })
      .then((bytes) => playback.context.decodeAudioData(bytes))
      .catch((error: unknown) => {
        playback.buffers.delete(name);
        throw error;
      });
    playback.buffers.set(name, pending);
    return pending;
  }

  private async loop(playback: Playback, name: Loop, output: GainNode) {
    if (playback.loops.has(name)) return;
    try {
      const buffer = await this.buffer(playback, name);
      if (
        this.playback !== playback ||
        !this.enabled ||
        playback.loops.has(name)
      )
        return;
      const source = playback.context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(output);
      source.start();
      playback.loops.add(name);
    } catch {
      // The UI can retry on the next explicit enable if the audio is unavailable.
    }
  }
}

export const museumSound = new MuseumSound();
