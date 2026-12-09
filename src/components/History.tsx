/** Master-detail history workbench with search, timing filters, and attempt inspection. */
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  History as HistoryIcon,
  Play,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';

import { filterHistory, type HistoryFilter } from '../core/bankFilter';
import { resolveBank } from '../core/bankSelection';
import { score, scoredQuestions } from '../core/quiz';
import { needsGrading } from '../core/shortAnswer';
import { noTimeLimit } from '../core/timing';
import type { TimeLimit } from '../core/timingTypes';
import type { Attempt, Bank } from '../core/types';
import { date, number, percent, t } from '../i18n';
import { timeLimitLabel } from '../timingCopy';
import { QuestionContent } from './QuestionContent';
import { ReviewAnswers } from './ReviewAnswers';

interface Props {
  attempts: Attempt[];
  banks: Bank[];
  busy: boolean;
  onOpen(id: string): void;
  onRepeat(bank: Bank, count: number, limit: TimeLimit): void;
  onDelete(id?: string): void;
  onSetup(): void;
}

const historyFilters: {
  id: HistoryFilter;
  labelKey: 'filterAll' | 'filterTimed' | 'filterUntimed';
}[] = [
  { id: 'all', labelKey: 'filterAll' },
  { id: 'timed', labelKey: 'filterTimed' },
  { id: 'untimed', labelKey: 'filterUntimed' },
];

function HistorySummary({ attempts }: { attempts: Attempt[] }) {
  const results = attempts.filter(attempt => !needsGrading(attempt))
    .map(score).filter(result => result.total > 0);
  const total = results.reduce((sum, result) => sum + result.total, 0);
  const average = results.length
    ? percent(results.reduce((sum, result) => sum + result.ratio, 0) / results.length)
    : t('scoreUnavailable');

  return (
    <section className="history-stats">
      <div>
        <strong>{number(attempts.length)}</strong>
        <span>{t('summarySessions')}</span>
      </div>
      <div>
        <strong className="accent">{average}</strong>
        <span>{t('summaryAverage')}</span>
      </div>
      <div>
        <strong>{number(total)}</strong>
        <span>{t('summaryAnswered')}</span>
      </div>
    </section>
  );
}

function HistoryRow({
  attempt,
  selected,
  busy,
  onSelect,
  onDelete,
}: {
  attempt: Attempt;
  selected: boolean;
  busy: boolean;
  onSelect(id: string): void;
  onDelete(id: string): void;
}) {
  const result = score(attempt);
  const mistakes = scoredQuestions(attempt).filter(({ points }) => points < 1).length;
  const pending = needsGrading(attempt);
  const usesPoints = attempt.questions.some(question => question.type === 'short-answer');
  const timed = Boolean(attempt.timing);
  const timingText = timeLimitLabel(attempt.timing?.limit ?? noTimeLimit);
  const statusText = pending
    ? t('gradingPending')
    : !result.total
    ? t('historyUnscored')
    : mistakes === 0
      ? t('historyCleanSweep')
      : t('historyMistakeCount', { count: number(mistakes) });

  return (
    <article className={selected ? 'history-row selected' : 'history-row'}>
      <div className="history-icon" aria-hidden="true">
        <HistoryIcon size={18} />
      </div>
      <div className="grow history-row-info">
        <h3>
          <button
            type="button"
            className="history-row-trigger"
            aria-pressed={selected}
            onClick={() => onSelect(attempt.id)}
          >
            {attempt.bankName}
          </button>
        </h3>
        <p>
          <span>{date(attempt.completedAt!)}</span>
          <span className="separator">{t('historySeparator')}</span>
          <span>
            {pending ? t('scoreUnavailable') : t(usesPoints ? 'gradingPointsSummary' : 'historyScore', {
              correct: number(result.correct),
              total: number(result.total),
            })}
          </span>
          <span className={timed ? 'sample-badge generated' : 'sample-badge'}>{timingText}</span>
        </p>
      </div>
      <div className="history-score-col">
        <strong className={result.total && mistakes === 0 ? 'history-percent perfect' : 'history-percent'}>
          {result.total && !pending ? percent(result.ratio) : t('scoreUnavailable')}
        </strong>
        <span className="history-sub">{statusText}</span>
      </div>
      <button
        type="button"
        className="icon-button delete-button"
        disabled={busy}
        aria-label={t('deleteAttempt')}
        onClick={() => onDelete(attempt.id)}
      >
        <Trash2 size={17} aria-hidden="true" />
      </button>
    </article>
  );
}

