/** Shared generation contracts and bounded validation for untrusted client/model input. */
import { copyQuestion, isQuizType, validateQuestions } from './banks.js';
import { boundedText, shortAnswerLimits } from './shortAnswer.js';
import type { Question, QuizType } from './types.js';

export const generationLimits = {
  title: 120,
  description: 5_000,
  questions: 50,
  files: 5,
  fileBytes: 10 * 1024 * 1024,
  totalBytes: 20 * 1024 * 1024,
  characters: 100_000,
  bodyBytes: 1024 * 1024,
  extractionMs: 30_000,
  providerMs: 120_000,
  outputTokens: 16_384,
} as const;

export const generationCodes = [
  'invalidInput',
  'unauthorized',
  'unavailable',
  'rateLimited',
  'refused',
  'insufficientMaterial',
  'contextLimit',
  'invalidOutput',
  'timeout',
  'network',
  'tooLarge',
  'fileType',
  'fileUnreadable',
  'fileEncrypted',
  'fileEmpty',
] as const;

export type GenerationCode = (typeof generationCodes)[number];

export const difficultyLevels = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof difficultyLevels)[number];

export type GenerationField = 'type' | 'difficulty' | 'title' | 'description' | 'questionCount' | 'documents' | 'password';

export interface ReferenceDocument {
  name: string;
  text: string;
}

export interface GenerationRequest {
  type?: QuizType;
  difficulty?: Difficulty;
  title: string;
  description: string;
  questionCount: number;
  documents: ReferenceDocument[];
  password?: string;
}

export interface GenerationAvailability {
  available: boolean;
  passwordRequired: boolean;
}

export interface GenerationFailure {
  code: GenerationCode;
  field?: GenerationField;
}

export interface GenerationResponse {
  questions: Question[];
}

export class GenerationError extends Error {
  constructor(
    public code: GenerationCode,
    public field?: GenerationField,
  ) {
    super(code);
    this.name = 'GenerationError';
  }
}

export function validateGenerationRequest(
  value: unknown,
  passwordRequired = false,
): GenerationRequest {
  if (!value || typeof value !== 'object') throw new GenerationError('invalidInput');

  const input = value as GenerationRequest;

  if (input.type !== undefined && !isQuizType(input.type))
    throw new GenerationError('invalidInput', 'type');

  if (input.difficulty !== undefined && !difficultyLevels.includes(input.difficulty))
    throw new GenerationError('invalidInput', 'difficulty');

  if (!boundedText(input.title, generationLimits.title))
    throw new GenerationError('invalidInput', 'title');

  if (!boundedText(input.description, generationLimits.description))
    throw new GenerationError('invalidInput', 'description');

  if (
    !Number.isInteger(input.questionCount) ||
    input.questionCount < 1 ||
    input.questionCount > generationLimits.questions
  ) {
    throw new GenerationError('invalidInput', 'questionCount');
  }

  if (passwordRequired && !boundedText(input.password, 1024))
    throw new GenerationError('invalidInput', 'password');

  if (
    input.password !== undefined &&
    (typeof input.password !== 'string' || input.password.length > 1024)
  ) {
    throw new GenerationError('invalidInput', 'password');
  }

  validateDocuments(input.documents);

  return {
    ...(input.type === undefined ? {} : { type: input.type }),
    ...(input.difficulty === undefined ? {} : { difficulty: input.difficulty }),
    title: input.title.trim(),
    description: input.description.trim(),
    questionCount: input.questionCount,
    ...(input.password === undefined ? {} : { password: input.password }),
    documents: input.documents.map(({ name, text }) => ({ name, text })),
  };
}

function validateDocuments(documents: unknown): asserts documents is ReferenceDocument[] {
  if (!Array.isArray(documents) || documents.length > generationLimits.files) {
    throw new GenerationError('invalidInput', 'documents');
  }

  let characters = 0;

  for (const item of documents) {
    if (
      !item ||
      !boundedText(item.name, 255) ||
      !boundedText(item.text, generationLimits.characters)
    ) {
      throw new GenerationError('invalidInput', 'documents');
    }

    characters += item.text.length;
  }

  if (characters > generationLimits.characters) throw new GenerationError('tooLarge', 'documents');
}

export function validateGeneratedQuestions(
  value: unknown,
  count: number,
  type: QuizType = 'multiple-choice',
  documents?: ReferenceDocument[],
): Question[] {
  if (!Array.isArray(value) || value.length !== count) throw new GenerationError('invalidOutput');

  const entries = value.map((item, index) => type === 'short-answer'
    ? { type, ...item, id: index + 1, excerpt: item?.excerpt ?? undefined }
    : { ...item, id: index + 1 });
  const { questions, error } = validateQuestions(entries, type);

  if (error) throw new GenerationError('invalidOutput');

  const seen = new Set<string>();

  for (const question of questions) {
    if (typeof question.question !== 'string' || question.question.length > shortAnswerLimits.question)
      throw new GenerationError('invalidOutput');

    const text = normalise(question.question);

    if (seen.has(text)) throw new GenerationError('invalidOutput');

    seen.add(text);

    if (question.type !== 'short-answer' && (
      question.options.length !== 4 ||
      question.options.some((option: string) => option.length > 1_000) ||
      new Set(question.options.map(normalise)).size !== 4
    ))
      throw new GenerationError('invalidOutput');
  }

  if (type === 'short-answer' && documents) validateExcerpts(questions, documents);

  return questions.map(copyQuestion);
}

function validateExcerpts(questions: Question[], documents: ReferenceDocument[]) {
  const sources = documents.map(document => normalise(document.text));

  for (const question of questions) {
    if (question.type !== 'short-answer') continue;

    const excerpt = question.excerpt;
    const valid = sources.length ? excerpt && sources.some(source => source.includes(normalise(excerpt)))
      : excerpt === undefined;

    if (!valid) throw new GenerationError('invalidOutput');
  }
}

function normalise(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}
