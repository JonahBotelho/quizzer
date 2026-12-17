/** Full-browser coverage of the main journey, recovery, and responsive themes. */
import { currentQuestion } from './questionHelpers';
import { test, expect, type Page } from '@playwright/test';
import python from '../src/data/quizzes/sample-python.json' with { type: 'json' };

// Locators are lazy; bind them to each test's page without sharing browser state.
function defineComponents(page: Page) {
  const allBanksOption = page.getByRole('checkbox', { name: 'Select all', exact: true });
  const pythonBankOption = page.getByRole('checkbox', { name: /Python/ });
  const startButton = page.getByRole('button', { name: 'Start practice', exact: true });
  const nearbyQuestions = page.getByRole('navigation', { name: 'Nearby questions' });
  const answerOptions = page.getByRole('radio');
  const nextButton = page.getByRole('button', { name: 'Next question', exact: true });
  const answerOptionAt = (position: number) => answerOptions.nth(position);
  const quizActions = page.locator('.quiz-actions');
  const finishButton = quizActions.getByRole('button', { name: 'Finish quiz' });
  const resultsHeading = page.getByRole('heading', { name: /^Your score / });
  const scorePercentage = page.getByText('90.0%', { exact: true });
  const scoreSummary = page.getByText('9 out of 10 correct', { exact: true });
  const selectedAnswerLabel = page.getByText('Your answer', { exact: true });
  const correctAnswerLabel = page.getByText('Correct answer', { exact: true });
  const historyNavigationButton = page.getByRole('button', { name: /^History/ });
  const viewResultsButton = page.getByRole('button', { name: 'View results' });
  const deleteAttemptButton = page.getByRole('button', { name: 'Delete attempt' });
  const emptyHistoryHeading = page.getByRole('heading', { name: 'No completed quizzes' });
  const questionHeading = page.locator('#question-heading');
  const firstAnswerOption = answerOptions.nth(0);
  const secondAnswerOption = answerOptions.nth(1);
  const questionPosition = page.getByText('Question 2 of 10', { exact: true });
  const previousButton = page.getByRole('button', { name: 'Previous', exact: true });
  const backToPracticeButton = page.getByRole('button', { name: 'Back to practice' });
  const practiceNavigationButton = page.getByRole('button', { name: 'Practice', exact: true });
  const resumeButton = page.getByRole('button', { name: 'Resume quiz' });
  const perfectScoreHeading = page.getByRole('heading', { name: 'A clean sweep.' });
  const practiceAgainButton = page.getByRole('button', { name: 'Practice again' });
  const clearHistoryButton = page.getByRole('button', { name: 'Clear history' });
  const storageNotice = page.getByText(/Browser storage is unavailable/);
  const perfectScorePercentage = page.getByText('100.0%', { exact: true });
  const discardButton = page.getByRole('button', { name: 'Discard', exact: true });
  const discardDialog = page.getByRole('dialog', { name: 'Discard unfinished quiz' });
  const cancelDiscardButton = discardDialog.getByRole('button', { name: 'Cancel', exact: true });
  const confirmDiscardButton = discardDialog.getByRole('button', {
    name: 'Discard quiz',
    exact: true,
  });
  const replaceDialog = page.getByRole('dialog', { name: 'Replace unfinished quiz' });
  const cancelReplaceButton = replaceDialog.getByRole('button', { name: 'Cancel', exact: true });
  const bankSelectionHeading = page.getByRole('heading', { name: 'Choose your question banks' });
  const brandButton = page.getByRole('button', { name: 'quizzer', exact: true });
  const body = page.locator('body');
  const themeToggle = page.getByRole('button', { name: /^Switch to (light|dark) mode$/ });

  const menu = page.getByRole('button', { name: 'Menu' });

  return {
    menu,
    allBanksOption,
    pythonBankOption,
    startButton,
    nearbyQuestions,
    nextButton,
    answerOptionAt,
    finishButton,
    resultsHeading,
    scorePercentage,
    scoreSummary,
    selectedAnswerLabel,
    correctAnswerLabel,
    historyNavigationButton,
    viewResultsButton,
    deleteAttemptButton,
    emptyHistoryHeading,
    questionHeading,
    firstAnswerOption,
    secondAnswerOption,
    questionPosition,
    previousButton,
    backToPracticeButton,
    practiceNavigationButton,
    resumeButton,
    perfectScoreHeading,
    practiceAgainButton,
    clearHistoryButton,
    storageNotice,
    perfectScorePercentage,
    discardButton,
    discardDialog,
    cancelDiscardButton,
    confirmDiscardButton,
    replaceDialog,
    cancelReplaceButton,
    bankSelectionHeading,
    brandButton,
    body,
    themeToggle,
  };
}

