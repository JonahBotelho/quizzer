/** Show a moving window of nearby questions, or a filtered page inside the question list. */
import { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';

import type { Attempt } from '../core/types';
import { nearby, pageSize, questionGroups, questionPage, questionState, type Filter } from '../core/navigation';
import { timedOut } from '../core/timing';
import { number, t } from '../i18n';
import { Countdown } from './Countdown';
import { Pager } from './Pager';

interface Props {
  attempt: Attempt;
  busy: boolean;
  onNavigate(position: number): void;
}

const labels = {
  correct: 'stateCorrect',
  missed: 'stateIncorrect',
  saved: 'stateAwaitingGrade',
  remaining: 'stateUnanswered',
} as const;

function QuestionButton({ attempt, position, busy, onNavigate }: Props & { position: number }) {
  const current = attempt.position === position;
  const state = questionState(attempt, position);
  const expired = timedOut(attempt, position);
  const description = t(expired ? 'timeStateExpired' : labels[state]);
  const stateLabel = current
    ? t('questionCurrentState', { current: t('stateCurrent'), state: description })
    : description;

  return (
    <button
      className={`step ${state} ${current ? 'current' : ''} ${expired ? 'expired' : ''}`}
      aria-current={current ? 'step' : undefined}
      aria-label={t('questionLabel', { number: number(position + 1), state: stateLabel })}
      disabled={busy}
      onClick={() => onNavigate(position)}
    >
      {number(position + 1)}
      {state === 'correct' && <Check size={12} aria-hidden="true" />}
      {state === 'missed' && <X size={12} aria-hidden="true" />}
    </button>
  );
}

function windowSize() {
  return window.matchMedia('(max-width: 767px)').matches ? 5 : 9;
}

export function NearbyQuestions(props: Props) {
  const { position, questions } = props.attempt;
  const [size, setSize] = useState(windowSize);
  const [centre, setCentre] = useState(position);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setSize(windowSize());
    media.addEventListener('change', update);

    return () => media.removeEventListener('change', update);
  }, []);

  const items = nearby(questions.length, centre, size);
  const overflow = questions.length > size;

  function browse(direction: number) {
    // Browse without starting a timer or saving an answer until a number is selected.
    const next = items[0] + Math.floor(size / 2) + direction * size;
    setCentre(Math.max(0, Math.min(questions.length - 1, next)));
  }

  return (
    <div className="nearby">
      {overflow && (
        <button className="range-arrow" disabled={items[0] === 0} aria-label={t('previousRange')}
          onClick={() => browse(-1)}>
          <ChevronLeft size={18} />
        </button>
      )}
      <nav className="question-numbers" aria-label={t('nearbyQuestions')}>
        {items.map(index => <QuestionButton key={index} {...props} position={index} />)}
      </nav>
      {overflow && (
        <button className="range-arrow" disabled={items.at(-1) === questions.length - 1}
          aria-label={t('nextRange')} onClick={() => browse(1)}>
          <ChevronRight size={18} />
        </button>
      )}
    </div>
  );
}

const filters = ['all', 'missed', 'remaining'] as const;
const filterLabels = { all: 'filterAll', missed: 'quizMissedLabel', remaining: 'quizRemainingLabel' } as const;

function JumpForm({ attempt, busy, onNavigate }: Props) {
  return (
    <form className="jump-form" onSubmit={event => {
      event.preventDefault();
      const value = new FormData(event.currentTarget).get('position');
      onNavigate(Number(value) - 1);
    }}>
      <label htmlFor="jump-input">{t('jumpTo')}</label>
      <input id="jump-input" name="position" type="number" inputMode="numeric" required
        min={1} max={attempt.questions.length} defaultValue={attempt.position + 1} />
      <button className="button secondary small" disabled={busy}>
        {t('jumpGo')} <ArrowRight size={16} />
      </button>
    </form>
  );
}

export function QuestionNavigator(props: Props & { onClose(): void; onFinish(): void }) {
  const { attempt, onClose, busy, onFinish } = props;
  const groups = questionGroups(attempt);
  const [filter, setFilter] = useState<Filter>('all');
  const [requested, setRequested] = useState(Math.floor(attempt.position / pageSize));
  const positions = groups[filter];
  const { page, start, lastPage, items } = questionPage(positions, requested);
  const hasWritten = attempt.questions.some(question => question.type === 'short-answer');

  return (
    <>
      <div className="panel-title">
        <h2>{t('questionNav')}</h2>
        <button className="icon-button" aria-label={t('closeQuestionMap')} onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className="map-body">
        <div className="quiz-position">
          {t('questionPosition', { current: number(attempt.position + 1), total: number(groups.all.length) })}
          <Countdown attempt={attempt} />
        </div>
        <div className="quiz-stat-strip">
          <span><strong className="ok">{number(groups.correct.length)}</strong>{t('correctLabel')}</span>
          <span><strong className="bad">{number(groups.missed.length)}</strong>{t('quizMissedLabel')}</span>
          {!!groups.saved.length && <span>{t('navSaved', { count: number(groups.saved.length) })}</span>}
          <span><strong>{number(groups.remaining.length)}</strong>{t('quizRemainingLabel')}</span>
        </div>
        <div className="map-filters" role="group" aria-label={t('questionFilter')}>
          {filters.map(id => (
            <button key={id} aria-pressed={filter === id} onClick={() => {
              setFilter(id);
              setRequested(0);
            }}>
              {t(filterLabels[id])} {number(groups[id].length)}
            </button>
          ))}
        </div>
        {lastPage > 0 && (
          <Pager index={page} last={lastPage} onChange={setRequested} label={t('rangeSummary', {
            first: number(start + 1),
            last: number(start + items.length),
            total: number(positions.length),
          })} />
        )}
        <nav className="question-numbers" aria-label={t('questionNav')}>
          {items.map(position => <QuestionButton key={position} {...props} position={position} />)}
        </nav>
        {!items.length && <p role="status">{t('noMatchingQuestions')}</p>}
        {groups.all.length > pageSize && <JumpForm {...props} />}
        {attempt.timing?.limit.mode === 'question' && <p>{t('timeQuestionNavHint')}</p>}
        {hasWritten && <p>{t('gradingDisclosure')}</p>}
      </div>
      <div className="map-actions">
        <button className="button secondary" disabled={busy} onClick={onFinish}>{t('finish')}</button>
        <button className="button" onClick={onClose}>
          {t('backToQuestion', { number: number(attempt.position + 1) })}
        </button>
      </div>
    </>
  );
}
