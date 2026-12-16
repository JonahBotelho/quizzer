/** Verify that the timer dialog and library fit a short desktop screen. */
import { expect, test, type Page } from '@playwright/test';

function defineComponents(page: Page) {
  const documentRoot = page.locator('html');
  const library = page.locator('.setup-library-pane');
  const quizImport = page.locator('#quiz-import');
  const bankOption = (name: string) => library.getByRole('checkbox', { name: new RegExp(`^${name} `) });
  const session = page.getByRole('region', { name: 'Your session' });
  const settings = page.getByRole('dialog', { name: 'Time limit' });
  const timeTrigger = page.locator('.time-trigger');
  const applyTime = settings.getByRole('button', { name: 'Apply time limit' });
  const perQuestion = session.getByRole('radio', { name: 'Per question', exact: true });
  const preset = session.getByRole('button', { name: '60s', exact: true });
  const start = session.getByRole('button', { name: 'Start practice', exact: true });

  return { documentRoot, library, quizImport, bankOption, session, settings, timeTrigger, applyTime, perQuestion, preset, start };
}

test('start stays docked while the library scrolls on a short desktop screen', async ({ page }) => {
  const { documentRoot, library, quizImport, bankOption, session, settings, timeTrigger, applyTime, perQuestion, preset, start } =
    defineComponents(page);
  const questions = [{ id: 1, question: 'Choose one', options: ['One', 'Two'], answer: 1 }];

  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/');

  for (const number of [1, 2, 3, 4, 5]) {
    const name = `Layout Bank ${number}`;
    const importedBank = bankOption(name);

    await quizImport.setInputFiles({
      name: `${name}.json`,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(questions)),
    });
    await expect(importedBank).toBeChecked();
  }

  await expect(start).toBeEnabled();
  await expect(start).toBeInViewport({ ratio: 1 });
  const startBounds = await start.boundingBox();

  await documentRoot.evaluate(element => element.scrollTop = element.scrollHeight);
  await expect.poll(() => documentRoot.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  const scrolledBounds = await start.boundingBox();
  expect(scrolledBounds!.x).toBeCloseTo(startBounds!.x, 0);
  expect(scrolledBounds!.y).toBeCloseTo(startBounds!.y, 0);

  await timeTrigger.click();
  await perQuestion.check();
  await preset.click();
  await applyTime.scrollIntoViewIfNeeded();
  await expect(applyTime).toBeInViewport({ ratio: 1 });
  await applyTime.click();
  await expect(timeTrigger).toContainText('60 s each');
  await expect(settings).toBeHidden();
  expect(await session.evaluate(element => element.getBoundingClientRect().bottom)).toBeCloseTo(480, 0);
});
