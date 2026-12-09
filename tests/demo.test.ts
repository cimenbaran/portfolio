import { describe, expect, it, vi } from 'vitest';
import {
  createDemoSession,
  missingCapabilities,
} from '../src/exhibits/demo/session';
import type {
  DemoAdapter,
  DemoCapability,
  DemoManifest,
} from '../src/exhibits/demo/session';

const manifest = {
  id: 'test-fixture',
  version: 1,
  label: 'Fixture',
  requirements: ['worker'],
} satisfies DemoManifest;
const host = {} as HTMLElement;
const available = new Set<DemoCapability>(['worker']);

function implementation(): DemoAdapter {
  return {
    id: manifest.id,
    version: manifest.version,
    preload: vi.fn(),
    mount: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    unmount: vi.fn(),
  };
}

describe('exhibit demonstrations', () => {
  it('does not import the module on a device missing a requirement', async () => {
    const load = vi.fn(async () => implementation());
    const onError = vi.fn();
    const session = createDemoSession({
      manifest,
      load,
      host,
      available: new Set(),
      onError,
    });
    await session.ready;
    expect(missingCapabilities(manifest, new Set())).toEqual(['worker']);
    expect(load).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledOnce();
  });

  it('preloads, mounts, handles visibility, and disposes once', async () => {
    const adapter = implementation();
    const session = createDemoSession({
      manifest,
      load: async () => adapter,
      host,
      available,
      onError: vi.fn(),
    });
    await session.ready;
    expect(adapter.preload).toHaveBeenCalledOnce();
    expect(adapter.mount).toHaveBeenCalledWith({
      host,
      signal: expect.any(AbortSignal),
    });
    await session.setPaused(true);
    await session.setPaused(false);
    expect(adapter.pause).toHaveBeenCalledOnce();
    expect(adapter.resume).toHaveBeenCalledOnce();
    await Promise.all([session.close(), session.close()]);
    expect(adapter.unmount).toHaveBeenCalledOnce();
  });

  it('releases a partially mounted demo after exit', async () => {
    const partial = vi.fn(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise<void>((_, reject) =>
          signal.addEventListener('abort', () => reject(signal.reason)),
        ),
    );
    const adapter = { ...implementation(), mount: partial };
    const onError = vi.fn();
    const session = createDemoSession({
      manifest,
      load: async () => adapter,
      host,
      available,
      onError,
    });
    await vi.waitFor(() => expect(partial).toHaveBeenCalledOnce());
    await session.close();
    expect(adapter.unmount).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });
});
