/** Preview the actual session size and timing using the same rules as quiz start. */
import { resolveQuestionCount, type QuizLength } from '../core/quizLength';
import type { TimeLimit } from '../core/timingTypes';
import type { Bank } from '../core/types';
import { number, t } from '../i18n';
import { timeLimitLabel } from '../timingCopy';
import { BankIcon } from './BankIcon';

interface Props {
  bank: Bank;
  bankCount: number;
  length: QuizLength;
  limit: TimeLimit;
}

export function SessionSummary({ bank, bankCount, length, limit }: Props) {
  const count = resolveQuestionCount(length, bank.questions.length);

  const title = bankCount > 1 ? t('banksSelected', { count: number(bankCount) }) : bank.name;

  return (
    <div className="session-summary">
      <span className="summary-icon-box" aria-hidden="true">
        <BankIcon bank={bank} size={18} />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{t(bankCount > 1 ? 'poolStartMeta' : 'timeStartMeta', {
          count: number(bankCount > 1 ? bank.questions.length : count),
          limit: timeLimitLabel(limit),
        })}</p>
      </div>
    </div>
  );
}
