/** Reusable themed confirmation dialog for destructive or replacing actions. */
import { useEffect, useId, useRef } from 'react';

interface Props {
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  onClose(confirmed: boolean): void;
}

export function ConfirmDialog({
  title,
  description,
  cancelLabel,
  confirmLabel,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();

    return () => element.close();
  }, []);

  function close(confirmed: boolean) {
    dialog.current?.close();
    onClose(confirmed);
  }

  return (
    <dialog
      ref={dialog}
      className="modal-dialog confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        close(false);
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={() => close(false)}>
          {cancelLabel}
        </button>
        <button type="button" className="button destructive" onClick={() => close(true)}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
