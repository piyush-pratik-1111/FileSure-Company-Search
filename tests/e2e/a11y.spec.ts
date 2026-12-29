import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

async function checkAccessibility(page: import('@playwright/test').Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  if (results.violations.length > 0) {
    const summary = results.violations.map(
      (v) =>
        `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s): ${v.nodes
          .slice(0, 2)
          .map((n) => n.target.join(' '))
          .join('; ')})`,
    );
    expect(summary, `Accessibility violations on ${label}`).toEqual([]);
  }
}

test.describe('WCAG 2.2 AA accessibility audits (@axe-core/playwright)', () => {
  test('initial search page has zero axe violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /search indian companies/i })).toBeVisible();
    await checkAccessibility(page, 'initial search page');
  });

  test('search results page (duplicate + former-name + CIN) has zero axe violations', async ({
    page,
  }) => {
    await page.goto('/?q=Everline+Foods+Pvt+Ltd');
    await expect(page.getByText('Quillon Agro India Private Limited')).toBeVisible();
    await checkAccessibility(page, 'former-name search results');

    await page.goto('/?q=Manthan+Logistics');
    await expect(page.getByRole('article').first()).toBeVisible();
    await checkAccessibility(page, 'duplicate-name search results');
  });

  test('no-results, filtered-out, and invalid states have zero axe violations', async ({
    page,
  }) => {
    await page.goto('/?q=Bluepeak+Trading+Mumbai');
    await expect(page.getByRole('heading', { name: /no matching companies found/i })).toBeVisible();
    await checkAccessibility(page, 'true no-results state');

    await page.goto('/?q=U63241UP2023PTC100000&state=Gujarat');
    await expect(page.getByText(/matching companies are hidden by filters/i)).toBeVisible();
    await checkAccessibility(page, 'filtered-out no-results state');

    await page.goto('/?q=%40%40%40');
    await expect(
      page.getByRole('heading', { name: /no searchable letters or numbers found/i }),
    ).toBeVisible();
    await checkAccessibility(page, 'invalid punctuation-only state');
  });
});
