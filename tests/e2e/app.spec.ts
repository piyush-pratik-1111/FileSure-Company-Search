import { expect, test } from '@playwright/test';

test.describe('FileSure Company Search E2E', () => {
  test('renders initial welcome state with zero console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /search indian companies/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /browse all 600/i })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('supports exact CIN search, copy feedback, and URL restoration on reload', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.goto('/');

    const input = page.getByLabel(/search by company name/i);
    await input.fill('U63241UP2023PTC100000');
    await input.press('Enter');

    await expect(page.getByText('Chandika Textiles Private Limited')).toBeVisible();
    await expect(page.getByText('Exact company number')).toBeVisible();
    await expect(page).toHaveURL(/q=U63241UP2023PTC100000/);

    // Reload restores exact search state
    await page.reload();
    await expect(page.getByText('Chandika Textiles Private Limited')).toBeVisible();
    await expect(input).toHaveValue('U63241UP2023PTC100000');

    // Copy CIN feedback
    const copyBtn = page.getByRole('button', { name: /copy cin u63241up2023ptc100000/i });
    await copyBtn.click();
    await expect(copyBtn.getByText('Copied')).toBeVisible();
  });

  test('finds misspelled, former-name, and duplicate-name companies cleanly', async ({ page }) => {
    await page.goto('/');

    // Misspelled query
    await page.getByRole('button', { name: 'Chnadika Textiles' }).click();
    await expect(page.getByRole('heading', { name: /chandika textiles/i }).first()).toBeVisible();
    await expect(page.getByText('Similar name').first()).toBeVisible();

    // Former name query
    await page.getByRole('button', { name: 'Everline Foods Pvt Ltd' }).click();
    await expect(page.getByText('Quillon Agro India Private Limited')).toBeVisible();
    await expect(page.getByText(/exact former name match/i)).toBeVisible();
    await expect(page.getByText(/formerly known as/i)).toBeVisible();

    // Duplicate-name disambiguation
    await page.getByRole('button', { name: 'Manthan Logistics' }).click();
    await expect(page.getByText(/shared name/i).first()).toBeVisible();
    const articles = page.getByRole('article');
    expect(await articles.count()).toBeGreaterThanOrEqual(5);
  });

  test('handles combined filters, filtered-out recovery, and browser Back/Forward', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByLabel(/^state$/i).selectOption('Maharashtra');
    await page.getByLabel(/^status$/i).selectOption('Active');
    await expect(page).toHaveURL(/state=Maharashtra/);
    await expect(page).toHaveURL(/status=Active/);
    expect(await page.getByRole('article').count()).toBeGreaterThan(0);

    // Trigger filtered-out state with a UP CIN
    const input = page.getByLabel(/search by company name/i);
    await input.fill('U63241UP2023PTC100000');
    await input.press('Enter');
    await expect(page.getByText(/matching companies are hidden by filters/i)).toBeVisible();

    await page.getByRole('button', { name: /clear filters to see 1/i }).click();
    await expect(page.getByText('Chandika Textiles Private Limited')).toBeVisible();

    // Back restores filtered-out state
    await page.goBack();
    await expect(page.getByText(/matching companies are hidden by filters/i)).toBeVisible();
  });

  test('handles no-results suggestions, invalid punctuation query, and 200-char clamp', async ({
    page,
  }) => {
    await page.goto('/');
    const input = page.getByLabel(/search by company name/i);

    // True no results + Did you mean
    await input.fill('Bluepeak Trading Mumbai');
    await input.press('Enter');
    await expect(page.getByRole('heading', { name: /no matching companies found/i })).toBeVisible();
    await expect(page.getByText('Did you mean:')).toBeVisible();
    await page.getByRole('button', { name: 'Bluepeak' }).click();
    await expect(page.getByRole('article').first()).toBeVisible();

    // Punctuation-only invalid query
    await input.fill('@@@');
    await input.press('Enter');
    await expect(
      page.getByRole('heading', { name: /no searchable letters or numbers found/i }),
    ).toBeVisible();

    // Over-long query via URL param
    const overLong = 'A'.repeat(240);
    await page.goto(`/?q=${overLong}`);
    expect((await input.inputValue()).length).toBe(200);
    await expect(page.getByText(/query shortened from/i)).toBeVisible();
  });

  test('has zero horizontal overflow at 320px width and supports keyboard submit', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/');

    const welcomeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(welcomeOverflow).toBe(false);

    const input = page.getByLabel(/search by company name/i);
    await input.focus();
    await page.keyboard.type('U63241UP2023PTC100000');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Chandika Textiles Private Limited')).toBeVisible();

    const resultOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(resultOverflow).toBe(false);
  });
});
