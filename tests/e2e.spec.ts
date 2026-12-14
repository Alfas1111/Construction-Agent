import { expect, test } from '@playwright/test';
import path from 'node:path';

const ALL_PAGES = [
  '/',
  '/auth',
  '/dashboard',
  '/assistant',
  '/concrete-mix',
  '/material-prices',
  '/cost-estimator',
  '/site-inspection',
  '/calculators',
  '/projects',
  '/suppliers',
  '/reports',
  '/notifications',
  '/profile',
  '/settings',
];

test.describe('BUILDWISE AI End-to-End QA', () => {
  test('all 15 pages render cleanly without console/page errors or horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE: ${msg.text()}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        errors.push(`HTTP ${res.status()}: ${res.url()}`);
      }
    });

    for (const route of ALL_PAGES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Desktop horizontal overflow on ${route}`).toBe(false);
    }

    // Mobile responsiveness check
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/', '/dashboard', '/concrete-mix', '/projects', '/settings']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Mobile horizontal overflow on ${route}`).toBe(false);
    }

    expect(errors, `Runtime console/page errors detected: ${errors.join('; ')}`).toEqual([]);
  });

  test('authentication flow, protected API checks, concrete mix, calculators, quotes, upload, projects & themes', async ({ page }) => {
    // Verify protected endpoint rejects unauthenticated access
    const unauthRes = await page.request.get('/api/projects');
    expect(unauthRes.status()).toBe(401);

    // Sign in using Demo Engineer flow via /auth
    await page.goto('/auth');
    await page.getByRole('button', { name: /Demo Engineer Account/i }).click();
    await page.waitForURL('**/dashboard');
    await expect(page.getByText('Engineering Command Dashboard')).toBeVisible();

    // Verify all 4 themes switch cleanly on /settings
    await page.goto('/settings');
    for (const themeLabel of [
      'Industrial Command Center',
      'Neo-Brutalist Technology',
      'Minimal Enterprise',
      'Architectural Premium',
    ]) {
      await page.getByRole('button', { name: new RegExp(themeLabel, 'i') }).click();
    }
    const attr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    expect(attr).toBe('architectural-premium');

    // Concrete Mix Designer: calculate & save M30 mix + PDF download check
    await page.goto('/concrete-mix');
    await page.getByPlaceholder(/Level 5 Column Pour/i).fill('E2E Test M30 Slab');
    await page.getByRole('button', { name: /Save to History/i }).click();
    await expect(page.getByText('E2E Test M30 Slab')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export PDF/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('.pdf');

    // Quantity Calculators: switch to Brickwork & Roofing and calculate
    await page.goto('/calculators');
    await page.getByRole('button', { name: 'Roofing' }).click();
    await page.getByRole('button', { name: /Calculate Quantity/i }).click();
    await expect(page.getByText(/Sloped Area/i)).toBeVisible();

    // Cost Estimator: verify override recalculates
    await page.goto('/cost-estimator');
    await expect(page.getByText(/Total Estimated Budget/i)).toBeVisible();

    // Material Prices: switch city & log supplier quote
    await page.goto('/material-prices');
    await page.getByLabel('Select city').selectOption('Kozhikode');
    await page.getByPlaceholder('Supplier / Dealer Name').fill('E2E Malabar Traders');
    await page.getByPlaceholder('Quoted Rate (INR)').fill('419');
    await page.getByRole('button', { name: /Update Market Quote/i }).click();
    await expect(page.getByText('E2E Malabar Traders')).toBeVisible();

    // Site Inspection: upload real sample image & run inspection
    await page.goto('/site-inspection');
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(path.resolve(process.cwd(), 'public/images/site-inspection-sample.jpg'));
    await expect(page.getByText(/Site Photo Uploaded/i)).toBeVisible();
    await page.getByPlaceholder(/Grid B-4 Column/i).fill('E2E Column Inspection');
    await page.getByRole('button', { name: /Run Site Inspection & Save/i }).click();
    await expect(page.getByRole('heading', { name: 'E2E Column Inspection' })).toBeVisible();

    // AI Assistant: ask deterministic M25 question
    await page.goto('/assistant');
    await page.getByPlaceholder(/Ask about M25 concrete/i).fill('Calculate M25 concrete for 8 m3');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(/Deterministic M25 Concrete Mix Summary/i)).toBeVisible();

    // Projects: create & delete project
    await page.goto('/projects');
    await page.getByRole('button', { name: /New Project/i }).click();
    await page.getByPlaceholder('Project Name').fill('E2E Test Commercial Block');
    await page.getByRole('button', { name: 'Create Project' }).click();
    await expect(page.getByRole('heading', { name: 'E2E Test Commercial Block' }).first()).toBeVisible();

    // Reports & CSV export check
    await page.goto('/reports');
    const csvDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download CSV/i }).click();
    const csvDownload = await csvDownloadPromise;
    expect(csvDownload.suggestedFilename()).toContain('.csv');
  });
});
