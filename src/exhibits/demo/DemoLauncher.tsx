import { useEffect, useId, useRef, useState } from 'react';
import { useNavigation } from '../../navigation/store';
import { getDemoModule } from './registry';
import { createDemoSession, missingCapabilities } from './session';
import type { DemoCapability, DemoLoader, DemoManifest } from './session';

function detectCapabilities() {
  const capabilities = new Set<DemoCapability>();
  if (typeof WebAssembly === 'object') capabilities.add('wasm');
  if (typeof Worker === 'function') capabilities.add('worker');
  if (document.querySelector('.museum-world-canvas canvas'))
    capabilities.add('webgl2');
  if (window.matchMedia('(pointer: fine)').matches)
    capabilities.add('fine-pointer');
  return capabilities;
}

export function DemoLauncher({ manifest }: { manifest: DemoManifest }) {
  const [open, setOpen] = useState(false);
  const module = getDemoModule(manifest);
  if (!module) return null;

  return (
    <>
      <button
        className="museum-button museum-button--primary"
        type="button"
        onClick={() => setOpen(true)}
      >
        {manifest.label}
      </button>
      {open && (
        <DemoDialog
          manifest={manifest}
          load={module}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function DemoDialog({
  manifest,
  load,
  onClose,
}: {
  manifest: DemoManifest;
  load: DemoLoader;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const outlet = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [message, setMessage] = useState('Loading demonstration');
  const setDemoOpen = useNavigation((state) => state.setDemoOpen);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !outlet.current) return;
    const focus = document.activeElement;
    const available = detectCapabilities();
    const supported = missingCapabilities(manifest, available).length === 0;
    dialog.showModal();
    setDemoOpen(true);
    let active = true;
    let failed = !supported;
    const session = createDemoSession({
      manifest,
      load,
      host: outlet.current,
      available,
      onError: () => {
        failed = true;
        if (active)
          setMessage(
            'The demonstration is unavailable. The exhibit remains open when you exit.',
          );
      },
    });
    void session.ready.then(() => {
      if (active && !failed) setMessage('');
    });
    function updateVisibility() {
      void session.setPaused(document.hidden);
    }
    document.addEventListener('visibilitychange', updateVisibility);
    if (document.hidden) updateVisibility();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', updateVisibility);
      dialog.close();
      void session
        .close()
        .catch((error) => console.warn('Museum demo cleanup failed', error));
      setDemoOpen(false);
      if (focus instanceof HTMLElement && focus.isConnected) focus.focus();
    };
  }, [load, manifest, setDemoOpen]);

  return (
    <dialog
      className="museum-dialog museum-demo"
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="museum-dialog__surface">
        <header className="museum-dialog__head">
          <h2 id={titleId}>{manifest.label}</h2>
          <button type="button" className="museum-button" onClick={onClose}>
            Exit demo
          </button>
        </header>
        {message && <p role="status">{message}</p>}
        <div ref={outlet} className="museum-demo__outlet" />
      </div>
    </dialog>
  );
}
