import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface MuseumDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function MuseumDialog({ title, onClose, children }: MuseumDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const invoker = document.activeElement;

    dialog.showModal();
    const initialFocus =
      dialog.querySelector<HTMLElement>('[data-initial-focus]') ??
      headingRef.current;
    initialFocus?.focus();

    return () => {
      dialog.close();
      if (invoker instanceof HTMLElement && invoker.isConnected)
        invoker.focus();
    };
  }, []);

  return (
    <dialog
      className="museum-dialog"
      ref={dialogRef}
      aria-labelledby={headingId}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div className="museum-dialog__surface">
        <div className="museum-dialog__head">
          <h2 ref={headingRef} id={headingId} tabIndex={-1}>
            {title}
          </h2>
          <button
            className="museum-icon-button"
            type="button"
            aria-label="Close search"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