async function start(page: Page) {
  const components = defineComponents(page);

  await page.goto('/');
  await components.allBanksOption.check();
  await components.allBanksOption.uncheck();
  await components.pythonBankOption.check();
  await components.startButton.click();

  await expect(components.nearbyQuestions).toBeVisible();
}

async function complete(page: Page, wrongFirst = false, startPosition = 0) {
  const components = defineComponents(page);

  for (let i = startPosition; i < 10; i++) {
    const question = await currentQuestion(page, python);
    const answer =
      wrongFirst && i === 0 ? question.answer % question.options.length : question.answer - 1;
    const selectedAnswerOption = components.answerOptionAt(answer);
    await selectedAnswerOption.check();
    await expect(selectedAnswerOption).toBeChecked();
    if (i < 9) await components.nextButton.click();
  }

  await components.finishButton.click();

  await expect(components.resultsHeading).toBeVisible();
}

test('completes, scores, reviews mistakes, and reopens history', async ({ page }) => {
  const components = defineComponents(page);

  await start(page);
  await complete(page, true);

  await expect(components.scorePercentage).toBeVisible();
  await expect(components.scoreSummary).toBeVisible();
  await expect(components.selectedAnswerLabel).toBeVisible();
  await expect(components.correctAnswerLabel).toBeVisible();

  await components.historyNavigationButton.click();
  await components.viewResultsButton.click();
  await expect(components.scorePercentage).toBeVisible();
  await page.reload();
  await components.historyNavigationButton.click();
  await expect(components.viewResultsButton).toHaveCount(1);
  page.on('dialog', (dialog) => dialog.accept());
  await components.deleteAttemptButton.click();

  await expect(components.emptyHistoryHeading).toBeVisible();
});
test('keeps the first answer final and resumes on refresh', async ({ page }) => {
  const components = defineComponents(page);

  await start(page);

  const question = await components.questionHeading.innerText();

  await components.firstAnswerOption.check();
  await expect(components.secondAnswerOption).toBeDisabled();
  await components.nextButton.click();
  await expect(components.questionPosition).toBeVisible();
  await expect(components.previousButton).toBeEnabled();
  await page.reload();

  await expect(components.bankSelectionHeading).toBeVisible();
  await expect(components.questionHeading).toHaveCount(0);
  await components.resumeButton.click();
  await expect(components.questionPosition).toBeVisible();

  await components.previousButton.click();
  await expect(components.questionHeading).toHaveText(question);
  await expect(components.firstAnswerOption).toBeChecked();
  await expect(components.secondAnswerOption).toBeDisabled();

  await components.backToPracticeButton.click();
  await components.historyNavigationButton.click();
  await components.practiceNavigationButton.click();

  await expect(components.resumeButton).toBeVisible();
});
test('perfect score and clearing history preserves an active quiz', async ({ page }) => {
  const components = defineComponents(page);

  await start(page);
  await complete(page);

  await expect(components.perfectScoreHeading).toBeVisible();

  await components.practiceAgainButton.click();
  await components.firstAnswerOption.check();
  await components.backToPracticeButton.click();
  await components.historyNavigationButton.click();
  page.on('dialog', (dialog) => dialog.accept());
  await components.clearHistoryButton.click();
  await components.practiceNavigationButton.click();
  await components.resumeButton.click();
  await expect(components.firstAnswerOption).toBeChecked();
});

