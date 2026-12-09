/** Workbench quiz screen with slim progress header and docked session navigator. */
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { unanswered } from '../core/quiz';
import { isLocked } from '../core/timing';
import { number, t } from '../i18n';
import { QuestionNavigator } from './QuestionNavigator';
import { QuizQuestion, type QuizQuestionProps } from './QuizQuestion';

interface Props extends Omit<QuizQuestionProps, 'draft' | 'onDraftChange'> {
  onBack(): void;
}

export function Quiz({ onBack, ...props }: Props) {
  const { attempt, busy, onNavigate, onFinish } = props;
  const { position } = attempt;
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const draft = drafts[position] ?? '';
  const remaining = unanswered(attempt).length;
  const answered = attempt.answers.filter(answer => answer !== null).length;
  const progress = ((attempt.questions.length - remaining) / attempt.questions.length) * 100;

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
      <div className="quiz-stage">
        <div className="quiz-topbar">
          <div className="quiz-topbar-left">
            <button className="back-link" onClick={() => {
              saveDraft();
              onBack();
            }}>
              <ArrowLeft size={16} aria-hidden="true" />
              {t('backSetup')}
            </button>
            <span className="topbar-divider" aria-hidden="true" />
            <h1>{attempt.bankName}</h1>
          </div>
          <div className="quiz-topbar-right">
            <span className="answered-progress">
              {t('answeredProgress', {
                answered: number(answered),
                total: number(attempt.questions.length),
              })}
            </span>
            <span className="position-pill">
              {t('questionPosition', {
                current: number(attempt.position + 1),
                total: number(attempt.questions.length),
              })}
            </span>
          </div>
        </div>
        <div className="progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>
        <div className="quiz-stage-body">
          <QuizQuestion
            {...props}
            draft={draft}
            onDraftChange={answer => setDrafts(current => ({ ...current, [position]: answer }))}
            onNavigate={navigate}
            onFinish={finish}
          />
        </div>
      </div>
      <QuestionNavigator
        attempt={attempt}
        busy={busy}
        onNavigate={navigate}
        onFinish={finish}
      />
    </div>
  );
}
