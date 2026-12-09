/** Docked session navigator with live countdown, summary stats, and fixed question grid. */
import { Flag, X } from 'lucide-react';
import type { Attempt } from '../core/types';
import { scoredQuestions, unanswered } from '../core/quiz';
import { isLocked, timedOut } from '../core/timing';
import { number, t } from '../i18n';
import { Countdown } from './Countdown';

interface Props {
  attempt: Attempt;
  busy: boolean;
  onNavigate(position: number): void;
  onFinish(): void;
  onClose?(): void;
}

function QuestionButton({
  attempt,
  position,
  busy,
  onNavigate,
}: Pick<Props, 'attempt' | 'busy' | 'onNavigate'> & { position: number }) {
  const current = attempt.position === position;
  const answered = attempt.answers[position] !== null;
  const locked = isLocked(attempt, position);
  const expired = timedOut(attempt, position);
  const question = attempt.questions[position];
  const pending = answered && question.type === 'short-answer';
  const correct = question.type !== 'short-answer' && attempt.answers[position] === question.answer;
  const result = answered && !pending ? (correct ? 'correct' : 'incorrect') : expired ? 'incorrect' : '';
  const state = expired
    ? 'timeStateExpired'
    : pending
      ? 'stateAwaitingGrade'
      : answered
      ? correct
        ? 'stateCorrect'
        : 'stateIncorrect'
      : locked
        ? 'timeStateLocked'
        : 'stateUnanswered';
  const stateLabel = current
    ? t('questionCurrentState', { current: t('stateCurrent'), state: t(state) })
    : t(state);

  return (
    <button
      className={`${current ? 'current' : ''} ${answered ? 'answered' : ''} ${result} ${locked ? 'locked' : ''} ${expired ? 'expired' : ''}`}
      aria-current={current ? 'step' : undefined}
      aria-label={t('questionLabel', { number: number(position + 1), state: stateLabel })}
      disabled={busy}
      onClick={() => onNavigate(position)}
    >
      {number(position + 1)}
      {answered && <span aria-hidden="true" className="answered-dot" />}
    </button>
  );
}

export function QuestionNavigator({ attempt, busy, onNavigate, onFinish, onClose }: Props) {
  const remainingCount = unanswered(attempt).length;
  const doneCount = attempt.questions.length - remainingCount;
  const correctCount = scoredQuestions(attempt).filter(({ points }) => points === 1).length;
  const pendingCount = attempt.answers.filter(answer => typeof answer === 'string').length;
  const missedCount = doneCount - correctCount - pendingCount;
  const hasShortAnswer = attempt.questions.some(question => question.type === 'short-answer');

  return (
    <aside className="question-sidebar">
      <div className="nav-inspector-head">
        <span className="eyebrow">{t('quizEyebrow')}</span>
        <h2>{t('questionNav')}</h2>
        {onClose && (
          <button
            className="icon-button question-map-close"
            type="button"
            aria-label={t('closeQuestionMap')}
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        )}
        <Countdown attempt={attempt} />
      </div>
      <div className="nav-inspector-body">
        <div className="quiz-stat-strip">
          <div className="quiz-stat ok">
            <strong>{number(correctCount)}</strong>
            <span>{t('correctLabel')}</span>
          </div>
          <div className="quiz-stat bad">
            <strong>{number(missedCount)}</strong>
            <span>{t('quizMissedLabel')}</span>
          </div>
          <div className="quiz-stat">
            <strong>{number(remainingCount)}</strong>
            <span>{t('quizRemainingLabel')}</span>
          </div>
        </div>
        <div className="nav-grid-section">
          <div className="nav-grid-header">
            <span className="nav-done-count">
              {t('quizDoneCount', {
                answered: number(doneCount),
                total: number(attempt.questions.length),
              })}
            </span>
          </div>
          <nav className="question-numbers" aria-label={t('questionNav')}>
            {attempt.questions.map((question, position) => (
              <QuestionButton
                key={question.id}
                attempt={attempt}
                position={position}
                busy={busy}
                onNavigate={onNavigate}
              />
            ))}
          </nav>
          <div className="nav-legend" aria-hidden="true">
            <span>
              <i className="legend-swatch correct" />
              {t('quizLegendCorrect')}
            </span>
            <span>
              <i className="legend-swatch incorrect" />
              {t('quizLegendIncorrect')}
            </span>
            <span>
              <i className="legend-swatch current" />
              {t('quizLegendCurrent')}
            </span>
          </div>
        </div>
        <p className="nav-note">
          {t(attempt.timing?.limit.mode === 'question' ? 'timeQuestionNavHint' : 'navHint')}
        </p>
      </div>
      <div className="nav-inspector-footer">
        <button className="button secondary finish-sidebar" disabled={busy} onClick={onFinish}>
          <Flag size={16} aria-hidden="true" />
          {t('finish')}
        </button>
        <p className="finish-hint">{t(hasShortAnswer ? 'gradingDisclosure' : 'quizFinishHint')}</p>
      </div>
    </aside>
  );
}
