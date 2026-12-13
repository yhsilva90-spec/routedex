import { test, expect } from '@playwright/test';

test('opens and closes a location without losing the route grid', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('view-mode-list').click();
  const firstLocation = page.locator('[data-testid^="location-header-"]').first();
  await expect(firstLocation).toBeVisible();
  const locationId = await firstLocation.getAttribute('data-testid');
  expect(locationId).toBeTruthy();
  await firstLocation.click();
  await expect(page.locator('[data-testid$="-expanded"]')).toHaveCount(0, { timeout: 1_000 });
  await firstLocation.click();
  await expect(page.locator('[data-testid$="-expanded"]').first()).toBeVisible();
});

test('selects routes and special zones on the interactive Sinnoh map', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('sinnoh-map')).toBeVisible();
  await expect(page.getByTestId('map-detail-panel')).toContainText('Route 201');

  await page.getByTestId('map-route-route-210').click();
  await expect(page.getByTestId('map-detail-panel')).toContainText('Route 210');

  await page.getByTestId('map-dock-grand-underground').click();
  await expect(page.getByTestId('map-detail-panel')).toContainText('Grand Underground');

  await page.getByTestId('map-quick-select').selectOption('stark-mountain');
  await expect(page.getByTestId('map-detail-panel')).toContainText('Stark Mountain');

  await page.getByTestId('view-mode-list').click();
  await expect(page.locator('[data-testid^="location-header-"]').first()).toBeVisible();
});

test('captures a Pokémon from the full encounter row and persists after reload', async ({ page }) => {
  await page.goto('/');
  const captureRow = page.getByRole('button', { name: /^Marcar .+ como capturado$/ }).first();
  await expect(captureRow).toBeVisible();
  const name = await captureRow.getAttribute('aria-label');
  await captureRow.click();
  const capturedName = name?.replace(/^Marcar /, 'Desmarcar ') ?? '';
  await expect(page.getByRole('button', { name: capturedName, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  const restoredRow = page.getByRole('button', { name: capturedName, exact: true }).first();
  await expect(restoredRow).toHaveAttribute('aria-pressed', 'true');
});

test('navigates through the main progress areas and toggles the collapsible sidebar', async ({ page }) => {
  await page.goto('/');
  const sidebarToggle = page.getByTestId('sidebar-toggle');
  await expect(sidebarToggle).toHaveAttribute('aria-expanded', 'false');
  await sidebarToggle.click();
  await expect(sidebarToggle).toHaveAttribute('aria-expanded', 'true');

  await page.getByRole('button', { name: 'National Dex' }).click();
  await expect(page.getByRole('heading', { name: 'National Dex' })).toBeVisible();
  await page.getByRole('button', { name: 'Ginásios' }).click();
  await expect(page.getByRole('heading', { name: 'Ginásios e Elite Four' })).toBeVisible();
  await page.getByRole('button', { name: 'Localizações' }).click();
  await expect(page.getByRole('heading', { name: 'Localizações' })).toBeVisible();
});

test('keeps a saved capture after reopening the app on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const captureRow = page.getByRole('button', { name: /^Marcar .+ como capturado$/ }).first();
  const name = await captureRow.getAttribute('aria-label');
  const capturedName = name?.replace(/^Marcar /, 'Desmarcar ') ?? '';

  await captureRow.click();
  await page.reload();

  await expect(page.getByRole('button', { name: capturedName, exact: true }).first()).toHaveAttribute('aria-pressed', 'true');
  const stored = await page.evaluate(() => window.localStorage.getItem('routedex-progress-v2'));
  expect(stored).toContain('"version": 1');
});

test('scrolls the opened location into view on mobile', async ({ page }) => {
  await page.addInitScript(() => {
    const windowWithCalls = window as Window & { __routeDexScrollCalls: unknown[] };
    windowWithCalls.__routeDexScrollCalls = [];
    Element.prototype.scrollIntoView = function (options) {
      windowWithCalls.__routeDexScrollCalls.push({
        testId: this.getAttribute('data-testid'),
        options,
      });
    };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByTestId('view-mode-list').click();

  const locationHeader = page.locator('[data-testid^="location-header-"]').nth(2);
  const locationTestId = await locationHeader.getAttribute('data-testid');
  expect(locationTestId).toBeTruthy();
  const locationId = locationTestId?.replace('location-header-', '') ?? '';

  await locationHeader.click();
  await expect(page.locator(`[data-testid="location-card-${locationId}-expanded"]`)).toBeVisible();

  const scrollCall = await page.evaluate(() => {
    const windowWithCalls = window as Window & { __routeDexScrollCalls: Array<{ testId: string | null; options: ScrollIntoViewOptions }> };
    return windowWithCalls.__routeDexScrollCalls.at(-1);
  });
  expect(scrollCall).toEqual({
    testId: `location-card-${locationId}-expanded`,
    options: { behavior: 'smooth', block: 'start' },
  });
});

test('toggles light/dark theme and persists selection across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'system');
  await expect(page.locator('html')).toHaveAttribute('data-legendary', 'palkia');

  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-legendary', 'dialga');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-legendary', 'dialga');

  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-legendary', 'palkia');

  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-legendary', 'palkia');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-legendary', 'dialga');
});

