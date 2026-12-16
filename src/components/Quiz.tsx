/** Focused quiz with persistent navigation, progress and saved drafts. */
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { questionGroups } from '../core/navigation';
import { isLocked } from '../core/timing';
import { useQuizViewport } from '../hooks/useQuizViewport';
import { number, t } from '../i18n';
import { Brand } from './AppShell';
import { Countdown } from './Countdown';
import { QuestionMap } from './QuestionMap';
import { NearbyQuestions } from './QuestionNavigator';
import { QuizQuestion, type QuizQuestionProps } from './QuizQuestion';

interface Props extends Omit<QuizQuestionProps, 'draft' | 'onDraftChange'> {
  onBack(): void;
}

export function Quiz({ onBack, ...props }: Props) {
  const { attempt, busy, onNavigate, onFinish } = props;
  const { position } = attempt;
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [mapOpen, setMapOpen] = useState(false);
  const mapTrigger = useRef<HTMLButtonElement>(null);
  const closeMap = useCallback(() => {
    setMapOpen(false);
    mapTrigger.current?.focus({ preventScroll: true });
  }, []);
  const draft = drafts[position] ?? '';
  const groups = questionGroups(attempt);
  const remaining = groups.remaining.length;
  const answered = attempt.answers.filter(answer => answer !== null).length;
  const progress = ((attempt.questions.length - remaining) / attempt.questions.length) * 100;

  useQuizViewport();

  function saveDraft() {
    if (
      attempt.questions[position].type === 'short-answer' &&
      attempt.answers[position] === null &&
      draft.trim() &&
      !isLocked(attempt, position)
    ) props.onAnswer(position, draft.trim());
  }

  function navigate(next: number) {
    if (next !== position) saveDraft();
    onNavigate(next);
  }

  function finish() {
    saveDraft();
    onFinish();
  }

  return (
    <div className="quiz-workbench">
      <div className="quiz-topbar">
        <button className="back-link" aria-label={t('backSetup')} onClick={() => {
          saveDraft();
          onBack();
        }}>
          <ArrowLeft size={20} />
          <span className="brand"><Brand /></span>
        </button>
        <h1>{attempt.bankName}</h1>
        <button className="button secondary small finish-sidebar" disabled={busy} onClick={finish}>
          {t('finish')}
        </button>
      </div>
      <div className="quiz-stage">
        <div className="quiz-position">
          <strong className="position-pill">
            {t('questionPosition', { current: number(position + 1), total: number(groups.all.length) })}
          </strong>
          {attempt.timing ? <Countdown attempt={attempt} /> : (
            <span className="answered-progress">
              {t('answeredProgress', { answered: number(answered), total: number(groups.all.length) })}
            </span>
          )}
        </div>
        <div className="progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>
        <div className="quiz-ranges">
          <NearbyQuestions key={position} attempt={attempt} busy={busy} onNavigate={navigate} />
          <button
            ref={mapTrigger}
            className="button secondary small open-question-map"
            aria-label={t('openQuestionMap')}
            data-short={t('allChoiceTitle')}
            aria-haspopup="dialog"
            onClick={() => setMapOpen(true)}
          >
            <LayoutGrid size={17} />
            <span>{t('allQuestionsNav')}</span>
          </button>
        </div>
        <div className="quiz-breakdown">
          <strong>{t(attempt.questions[position].type === 'short-answer' ? 'shortAnswerType' : 'multipleChoiceType')}</strong>
          <span>
            {groups.saved.length > 0
              ? t('navSaved', { count: number(groups.saved.length) })
              : t('navTotals', { correct: number(groups.correct.length), missed: number(groups.missed.length) })}
          </span>
        </div>
        <QuizQuestion
          {...props}
          draft={draft}
          onDraftChange={answer => setDrafts(current => ({ ...current, [position]: answer }))}
          onNavigate={navigate}
          onFinish={finish}
        />
      </div>
      {mapOpen && (
        <QuestionMap
          attempt={attempt}
          busy={busy}
          onNavigate={navigate}
          onFinish={finish}
          onClose={closeMap}
        />
      )}
    </div>
  );
}
