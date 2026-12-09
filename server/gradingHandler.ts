/** Validate and limit grading requests before making a paid provider call. */
import { GenerationError, generationLimits } from '../src/core/generation.js';
import { shortAnswerLimits, validGradingItems } from '../src/core/shortAnswer.js';
import { apiFailure, json, readBody, withProviderDeadline } from './generationHandler.js';
import { gradeQuiz, gradingConfig } from './gradeQuiz.js';

interface Dependencies {
  config?: typeof gradingConfig;
  grade?: typeof gradeQuiz;
  timeoutMs?: number;
}

export async function handleGrading(request: Request, dependencies: Dependencies = {}) {
  try {
    const origin = request.headers.get('origin');

    if (origin && origin !== new URL(request.url).origin)
      return json({ code: 'unauthorized' }, 403);

    if (request.method !== 'POST') {
      const response = json({ code: 'invalidInput' }, 405);
      response.headers.set('Allow', 'POST');

      return response;
    }

    const config = (dependencies.config ?? gradingConfig)();

    if (!config) throw new GenerationError('unavailable');

    const items = await readBody(request, shortAnswerLimits.bodyBytes);

    if (!validGradingItems(items)) throw new GenerationError('invalidInput');

    const grades = await withProviderDeadline(
      request, dependencies.timeoutMs ?? generationLimits.providerMs,
      signal => (dependencies.grade ?? gradeQuiz)(config, items, signal),
    );

    return json({ grades });
  } catch (error) {
    return apiFailure(error);
  }
}
