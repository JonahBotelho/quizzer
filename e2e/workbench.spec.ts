/** Workbench library filters, view-mode switcher, timer presets, and history detail pane. */
import { expect, test, type Page } from '@playwright/test';

function defineComponents(page: Page) {
  const importButton = page.getByRole('button', { name: 'Import JSON', exact: true });
  const downloadSample = page.getByRole('link', { name: 'Download sample JSON', exact: true });
  const searchBanks = page.getByRole('searchbox', { name: 'Search question banks' });
  const tools = page.getByRole('button', { name: 'Search and filter question banks' });
  const bankToolbar = page.locator('.bank-toolbar');
  const filterGroup = page.getByRole('group', { name: 'Filter question banks' });
  const importedFilter = filterGroup.getByRole('button', { name: 'Imported', exact: true });
  const sampleFilter = filterGroup.getByRole('button', { name: 'Sample', exact: true });
  const allFilter = filterGroup.getByRole('button', { name: 'All', exact: true });
  const viewToggle = page.getByRole('button', { name: /^(Card|List) view$/ });
  const resetBanks = page.getByRole('button', { name: 'Show all banks', exact: true });
  const bankGrid = page.getByRole('group', { name: 'Choose your question banks' });
  const bankCheckboxes = bankGrid.getByRole('checkbox');
  const selectAll = page.getByRole('checkbox', { name: 'Select all', exact: true });
  const selectAllBox = page.locator('.bank-select-all .bank-checkbox');
  const rowBoxes = bankGrid.locator('.bank-checkbox');
  const checkedBanks = bankGrid.getByRole('checkbox', { checked: true });
  const session = page.getByRole('region', { name: 'Your session' });
  const inspectorEyebrow = session.getByText('Session Inspector', { exact: false });
  const perQuestion = session.getByRole('radio', { name: 'Per question', exact: true });
  const sixtySecondsPreset = session.getByRole('button', { name: '60s', exact: true });
  const durationInput = session.getByLabel('Seconds per question', { exact: true });
  const summary = session.locator('.session-summary');
  const start = session.getByRole('button', { name: 'Start practice', exact: true });
  const sidebarFinish = page.locator('.finish-sidebar');
  const historyNav = page.getByRole('button', { name: /^History/ });
  const historySearch = page.getByRole('searchbox', { name: 'Search history' });
  const historyInspector = page.locator('.history-inspector');
  const historyRowButton = (name: string) =>
    page.locator('.history-row').getByRole('button', { name, exact: true });

  const timeTrigger = page.locator('.time-trigger');
  const applyTime = page.getByRole('button', { name: 'Apply time limit' });

  return {
    timeTrigger, applyTime,
    importButton,
    downloadSample,
    searchBanks,
    tools,
    bankToolbar,
    filterGroup,
    importedFilter,
    sampleFilter,
    allFilter,
    viewToggle,
    resetBanks,
    bankGrid,
    bankCheckboxes,
    selectAll,
    selectAllBox,
    rowBoxes,
    checkedBanks,
    inspectorEyebrow,
    perQuestion,
    sixtySecondsPreset,
    durationInput,
    summary,
    start,
    sidebarFinish,
    historyNav,
    historySearch,
    historyInspector,
    historyRowButton,
  };
}

