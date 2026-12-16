/** Compact segmented timer selector with spacious inline drawer and quick presets. */
import { Info, Minus, Plus } from 'lucide-react';
import type { TimeLimit } from '../core/timingTypes';
import { isSetupTimeLimit } from '../core/timing';
import { number, t } from '../i18n';

interface Props {
  value: TimeLimit;
  onChange(value: TimeLimit): void;
}

const questionPresets = [15, 30, 60, 90];
const quizPresets = [5, 10, 15, 30];

export function TimeLimitSetup({ value, onChange }: Props) {
  const modes = ['none', 'quiz', 'question'] as const;
  const maximumDuration = value.mode === 'question' ? 3600 : 1440;
  const currentUnitValue =
    value.mode !== 'none' && Number.isFinite(value.seconds)
      ? value.seconds / (value.mode === 'quiz' ? 60 : 1)
      : '';
  const presets = value.mode === 'question' ? questionPresets : quizPresets;

  function adjust(delta: number) {
    if (value.mode === 'none') return;

    const units = Math.max(1, Math.min(maximumDuration, Number(currentUnitValue) + delta));
    onChange({ mode: value.mode, seconds: units * (value.mode === 'quiz' ? 60 : 1) });
  }

  return (
    <div className="inspector-section">
      <div className="time-modes" role="radiogroup" aria-label={t('timeTitle')}>
        {modes.map(mode => (
          <label className={`time-mode ${value.mode === mode ? 'selected' : ''}`} key={mode}>
            <input
              type="radio"
              name="time-mode"
              checked={value.mode === mode}
              onChange={() =>
                onChange(
                  mode === 'none' ? { mode } : { mode, seconds: mode === 'question' ? 30 : 600 },
                )
              }
            />
            <span>
              {t(mode === 'none' ? 'timeNone' : mode === 'question' ? 'timeQuestion' : 'timeQuiz')}
            </span>
          </label>
        ))}
      </div>
      {value.mode !== 'none' && (
        <div className="time-detail">
          <div className="time-detail-head">
            <label htmlFor="time-duration">
              {t(value.mode === 'question' ? 'timeSeconds' : 'timeMinutes')}
            </label>
            <span className="inspector-meta">
              {t(value.mode === 'question' ? 'timeSecondsRange' : 'timeMinutesRange')}
            </span>
          </div>
          <div className="time-input-row">
            <div className="time-input-unit">
              <button className="icon-button" aria-label={t('decreaseTime')} onClick={() => adjust(-1)}>
                <Minus size={17} />
              </button>
              <input
                id="time-duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={maximumDuration}
                step={1}
                value={currentUnitValue}
                onChange={event =>
                  onChange({
                    mode: value.mode as 'question' | 'quiz',
                    seconds:
                      event.target.value === ''
                        ? Number.NaN
                        : Number(event.target.value) * (value.mode === 'quiz' ? 60 : 1),
                  })
                }
                aria-invalid={!isSetupTimeLimit(value)}
                aria-describedby="time-help time-validation"
              />
              <button className="icon-button" aria-label={t('increaseTime')} onClick={() => adjust(1)}>
                <Plus size={17} />
              </button>
            </div>
            <div className="time-presets">
              {presets.map(preset => {
                const presetSeconds = value.mode === 'quiz' ? preset * 60 : preset;
                const active = value.seconds === presetSeconds;

                return (
                  <button
                    key={preset}
                    type="button"
                    className={active ? 'time-preset active' : 'time-preset'}
                    onClick={() =>
                      onChange({
                        mode: value.mode as 'question' | 'quiz',
                        seconds: presetSeconds,
                      })
                    }
                  >
                    {t(value.mode === 'question' ? 'timePresetSeconds' : 'timePresetMinutes', {
                      count: number(preset),
                    })}
                  </button>
                );
              })}
            </div>
          </div>
          <p
            id="time-validation"
            className="inline-error"
            role={isSetupTimeLimit(value) ? undefined : 'alert'}
          >
            {!isSetupTimeLimit(value) && t('timeInvalid', { max: number(maximumDuration) })}
          </p>
          <div className="time-help-box" id="time-help">
            <Info size={15} aria-hidden="true" />
            <p>
              {t(value.mode === 'question' ? 'timeQuestionHint' : 'timeQuizHint')} {t('timePersists')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
