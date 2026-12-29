import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173';
const OUT_DIR = resolve(process.cwd(), 'screenshots');

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  try {
    // Desktop screenshots (1440x900)
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.screenshot({ path: resolve(OUT_DIR, '01-initial-desktop.png'), fullPage: false });

    await page.getByRole('button', { name: 'U63241UP2023PTC100000' }).click();
    await page.getByText('Chandika Textiles Private Limited').waitFor();
    await page.screenshot({ path: resolve(OUT_DIR, '02-exact-search.png'), fullPage: false });

    await page.getByRole('button', { name: 'Chnadika Textiles' }).click();
    await page.getByText('Similar name').first().waitFor();
    await page.screenshot({ path: resolve(OUT_DIR, '03-misspelled-search.png'), fullPage: false });

    await page.getByRole('button', { name: 'Everline Foods Pvt Ltd' }).click();
    await page.getByText('Exact former name match').waitFor();
    await page.screenshot({ path: resolve(OUT_DIR, '04-former-name-match.png'), fullPage: false });

    await page.getByRole('button', { name: 'Manthan Logistics' }).click();
    await page.getByLabel(/^state$/i).selectOption('Karnataka');
    await page.getByText(/active filters:/i).waitFor();
    await page.screenshot({ path: resolve(OUT_DIR, '05-filtered-results.png'), fullPage: false });

    await page.getByRole('button', { name: /clear filters/i }).click();
    const input = page.getByLabel(/search by company name/i);
    await input.fill('Bluepeak Trading Mumbai');
    await input.press('Enter');
    await page.getByRole('heading', { name: /no matching companies found/i }).waitFor();
    await page.screenshot({ path: resolve(OUT_DIR, '06-no-results-state.png'), fullPage: false });

    await desktopCtx.close();

    // Mobile screenshot (390x844)
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(`${BASE_URL}/?q=U63241UP2023PTC100000`, { waitUntil: 'networkidle' });
    await mobilePage.getByText('Chandika Textiles Private Limited').waitFor();
    await mobilePage.screenshot({ path: resolve(OUT_DIR, '07-mobile-layout.png'), fullPage: true });
    await mobileCtx.close();

    console.log(`Captured 7 genuine screenshots in ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main();
