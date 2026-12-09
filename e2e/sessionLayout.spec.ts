/** Verify that the desktop setup panes scroll independently of the start button. */
import { expect, test, type Page } from '@playwright/test';

function defineComponents(page: Page) {
  const documentRoot = page.locator('html');
  const library = page.locator('.setup-library-pane');
  const quizImport = page.locator('#quiz-import');
  const bankOption = (name: string) => library.getByRole('checkbox', { name: new RegExp(`^${name} `) });
  const session = page.getByRole('region', { name: 'Your session' });
  const settings = session.locator('.inspector-content');
  const perQuestion = session.getByRole('radio', { name: 'Per question', exact: true });
  const preset = session.getByRole('button', { name: '60s', exact: true });
  const start = session.getByRole('button', { name: 'Start practicing', exact: true });

  return { documentRoot, library, quizImport, bankOption, session, settings, perQuestion, preset, start };
}

test('start stays docked while each pane scrolls on a short desktop screen', async ({ page }) => {
  const { documentRoot, library, quizImport, bankOption, session, settings, perQuestion, preset, start } =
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
  await perQuestion.check();

  await expect(start).toBeInViewport({ ratio: 1 });
  const startBounds = await start.boundingBox();
  const settingsScrollTop = await settings.evaluate(element => element.scrollTop);

  await library.hover();
  await page.mouse.wheel(0, 600);
  await expect.poll(() => library.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect(await settings.evaluate(element => element.scrollTop)).toBe(settingsScrollTop);

  await settings.hover();
  await page.mouse.wheel(0, 600);
  await expect.poll(() => settings.evaluate(element => element.scrollTop)).toBeGreaterThan(settingsScrollTop);
  await expect(preset).toBeInViewport({ ratio: 1 });
  expect(await start.boundingBox()).toEqual(startBounds);
  expect(await session.evaluate(element => element.getBoundingClientRect().bottom)).toBe(480);
  expect(await documentRoot.evaluate(element => element.scrollHeight)).toBe(480);
});
