/** Quiz-length choices and bank selection remain consistent across setup changes. */
import { expect, test, type Page } from '@playwright/test';
import python from '../src/data/quizzes/sample-python.json' with { type: 'json' };
import caching from '../src/data/quizzes/sample-short-answer-caching.json' with { type: 'json' };
import appCopy from '../src/locales/en-CA/app.json' with { type: 'json' };

// Locators are lazy; bind them to each test's page without sharing browser state.
function defineComponents(page: Page) {
  const allBanksOption = page.getByRole('checkbox', { name: /^All [\d,]+ questions$/ });
  const counts = page.getByRole('radiogroup', { name: appCopy.chooseLength });
  const lengthOptions = counts.getByRole('radio');
  const lengthOption = (name: string) => counts.getByRole('radio', { name, exact: true });
  const fiftyQuestionsOption = counts.getByRole('radio', { name: '50 questions', exact: true });
  const cachingBankOption = page.getByRole('checkbox', { name: /^Caching / });
  const cachingSessionSummary = page.getByText(`${caching.questions.length} questions · No time limit`, {
    exact: true,
  });
  const pythonBankOption = page.getByRole('checkbox', { name: /Python/ });
  const pythonSessionSummary = page.getByText(`${python.length} questions · No time limit`, {
    exact: true,
  });
  const allQuestionsOption = counts.getByRole('radio', { name: 'All questions', exact: true });
  const lightModeButton = page.getByRole('button', { name: 'Switch to light mode' });
  const documentRoot = page.locator('html');
  const startButton = page.getByRole('button', { name: 'Start practicing', exact: true });
  const cachingQuestionPosition = page.getByText(`Question 1 of ${caching.questions.length}`, {
    exact: true,
  });
  const quizImport = page.locator('#quiz-import');
  const markupAnswer = (text: string) => page.getByText(text, { exact: true });
  const pythonQuestionPosition = page.getByText(`Question 1 of ${python.length}`, { exact: true });
  const questionNavigation = page.getByRole('navigation', { name: 'Your questions' });
  const questionButtons = questionNavigation.getByRole('button');

  return {
    allBanksOption,
    counts,
    lengthOptions,
    lengthOption,
    fiftyQuestionsOption,
    cachingBankOption,
    cachingSessionSummary,
    pythonBankOption,
    pythonSessionSummary,
    allQuestionsOption,
    lightModeButton,
    documentRoot,
    startButton,
    cachingQuestionPosition,
    quizImport,
    markupAnswer,
    pythonQuestionPosition,
    questionNavigation,
    questionButtons,
  };
}

test('fixed lengths stay enabled and preserve selection across question banks', async ({
  page,
}) => {
  const components = defineComponents(page);

  await page.goto('/');

  await expect(components.lengthOptions).toHaveCount(4);

  for (const name of ['10 questions', '25 questions', '50 questions', 'All questions']) {
    const lengthOption = components.lengthOption(name);
    await expect(lengthOption).toBeEnabled();
  }

  await components.fiftyQuestionsOption.check();
  await components.allBanksOption.check();
  await components.cachingBankOption.check();
  await expect(components.fiftyQuestionsOption).toBeChecked();
  await expect(components.cachingSessionSummary).toBeVisible();

  await components.allBanksOption.check();
  await components.pythonBankOption.check();
  await expect(components.fiftyQuestionsOption).toBeChecked();
  await expect(components.pythonSessionSummary).toBeVisible();

  await components.allQuestionsOption.check();
  await components.allBanksOption.check();
  await components.cachingBankOption.check();
  await expect(components.allQuestionsOption).toBeChecked();
  await expect(components.lengthOptions).toHaveCount(4);

  await components.lightModeButton.click();
  await page.reload();

  await expect(components.documentRoot).toHaveAttribute('data-theme', 'light');
  await components.allBanksOption.check();
  await components.cachingBankOption.check();
  await components.fiftyQuestionsOption.check();
  await components.startButton.click();

  await expect(components.cachingQuestionPosition).toBeVisible();
});

test('answer options display markup literally', async ({ page }) => {
  const components = defineComponents(page);
  const headingMarkup = '<h1>Heading</h1>';
  const markupAnswer = components.markupAnswer(headingMarkup);
  const questions = [{
    id: 1,
    question: 'Which option defines a heading?',
    options: [headingMarkup, '<p>Heading</p>'],
    answer: 1,
  }];

  await page.goto('/');
  await components.quizImport.setInputFiles({
    name: 'markup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(questions)),
  });
  await components.startButton.click();

  await expect(markupAnswer).toBeVisible();
});

test('all questions starts a quiz using the full selected bank', async ({ page }) => {
  const components = defineComponents(page);

  await page.goto('/');
  await components.allBanksOption.check();
  await components.pythonBankOption.check();
  await components.allQuestionsOption.check();
  await components.startButton.click();

  await expect(components.pythonQuestionPosition).toBeVisible();
  await expect(components.questionButtons).toHaveCount(python.length);
});
