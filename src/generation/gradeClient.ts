/** Send one short-answer grading batch and verify the response before saving it. */
import { GenerationError, generationLimits } from '../core/generation';
import { type GradingItem, validGrades } from '../core/shortAnswer';

export async function requestGrades(items: GradingItem[]) {
  const response = await fetch('/api/grade-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(items),
    signal: AbortSignal.timeout(generationLimits.providerMs + 10_000),
    cache: 'no-store',
  });

  if (response.status === 404 || response.status === 503 || response.status === 405)
    throw new GenerationError('unavailable');

  if (response.status === 429) throw new GenerationError('rateLimited');

  if (!response.ok) throw new GenerationError('network');

  const result: { grades?: unknown } | null = await response.json().catch(() => null);

  if (!validGrades(result?.grades, new Set(items.map(item => item.id))))
    throw new GenerationError('invalidOutput');

  return result.grades.map(({ id, points, feedback }) => ({ id, points, feedback }));
}
