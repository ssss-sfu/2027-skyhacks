import { test, expect } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };
import sponsors from '../src/data/sponsors.json' with { type: 'json' };

// the nav clouds float forever, so Playwright would wait for them to "settle" before clicking;
// reduced motion stops them (the site's own reduced-motion styles), like a user who prefers it
test.use({ reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('page has a title and the logo as its main heading', async ({ page }) => {
  await expect(page).toHaveTitle(/SkyHacks/);
  await expect(page.getByRole('heading', { level: 1, name: /SkyHacks/ })).toBeVisible();
});

test('page never scrolls sideways', async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('every nav target section exists', async ({ page }) => {
  for (const id of ['top', 'about', 'sponsors', 'faq', 'team']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});

test.describe('desktop nav', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');

  for (const [name, id] of [['About', 'about'], ['Sponsors', 'sponsors'], ['FAQ', 'faq'], ['SSSS', 'team']]) {
    test(`${name} link scrolls to its section`, async ({ page }) => {
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toBeInViewport();
    });
  }
});

test.describe('phone menu', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone only');

  // scoped to the header: Astro's dev toolbar also has a "Menu" button
  const menuButton = (page) => page.getByRole('banner').getByRole('button', { name: 'Menu' });
  const menu = (page) => page.locator('#nav-menu');

  test('opens full screen and closes with Esc', async ({ page }) => {
    await expect(menu(page)).toBeHidden();

    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(menu(page)).toBeVisible();
    for (const name of ['Home', 'About', 'Sponsors', 'FAQ', 'SSSS']) {
      await expect(menu(page).getByRole('link', { name, exact: true })).toBeVisible();
    }

    // covers the whole screen
    const box = await menu(page).boundingBox();
    const size = page.viewportSize()!;
    expect(box!.width).toBeGreaterThanOrEqual(size.width - 1);
    expect(box!.height).toBeGreaterThanOrEqual(size.height - 1);

    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('all menu links fit on a short phone without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE
    await menuButton(page).click();
    const fits = await menu(page).evaluate((m) => m.scrollHeight <= m.clientHeight);
    expect(fits).toBe(true);
  });

  test('picking a link closes the menu and goes there', async ({ page }) => {
    await menuButton(page).click();
    await menu(page).getByRole('link', { name: 'FAQ', exact: true }).click();
    await expect(menu(page)).toBeHidden();
    await expect(page).toHaveURL(/#faq$/);
    await expect(page.locator('#faq')).toBeInViewport();
  });
});

test('about section shows the description and stats', async ({ page }) => {
  const about = page.locator('#about');
  // the cloud around "SkyHacks" adds a space before the "?"
  await expect(about.getByRole('heading', { name: /What is SkyHacks\s*\?/ })).toBeVisible();
  for (const paragraph of site.about) {
    await expect(about.getByText(paragraph)).toBeVisible();
  }
  await expect(about.locator('.stat')).toHaveCount(site.stats.length);
});

test('hero shows the date, place and call to action', async ({ page }) => {
  const hero = page.locator('#top');
  await expect(hero.getByText(site.dates)).toBeVisible();
  await expect(hero.getByText(site.presents)).toBeVisible();
  await expect(hero.getByRole('link', { name: site.cta.label })).toHaveAttribute('href', site.cta.href);
});

test('every image has alt text', async ({ page }) => {
  // decorative images use alt="" on purpose; a missing alt is the bug
  await expect(page.locator('img:not([alt])')).toHaveCount(0);
});

test('every sponsor links to their site, named by its logo', async ({ page }) => {
  const section = page.locator('#sponsors');
  for (const sponsor of sponsors.filter((s) => s.url)) {
    await expect(section.getByRole('link', { name: sponsor.name, exact: true })).toHaveAttribute('href', sponsor.url);
  }
  await expect(section.getByRole('link', { name: /Sponsor us/ })).toHaveAttribute('href', `mailto:${site.sponsorEmail}`);
});

test('every sponsor logo file in the data actually shows up', async ({ page }) => {
  // a typo in a logo filename silently falls back to the name, so check for the image itself
  const section = page.locator('#sponsors');
  for (const sponsor of sponsors.filter((s) => s.logo)) {
    await expect(section.getByRole('img', { name: sponsor.name, exact: true }), sponsor.logo).toHaveCount(1);
  }
});