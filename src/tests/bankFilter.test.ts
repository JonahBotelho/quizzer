/** Verify bank and history search and category filtering rules. */
import { describe, expect, it } from 'vitest';

import { filterBanks, filterHistory } from '../core/bankFilter';
import { combinedBankId } from '../core/combinedBank';
import type { Attempt, Bank } from '../core/types';

const sampleQuestion = { id: 1, question: 'Question?', options: ['A', 'B'], answer: 1 };

const banks: Bank[] = [
  { id: 'python', name: 'Python', sample: true, questions: [sampleQuestion] },
  { id: 'local-1', name: 'PostgreSQL Indexing', sample: false, imported: true, questions: [sampleQuestion] },
  {
    id: 'gen-1',
    name: 'React Hooks',
    sample: false,
    imported: true,
    source: 'generated',
    questions: [sampleQuestion],
  },
  { id: combinedBankId, name: 'All', sample: false, questions: [sampleQuestion] },
];

const attempts: Attempt[] = [
  {
    version: 1,
    id: 'a-1',
    bankId: 'python',
    bankName: 'Python',
    questions: [sampleQuestion],
    answers: [1],
    position: 0,
    startedAt: '2026-11-28T10:00:00Z',
    updatedAt: '2026-11-28T10:01:00Z',
    completedAt: '2026-11-28T10:01:00Z',
    status: 'completed',
    revision: 1,
    timing: {
      limit: { mode: 'question', seconds: 30 },
      deadlines: [1000],
      expired: [false],
      finishedByTimeout: false,
    },
  },
  {
    version: 1,
    id: 'a-2',
    bankId: 'local-1',
    bankName: 'PostgreSQL Indexing',
    questions: [sampleQuestion],
    answers: [1],
    position: 0,
    startedAt: '2026-11-27T10:00:00Z',
    updatedAt: '2026-11-27T10:01:00Z',
    completedAt: '2026-11-27T10:01:00Z',
    status: 'completed',
    revision: 1,
  },
];

describe('filterBanks', () => {
  it('returns all banks including the combined bank when unfiltered', () => {
    expect(filterBanks(banks, '', 'all').map(bank => bank.id)).toEqual([
      'python',
      'local-1',
      'gen-1',
      combinedBankId,
    ]);
  });

  it('filters by sample, generated, and imported categories excluding All', () => {
    expect(filterBanks(banks, '', 'sample').map(bank => bank.id)).toEqual(['python']);
    expect(filterBanks(banks, '', 'generated').map(bank => bank.id)).toEqual(['gen-1']);
    expect(filterBanks(banks, '', 'imported').map(bank => bank.id)).toEqual(['local-1']);
  });

  it('matches bank names case-insensitively and trims whitespace', () => {
    expect(filterBanks(banks, '  react ', 'all').map(bank => bank.id)).toEqual(['gen-1']);
    expect(filterBanks(banks, 'sql', 'imported').map(bank => bank.id)).toEqual(['local-1']);
    expect(filterBanks(banks, 'sql', 'sample')).toEqual([]);
  });
});

describe('filterHistory', () => {
  it('filters attempts by timed vs untimed mode and search query', () => {
    expect(filterHistory(attempts, '', 'all').map(attempt => attempt.id)).toEqual(['a-1', 'a-2']);
    expect(filterHistory(attempts, '', 'timed').map(attempt => attempt.id)).toEqual(['a-1']);
    expect(filterHistory(attempts, '', 'untimed').map(attempt => attempt.id)).toEqual(['a-2']);
    expect(filterHistory(attempts, 'postgre', 'untimed').map(attempt => attempt.id)).toEqual(['a-2']);
    expect(filterHistory(attempts, 'postgre', 'timed')).toEqual([]);
  });
});