test('storage unavailable still permits completion in memory', async ({ page }) => {
  const components = defineComponents(page);

  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('Unavailable');
      },
    });
  });
  await start(page);

  await expect(components.storageNotice).toBeVisible();
  await complete(page);

  await expect(components.perfectScorePercentage).toBeVisible();
  await expect(components.storageNotice).toBeVisible();
});
test('tabs share active progress and cannot resurrect a discarded attempt', async ({
  page,
  context,
}) => {
  const components = defineComponents(page);

  await start(page);

  const other = await context.newPage();
  const otherComponents = defineComponents(other);
  await other.goto('/');

  await expect(otherComponents.bankSelectionHeading).toBeVisible();
  await expect(otherComponents.questionHeading).toHaveCount(0);
  await otherComponents.resumeButton.click();
  await expect(otherComponents.questionHeading).toBeVisible();

  await components.secondAnswerOption.check();

  await expect(otherComponents.secondAnswerOption).toBeChecked();

  await components.backToPracticeButton.click();
  await components.discardButton.click();
  await expect(components.discardDialog).toHaveAccessibleDescription(
    'Discard this unfinished quiz? This cannot be undone.',
  );
  await components.cancelDiscardButton.click();
  await expect(components.discardDialog).toBeHidden();
  await expect(components.discardButton).toBeFocused();

  await components.discardButton.click();
  await components.confirmDiscardButton.click();

  await expect(otherComponents.bankSelectionHeading).toBeVisible();
  await other.reload();

  await expect(otherComponents.resumeButton).toHaveCount(0);
});
test('responsive layouts and keyboard navigation in both themes', async ({ page }, testInfo) => {
  const components = defineComponents(page);

  await page.goto('/');
  await page.keyboard.press('Tab');

  await expect(components.brandButton).toBeFocused();
  await components.themeToggle.click();
  await page.screenshot({ path: testInfo.outputPath('desktop-light.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });

  await expect
    .poll(() => components.body.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBe(0);
  await page.screenshot({ path: testInfo.outputPath('mobile-light.png'), fullPage: true });
  await components.themeToggle.click();
  await page.screenshot({ path: testInfo.outputPath('mobile-dark.png'), fullPage: true });
  await components.allBanksOption.check();
  await components.allBanksOption.uncheck();
  await components.pythonBankOption.check();
  await components.startButton.click();

  await expect(components.questionHeading).toBeFocused();

  const firstQuestion = await currentQuestion(page, python);
  const wrongAnswerOption = components.answerOptionAt(firstQuestion.answer % firstQuestion.options.length);

  await wrongAnswerOption.focus();
  await page.keyboard.press('Space');
  await expect(wrongAnswerOption).toBeChecked();
  await expect(wrongAnswerOption).toBeDisabled();
  await page.keyboard.press('ArrowDown');

  await expect(wrongAnswerOption).toBeChecked();
  await page.screenshot({ path: testInfo.outputPath('mobile-quiz-dark.png'), fullPage: true });
  await expect
    .poll(() => components.body.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBe(0);
  await components.nextButton.click();
  await complete(page, false, 1);
  await page.screenshot({ path: testInfo.outputPath('mobile-results-dark.png'), fullPage: true });
  await components.menu.click();
  await components.historyNavigationButton.click();
  await page.screenshot({ path: testInfo.outputPath('mobile-history-dark.png'), fullPage: true });
  await expect
    .poll(() => components.body.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBe(0);
});

test('replacement confirmation preserves progress when cancelled', async ({ page }) => {
  const components = defineComponents(page);

  await start(page);

  const originalQuestion = await components.questionHeading.innerText();

  await components.firstAnswerOption.check();
  await components.backToPracticeButton.click();
  await components.startButton.click();
  await expect(components.replaceDialog).toHaveAccessibleDescription(
    'Starting a new quiz will discard your unfinished attempt. Continue?',
  );
  await components.cancelReplaceButton.click();
  await expect(components.replaceDialog).toBeHidden();
  await expect(components.startButton).toBeFocused();
  await components.resumeButton.click();
  await expect(components.questionHeading).toHaveText(originalQuestion);
  await expect(components.firstAnswerOption).toBeChecked();
});