function AttemptInspector({
  attempt,
  banks,
  busy,
  onOpen,
  onRepeat,
}: {
  attempt: Attempt;
  banks: Bank[];
  busy: boolean;
  onOpen(id: string): void;
  onRepeat(bank: Bank, count: number, limit: TimeLimit): void;
}) {
  const result = score(attempt);
  const mistakes = scoredQuestions(attempt).filter(({ points }) => points < 1);
  const includesShortAnswers = mistakes.some(({ question }) => question.type === 'short-answer');
  const pending = needsGrading(attempt);
  const usesPoints = attempt.questions.some(question => question.type === 'short-answer');
  const bank = resolveBank(banks, attempt.bankId);
  const canRepeat = Boolean(bank && bank.questions.length >= attempt.questions.length);
  const timed = Boolean(attempt.timing);

  return (
    <aside className="history-inspector" aria-label={attempt.bankName}>
      <div className="inspector-head">
        <span className="eyebrow">{t('selectedAttemptEyebrow')}</span>
        <h2>{attempt.bankName}</h2>
        <div className="history-inspector-meta">
          <span>{t('completedOn', { date: date(attempt.completedAt!) })}</span>
          <span className={timed ? 'sample-badge generated' : 'sample-badge'}>
            {timeLimitLabel(attempt.timing?.limit ?? noTimeLimit)}
          </span>
        </div>
        {!pending && <div className="history-score-hero">
          <div
            className="score-ring compact"
            style={{ '--score': result.ratio * 100 + '%' } as React.CSSProperties}
          >
            <div>
              <strong>{result.total ? percent(result.ratio) : t('scoreUnavailable')}</strong>
            </div>
          </div>
          <div className="history-score-details">
            <strong>
              {t(usesPoints ? 'gradingPointsSummary' : 'scoreDetail', {
                correct: number(result.correct),
                total: number(result.total),
              })}
            </strong>
            <div className="history-mini-stats">
              <span>
                <b className="ok">{number(result.correct)}</b>
                {t(usesPoints ? 'gradingEarned' : 'correctLabel')}
              </span>
              <span>
                <b className="bad">{number(result.total - result.correct)}</b>
                {t(usesPoints ? 'gradingLost' : 'incorrectLabel')}
              </span>
              <span>
                <b>{number(result.total)}</b>
                {t(usesPoints ? 'gradingPossible' : 'totalLabel')}
              </span>
            </div>
          </div>
        </div>}
      </div>
      <div className="inspector-body">
        {pending ? (
          <div className="inspector-status-card">
            <h3>{t('gradingPending')}</h3>
            <p>{t('gradingRetryHint')}</p>
          </div>
        ) : !result.total ? (
          <div className="inspector-status-card">
            <h3>{t('noAnswersTitle')}</h3>
            <p>{t('noAnswersBody')}</p>
          </div>
        ) : !mistakes.length ? (
          <div className="inspector-status-card perfect">
            <Trophy size={26} aria-hidden="true" />
            <h3>{t('perfectTitle')}</h3>
            <p>{t('perfectBody')}</p>
          </div>
        ) : (
          <div className="inspector-mistakes">
            <div className="inspector-label-row">
              <h3>
                {t(includesShortAnswers ? 'gradingReviewTitle' : 'reviewTitle')}
                <span className="count-badge danger-badge">{number(mistakes.length)}</span>
              </h3>
            </div>
            {mistakes.map(({ question, index, grade }) => (
              <article className="inspector-mistake" key={question.id}>
                {typeof question.question === 'string' && (
                  <span className="eyebrow">
                    {t('reviewQuestion', { number: number(index + 1) })}
                  </span>
                )}
                <QuestionContent content={question.question} position={index} headingLevel={4} />
                <div className="inspector-answer-pair">
                  <ReviewAnswers attempt={attempt} index={index} grade={grade} compact />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      <div className="inspector-footer">
        <div className="history-inspector-actions">
          <button className="button secondary" onClick={() => onOpen(attempt.id)}>
            {t('viewResults')}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
          <button
            className="button"
            disabled={busy || !canRepeat}
            onClick={() =>
              bank &&
              canRepeat &&
              onRepeat(bank, attempt.questions.length, attempt.timing?.limit ?? noTimeLimit)
            }
          >
            <Play size={15} aria-hidden="true" />
            {t('tryAgain')}
          </button>
        </div>
        <p className="results-hint">{t(canRepeat ? 'repeatHint' : 'missingBank')}</p>
      </div>
    </aside>
  );
}

export function History({ attempts, banks, busy, onOpen, onRepeat, onDelete, onSetup }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visibleAttempts = useMemo(
    () => filterHistory(attempts, query, filter),
    [attempts, query, filter],
  );
  const selectedAttempt =
    visibleAttempts.find(attempt => attempt.id === selectedId) ?? visibleAttempts[0] ?? null;

  if (!attempts.length)
    return (
      <div className="history-empty-wrap">
        <section className="empty-state">
          <HistoryIcon size={34} aria-hidden="true" />
          <h1>{t('historyEmpty')}</h1>
          <p>{t('historyEmptyBody')}</p>
          <button className="button" onClick={onSetup}>
            {t('start')}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </section>
      </div>
    );

  return (
    <div className="history-workbench">
      <div className="history-list-pane">
        <div className="history-toolbar">
          <h1>{t('navHistory')}</h1>
          <button className="text-button danger" disabled={busy} onClick={() => onDelete()}>
            <Trash2 size={15} aria-hidden="true" />
            {t('clearHistory')}
          </button>
        </div>
        <HistorySummary attempts={attempts} />
        <div className="bank-toolbar">
          <div className="search-field">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={t('searchHistoryPlaceholder')}
              aria-label={t('searchHistory')}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label={t('clearSearch')}
                onClick={() => setQuery('')}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="filter-pills" role="group" aria-label={t('filterHistory')}>
            {historyFilters.map(item => (
              <button
                key={item.id}
                type="button"
                className={filter === item.id ? 'filter-pill active' : 'filter-pill'}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {t(item.labelKey)}
              </button>
            ))}
          </div>
        </div>
        {visibleAttempts.length > 0 ? (
          <div className="history-list">
            {visibleAttempts.map(attempt => (
              <HistoryRow
                key={attempt.id}
                attempt={attempt}
                selected={selectedAttempt?.id === attempt.id}
                busy={busy}
                onSelect={setSelectedId}
                onDelete={id => onDelete(id)}
              />
            ))}
          </div>
        ) : (
          <div className="bank-empty-filter" role="status">
            <p>{t('noMatchingHistory')}</p>
            <button
              type="button"
              className="button secondary small"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              {t('resetHistoryFilters')}
            </button>
          </div>
        )}
      </div>
      {selectedAttempt && (
        <AttemptInspector
          attempt={selectedAttempt}
          banks={banks}
          busy={busy}
          onOpen={onOpen}
          onRepeat={onRepeat}
        />
      )}
    </div>
  );
}
