/** Pinned session controls with a cancellable draft countdown. */
import { useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Clock3, X } from 'lucide-react';

import { quizLengths, resolveQuestionCount, type QuizLength } from '../core/quizLength';
import { isSetupTimeLimit } from '../core/timing';
import type { TimeLimit } from '../core/timingTypes';
import type { Bank } from '../core/types';
import { number, t } from '../i18n';
import { SessionSummary } from './SessionSummary';
import { TimeLimitSetup } from './TimeLimitSetup';

interface Props {
  bank: Bank;
  length: QuizLength;
  limit: TimeLimit;
  busy: boolean;
  onLengthChange(length: QuizLength): void;
  onLimitChange(limit: TimeLimit): void;
  onStart(): void;
}

function TimerSettings({ limit, onLimitChange }: Pick<Props, 'limit' | 'onLimitChange'>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(limit);
  const summary = limit.mode === 'none' ? t('timeNone') : limit.mode === 'quiz'
    ? t('timerQuizSummary', { count: number(limit.seconds / 60) })
    : t('timerEachSummary', { count: number(limit.seconds) });

  return (
    <>
      <button className="button secondary time-trigger" aria-haspopup="dialog" onClick={() => {
        setDraft(limit);
        dialog.current?.showModal();
      }}>
        <Clock3 size={17} />{summary}<ChevronDown size={16} />
      </button>
      <dialog className="modal-dialog time-panel" aria-labelledby="timer-title" ref={dialog}>
        <div className="panel-title">
          <h2 id="timer-title">{t('timerTitle')}</h2>
          <button className="icon-button" aria-label={t('timerClose')} onClick={() => dialog.current?.close()}>
            <X size={19} />
          </button>
        </div>
        <TimeLimitSetup value={draft} onChange={setDraft} />
        <button className="button apply-time" disabled={!isSetupTimeLimit(draft)} onClick={() => {
          onLimitChange(draft);
          dialog.current?.close();
        }}>
          {t('applyTime')}
        </button>
      </dialog>
    </>
  );
}

export function SessionPanel(props: Props) {
  const available = props.bank.questions.length;
  const length = resolveQuestionCount(props.length, available);

  return (
    <section className="session-panel" aria-label={t('yourSession')}>
      <SessionSummary bank={props.bank} length={props.length} limit={props.limit} />
      <label className="length-select">
        <span>{t(props.length === 'all' ? 'allQuestions' : 'questions', { count: number(length) })}</span>
        <ChevronDown size={16} />
        <select aria-label={t('chooseLength')} value={props.length}
          onChange={event => props.onLengthChange(quizLengths[event.target.selectedIndex])}>
          {quizLengths.map(choice => (
            <option key={choice} value={choice}>
              {choice === 'all' ? t('allQuestionsChoice') : t('questions', { count: number(choice) })}
            </option>
          ))}
        </select>
      </label>
      <TimerSettings limit={props.limit} onLimitChange={props.onLimitChange} />
      <button className="button start-button"
        disabled={props.busy || !available} onClick={props.onStart}>
        {t('start')} <ArrowRight size={18} />
      </button>
    </section>
  );
}
