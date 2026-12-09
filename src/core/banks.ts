/** Parse banks independently so one broken file never hides usable quizzes. */
import { number, t } from '../i18n.js';
import { copyQuestionContent, questionContentError } from './questionContent.js';
import { validRubric } from './shortAnswer.js';
import type { Bank, BankType, Question, QuizType } from './types.js';

export function isQuizType(value: unknown): value is QuizType {
  return value === 'multiple-choice' || value === 'short-answer';
}

export function isBankType(value: unknown): value is BankType {
  return value === 'mixed' || isQuizType(value);
}

export function copyQuestion(item: Question): Question {
  const { id, question } = item;
  const base = { id, question: copyQuestionContent(question) };

  if (item.type === 'short-answer') {
    const { expectedAnswer, rubric, excerpt } = item;

    return { ...base, type: item.type, expectedAnswer, rubric: [...rubric],
      ...(excerpt === undefined ? {} : { excerpt }) };
  }

  return { ...base, options: [...item.options], answer: item.answer,
    ...(item.type === undefined ? {} : { type: item.type }) };
}

function questionError(item: Question, type?: QuizType): string | undefined {
  if (item.type !== undefined && !isQuizType(item.type)) return t('bankQuizType');

  const actualType = item.type ?? 'multiple-choice';

  if (type && actualType !== type) return t('bankQuizType');

  const reason = questionContentError(item.question);

  if (reason) return reason;

  if (item.type === 'short-answer') return validRubric(item) ? undefined : t('bankRubric');

  if (!Array.isArray(item.options) || item.options.length < 2 ||
    !item.options.every((option: unknown) => typeof option === 'string' && option.trim()))
    return t('bankOptions');

  if (!Number.isInteger(item.answer) || item.answer < 1 || item.answer > item.options.length)
    return t('bankAnswer');
}

export function validateQuestions(value: unknown, type?: QuizType): { questions: Question[]; error?: string } {
  if (!Array.isArray(value) || value.length === 0) return { questions: [], error: t('bankEmpty') };

  const ids = new Set<number>();

  for (const [index, item] of value.entries()) {
    let reason: string | undefined;

    if (!item || typeof item !== 'object' || Array.isArray(item)) reason = t('bankObject');
    else if (!Number.isSafeInteger(item.id) || ids.has(item.id)) reason = t('bankId');
    else reason = questionError(item, type);

    if (reason)
      return { questions: [], error: t('bankEntry', { entry: number(index + 1), reason }) };

    ids.add(item.id);
  }

  return { questions: value as Question[] };
}

export function validateBankQuestions(value: unknown, type: BankType) {
  const result = validateQuestions(value, type === 'mixed' ? undefined : type);

  if (type !== 'mixed' || result.error) return result;

  if (result.questions.some(question => question.type === undefined))
    return { questions: [], error: t('bankMixedType') };

  return result;
}

export function readQuizFile(
  data: unknown,
  allowSingle = false,
): { type: BankType; questions: Question[]; error?: string } {
  if (data && typeof data === 'object' && !Array.isArray(data) && 'questions' in data) {
    const { type, questions } = data as { type?: unknown; questions: unknown };

    if (!isBankType(type))
      return { type: 'multiple-choice', questions: [], error: t('bankQuizType') };

    const entries = type === 'short-answer' && Array.isArray(questions)
      ? questions.map(item => item && typeof item === 'object' && !Array.isArray(item)
        ? { type, ...item }
        : item)
      : questions;

    return { type, ...validateBankQuestions(entries, type) };
  }

  const entries = allowSingle && !Array.isArray(data) ? [data] : data;

  return { type: 'multiple-choice' as const, ...validateQuestions(entries, 'multiple-choice') };
}

export function writeQuizFile(bank: Bank) {
  return {
    type: bank.type ?? 'multiple-choice',
    questions: bank.questions.map(({ type, ...question }) =>
      bank.type === 'mixed' ? { type: type ?? 'multiple-choice', ...question } : question,
    ),
  };
}

export function parseBanks(
  files: Record<string, string>,
  names: Record<string, string> = {},
): { banks: Bank[]; errors: string[] } {
  const banks: Bank[] = [];
  const errors: string[] = [];

  for (const [path, raw] of Object.entries(files).sort(([leftPath], [rightPath]) =>
    leftPath.localeCompare(rightPath),
  )) {
    const file = path.split('/').pop()!;
    let data: unknown;

    try {
      data = JSON.parse(raw);
    } catch {
      errors.push(t('bankParse', { file }));
      continue;
    }

    const result = readQuizFile(data);

    if (result.error) {
      errors.push(t('bankFileError', { file, reason: result.error }));
      continue;
    }

    const id = file.replace(/\.json$/, '');
    const name =
      names[id] ?? id.replace(/[-_]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
    banks.push({ id, name, type: result.type, questions: result.questions, sample: id.startsWith('sample-') });
  }

  return { banks, errors };
}
