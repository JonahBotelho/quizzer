/** Display saved responses and answer feedback in Results and History. */
import { Check, X } from 'lucide-react';
import { timedOut } from '../core/timing';
import type { Attempt, ShortAnswerGrade } from '../core/types';
import { number, t } from '../i18n';

interface Props {
  attempt: Attempt;
  index: number;
  grade?: ShortAnswerGrade;
  compact?: boolean;
}

export function ReviewAnswers({ attempt, index, grade, compact = false }: Props) {
  const question = attempt.questions[index];
  const answer = attempt.answers[index];
  const shortAnswer = question.type === 'short-answer';
  const response = typeof answer === 'number' && !shortAnswer
    ? question.options[answer - 1]
    : typeof answer === 'string' ? answer : '';
  const expected = shortAnswer ? question.expectedAnswer : question.options[question.answer - 1];
  const style = compact ? ' compact' : '';

  return (
    <>
      <div className={`review-answer incorrect${style}`}>
        {!compact && <X size={17} aria-hidden="true" />}
        <div>
          <span>{t('yourAnswer')}</span>
          <p>{timedOut(attempt, index) ? t('timeExpiredAnswer') : response}</p>
        </div>
      </div>
      <div className={`review-answer correct${style}`}>
        {!compact && <Check size={17} aria-hidden="true" />}
        <div>
          <span>{t(shortAnswer ? 'gradingExpectedAnswer' : 'correctAnswer')}</span>
          <p>{expected}</p>
        </div>
      </div>
      {shortAnswer && (
        <div className={`review-answer grading-feedback${style}`}>
          <div>
            <span>{t('gradingAnswerPoints', { points: number(grade?.points ?? 0) })}</span>
            {grade?.feedback && <p><strong>{t('gradingFeedback')}</strong> {grade.feedback}</p>}
          </div>
        </div>
      )}
    </>
  );
}
