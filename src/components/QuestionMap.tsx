/** Native modal for finding questions at every viewport size. */
import { useEffect, useRef, type ComponentProps } from 'react';
import { t } from '../i18n';
import { QuestionNavigator } from './QuestionNavigator';

type Props = ComponentProps<typeof QuestionNavigator> & { onClose(): void };

export function QuestionMap({ onClose, onNavigate, onFinish, ...props }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();

    return () => element?.close();
  }, []);

  function dismiss() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className="modal-dialog quiz-map"
      aria-label={t('questionNav')}
      onCancel={event => {
        event.preventDefault();
        dismiss();
      }}
    >
      <QuestionNavigator
        {...props}
        onClose={dismiss}
        onNavigate={position => {
          dismiss();
          onNavigate(position);
        }}
        onFinish={() => {
          dismiss();
          onFinish();
        }}
      />
    </dialog>
  );
}
