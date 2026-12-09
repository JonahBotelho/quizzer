/** Domain types. Answers remain one-based in both source and saved attempts. */
import type { AttemptTiming } from './timingTypes.js';

export type QuestionBlock = { type: 'text'; text: string } | { type: 'code'; code: string };

export type QuestionContent = string | QuestionBlock[];

interface QuestionBase {
  id: number;
  question: QuestionContent;
}

export type QuizType = 'multiple-choice' | 'short-answer';
export type BankType = QuizType | 'mixed';

export interface MultipleChoiceQuestion extends QuestionBase {
  type?: 'multiple-choice';
  options: string[];
  answer: number;
}

export interface ShortAnswerQuestion extends QuestionBase {
  type: 'short-answer';
  expectedAnswer: string;
  rubric: string[];
  excerpt?: string;
}

export type Question = MultipleChoiceQuestion | ShortAnswerQuestion;
export type Answer = number | string;

export interface ShortAnswerGrade {
  id: number;
  points: 0 | 0.5 | 1;
  feedback: string;
}

export interface Bank {
  id: string;
  name: string;
  questions: Question[];
  type?: BankType;
  sample: boolean;
  imported?: boolean;
  source?: 'generated';
}

export interface Attempt {
  version: 1;
  id: string;
  bankId: string;
  bankName: string;
  questions: Question[];
  answers: (Answer | null)[];
  grades?: ShortAnswerGrade[];
  position: number;
  startedAt: string;
  updatedAt: string;
  timing?: AttemptTiming;
  completedAt: string | null;
  status: 'active' | 'completed';
  revision: number;
}

export interface SavedState {
  active: Attempt | null;
  history: Attempt[];
  invalid: boolean;
}
