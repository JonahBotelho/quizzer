/** Calculate question states, small navigation windows and fixed-size pages. */
import { timedOut } from './timing';
import type { Attempt } from './types';

export type Filter = 'all' | 'missed' | 'remaining';
export const pageSize = 20;

export function questionState(attempt: Attempt, position: number) {
  if (timedOut(attempt, position)) return 'missed';

  const question = attempt.questions[position];
  const answer = attempt.answers[position];

  if (answer === null) return 'remaining';
  if (question.type === 'short-answer') return 'saved';

  return answer === question.answer ? 'correct' : 'missed';
}

export function questionGroups(attempt: Attempt) {
  const groups = {
    all: [] as number[],
    missed: [] as number[],
    remaining: [] as number[],
    correct: [] as number[],
    saved: [] as number[],
  };

  attempt.questions.forEach((_, position) => {
    groups.all.push(position);
    groups[questionState(attempt, position)].push(position);
  });

  return groups;
}

export function nearby(total: number, centre: number, size: number) {
  const first = Math.max(0, Math.min(centre - Math.floor(size / 2), total - size));

  return Array.from({ length: Math.min(size, total) }, (_, i) => first + i);
}

export function questionPage(positions: number[], requested: number) {
  const lastPage = Math.max(0, Math.ceil(positions.length / pageSize) - 1);
  const page = Math.min(lastPage, Math.max(0, requested));
  const start = page * pageSize;

  return { page, start, lastPage, items: positions.slice(start, start + pageSize) };
}
