/** Provider adapters use stateless structured output and avoid hidden paid retries. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ openai: vi.fn(), gemini: vi.fn(), openaiOptions: vi.fn() }));

vi.mock('openai', () => ({
  default: class {
    responses = { create: mocks.openai };
    constructor(options: unknown) {
      mocks.openaiOptions(options);
    }
  },
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = { create: mocks.gemini };
  },
}));

import { generateQuestions, providerError } from '../../server/providers';
import { generationInput, generationPrompt } from '../../server/prompt';
import { gradeQuiz } from '../../server/gradeQuiz';

const input = {
  title: 'Title',
  description: 'Subject',
  questionCount: 1,
  documents: [{ name: 'a.txt', text: 'reference' }],
  password: 'secret',
};
const question = { question: 'Question?', options: ['A', 'B', 'C', 'D'], answer: 3 };
const output = JSON.stringify({ status: 'ok', questions: [question] });
const config = {
  provider: 'openai' as const,
  model: 'test-model',
  apiKey: 'key',
  password: 'secret',
};
const signal = new AbortController().signal;

beforeEach(() => vi.clearAllMocks());

describe('quiz difficulty', () => {
  it.each(['multiple-choice', 'short-answer'] as const)('preserves the %s prompt for Medium', type => {
    const original = generationPrompt(type, true);
    const medium = { ...input, type, difficulty: 'medium' as const };

    expect(generationPrompt(type, true, medium.difficulty)).toEqual(original);
    expect(generationInput(medium)).toBe(generationInput({ ...input, type }));
    expect(generationPrompt(type, true, 'hard').instruction).toContain('fair trick questions');
  });

  it('mixes recall and one-step applications with format-specific Easy requirements', () => {
    const choice = generationPrompt('multiple-choice', false, 'easy').instruction;
    const written = generationPrompt('short-answer', true, 'easy').instruction;

    for (const instruction of [choice, written]) {
      expect(instruction).toContain('recall of key facts');
      expect(instruction).toContain('at most one reasoning step');
    }

    expect(choice).toContain('plausible alternatives');
    expect(written).toContain('without a separate justification');
  });
});

describe('generation adapters', () => {
  it('uses OpenAI structured output without stored responses or retries', async () => {
    mocks.openai.mockResolvedValue({ status: 'completed', output: [], output_text: output });
    const easy = { ...input, difficulty: 'easy' as const };
    expect(await generateQuestions(config, easy, signal)).toEqual([{ ...question, id: 1 }]);
    expect(mocks.openaiOptions).toHaveBeenCalledWith(
      expect.objectContaining({ maxRetries: 0, timeout: 120_000 }),
    );
    expect(mocks.openai).toHaveBeenCalledWith(
      expect.objectContaining({
        store: false,
        model: 'test-model',
        instructions: expect.stringContaining('Easy difficulty'),
        max_output_tokens: 16_384,
        text: { format: expect.objectContaining({ type: 'json_schema', strict: true }) },
      }),
      { signal },
    );
    expect(mocks.openai).toHaveBeenCalledTimes(1);
    expect(generationInput(input)).not.toContain('secret');
  });

  it('uses Gemini Interactions with stateless output and explicit request bounds', async () => {
    mocks.gemini.mockResolvedValue({ status: 'completed', output_text: output });
    const hard = { ...input, difficulty: 'hard' as const };
    expect(await generateQuestions({ ...config, provider: 'gemini' }, hard, signal)).toEqual([
      { ...question, id: 1 },
    ]);
    expect(mocks.gemini).toHaveBeenCalledWith(
      expect.objectContaining({
        store: false,
        automatic_continuation: false,
        system_instruction: expect.stringContaining('Hard difficulty'),
        generation_config: { max_output_tokens: 16_384 },
        response_format: expect.objectContaining({ mime_type: 'application/json' }),
      }),
      { signal, maxRetries: 0, timeout: 120_000 },
    );
    expect(mocks.gemini).toHaveBeenCalledTimes(1);
  });

  it('sends a separate Gemini grading prompt and rejects invalid grade feedback', async () => {
    const item = {
      id: 1,
      question: 'Why is twelve even?',
      response: 'It divides.',
      expectedAnswer: 'Two divides it evenly.',
      rubric: ['Divisibility by two.'],
    };
    const grade = { id: 1, points: 0.5, feedback: 'Name two as the divisor.' };
    const gradingConfig = { apiKey: 'key', model: 'gemini-grading-model' };
    mocks.gemini.mockResolvedValue({
      status: 'completed',
      output_text: JSON.stringify({ grades: [grade] }),
    });

    await expect(gradeQuiz(gradingConfig, [item], signal)).resolves.toEqual([grade]);
    expect(mocks.gemini).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-grading-model',
        store: false,
        system_instruction: expect.stringContaining('Award 1 point'),
        input: expect.any(String),
        response_format: expect.objectContaining({ mime_type: 'application/json' }),
      }),
      expect.objectContaining({ signal, maxRetries: 0 }),
    );
    expect(JSON.parse(mocks.gemini.mock.calls[0][0].input)).toEqual([item]);

    mocks.gemini.mockResolvedValue({
      status: 'completed',
      output_text: JSON.stringify({ grades: [{ ...grade, feedback: '' }] }),
    });
    await expect(gradeQuiz(gradingConfig, [item], signal)).rejects.toThrow('invalidOutput');
  });

  it.each([
    ['{', 'invalidOutput'],
    [JSON.stringify({ status: 'insufficient_material', questions: [] }), 'insufficientMaterial'],
    [JSON.stringify({ status: 'ok', questions: [] }), 'invalidOutput'],
  ])('rejects unusable structured responses', async (raw, code) => {
    mocks.openai.mockResolvedValue({ status: 'completed', output: [], output_text: raw });
    await expect(generateQuestions(config, input, signal)).rejects.toThrow(code);
  });

  it('handles refusals and incomplete responses', async () => {
    mocks.openai.mockResolvedValue({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'refusal' }] }],
    });
    await expect(generateQuestions(config, input, signal)).rejects.toThrow('refused');
    mocks.openai.mockResolvedValue({ status: 'incomplete', output: [] });
    await expect(generateQuestions(config, input, signal)).rejects.toThrow('invalidOutput');
  });

  it('does not continue an incomplete Gemini response and maps diagnostic failures', async () => {
    mocks.gemini.mockResolvedValue({ status: 'requires_continuation' });
    await expect(
      generateQuestions({ ...config, provider: 'gemini' }, input, signal),
    ).rejects.toThrow('invalidOutput');
    expect(mocks.gemini).toHaveBeenCalledTimes(1);
    mocks.gemini.mockResolvedValue({ status: 'failed', errors: [{ message: 'safety blocked' }] });
    await expect(
      generateQuestions({ ...config, provider: 'gemini' }, input, signal),
    ).rejects.toThrow('refused');
  });

  it.each([
    [{ status: 429 }, 'rateLimited'],
    [{ status: 401 }, 'unavailable'],
    [{ status: 400, message: 'context length exceeded' }, 'contextLimit'],
    [{ name: 'APIConnectionTimeoutError' }, 'timeout'],
    [{ message: 'safety blocked' }, 'refused'],
    [new Error('private provider content'), 'network'],
  ])('maps provider failures to safe codes', (error, code) => {
    expect(providerError(error).code).toBe(code);
  });
});
