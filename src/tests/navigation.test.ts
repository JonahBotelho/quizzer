/** Long attempt navigation, filtering and saved short-answer semantics. */
import { describe, expect, it } from 'vitest';
import { nearby, questionGroups, questionPage } from '../core/navigation';
import { createAttempt } from '../core/quiz';
import type { Bank } from '../core/types';

describe('question navigation', () => {
  it('centres the current question, keeping both ends and small banks in bounds', () => {
    expect(nearby(100, 46, 5)).toEqual([44, 45, 46, 47, 48]);
    expect(nearby(100, 0, 9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(nearby(100, 105, 5)).toEqual([95, 96, 97, 98, 99]);
    expect(nearby(3, 2, 5)).toEqual([0, 1, 2]);
  });

  it('pages filtered positions and clamps when the last page shrinks', () => {
    const positions = Array.from({ length: 41 }, (_, index) => index * 2);
    expect(questionPage(positions, 2).items).toEqual([80]);
    expect(questionPage(positions.slice(0, 40), 2).page).toBe(1);
    expect(questionPage([], 2)).toEqual({ start: 0, page: 0, lastPage: 0, items: [] });
  });

  it('separates ungraded responses, wrong answers, timeouts and unanswered questions', () => {
    const bank: Bank = {
      id: 'test', name: 'Test', sample: false,
      questions: Array.from({ length: 5 }, (_, id) => ({
        id, question: 'Choose', options: ['Yes', 'No'], answer: 1,
      })),
    };
    const attempt = createAttempt(bank, 5, { mode: 'question', seconds: 30 });
    attempt.questions[2] = {
      id: 10, type: 'short-answer', question: 'Why?', expectedAnswer: 'Test', rubric: ['Test'],
    };
    attempt.answers = [1, 2, 'Test', null, null];
    attempt.timing!.expired[3] = true;

    expect(questionGroups(attempt)).toEqual({
      all: [0, 1, 2, 3, 4], correct: [0], missed: [1, 3], saved: [2], remaining: [4],
    });
  });
});
