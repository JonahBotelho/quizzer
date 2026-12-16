/** A large imported attempt stays navigable without rendering every numbered button. */
import { expect, test, type Page } from '@playwright/test';

function defineComponents(page: Page) {
  const map = page.getByRole('dialog', { name: 'Your questions' });
  const grid = map.getByRole('navigation');
  const nearby = page.getByRole('navigation', { name: 'Nearby questions' });

  return {
    importFile: page.locator('#quiz-import'),
    bank: page.getByRole('checkbox', { name: /^Large 100 questions/ }),
    length: page.getByRole('combobox', { name: 'Choose the quiz length' }),
    start: page.getByRole('button', { name: 'Start practice' }),
    showList: page.getByRole('button', { name: 'Open question list' }),
    nextRange: page.getByRole('button', { name: 'Next questions' }),
    nearbyNumbers: nearby.getByRole('button'),
    current: nearby.locator('[aria-current="step"]'),
    firstInWindow: nearby.getByRole('button').first(),
    question: page.locator('.position-pill'),
    numbers: grid.getByRole('button'),
    nextPage: map.getByRole('button', { name: 'Next questions' }),
    range: map.getByText('21–40 of 100'),
    jump: map.getByRole('spinbutton', { name: 'Go to question' }),
    go: map.getByRole('button', { name: 'Go', exact: true }),
    missed: map.getByRole('button', { name: 'Missed 2' }),
    remaining: map.getByRole('button', { name: 'Remaining 98' }),
    wrong: page.getByRole('radio', { name: 'Incorrect', exact: true }),
    next: page.getByRole('button', { name: 'Next question', exact: true }),
    finish: page.getByRole('button', { name: 'Finish quiz', exact: true }),
    review: page.locator('.review-card'),
    nextMistake: page.getByRole('button', { name: 'Next mistake' }),
    root: page.locator('html'),
  };
}

for (const width of [390, 1440]) {
  test(`navigate, filter and review 100 questions at ${width}px`, async ({ page }) => {
    const ui = defineComponents(page);
    const questions = Array.from({ length: 100 }, (_, index) => ({
      id: index + 1,
      question: `Choose the correct answer for item ${index + 1}`,
      options: ['Correct', 'Incorrect'],
      answer: 1,
    }));

    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await ui.importFile.setInputFiles({
      name: 'large.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(questions)),
    });
    await expect(ui.bank).toBeChecked();
    await ui.length.selectOption('all');
    await ui.start.click();

    await expect(ui.nearbyNumbers).toHaveCount(width === 390 ? 5 : 9);
    await ui.nextRange.click();
    await expect(ui.firstInWindow).toHaveText(width === 390 ? '6' : '10');
    await expect(ui.question).toHaveText('Question 1 of 100');

    await ui.showList.click();
    await expect(ui.numbers).toHaveCount(20);
    await ui.nextPage.click();
    await expect(ui.range).toBeVisible();
    await ui.jump.fill('47');
    await ui.go.click();
    await expect(ui.current).toHaveText('47');
    await expect(ui.firstInWindow).toHaveText(width === 390 ? '45' : '43');
    await expect.poll(() => ui.root.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await ui.wrong.check();
    await ui.next.click();
    await ui.wrong.check();

    await ui.showList.click();
    await ui.remaining.click();
    await expect(ui.numbers).toHaveCount(20);
    await ui.missed.click();
    await expect(ui.numbers).toHaveText(['47', '48']);
    await page.keyboard.press('Escape');
    await expect(ui.showList).toBeFocused();
    await ui.finish.click();
    await expect(ui.review).toContainText('Question 47');
    await ui.nextMistake.click();
    await expect(ui.review).toContainText('Question 48');
    await expect.poll(() => ui.root.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  });
}
