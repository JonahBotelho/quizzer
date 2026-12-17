/** Multiple bank choices, library-wide selection, and mixed attempt persistence. */
import { expect, test, type Page } from '@playwright/test';
import caching from '../src/data/quizzes/sample-short-answer-caching.json' with { type: 'json' };
import python from '../src/data/quizzes/sample-python.json' with { type: 'json' };
import { currentQuestion } from './questionHelpers';

function defineComponents(page: Page) {
  const banks = page.getByRole('group', { name: 'Choose your question banks' });
  const allBanks = page.getByRole('checkbox', { name: 'Select all', exact: true });
  const cachingBank = banks.getByRole('checkbox', { name: /^Caching / });
  const pythonBank = banks.getByRole('checkbox', { name: /^Python / });
  const checkedBanks = banks.getByRole('checkbox', { checked: true });
  const session = page.getByRole('region', { name: 'Your session' });
  const summary = session.locator('.session-summary');
  const start = session.getByRole('button', { name: 'Start practice', exact: true });
  const allQuestions = session.getByRole('combobox', { name: 'Choose the quiz length' });
  const wholeQuiz = session.getByRole('radio', { name: 'Whole quiz', exact: true });
  const minutes = session.getByRole('spinbutton', { name: 'Minutes for the whole quiz' });
  const questionNavigation = page.getByRole('navigation', { name: 'Nearby questions' });
  const questionButtons = questionNavigation.getByRole('button');
  const next = page.getByRole('button', { name: 'Next question', exact: true });
  const resume = page.getByRole('button', { name: 'Resume quiz', exact: true });
  const results = page.getByRole('heading', { name: /^Your score / });
  const history = page.getByRole('button', { name: /^History/ });
  const viewResults = page.getByRole('button', { name: 'View results' });
  const repeat = page.getByRole('button', { name: 'Practice again', exact: true });

  const timeTrigger = page.locator('.time-trigger');
  const applyTime = page.getByRole('button', { name: 'Apply time limit' });

  return {
    timeTrigger, applyTime, allBanks, cachingBank, pythonBank, checkedBanks, summary, start, allQuestions,
    wholeQuiz, minutes, questionButtons, next, resume, results, history, viewResults, repeat };
}

test('Select all reflects partial selection and clears every bank', async ({ page }) => {
  const components = defineComponents(page);

  await page.goto('/');
  await components.allQuestions.selectOption('all');
  await expect(components.allBanks).toBeChecked({ indeterminate: true });
  await components.allBanks.check();
  await expect(components.allBanks).toBeChecked();
  await expect(components.cachingBank).toBeChecked();
  await expect(components.pythonBank).toBeChecked();
  await expect(components.checkedBanks).toHaveCount(2);
  await expect(components.summary).toContainText(`${caching.questions.length + python.length} questions`);

  await components.cachingBank.uncheck();
  await expect(components.allBanks).toBeChecked({ indeterminate: true });
  await expect(components.pythonBank).toBeChecked();
  await expect(components.summary).toContainText(`${python.length} questions`);
  await components.pythonBank.uncheck();
  await expect(components.checkedBanks).toHaveCount(0);
  await expect(components.start).toBeDisabled();

  await components.pythonBank.focus();
  await page.keyboard.press('Space');
  await expect(components.start).toBeEnabled();
  await components.cachingBank.check();
  await expect(components.allBanks).toBeChecked();
  await components.allBanks.press('Space');
  await expect(components.cachingBank).not.toBeChecked();
  await expect(components.pythonBank).not.toBeChecked();
  await expect(components.checkedBanks).toHaveCount(0);
  await expect(components.start).toBeDisabled();
});

test('mixed banks contain only chosen questions and can resume and repeat after reload', async ({ page }) => {
  const components = defineComponents(page);
  const questions = [...caching.questions, ...python];

  await page.clock.install();
  await page.goto('/');
  await components.cachingBank.check();
  await components.pythonBank.check();
  await components.allQuestions.selectOption('all');
  await components.timeTrigger.click();
  await components.wholeQuiz.check();
  await components.minutes.fill('1');
  await components.applyTime.click();
  await components.start.click();

  await expect(components.questionButtons).toHaveCount(Math.min(9, questions.length));
  const seen = new Set();
  for (let index = 0; index < questions.length; index++) {
    const question = await currentQuestion(page, questions);
    seen.add(question.question);
    if (index < questions.length - 1) await components.next.click();
  }
  expect(seen.size).toBe(questions.length);

  await page.reload();
  await components.resume.click();
  await expect(components.questionButtons).toHaveCount(Math.min(9, questions.length));
  await page.clock.fastForward(61_000);
  await expect(components.results).toBeVisible();

  await page.reload();
  await components.history.click();
  await components.viewResults.click();
  await expect(components.repeat).toBeEnabled();
  await components.repeat.click();
  await expect(components.questionButtons).toHaveCount(Math.min(9, questions.length));
});
