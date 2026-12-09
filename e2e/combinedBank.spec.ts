/** Full-library selection, imported additions, and the saved combined quiz lifecycle. */
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// Locators are lazy; bind them to each test's page without sharing browser state.
function defineComponents(page: Page) {
  const banks = page.getByRole('group', { name: 'Choose your question banks' });
  const combinedBankOption = banks.getByRole('checkbox', {
    name: `All ${bundledCount} questions`,
    exact: true,
  });
  const allQuestionsOption = page.getByRole('radio', { name: 'All questions', exact: true });
  const wholeQuizOption = page.getByRole('radio', { name: 'Whole quiz', exact: true });
  const durationInput = page.getByRole('spinbutton', { name: 'Minutes for the whole quiz' });
  const startButton = page.getByRole('button', { name: 'Start practicing', exact: true });
  const combinedQuizHeading = page.getByRole('heading', { name: 'All', exact: true });
  const questionPosition = page.getByText(`Question 1 of ${bundledCount}`, { exact: true });
  const questionNavigation = page.getByRole('navigation', { name: 'Your questions' });
  const questionButtons = questionNavigation.getByRole('button');
  const firstQuestionButton = questionButtons.first();
  const questionHeading = page.locator('#question-heading');
  const answerOptions = page.getByRole('radio');
  const firstAnswerOption = answerOptions.first();
  const resultsHeading = page.getByRole('heading', { name: 'Practice makes progress.' });
  const practiceAgainButton = page.getByRole('button', { name: 'Practice again', exact: true });
  const importButton = page.getByRole('button', { name: 'Import quiz JSON', exact: true });
  const quizImportInput = page.locator('#quiz-import');
  const combinedBankWithImportOption = banks.getByRole('checkbox', {
    name: `All ${bundledCount + 1} questions`,
    exact: true,
  });
  const twentyFiveQuestionsOption = page.getByRole('radio', { name: '25 questions', exact: true });
  const fixedLengthQuestionPosition = page.getByText('Question 1 of 25', { exact: true });
  const feedback = page.locator('.answer-feedback');
  const resumeButton = page.getByRole('button', { name: 'Resume quiz', exact: true });

  return {
    banks,
    combinedBankOption,
    allQuestionsOption,
    wholeQuizOption,
    durationInput,
    startButton,
    combinedQuizHeading,
    questionPosition,
    questionNavigation,
    questionButtons,
    firstQuestionButton,
    questionHeading,
    answerOptions,
    firstAnswerOption,
    resultsHeading,
    practiceAgainButton,
    importButton,
    quizImportInput,
    combinedBankWithImportOption,
    twentyFiveQuestionsOption,
    fixedLengthQuestionPosition,
    feedback,
    resumeButton,
  };
}

const quizDirectory = new URL('../src/data/quizzes/', import.meta.url);
const bundledCount = readdirSync(quizDirectory)
  .filter((file) => file.endsWith('.json'))
  .reduce((total, file) => {
    const bank = JSON.parse(readFileSync(new URL(file, quizDirectory), 'utf8'));

    return total + (Array.isArray(bank) ? bank : bank.questions).length;
  }, 0);

test('all banks and all questions survive refresh, timed completion, and repeat', async ({
  page,
}) => {
  const components = defineComponents(page);

  // Keep the first bundled multiple-choice question at the front of the mixed pool.
  await page.addInitScript(() => { Math.random = () => 0.999999; });
  await page.clock.install();
  await page.goto('/');
  await components.combinedBankOption.check();
  await components.allQuestionsOption.check();
  await components.wholeQuizOption.check();
  await components.durationInput.fill('1');
  await components.startButton.click();

  await expect(components.combinedQuizHeading).toBeVisible();
  await expect(components.questionPosition).toBeVisible();
  await expect(components.questionButtons).toHaveCount(bundledCount);

  const firstQuestion = await components.questionHeading.innerText();

  await components.firstAnswerOption.check();
  await expect(components.feedback).not.toBeEmpty();
  await expect(components.firstQuestionButton).toBeEnabled();
  await page.reload();
  await expect(components.banks).toBeVisible();
  await components.resumeButton.click();
  await expect(components.questionHeading).toHaveText(firstQuestion);
  await expect(components.firstAnswerOption).toBeChecked();
  await page.clock.fastForward(61_000);

  await expect(components.resultsHeading).toBeVisible();

  await components.practiceAgainButton.click();
  await expect(components.questionPosition).toBeVisible();
});

test('all banks includes new imports and respects a fixed question count', async ({ page }) => {
  const components = defineComponents(page);

  await page.goto('/');

  await expect(components.importButton).toBeEnabled();

  await components.quizImportInput.setInputFiles({
    name: 'extra.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify([{ id: 1, question: 'Extra question?', options: ['One', 'Two'], answer: 2 }]),
    ),
  });
  await components.combinedBankWithImportOption.check();
  await components.twentyFiveQuestionsOption.check();
  await components.startButton.click();

  await expect(components.combinedQuizHeading).toBeVisible();
  await expect(components.fixedLengthQuestionPosition).toBeVisible();
});
