/** Bounds and shared validation for short answers, rubrics, and grading batches. */
import { copyQuestionContent, questionContentError } from './questionContent.js';
import type { Attempt, Question, QuestionContent, ShortAnswerGrade, ShortAnswerQuestion } from './types.js';

export const shortAnswerLimits = {
  question: 2_000,
  answer: 2_000,
  expectedAnswer: 1_000,
  criteria: 8,
  criterion: 250,
  excerpt: 1_500,
  feedback: 800,
  batch: 10,
  bodyBytes: 512 * 1024,
};

export interface GradingItem {
  id: number;
  question: QuestionContent;
  expectedAnswer: string;
  rubric: string[];
  excerpt?: string;
  response: string;
}

export function boundedText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength && !!value.trim();
}

function boundedQuestion(value: unknown): boolean {
  if (questionContentError(value)) return false;

  const content = value as QuestionContent;
  const length = typeof content === 'string'
    ? content.length
    : content.reduce((sum, block) => sum + (block.type === 'text' ? block.text : block.code).length, 0);

  return length <= shortAnswerLimits.question;
}

export function validRubric(question: ShortAnswerQuestion | GradingItem): boolean {
  return boundedQuestion(question.question) &&
    boundedText(question.expectedAnswer, shortAnswerLimits.expectedAnswer) &&
    Array.isArray(question.rubric) &&
    question.rubric.length > 0 &&
    question.rubric.length <= shortAnswerLimits.criteria &&
    question.rubric.every(criterion => boundedText(criterion, shortAnswerLimits.criterion)) &&
    (question.excerpt === undefined || boundedText(question.excerpt, shortAnswerLimits.excerpt));
}

export function validAnswer(question: Question, answer: unknown): boolean {
  return question.type === 'short-answer'
    ? boundedText(answer, shortAnswerLimits.answer)
    : typeof answer === 'number' && Number.isInteger(answer) &&
      answer >= 1 && answer <= question.options.length;
}

export function validGradingItems(value: unknown): value is GradingItem[] {
  if (!Array.isArray(value) || !value.length || value.length > shortAnswerLimits.batch) return false;

  const ids = new Set<number>();

  for (const item of value) {
    if (!item || !Number.isSafeInteger(item.id) || ids.has(item.id) ||
      !validRubric(item) || !boundedText(item.response, shortAnswerLimits.answer)) return false;

    ids.add(item.id);
  }

  return true;
}

export function validGrades(value: unknown, ids: Set<number>, complete = true): value is ShortAnswerGrade[] {
  if (!Array.isArray(value) || (complete && value.length !== ids.size)) return false;

  const seen = new Set<number>();

  for (const grade of value) {
    if (!grade || !ids.has(grade.id) || seen.has(grade.id) ||
      ![0, 0.5, 1].includes(grade.points) || typeof grade.feedback !== 'string' ||
      grade.feedback.length > shortAnswerLimits.feedback ||
      (grade.points < 1 && !grade.feedback.trim())) return false;

    seen.add(grade.id);
  }

  return true;
}

export function gradingItems(attempt: Attempt): GradingItem[] {
  const graded = new Set(attempt.grades?.map(grade => grade.id));

  return attempt.questions.flatMap((question, index) => {
    const response = attempt.answers[index];

    if (question.type !== 'short-answer' || typeof response !== 'string' || graded.has(question.id))
      return [];

    const { id, expectedAnswer, rubric, excerpt } = question;

    return [{ id, question: copyQuestionContent(question.question), expectedAnswer, rubric, excerpt, response }];
  });
}

export function needsGrading(attempt: Attempt): boolean {
  return attempt.status === 'completed' && gradingItems(attempt).length > 0;
}

export function nextGradingBatch(items: GradingItem[]): GradingItem[] {
  const batch: GradingItem[] = [];
  const encoder = new TextEncoder();
  let bytes = 2;

  for (const item of items.slice(0, shortAnswerLimits.batch)) {
    const itemBytes = encoder.encode(JSON.stringify(item)).byteLength;
    const separator = batch.length ? 1 : 0;

    if (bytes + separator + itemBytes > shortAnswerLimits.bodyBytes) break;

    batch.push(item);
    bytes += separator + itemBytes;
  }

  return batch;
}
