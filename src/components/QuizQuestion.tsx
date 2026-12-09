/** Current question content, final answer selection, feedback, and sequential controls. */
import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { Answer, Attempt } from '../core/types';
import { isLocked } from '../core/timing';
import { AnswerOptions } from './AnswerOptions';
import { AnswerFeedback } from './AnswerFeedback';
import { QuestionContent } from './QuestionContent';
import { ShortAnswerField } from './ShortAnswerField';
import { number, t } from '../i18n';

export interface QuizQuestionProps {
  attempt: Attempt;
  busy: boolean;
  draft: string;
  onDraftChange(answer: string): void;
  onAnswer(position: number, answer: Answer): void;
  onNavigate(position: number): void;
  onFinish(): void;
}

function QuestionActions({
  attempt,
  busy,
  expiredCount,
  onNavigate,
  onFinish,
}: Pick<QuizQuestionProps, 'attempt' | 'busy' | 'onNavigate' | 'onFinish'> & { expiredCount: number }) {
  const previousPosition = attempt.position > 0 ? attempt.position - 1 : undefined;
  const nextPosition =
    attempt.position < attempt.questions.length - 1 ? attempt.position + 1 : undefined;

  return (
    <div className="quiz-actions">
      {nextPosition === undefined && attempt.questions.some(question => question.type === 'short-answer') && (
        <p className="mobile-finish-hint">{t('gradingDisclosure')}</p>
      )}
      <button
        className="button secondary"
        disabled={previousPosition === undefined || busy}
        onClick={() => previousPosition !== undefined && onNavigate(previousPosition)}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('previous')}
      </button>
      <p className="expired-status" role="status">
        {expiredCount > 0 &&
          t(expiredCount === 1 ? 'timeExpiredCountOne' : 'timeExpiredCount', {
            count: number(expiredCount),
          })}
      </p>
      {nextPosition !== undefined ? (
        <button className="button" disabled={busy} onClick={() => onNavigate(nextPosition)}>
          {t('next')}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      ) : (
        <button className="button" disabled={busy} onClick={onFinish}>
          {t('finish')}
          <Check size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function QuizQuestion({
  attempt, busy, draft, onDraftChange, onAnswer, onNavigate, onFinish,
}: QuizQuestionProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const questionScroll = useRef<HTMLDivElement>(null);
  const question = attempt.questions[attempt.position];
  const selected = attempt.answers[attempt.position];
  const locked = isLocked(attempt, attempt.position);
  const expiredCount = attempt.timing?.expired.filter(Boolean).length ?? 0;

  useEffect(() => {
    questionScroll.current?.scrollTo(0, 0);
    heading.current?.focus();
  }, [attempt.position]);

  const shortAnswer = question.type === 'short-answer';
  const answerHint = shortAnswer
    ? selected !== null ? 'shortAnswerSubmitted' : locked ? 'shortAnswerLocked' : 'shortAnswerHint'
    : locked
    ? 'timeLocked'
    : attempt.timing?.limit.mode === 'question'
      ? 'timeQuestionAnswerHint'
      : attempt.timing
        ? 'timeQuizAnswerHint'
        : 'answerHint';

  return (
    <section className="question-card">
      <div className="question-scroll" ref={questionScroll}>
        <QuestionContent
          content={question.question}
          position={attempt.position}
          headingLevel={2}
          headingRef={heading}
          headingId="question-heading"
          contentId="question-content"
        />
        <p className="answer-hint" id="answer-hint">
          {t(answerHint)}
        </p>
        {shortAnswer ? (
          <ShortAnswerField
            value={typeof selected === 'string' ? selected : draft}
            readOnly={locked || busy || selected !== null}
            onChange={onDraftChange}
          />
        ) : (
          <MultipleChoiceAnswers
            question={question}
            selected={typeof selected === 'number' ? selected : null}
            locked={locked}
            attemptId={attempt.id}
            onAnswer={answer => onAnswer(attempt.position, answer)}
          />
        )}
      </div>
      <QuestionActions
        attempt={attempt}
        busy={busy}
        expiredCount={expiredCount}
        onNavigate={onNavigate}
        onFinish={onFinish}
      />
    </section>
  );
}

function MultipleChoiceAnswers(props: React.ComponentProps<typeof AnswerOptions>) {
  return (
    <>
      <AnswerOptions {...props} />
      <AnswerFeedback question={props.question} selected={props.selected} />
    </>
  );
}
