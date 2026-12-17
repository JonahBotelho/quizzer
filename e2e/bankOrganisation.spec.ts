/** Bundled samples can be selected and practiced in full. */
import { expect, test, type Page } from '@playwright/test';
import python from '../src/data/quizzes/sample-python.json' with { type: 'json' };
import caching from '../src/data/quizzes/sample-short-answer-caching.json' with { type: 'json' };
import { currentQuestion } from './questionHelpers';

// Locators are lazy; bind them to each test's page without sharing browser state.
function defineComponents(page: Page) {
  const allBanksOption = page.getByRole('checkbox', { name: 'Select all', exact: true });
  const bankOption = (name: string | RegExp) =>
    page.getByRole('checkbox', {
      name,
      exact: true,
    });
  const allQuestionsOption = page.getByRole('combobox', { name: 'Choose the quiz length' });
  const startButton = page.getByRole('button', { name: 'Start practice', exact: true });
  const bankHeading = (name: string | RegExp) => page.getByRole('heading', { name, exact: true });
  const questionPosition = (text: string | RegExp) =>
    page.getByText(text, {
      exact: true,
    });
  const questionNavigation = page.getByRole('navigation', { name: 'Nearby questions' });
  const questionButtons = questionNavigation.getByRole('button');

  return {
    allBanksOption,
    bankOption,
    allQuestionsOption,
    startButton,
    bankHeading,
    questionPosition,
    questionNavigation,
    questionButtons,
  };
}

for (const bank of [
  { name: 'Python', questions: python, badge: 'Multiple choice Sample bank' },
  { name: 'Caching', questions: caching.questions, badge: 'Short answer Sample bank' },
]) {
  test(`${bank.name} starts with its complete question bank`, async ({ page }) => {
    const components = defineComponents(page);

    await page.goto('/');

    const bankOption = components.bankOption(`${bank.name} ${bank.questions.length} questions ${bank.badge}`);
    await components.allBanksOption.check();
    await components.allBanksOption.uncheck();
    await bankOption.check();

    await components.allQuestionsOption.selectOption('all');
    await components.startButton.click();

    const bankHeading = components.bankHeading(bank.name);
    await expect(bankHeading).toBeVisible();

    const questionPosition = components.questionPosition(`Question 1 of ${bank.questions.length}`);
    await expect(questionPosition).toBeVisible();
    await currentQuestion(page, [...bank.questions]);

    await expect(components.questionButtons).toHaveCount(Math.min(9, bank.questions.length));
  });
}
