/** A virtual bank lets the existing quiz lifecycle sample across the whole library. */
import { t } from '../i18n';
import type { Bank } from './types';
import { copyQuestion } from './banks';

export const combinedBankId = 'combined:all';

export function combineBanks(banks: Bank[], id: string, name: string): Bank {
  let nextQuestionId = 1;
  // Source IDs are only unique within each bank. Assign attempt-local IDs so
  // combined quizzes still pass saved-record validation and use distinct React keys.
  const questions = banks.flatMap(bank =>
    bank.questions.map(question => ({ ...copyQuestion(question), id: nextQuestionId++ })),
  );
  const types = new Set(questions.map(question => question.type ?? 'multiple-choice'));
  const type = types.size > 1 ? 'mixed' : types.values().next().value;

  return { id, name, questions, type, sample: false };
}

export function withCombinedBank(banks: Bank[]): Bank[] {
  const combined = combineBanks(banks, combinedBankId, t('allBanks'));

  return combined.questions.length ? [...banks, combined] : banks;
}
