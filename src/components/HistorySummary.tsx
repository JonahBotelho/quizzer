/** Summarize completed attempts and chart the latest graded scores chronologically. */
import type { Attempt } from '../core/types';
import { score } from '../core/quiz';
import { needsGrading } from '../core/shortAnswer';
import { number, percent, t } from '../i18n';

function Trend({ scores }: { scores: number[] }) {
  if (scores.length < 2) return null;

  const points = scores.map((ratio, index) => ({
    x: 6 + index * 288 / (scores.length - 1),
    y: 104 - ratio * 98,
  }));

  return (
    <svg viewBox="0 0 300 110" role="img"
      aria-label={t('historyTrend') + ' ' + scores.map(percent).join(', ')}>
      <path d="M0 6H300M0 55H300M0 104H300" stroke="var(--line)" strokeDasharray="4 4" />
      <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} stroke="currentColor"
        fill="none" strokeWidth="3" strokeLinejoin="round" />
      {points.map(({ x, y }) => (
        <circle key={x} cx={x} cy={y} r="4" stroke="currentColor" strokeWidth="2" fill="var(--surface)" />
      ))}
    </svg>
  );
}

export function HistorySummary({ attempts }: { attempts: Attempt[] }) {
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
        <span>{t('summaryAverage')}</span>
        <strong className="accent">{average}</strong>
        <Trend scores={results.slice(0, 12).reverse().map(result => result.ratio)} />
      </div>
      <div>
        <strong>{number(total)}</strong>
        <span>{t('summaryAnswered')}</span>
      </div>
    </section>
  );
}
