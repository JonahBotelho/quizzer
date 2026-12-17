/** Immediate feedback persists with selections without advancing the quiz. */
import { currentQuestion } from './questionHelpers';
import { test, expect } from '@playwright/test';
import python from '../src/data/quizzes/sample-python.json' with { type: 'json' };

import type { Page } from '@playwright/test';

// Locators are lazy; bind them to each test's page without sharing browser state.
function defineComponents(page: Page) {
  const allBanksOption = page.getByRole('checkbox', { name: 'Select all', exact: true });
  const pythonBankOption = page.getByRole('checkbox', { name: /Python/ });
  const startButton = page.getByRole('button', { name: 'Start practice', exact: true });
  const heading = page.locator('#question-heading');
  const feedback = page.locator('#answer-feedback');
  const questionNavigation = page.getByRole('navigation', { name: 'Nearby questions' });
  const map = page.getByRole('dialog', { name: 'Your questions' });
  const mappedFirst = map.getByRole('button', { name: /^Question 1:/ });
  const questionButtons = questionNavigation.getByRole('button');
  const firstNumber = questionButtons.first();
  const correctAnswerCards = page.locator('.answer-option.correct');
  const answerOptions = page.getByRole('radio');
  const answerOptionAt = (position: number) => answerOptions.nth(position);
  const answerCards = page.locator('.answer-option');
  const answerCardAt = (position: number) => answerCards.nth(position);
  const questionPosition = page.getByText('Question 1 of 10', { exact: true });
  const themeToggle = page.getByRole('button', { name: /^Switch to (light|dark) mode$/ });
  const body = page.locator('body');
  const incorrectAnswerCards = page.locator('.answer-option.incorrect');
  const nextButton = page.getByRole('button', { name: 'Next question', exact: true });
  const previousButton = page.getByRole('button', { name: 'Previous', exact: true });
  const quizActions = page.locator('.quiz-actions');
  const finishButton = quizActions.getByRole('button', { name: 'Finish quiz' });
  const scoreSummary = page.getByText('9 out of 10 correct', { exact: true });
  const resumeButton = page.getByRole('button', { name: 'Resume quiz', exact: true });
  const backToPractice = page.getByRole('button', { name: 'Back to practice', exact: true });
  const openQuestionList = page.getByRole('button', { name: 'Open question list', exact: true });
  const closeQuestionList = page.getByRole('button', { name: 'Close question list', exact: true });

  return {
    allBanksOption,
    pythonBankOption,
    startButton,
    heading,
    feedback,
    questionNavigation,
    mappedFirst,
    questionButtons,
    firstNumber,
    correctAnswerCards,
    answerOptions,
    answerOptionAt,
    answerCards,
    answerCardAt,
    questionPosition,
    themeToggle,
    body,
    incorrectAnswerCards,
    nextButton,
    previousButton,
    quizActions,
    finishButton,
    scoreSummary,
    resumeButton,
    backToPractice,
    openQuestionList,
    closeQuestionList,
  };
}

test('keeps a wrong answer final through refresh and navigation and scores it as incorrect', async ({
  page,
}, testInfo) => {
  const components = defineComponents(page);

  await page.goto('/');
  await components.themeToggle.click();
  await components.allBanksOption.check();
  await components.allBanksOption.uncheck();
  await components.pythonBankOption.check();
  await components.startButton.click();

  const firstText = await components.heading.innerText();
  const first = await currentQuestion(page, python);

  await expect(components.feedback).toBeEmpty();
  await expect(components.correctAnswerCards).toHaveCount(0);

  const wrongIndex = first.answer % first.options.length;

  const wrongAnswerOption = components.answerOptionAt(wrongIndex);
  const firstCorrectAnswerOption = components.answerOptionAt(first.answer - 1);
  await wrongAnswerOption.check();
  await expect(components.feedback).toContainText('Incorrect');
  await expect(wrongAnswerOption).toBeDisabled();
  await expect(firstCorrectAnswerOption).toBeDisabled();
  await expect(firstCorrectAnswerOption).not.toBeChecked();
  await expect(components.firstNumber).toHaveAccessibleName(
    'Question 1: current, answered incorrectly',
  );
  await expect(components.firstNumber).toHaveCSS(
    'color',
    await components.feedback.evaluate((element) => getComputedStyle(element).color),
  );
  await expect(components.feedback).toContainText(
    `The correct answer is: ${first.options[first.answer - 1]}`,
  );

  const wrongAnswerCard = components.answerCardAt(wrongIndex);
  await expect(wrongAnswerCard).toHaveClass(/incorrect/);

  const correctAnswerCard = components.answerCardAt(first.answer - 1);
  await expect(correctAnswerCard).toHaveClass(/correct/);
  await expect(components.heading).toHaveText(firstText);
  await expect(components.questionPosition).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('feedback-desktop-light.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('feedback-mobile-light.png'), fullPage: true });
  await components.backToPractice.click();
  await components.themeToggle.click();
  await components.resumeButton.click();
  await page.screenshot({ path: testInfo.outputPath('feedback-mobile-dark.png'), fullPage: true });

  await expect
    .poll(() => components.body.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBe(0);
  await page.reload();
  await components.resumeButton.click();
  await expect(components.heading).toHaveText(firstText);
  await expect(components.feedback).toContainText('Incorrect');
  await components.openQuestionList.click();
  await expect(components.mappedFirst).toHaveAccessibleName(
    'Question 1: current, answered incorrectly',
  );
  await expect(components.mappedFirst).toHaveCSS(
    'color',
    await components.feedback.evaluate((element) => getComputedStyle(element).color),
  );
  await expect(components.mappedFirst).toHaveAttribute('aria-current', 'step');
  await components.closeQuestionList.click();
  await expect(wrongAnswerOption).toBeChecked();

  await expect(wrongAnswerOption).toBeDisabled();
  await expect(firstCorrectAnswerOption).toBeDisabled();
  await expect(firstCorrectAnswerOption).not.toBeChecked();
  await expect(components.incorrectAnswerCards).toHaveCount(1);
  await expect(components.heading).toHaveText(firstText);
  await page.screenshot({
    path: testInfo.outputPath('feedback-final-mobile-dark.png'),
    fullPage: true,
  });
  await components.nextButton.click();
  await expect(components.feedback).toBeEmpty();

  await components.previousButton.click();
  await expect(components.feedback).toContainText('Incorrect');
  await expect(wrongAnswerOption).toBeChecked();
  await expect(firstCorrectAnswerOption).toBeDisabled();
  await components.nextButton.click();

  for (let i = 1; i < 10; i++) {
    const question = await currentQuestion(page, python);
    const correctAnswerOption = components.answerOptionAt(question.answer - 1);
    await correctAnswerOption.check();
    await expect(components.feedback).toContainText('Correct!');
    await expect(correctAnswerOption).toBeDisabled();
    if (i < 9) await components.nextButton.click();
  }

  await components.finishButton.click();

  await expect(components.scoreSummary).toBeVisible();
});
