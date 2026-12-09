/** Modal question navigator for phones, using the same actions as the desktop sidebar. */
import { useEffect, useRef, type ComponentProps } from 'react';
import { t } from '../i18n';
import { QuestionNavigator } from './QuestionNavigator';

const mobileLayout = '(max-width: 767px), (max-height: 500px) and (pointer: coarse)';
type Props = ComponentProps<typeof QuestionNavigator> & { onClose(): void };

export function QuestionMap({ onClose, onNavigate, onFinish, ...props }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    const media = window.matchMedia(mobileLayout);

    if (!element || !media.matches) {
      onClose();

      return;
    }

    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) return;

      element?.close();
      onClose();
    }

    element.showModal();
    media.addEventListener('change', closeOnDesktop);

    return () => {
      media.removeEventListener('change', closeOnDesktop);
      element.close();
    };
  }, [onClose]);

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
