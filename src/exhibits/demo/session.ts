export type DemoCapability = 'webgl2' | 'wasm' | 'worker' | 'fine-pointer';

export interface DemoManifest {
  id: string;
  version: number;
  label: string;
  requirements: readonly DemoCapability[];
}

export interface DemoContext {
  host: HTMLElement;
  signal: AbortSignal;
}

export interface DemoAdapter {
  id: string;
  version: number;
  preload?: (signal: AbortSignal) => void | Promise<void>;
  mount: (context: DemoContext) => void | Promise<void>;
  pause: () => void | Promise<void>;
  resume: () => void | Promise<void>;
  unmount: () => void | Promise<void>;
  onError?: (error: unknown) => void;
}

export type DemoLoader = () => Promise<DemoAdapter>;

export function missingCapabilities(
  manifest: DemoManifest,
  available: ReadonlySet<DemoCapability>,
) {
  return manifest.requirements.filter(
    (capability) => !available.has(capability),
  );
}

export function createDemoSession({
  manifest,
  load,
  host,
  available,
  onError,
}: {
  manifest: DemoManifest;
  load: DemoLoader;
  host: HTMLElement;
  available: ReadonlySet<DemoCapability>;
  onError: (error: unknown) => void;
}) {
  const controller = new AbortController();
  const { signal } = controller;
  let adapter: DemoAdapter | undefined;
  let mounted = false;
  let stopped = false;
  let queued = Promise.resolve();
  let disposal: Promise<void> | undefined;

  function report(error: unknown) {
    if (signal.aborted) return;
    try {
      adapter?.onError?.(error);
    } finally {
      onError(error);
    }
  }

  const unavailable = missingCapabilities(manifest, available);
  if (unavailable.length) {
    queued = Promise.resolve().then(() =>
      report(new Error('This demonstration needs ' + unavailable.join(', '))),
    );
  } else {
    queued = (async () => {
      try {
        const implementation = await load();
        signal.throwIfAborted();
        if (
          implementation.id !== manifest.id ||
          implementation.version !== manifest.version
        ) {
          throw new Error(
            'The demonstration bundle has a different identifier or version.',
          );
        }
        adapter = implementation;
        await adapter.preload?.(signal);
        signal.throwIfAborted();
        // A partial mount can still acquire resources, so close always unmounts it.
        mounted = true;
        await adapter.mount({ host, signal });
      } catch (error) {
        report(error);
      }
    })();
  }

  return {
    ready: queued,
    setPaused(paused: boolean) {
      queued = queued.then(async () => {
        if (stopped || !mounted || !adapter) return;
        try {
          await (paused ? adapter.pause() : adapter.resume());
        } catch (error) {
          report(error);
        }
      });
      return queued;
    },
    close() {
      if (disposal) return disposal;
      stopped = true;
      controller.abort();
      disposal = queued.finally(async () => {
        if (mounted) await adapter?.unmount();
      });
      return disposal;
    },
  };
}
