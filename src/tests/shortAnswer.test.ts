/** Exercise short-answer formats, mixed scoring, and transactional grading writes. */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { catalog } from '../catalog';
import { readQuizFile, writeQuizFile } from '../core/banks';
import { combineBanks } from '../core/combinedBank';
import { validateGeneratedQuestions } from '../core/generation';
import { importBank } from '../core/importBank';
import { isAttempt, score } from '../core/quiz';
import { gradingItems, needsGrading, nextGradingBatch, shortAnswerLimits, validGrades } from '../core/shortAnswer';
import type { Bank, ShortAnswerQuestion } from '../core/types';
import { ConflictError, IndexedRepository } from '../storage/repository';
import { SessionStore } from '../storage/session';
import { generationPrompt } from '../../server/prompt';

const question: ShortAnswerQuestion = {
  id: 1,
  type: 'short-answer',
  question: 'Why is 12 even?',
  expectedAnswer: 'It is divisible by 2.',
  rubric: ['Explains divisibility by 2.'],
  excerpt: 'An integer is even if it is divisible by 2.',
};
const shortBank: Bank = { id: 'short', name: 'Short', type: 'short-answer', sample: false, questions: [question] };
const choiceBank: Bank = {
  id: 'choice', name: 'Choice', sample: false,
  questions: [{ id: 1, question: 'Which is even?', options: ['2', '3'], answer: 1 }],
};

describe('short-answer quizzes', () => {
  it('loads the self-contained and source-based samples and exports a short-answer bank', () => {
    const samples = catalog.banks.filter(bank => bank.type === 'short-answer');
    const examples = samples.flatMap(bank => bank.questions);

    expect(samples).toHaveLength(2);
    expect(examples.some(item => item.type === 'short-answer' && item.excerpt)).toBe(true);
    expect(examples.some(item => item.type === 'short-answer' && !item.excerpt)).toBe(true);
    const exported = writeQuizFile(shortBank);

    expect(readQuizFile(exported).questions).toEqual(shortBank.questions);
    expect(importBank('test.json', JSON.stringify(exported), []).type).toBe('short-answer');
  });

  it('switches generation format and requires real excerpts when documents are attached', () => {
    const docs = [{ name: 'notes.txt', text: `Notes: ${question.excerpt}` }];
    const selfContained = { ...question, excerpt: null };

    expect(generationPrompt('multiple-choice', true).instruction).toContain('four distinct');
    expect(generationPrompt('short-answer', true).instruction).toContain('verbatim');
    expect(generationPrompt('short-answer', false).instruction).toContain('excerpt to null');
    expect(validateGeneratedQuestions([question], 1, 'short-answer', docs)).toEqual([question]);
    expect(validateGeneratedQuestions([selfContained], 1, 'short-answer', [])).toEqual([
      expect.not.objectContaining({ excerpt: expect.anything() }),
    ]);
    expect(() => validateGeneratedQuestions([question], 1, 'short-answer', [])).toThrow();
    expect(() => validateGeneratedQuestions([selfContained], 1, 'short-answer', docs)).toThrow();
    expect(() => validateGeneratedQuestions([{ ...question, excerpt: 'Fabricated' }], 1, 'short-answer', docs)).toThrow();
    expect(() => validateGeneratedQuestions(choiceBank.questions, 1, 'short-answer', [])).toThrow();
  });

  it('validates exact grade IDs and requires feedback for lost points', () => {
    const ids = new Set([1, 2]);
    const full = { id: 1, points: 1, feedback: '' };
    const half = { id: 2, points: 0.5, feedback: 'Explain division by 2.' };

    expect(validGrades([full, half], ids)).toBe(true);
    expect(validGrades([full, full], ids)).toBe(false);
    expect(validGrades([full, { ...half, id: 3 }], ids)).toBe(false);
    expect(validGrades([full, { ...half, points: 0.75 }], ids)).toBe(false);
    expect(validGrades([full, { ...half, feedback: ' ' }], ids)).toBe(false);
  });

  it('keeps the JSON size and number of answers within the grading limits', () => {
    const blocks = Array.from({ length: shortAnswerLimits.question }, () => ({
      type: 'text' as const, text: '字',
    }));
    const items = Array.from({ length: shortAnswerLimits.batch + 1 }, (_, id) => ({
      ...question, id, question: blocks, response: 'It divides by two.',
    }));
    const batch = nextGradingBatch(items);

    expect(batch.length).toBeLessThan(shortAnswerLimits.batch);
    expect(batch.length).toBeGreaterThan(0);
    expect(new TextEncoder().encode(JSON.stringify(batch)).byteLength)
      .toBeLessThanOrEqual(shortAnswerLimits.bodyBytes);
  });

  it('persists partial grading, rejects stale writes, and calculates the final mixed score', async () => {
    const db = `short-answer-${crypto.randomUUID()}`;
    const store = new SessionStore(() => IndexedRepository.open(db));
    const second = await IndexedRepository.open(db);
    const bank = combineBanks([shortBank, shortBank, choiceBank], 'mixed', 'Mixed');

    try {
      await store.initialize();
      const attempt = (await store.start(bank, 3, null))!;

      for (const [index, item] of attempt.questions.entries()) {
        await store.answer(attempt.id, index, item.type === 'short-answer' ? 'Divisible.' : 1);
      }

      const finished = (await store.finish(attempt.id))!;
      const [one, two] = gradingItems(finished);
      const firstGrade = { id: one.id, points: 0.5, feedback: 'Specify division by 2.' } as const;
      const saved = (await store.saveGrades(finished, [firstGrade]))!;

      expect(needsGrading(saved)).toBe(true);
      expect(gradingItems((await second.load()).history[0]).map(item => item.id)).toEqual([two.id]);
      await expect(second.saveGrades(finished.id, finished.revision, [firstGrade]))
        .rejects.toBeInstanceOf(ConflictError);

      const graded = (await store.saveGrades(saved, [{ id: two.id, points: 0, feedback: 'State the divisor.' }]))!;
      expect(needsGrading(graded)).toBe(false);
      expect(score(graded)).toEqual({ correct: 1.5, total: 3, ratio: 0.5 });
      expect(isAttempt(JSON.parse(JSON.stringify(graded)))).toBe(true);
    } finally {
      store.close();
      second.close();
    }
  });
});
