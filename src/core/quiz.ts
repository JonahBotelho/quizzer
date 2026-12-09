/** Pure sampling, scoring, and saved-record validation. */
import { createTiming, noTimeLimit, timedOut, validTiming } from './timing';
import type { TimeLimit } from './timingTypes';
import { validateQuestions } from './banks';
import { gradingItems, validAnswer, validGrades } from './shortAnswer';
import { t } from '../i18n';
import type { Attempt, Bank, Question } from './types';

export function sample<T extends Question>(questions: T[], count: number, random = Math.random): T[] {
  if (!Number.isInteger(count) || count < 1 || count > questions.length)
    throw new Error(t('invalidSampleSize'));

  const pool = [...questions];
  // Shuffle the full pool before sampling so source order does not favour early entries.
  for (let index = pool.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(random() * (index + 1));
    [pool[index], pool[randomIndex]] = [pool[randomIndex], pool[index]];
  }

  return structuredClone(pool.slice(0, count));
}

export function createAttempt(bank: Bank, count: number, limit: TimeLimit = noTimeLimit): Attempt {
  const now = new Date().toISOString();

  return {
    version: 1,
    id: crypto.randomUUID(),
    bankId: bank.id,
    bankName: bank.name,
    timing: createTiming(limit, count, Date.parse(now)),
    questions: sample(bank.questions, count),
    answers: Array(count).fill(null),
    position: 0,
    startedAt: now,
    updatedAt: now,
    completedAt: null,
    status: 'active',
    revision: 0,
  };
}

export function scoredQuestions(attempt: Attempt) {
  const grades = new Map(attempt.grades?.map(grade => [grade.id, grade]));

  // Automatic expiry retains its unanswered-question penalty; manual finishes score answers only.
  return attempt.questions
    .map((question, index) => ({ question, index }))
    .filter(({ index }) => attempt.answers[index] !== null || attempt.timing?.finishedByTimeout)
    .map(({ question, index }) => {
      const grade = grades.get(question.id);
      const points = timedOut(attempt, index) ? 0 : question.type === 'short-answer'
        ? grade?.points ?? 0
        : Number(question.answer === attempt.answers[index]);

      return { question, index, grade, points };
    });
}

export function score(attempt: Attempt) {
  const questions = scoredQuestions(attempt);
  const correct = questions.reduce((sum, { points }) => sum + points, 0);
  const total = questions.length;

  return { correct, total, ratio: total ? correct / total : 0 };
}

export function unanswered(attempt: Attempt): number[] {
  return attempt.answers.flatMap((answer, index) =>
    answer === null && !timedOut(attempt, index) ? [index] : [],
  );
}

export function isAttempt(value: unknown): value is Attempt {
  if (!value || typeof value !== 'object') return false;

  const attempt = value as Attempt;

  if (attempt.version !== 1 || !['active', 'completed'].includes(attempt.status)) return false;

  if (
    ![attempt.id, attempt.bankId, attempt.bankName].every(
      value => typeof value === 'string' && value.trim(),
    )
  )
    return false;

  if (validateQuestions(attempt.questions).error) return false;

  if (!Array.isArray(attempt.answers) || attempt.answers.length !== attempt.questions.length)
    return false;

  if (
    !attempt.answers.every(
      (answer, index) => answer === null || validAnswer(attempt.questions[index], answer),
    )
  )
    return false;

  if (attempt.grades !== undefined &&
    (attempt.status !== 'completed' || !validGrades(
      attempt.grades,
      new Set(gradingItems({ ...attempt, grades: undefined }).map(item => item.id)),
      false,
    ))) return false;

  if (
    !Number.isInteger(attempt.position) ||
    attempt.position < 0 ||
    attempt.position >= attempt.questions.length
  )
    return false;

  if (!Number.isSafeInteger(attempt.revision) || attempt.revision < 0) return false;

  if (
    ![attempt.startedAt, attempt.updatedAt].every(
      value => typeof value === 'string' && Number.isFinite(Date.parse(value)),
    )
  )
    return false;

  if (!validTiming(attempt)) return false;

  return attempt.status === 'active'
    ? attempt.completedAt === null
    : typeof attempt.completedAt === 'string' && Number.isFinite(Date.parse(attempt.completedAt));
}
