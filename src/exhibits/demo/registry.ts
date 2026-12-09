import type { DemoLoader, DemoManifest } from './session';

/**
 * Add a lazy import here alongside the relevant exhibit's manifest when its
 * demonstration and accompanying content are ready for visitors.
 */
const modules: ReadonlyMap<string, DemoLoader> = new Map([]);

export function getDemoModule(manifest: DemoManifest) {
  return modules.get(manifest.id);
}
