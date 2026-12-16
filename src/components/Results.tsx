/** Show completed scores, grading progress, and feedback on answers that lost points. */
import { useState } from 'react';
import { Pager } from './Pager';
import { ArrowRight, BookOpen, ChevronDown, Trophy } from 'lucide-react';

import type { Attempt, Bank } from '../core/types';
import { resolveBank } from '../core/bankSelection';
import { score, scoredQuestions } from '../core/quiz';
import { needsGrading } from '../core/shortAnswer';
import { noTimeLimit } from '../core/timing';
import type { TimeLimit } from '../core/timingTypes';
import { timeLimitLabel } from '../timingCopy';
import { date, number, percent, t } from '../i18n';
import { QuestionContent } from './QuestionContent';
import { ReviewAnswers } from './ReviewAnswers';
import type { GradingStatus } from '../hooks/useQuizGrading';

interface Props {
  banks: Bank[];
  attempt: Attempt;
  busy: boolean;
  grading?: GradingStatus;
  onGrade(): void;
  onRepeat(bank: Bank, count: number, limit: TimeLimit): void;
  onSetup(): void;
}

function ScoreSummary({ attempt, result }: { attempt: Attempt; result: ReturnType<typeof score> }) {
  const usesPoints = attempt.questions.some(question => question.type === 'short-answer');

  return (
    <section className="score-card">
      <div className="score-value">
        <strong>{result.total ? percent(result.ratio) : t('scoreUnavailable')}</strong>
        <p>{t('completedOn', { date: date(attempt.completedAt!) })}</p>
      </div>
      <div className="score-details">
        <h2>
          {t(usesPoints ? 'gradingPointsSummary' : 'scoreDetail', {
            correct: number(result.correct),
            total: number(result.total),
          })}
        </h2>
        {result.total > 0 && (
          <div className="score-track" aria-hidden="true">
            <div style={{ width: `${result.ratio * 100}%` }} />
          </div>
        )}
        <div className="score-stats">
          <span>
            <strong>{number(result.correct)}</strong>
            {t(usesPoints ? 'gradingEarned' : 'correctLabel')}
          </span>
          <span>
            <strong>{number(result.total - result.correct)}</strong>
            {t(usesPoints ? 'gradingLost' : 'incorrectLabel')}
          </span>
          <span>
            <strong>{number(result.total)}</strong>
            {t(usesPoints ? 'gradingPossible' : 'totalLabel')}
          </span>
        </div>
      </div>
    </section>
  );
}

function MistakeCard({ attempt, item }: {
  attempt: Attempt;
  item: ReturnType<typeof scoredQuestions>[number];
}) {
  const { question, index, grade } = item;

  return (
    <article className="review-card">
      {typeof question.question === 'string' && (
        <span className="eyebrow">{t('reviewQuestion', { number: number(index + 1) })}</span>
      )}
      <QuestionContent content={question.question} position={index} headingLevel={3} />
      <ReviewAnswers attempt={attempt} index={index} grade={grade} />
    </article>
  );
}

function ResultReview({ attempt, total }: { attempt: Attempt; total: number }) {
  const [index, setIndex] = useState(0);
  const mistakes = scoredQuestions(attempt).filter(({ points }) => points < 1);
  const includesShortAnswers = mistakes.some(({ question }) => question.type === 'short-answer');

  if (!total)
    return (
      <section className="empty-state">
        <h2>{t('noAnswersTitle')}</h2>
        <p>{t('noAnswersBody')}</p>
      </section>
    );

  if (!mistakes.length)
    return (
      <section className="perfect-card">
        <Trophy size={35} aria-hidden="true" />
        <h2>{t('perfectTitle')}</h2>
        <p>{t('perfectBody')}</p>
      </section>
    );

  const current = Math.min(index, mistakes.length - 1);
  const item = mistakes[current];
  const next = mistakes[current + 1];
  const focus = item.question.type === 'short-answer'
    ? item.question.expectedAnswer
    : item.question.options[item.question.answer - 1];

  return (
    <section className="review">
      <p className="study-next">
        <BookOpen size={18} />
        <strong>{t('studyNext')}</strong>
        <span>{focus.length <= 100 ? focus : t('studyFocus', {
          bank: attempt.bankName,
          number: number(item.index + 1),
        })}</span>
      </p>
      <div className="section-heading">
        <h2>
          {t(includesShortAnswers ? 'gradingReviewTitle' : 'reviewTitle')}
        </h2>
        {mistakes.length > 1 && (
          <Pager review index={current} last={mistakes.length - 1} onChange={setIndex}
            label={t('reviewPosition', { current: number(current + 1), total: number(mistakes.length) })} />
        )}
      </div>
      <MistakeCard attempt={attempt} item={item} />
      {next && (
        <button className="button secondary next-review" onClick={() => setIndex(current + 1)}>
          {t('reviewNext', { number: number(next.index + 1) })}<ChevronDown size={19} />
        </button>
      )}
    </section>
  );
}

function GradingNotice({ grading, onGrade }: Pick<Props, 'grading' | 'onGrade'>) {
  return (
    <section className="empty-state">
      <h2>{t('gradingPending')}</h2>
      <p role="status">
        {t(grading?.busy ? 'gradingInProgress' : grading?.error ?? 'gradingRetryHint')}
      </p>
      {!grading?.busy && (
        <button type="button" className="button" onClick={onGrade}>{t('gradingRetry')}</button>
      )}
    </section>
  );
}

function ResultActions({ banks, attempt, busy, onRepeat }: Props) {
  const bank = resolveBank(banks, attempt.bankId);
  const canRepeat = bank && bank.questions.length >= attempt.questions.length;

  return (
    <>
      <div className="results-actions">
        <button
          className="button"
          disabled={busy || !canRepeat}
          onClick={() =>
            canRepeat &&
            onRepeat(bank, attempt.questions.length, attempt.timing?.limit ?? noTimeLimit)
          }
        >
          {t('tryAgain')}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
      <p className="results-hint">{t(canRepeat ? 'repeatHint' : 'missingBank')}</p>
    </>
  );
}

export function Results(props: Props) {
  const { attempt } = props;
  const result = score(attempt);
  const pending = needsGrading(attempt);

  return (
    <div className="results-content">
      <section className="hero compact">
        <h1><span className="visually-hidden">{t('scoreLabel')} </span>{attempt.bankName}</h1>
        <button className="button secondary" onClick={props.onSetup}>{t('chooseAnother')}</button>
      </section>
      {attempt.timing && <p className="result-timing">{timeLimitLabel(attempt.timing.limit)}</p>}
      {attempt.timing?.finishedByTimeout && (
        <p className="notice" role="status">
          {t('timeResultNotice')}
        </p>
      )}
      {result.total < attempt.questions.length && (
        <p className="result-timing">{t('earlyFinishHint')}</p>
      )}
      {pending ? <GradingNotice grading={props.grading} onGrade={props.onGrade} />
        : <ScoreSummary attempt={attempt} result={result} />}
      <ResultActions {...props} />
      {!pending && <ResultReview key={attempt.id} attempt={attempt} total={result.total} />}
    </div>
  );
}
