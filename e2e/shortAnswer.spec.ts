/** Exercise mixed practice, saved text answers, delayed grades, and short-answer generation. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import type { GradingItem } from '../src/core/shortAnswer';

function defineComponents(page: Page) {
  const generation = page.getByRole('dialog', { name: 'Generate a new quiz' });
  const navigator = page.getByRole('navigation', { name: 'Nearby questions' });

  return {
    importFile: page.locator('#quiz-import'),
    numbersBank: page.getByRole('checkbox', { name: /^Numbers 1 questions Multiple choice Imported/ }),
    cachingBank: page.getByRole('checkbox', { name: /^Caching 3 questions Short answer/ }),
    generatedBank: page.getByRole('checkbox', { name: /^Written Quiz 1 questions Short answer/ }),
    start: page.getByRole('button', { name: 'Start practice', exact: true }),
    next: page.getByRole('button', { name: 'Next question', exact: true }),
    questionAt: (position: number) => navigator.getByRole('button', { name: new RegExp(`^Question ${position}:`) }),
    answer: page.getByRole('textbox', { name: 'Your short answer', exact: true }),
    choice: page.getByRole('radio', { name: /Even/ }),
    correct: page.getByText('Correct!', { exact: true }),
    finish: page.locator('.quiz-actions').getByRole('button', { name: 'Finish quiz', exact: true }),
    history: page.getByRole('button', { name: /^History/ }),
    viewResults: page.getByRole('button', { name: 'View results', exact: true }),
    retry: page.getByRole('button', { name: 'Grade short answers', exact: true }),
    paused: page.getByText(/Gemini could not grade these answers/),
    pending: page.getByRole('heading', { name: 'Awaiting grading', exact: true }),
    score: page.getByText('75.0%', { exact: true }),
    perfectScore: page.getByText('100.0%', { exact: true }),
    feedback: page.getByText('Explain why the search is faster.', { exact: false }),
    generate: page.getByRole('button', { name: 'Generate quiz', exact: true }),
    title: generation.getByLabel('Quiz title', { exact: true }),
    description: generation.getByLabel('Quiz description', { exact: true }),
    count: generation.getByLabel('Number of questions', { exact: true }),
    quizType: generation.getByLabel('Quiz type', { exact: true }),
    reference: generation.locator('#generation-documents'),
    submitGeneration: generation.getByRole('button', { name: 'Generate quiz', exact: true }),
    download: page.getByRole('link', { name: 'Download quiz JSON', exact: true }),
  };
}

test('saves a written answer on Next, grades a mixed score, and retries from History', async ({ page }) => {
  const components = defineComponents(page);
  const firstQuestion = components.questionAt(1);
  const lastQuestion = components.questionAt(4);
  const requests: GradingItem[][] = [];
  await page.addInitScript(() => { Math.random = () => 0.999999; });
  await page.route('**/api/grade-quiz', async route => {
    const items = route.request().postDataJSON() as GradingItem[];
    requests.push(items);

    if (requests.length === 1) {
      await route.fulfill({ status: 502, json: { code: 'network' } });

      return;
    }

    await route.fulfill({ json: { grades: [{
      id: items[0].id, points: 0.5, feedback: 'Explain why the search is faster.',
    }] } });
  });
  await page.goto('/');
  await components.importFile.setInputFiles({
    name: 'numbers.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ id: 1, question: 'What is two?', options: ['Even', 'Odd'], answer: 1 }])),
  });
  await expect(components.numbersBank).toBeChecked();
  await components.cachingBank.check();
  await components.start.click();

  await components.answer.fill('It saves the earlier result.');
  await components.next.click();
  await firstQuestion.click();
  await expect(components.answer).toHaveValue('It saves the earlier result.');
  await expect(components.answer).not.toBeEditable();
  await lastQuestion.click();
  await components.choice.check();
  await expect(components.correct).toBeVisible();
  await components.finish.click();

  await expect(components.paused).toBeVisible();
  expect(requests[0]).toEqual([expect.objectContaining({
    response: 'It saves the earlier result.',
    excerpt: expect.stringContaining('catalogue'),
  })]);
  await page.reload();
  await components.history.click();
  await components.viewResults.click();
  await expect(components.pending).toBeVisible();
  await components.retry.click();

  await expect(components.score).toBeVisible();
  await expect(components.feedback).toBeVisible();
  expect(requests[1]).toEqual(requests[0]);
});

test('generates from a reference, downloads a typed bank, and saves its last answer on Finish', async ({ page }) => {
  const components = defineComponents(page);
  const excerpt = 'An even number is divisible by two with no remainder.';
  const question = {
    id: 1,
    question: 'What makes an integer even?',
    expectedAnswer: excerpt,
    rubric: ['Mentions divisibility by two.'],
    excerpt,
  };
  await page.route('**/api/generate-quiz', async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { available: true, passwordRequired: false } });

      return;
    }

    expect(route.request().postDataJSON()).toMatchObject({
      type: 'short-answer',
      documents: [{ name: 'numbers.txt', text: excerpt }],
    });
    await route.fulfill({ json: { questions: [question] } });
  });
  await page.route('**/api/grade-quiz', async route => {
    const items = route.request().postDataJSON() as GradingItem[];
    expect(items).toMatchObject([{ id: 1, response: 'Two divides it evenly.', excerpt }]);
    await route.fulfill({ json: { grades: [{ id: 1, points: 1, feedback: '' }] } });
  });
  await page.goto('/');
  await components.generate.click();
  await components.title.fill('Written Quiz');
  await components.description.fill('Even numbers');
  await components.count.fill('1');
  await components.quizType.selectOption('short-answer');
  await components.reference.setInputFiles({
    name: 'numbers.txt', mimeType: 'text/plain', buffer: Buffer.from(excerpt),
  });
  await components.submitGeneration.click();

  await expect(components.generatedBank).toBeChecked();
  const downloaded = page.waitForEvent('download');
  await components.download.click();
  const download = await downloaded;
  const downloadedQuiz = JSON.parse(await readFile((await download.path())!, 'utf8'));
  expect(downloadedQuiz).toEqual({ type: 'short-answer', questions: [question] });

  await components.start.click();
  await components.answer.fill('Two divides it evenly.');
  await components.finish.click();
  await expect(components.perfectScore).toBeVisible();
});
