/** Verify that the desktop setup panes scroll independently of the start button. */
import { expect, test, type Page } from '@playwright/test';

function defineComponents(page: Page) {
  const documentRoot = page.locator('html');
  const library = page.locator('.setup-library-pane');
  const session = page.getByRole('region', { name: 'Your session' });
  const settings = session.locator('.inspector-content');
  const perQuestion = session.getByRole('radio', { name: 'Per question', exact: true });
  const preset = session.getByRole('button', { name: '60s', exact: true });
  const start = session.getByRole('button', { name: 'Start practicing', exact: true });

  return { documentRoot, library, session, settings, perQuestion, preset, start };
}

test('start stays docked while each pane scrolls on a short desktop screen', async ({ page }) => {
  const { documentRoot, library, session, settings, perQuestion, preset, start } = defineComponents(page);

  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/');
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
