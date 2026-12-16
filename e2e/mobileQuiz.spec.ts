/** The mobile quiz keeps answers and navigation within the visible viewport. */
import { expect, test, type Page } from '@playwright/test';

function defineComponents(page: Page) {
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const map = page.getByRole('dialog', { name: 'Your questions' });
  const answers = page.locator('.question-scroll');

  return {
    menu: page.getByRole('button', { name: 'Menu' }),
    navigation,
    importButton: page.getByRole('button', { name: 'Import JSON', exact: true }),
    importInput: page.locator('#quiz-import'),
    importedBank: page.getByRole('checkbox', { name: /^Mobile Layout 2 questions/ }),
    start: page.getByRole('button', { name: 'Start practice', exact: true }),
    heading: page.locator('#question-heading'),
    answers,
    options: answers.locator('.answer-option'),
    next: page.getByRole('button', { name: 'Next question', exact: true }),
    previous: page.getByRole('button', { name: 'Previous', exact: true }),
    back: page.getByRole('button', { name: 'Back to practice', exact: true }),
    openMap: page.getByRole('button', { name: 'Open question list', exact: true }),
    closeMap: map.getByRole('button', { name: 'Close question list', exact: true }),
    map,
    questionTwo: map.getByRole('button', { name: /^Question 2:/ }),
    finish: map.getByRole('button', { name: 'Finish quiz', exact: true }),
    answerField: page.getByRole('textbox', { name: 'Your short answer', exact: true }),
    results: page.getByRole('heading', { name: /^Your score / }),
    root: page.locator('html'),
  };
}

test.use({ hasTouch: true, isMobile: true });

async function startFixture(page: Page, type: 'multiple-choice' | 'short-answer', question: string) {
  const components = defineComponents(page);
  const choice = { type: 'multiple-choice', options: ['First', 'Second', 'Third', 'Fourth'], answer: 1 };
  const short = { type: 'short-answer', expectedAnswer: 'A test response.', rubric: ['Explains the result.'] };
  const questions = [
    { id: 1, question, ...(type === 'multiple-choice' ? choice : short) },
    { id: 2, question: 'Second question', ...choice },
  ];

  await page.addInitScript(() => { Math.random = () => 0.999999; });
  await page.goto('/');
  await expect(components.importButton).toBeEnabled();
  await components.importInput.setInputFiles({
    name: 'mobile-layout.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ type: 'mixed', questions })),
  });
  await expect(components.importedBank).toBeChecked();
  await components.start.click();
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 412, height: 915 },
  { width: 844, height: 390 },
]) {
  test(`fits a question, four answers and navigation at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    const { navigation, heading, root, options, next } = defineComponents(page);
    const lastOption = options.last();

    await page.setViewportSize(viewport);
    await startFixture(page, 'multiple-choice', 'Which option correctly describes the example?');

    await expect(navigation).toBeHidden();
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(lastOption).toBeInViewport({ ratio: 1 });
    await expect(next).toBeInViewport({ ratio: 1 });
    await expect(next).toHaveCSS('height', '44px');
    await expect.poll(() => root.evaluate(element => element.scrollHeight - element.clientHeight)).toBe(0);
  });
}

test('long questions scroll inside the quiz and the question list can finish the attempt', async ({ page }) => {
  const components = defineComponents(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await startFixture(page, 'multiple-choice', 'Read the details before choosing. '.repeat(55));

  await expect(components.next).toBeInViewport({ ratio: 1 });
  await components.answers.evaluate(element => { element.scrollTop = element.scrollHeight; });
  const firstOption = components.options.first();
  await expect(firstOption).toBeInViewport({ ratio: 1 });
  await firstOption.click();

  await components.openMap.click();
  await expect(components.map).toBeVisible();
  await expect(components.finish).toBeInViewport({ ratio: 1 });
  await expect(components.closeMap).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(components.map).toBeHidden();
  await expect(components.openMap).toBeFocused();

  await components.openMap.click();
  await components.questionTwo.click();
  await expect(components.heading).toHaveText('Second question');
  await expect.poll(() => components.answers.evaluate(element => element.scrollTop)).toBe(0);

  await components.openMap.click();
  await components.finish.click();
  await expect(components.results).toBeVisible();
  await expect(components.menu).toBeInViewport({ ratio: 1 });
});

test('a written answer expands to fit and can advance in a shorter viewport', async ({ page }) => {
  const components = defineComponents(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await startFixture(page, 'short-answer', 'Why does this result occur?');
  const originalHeight = (await components.answerField.boundingBox())!.height;

  await components.answerField.fill('A test response.');
  await page.setViewportSize({ width: 390, height: 430 });
  await expect(components.answerField).toBeInViewport({ ratio: 1 });
  await expect.poll(async () => (await components.answerField.boundingBox())!.height).toBeLessThan(originalHeight);
  await expect(components.next).toBeInViewport({ ratio: 1 });
  await components.next.click();

  await components.previous.click();
  await expect(components.answerField).toHaveValue('A test response.');
  await expect(components.answerField).not.toBeEditable();
});
