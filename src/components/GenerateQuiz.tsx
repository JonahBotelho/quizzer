/** Discover generation availability without affecting browser-only practice. */
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GenerationDialog } from './GenerationDialog';
import { generationAvailability } from '../generation/client';
import type { GenerationAvailability } from '../core/generation';
import type { SaveGenerated } from '../hooks/useQuizGeneration';
import type { Bank } from '../core/types';
import { t } from '../i18n';

interface Props {
  requested: boolean;
  onHandled(): void;
  ready: boolean;
  onSave: SaveGenerated;
  onGenerated(bank: Bank): void;
}

export function GenerateQuiz({ requested, onHandled, ready, onSave, onGenerated }: Props) {
  const [availability, setAvailability] = useState<GenerationAvailability | null>(null);
  const [open, setOpen] = useState(false);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!open && wasOpen.current) trigger.current?.focus();

    wasOpen.current = open;
  }, [open]);
  useEffect(() => {
    const controller = new AbortController();
    void generationAvailability(
      AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
    ).then(value => {
      if (!controller.signal.aborted) setAvailability(value);
    });

    return () => controller.abort();
  }, []);

  const hint =
    availability === null
      ? t('generationChecking')
      : availability.available
        ? undefined
        : t('generationUnavailable');
  const disabled = !ready || !availability?.available;

  useEffect(() => {
    if (!requested || availability === null || !ready) return;

    onHandled();
    if (availability.available) setOpen(true);
    else {
      setTooltipDismissed(false);
      trigger.current?.focus();
    }
  }, [availability, requested, ready, onHandled]);

  return (
    <section className="generation-banner">
      <Wave />
      <h2>
        <span>{t('generateBanner')}</span>
        <span>{t('generateMobile')}</span>
      </h2>
      <p>{t('generateIntro')}</p>
      <div
        className="generation-entry"
        data-tooltip-dismissed={tooltipDismissed}
        onPointerEnter={() => setTooltipDismissed(false)}
        onFocus={() => setTooltipDismissed(false)}
        onKeyDown={event => {
          if (event.key === 'Escape') setTooltipDismissed(true);
        }}
      >
        <button
          ref={trigger}
          type="button"
          className="button small"
          aria-disabled={disabled}
          aria-describedby={hint ? 'generation-availability' : undefined}
          onClick={() => {
            if (!disabled) setOpen(true);
          }}
        >
          <Sparkles size={15} />
          {t('generateQuiz')}
        </button>
        {hint && (
          <span id="generation-availability" className="generation-tooltip" role="tooltip">
            {hint}
          </span>
        )}
      </div>
      {open && (
        <GenerationDialog
          passwordRequired={availability?.passwordRequired ?? true}
          onSave={onSave}
          onClose={() => setOpen(false)}
          onGenerated={bank => {
            setOpen(false);
            onGenerated(bank);
          }}
        />
      )}
    </section>
  );
}

function Wave() {
  return (
    <svg className="wave" viewBox="0 0 660 230" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="wave">
          {['0%', '31%', '63%', '83%', '100%'].map((offset, index) => (
            <stop key={offset} offset={offset} stopColor={`var(--wave-${index})`} />
          ))}
        </linearGradient>
      </defs>
      {Array.from({ length: 64 }, (_, i) => (
        <path key={i} stroke="url(#wave)" strokeWidth="1.35"
          d={`M0 ${135 + i * .4} C160 ${280 - i * 4} 183 ${-125 + i * 6} 320 ${122 + i * .9}
            S500 ${-92 + i * 6} 692 ${18 + i * 3}`} />
      ))}
    </svg>
  );
}
