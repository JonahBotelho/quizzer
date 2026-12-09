/** Verify the grading API boundary without calling Gemini. */
import { describe, expect, it, vi } from 'vitest';
import { handleGrading } from '../../server/gradingHandler';
import { shortAnswerLimits, type GradingItem } from '../core/shortAnswer';
import type { ShortAnswerGrade } from '../core/types';

const item: GradingItem = {
  id: 1,
  question: 'Why is twelve even?',
  response: 'Two divides it.',
  expectedAnswer: 'It is divisible by two.',
  rubric: ['Identifies division by two.'],
};
const config = () => ({ apiKey: 'test-key', model: 'gemini-test' });
const results: ShortAnswerGrade[] = [{ id: 1, points: 1, feedback: '' }];

function request(body: unknown, origin = 'https://quizzer.example') {
  return new Request('https://quizzer.example/api/grade-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  });
}

describe('grading API', () => {
  it('accepts one batch and returns only grades', async () => {
    const grade = vi.fn(async () => results);
    const response = await handleGrading(request([item]), { config, grade });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ grades: results });
    expect(grade).toHaveBeenCalledOnce();
    expect(grade).toHaveBeenCalledWith(config(), [item], expect.any(AbortSignal));
  });

  it('rejects cross-origin, oversized, invalid and unconfigured requests before calling Gemini', async () => {
    const grade = vi.fn(async () => results);
    const dependencies = { config, grade };
    const oversized = [{ ...item, response: 'x'.repeat(shortAnswerLimits.bodyBytes) }];
    const duplicate = [item, item];

    expect((await handleGrading(request([item], 'https://other.example'), dependencies)).status).toBe(403);
    expect((await handleGrading(request(oversized), dependencies)).status).toBe(413);
    expect((await handleGrading(request(duplicate), dependencies)).status).toBe(400);
    expect((await handleGrading(request([item]), { config: () => undefined, grade })).status).toBe(503);
    expect(grade).not.toHaveBeenCalled();
  });
});
