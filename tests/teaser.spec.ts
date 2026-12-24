import { test, expect } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };

// only while the teaser is up (site.json teaser.on); tests/site.spec.ts covers the full site
test.skip(!site.teaser.on, 'teaser is off');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('teaser hides the event name everywhere, including the tab title and link preview', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.teaser.headline);
  const html = await page.content();
  expect(html).not.toContain(site.name.split(' ')[0]); // "SkyHacks"
  expect(html).not.toContain(site.tagline);
  expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toMatch(/og-teaser\.jpg$/);
});

test('the not-found page hides the event name too', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Page not\s*found/);
  const html = await page.content();
  expect(html).not.toContain(site.name.split(' ')[0]);
  expect(html).not.toContain(site.tagline);
});

test('teaser shows the date, place and call to action', async ({ page }) => {
  await expect(page.getByText(`${site.dates} · ${site.location}`)).toBeVisible();
  await expect(page.getByRole('link', { name: site.cta.label })).toHaveAttribute('href', site.cta.href);
});

test('teaser never scrolls sideways', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
