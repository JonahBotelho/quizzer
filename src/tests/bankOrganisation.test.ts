/** Verify that the bundled Python sample supports a complete saved attempt. */
import { expect, it } from 'vitest';
import { catalog } from '../catalog';
import { createAttempt, isAttempt, score } from '../core/quiz';

it('Python has 20 questions and supports a complete saved attempt', () => {
  const bank = catalog.banks.find(bank => bank.id === 'sample-python')!;

  expect(bank).toMatchObject({ name: 'Python', sample: true });
  expect(bank.questions).toHaveLength(20);
  expect(new Set(bank.questions.map(question => question.id)).size).toBe(20);

  const attempt = createAttempt(bank, 20);
  attempt.answers = attempt.questions.map(question =>
    question.type === 'short-answer' ? null : question.answer,
  );

  expect(score(attempt)).toEqual({ correct: 20, total: 20, ratio: 1 });
  expect(isAttempt(JSON.parse(JSON.stringify(attempt)))).toBe(true);
});
