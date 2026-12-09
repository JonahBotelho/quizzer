/** Coordinate grading after finish and resume missing batches from saved history. */
import { useCallback, useRef, useState } from 'react';
import { GenerationError } from '../core/generation';
import { gradingItems, needsGrading, nextGradingBatch } from '../core/shortAnswer';
import { requestGrades } from '../generation/gradeClient';
import type { MessageKey } from '../i18n';
import { sessionStore } from './useQuizSession';

export interface GradingStatus {
  busy: boolean;
  error?: MessageKey;
}

async function gradeRemaining(id: string) {
  let attempt = sessionStore.getSnapshot().history.find(entry => entry.id === id);

  while (attempt && needsGrading(attempt)) {
    const items = nextGradingBatch(gradingItems(attempt));

    if (!items.length) throw new GenerationError('tooLarge');

    const grades = await requestGrades(items);
    const saved = await sessionStore.saveGrades(attempt, grades);

    if (!saved) {
      const current = sessionStore.getSnapshot().history.find(entry => entry.id === id);

      if (current && needsGrading(current)) throw new GenerationError('network');

      return;
    }

    attempt = saved;
  }
}

function errorMessage(error: unknown): MessageKey {
  if (error instanceof GenerationError) {
    if (error.code === 'unavailable') return 'gradingUnavailable';
    if (error.code === 'rateLimited') return 'gradingRateLimited';
  }

  return 'gradingFailed';
}

export function useQuizGrading() {
  const [statuses, setStatuses] = useState<Record<string, GradingStatus>>({});
  const inFlight = useRef(new Set<string>());
  const grade = useCallback(async (id: string) => {
    if (inFlight.current.has(id)) return;

    inFlight.current.add(id);
    setStatuses(current => ({ ...current, [id]: { busy: true } }));
    let error: MessageKey | undefined;

    try {
      if (navigator.locks) {
        await navigator.locks.request(`quizzer-grade-${id}`, { ifAvailable: true }, async lock => {
          if (lock) await gradeRemaining(id);
          else error = 'gradingElsewhere';
        });
      } else {
        await gradeRemaining(id);
      }
    } catch (failure) {
      error = errorMessage(failure);
    } finally {
      inFlight.current.delete(id);
      setStatuses(current => {
        const { [id]: _previous, ...remaining } = current;

        return error ? { ...remaining, [id]: { busy: false, error } } : remaining;
      });
    }
  }, []);

  return { statuses, grade };
}
