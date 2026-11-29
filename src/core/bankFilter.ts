/** Pure bank and history filtering helpers for workbench library and history toolbars. */
import { combinedBankId } from './combinedBank';
import type { Attempt, Bank } from './types';

export type BankFilter = 'all' | 'sample' | 'generated' | 'imported';
export type HistoryFilter = 'all' | 'timed' | 'untimed';

function matchesBankCategory(bank: Bank, category: BankFilter): boolean {
  if (category === 'all') return true;
  if (bank.id === combinedBankId) return false;
  if (category === 'sample') return Boolean(bank.sample);
  if (category === 'generated') return bank.source === 'generated';

  return Boolean(bank.imported) && bank.source !== 'generated';
}

export function filterBanks(banks: Bank[], query: string, category: BankFilter): Bank[] {
  const normalized = query.trim().toLowerCase();

  return banks.filter(bank => {
    if (!matchesBankCategory(bank, category)) return false;
    if (!normalized) return true;

    return bank.name.toLowerCase().includes(normalized);
  });
}

export function filterHistory(
  attempts: Attempt[],
  query: string,
  category: HistoryFilter,
): Attempt[] {
  const normalized = query.trim().toLowerCase();

  return attempts.filter(attempt => {
    const timed = Boolean(attempt.timing);

    if (category === 'timed' && !timed) return false;
    if (category === 'untimed' && timed) return false;
    if (!normalized) return true;

    return attempt.bankName.toLowerCase().includes(normalized);
  });
}