test('library toolbar aligns sample download, view switcher, filters, and timer presets', async ({
  page,
}) => {
  const components = defineComponents(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  await expect(components.inspectorEyebrow).toHaveCount(0);

  const [importBox, sampleBox, importedFilterBox, toggleBox] = await Promise.all([
    components.importButton.boundingBox(),
    components.downloadSample.boundingBox(),
    components.importedFilter.boundingBox(),
    components.viewToggle.boundingBox(),
  ]);
  expect(sampleBox!.x).toBeGreaterThan(importBox!.x + importBox!.width - 1);
  expect(toggleBox!.x).toBeGreaterThan(importedFilterBox!.x + importedFilterBox!.width - 1);

  await expect(components.viewToggle).toHaveAccessibleName('Card view');
  await expect(components.bankGrid).toHaveClass(/\blist\b/);

  await components.viewToggle.click({ position: { x: 16, y: 22 } });
  await expect(components.viewToggle).toHaveAccessibleName('List view');
  await expect(components.bankGrid).toHaveClass(/\bcards\b/);

  await components.viewToggle.click({ position: { x: toggleBox!.width - 16, y: 22 } });
  await expect(components.viewToggle).toHaveAccessibleName('Card view');
  await expect(components.bankGrid).toHaveClass(/\blist\b/);

  await components.searchBanks.fill('Python');
  await expect(components.bankCheckboxes).toHaveCount(1);
  await components.importedFilter.click();
  await expect(components.resetBanks).toBeVisible();
  await components.resetBanks.click();
  await expect(components.bankCheckboxes).toHaveCount(2);

  await components.sampleFilter.click();
  await expect(components.bankCheckboxes).toHaveCount(2);
  await components.allFilter.click();
  await expect(components.bankCheckboxes).toHaveCount(2);

  await components.timeTrigger.click();
  await components.perQuestion.check();
  await components.sixtySecondsPreset.click();
  await expect(components.durationInput).toHaveValue('60');
  await components.applyTime.click();
  await expect(components.summary).toContainText('1 minute per question');
});

test('Select all aligns with the list and includes banks hidden by search', async ({ page }) => {
  const ui = defineComponents(page);
  await page.goto('/');

  for (const width of [320, 390, 740, 768, 981, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(ui.selectAllBox).toBeVisible();
    await expect(ui.rowBoxes).toHaveCount(2);

    await expect.poll(async () => {
      const master = await ui.selectAllBox.boundingBox();
      const positions = await ui.rowBoxes.evaluateAll(rows =>
        rows.map(row => row.getBoundingClientRect().x)
      );

      return master && positions.every(x => Math.abs(x - master.x) < 1);
    }).toBe(true);
  }

  await ui.searchBanks.fill('Python');
  await expect(ui.bankCheckboxes).toHaveCount(1);
  await ui.selectAll.check();
  await ui.searchBanks.clear();
  await expect(ui.checkedBanks).toHaveCount(2);

  await ui.searchBanks.fill('Caching');
  await ui.selectAll.uncheck();
  await ui.searchBanks.clear();
  await expect(ui.checkedBanks).toHaveCount(0);
  await expect(ui.start).toBeDisabled();
});

test('history master-detail switches inspected attempts and filters by bank', async ({ page }) => {
  const components = defineComponents(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  await components.start.click();
  await components.sidebarFinish.click();
  await components.historyNav.click();

  await expect(components.historyInspector).toBeVisible();
  await components.historySearch.fill('Python');
  const pythonHistoryRow = components.historyRowButton('Python');
  await expect(pythonHistoryRow).toBeVisible();
  await expect(components.historyInspector).toContainText('Python');
});

test('bank filters and the view switcher fill one row on mobile', async ({ page }) => {
  const { tools, bankToolbar, filterGroup, importedFilter, sampleFilter, viewToggle, bankGrid } =
    defineComponents(page);

  await page.goto('/');

  await page.setViewportSize({ width: 320, height: 844 });
  await tools.click();

  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });

    await expect.poll(async () => {
      const [toolbar, filters, lastFilter, toggle] = await Promise.all([
        bankToolbar.boundingBox(),
        filterGroup.boundingBox(),
        importedFilter.boundingBox(),
        viewToggle.boundingBox(),
      ]);

      if (!toolbar || !filters || !lastFilter || !toggle) return false;

      return Math.abs(filters.x - toolbar.x) < 1 &&
        Math.abs(filters.y + filters.height / 2 - toggle.y - toggle.height / 2) < 1 &&
        toggle.x >= filters.x + filters.width &&
        Math.abs(toggle.x + toggle.width - toolbar.x - toolbar.width) < 1 &&
        filters.x + filters.width - lastFilter.x - lastFilter.width < 8;
    }, { message: `Fill one toolbar row at ${width}px` }).toBe(true);
    await expect.poll(() => filterGroup.evaluate(element => element.scrollWidth))
      .toBeLessThanOrEqual(await filterGroup.evaluate(element => element.clientWidth));
  }

  await sampleFilter.click();
  await expect(sampleFilter).toHaveAttribute('aria-pressed', 'true');
  await viewToggle.click();
  await expect(bankGrid).toHaveClass(/\bcards\b/);
});
