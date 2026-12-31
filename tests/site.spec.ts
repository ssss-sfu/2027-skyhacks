import { test, expect } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };
import sponsors from '../src/data/sponsors.json' with { type: 'json' };
import faqs from '../src/data/faq.json' with { type: 'json' };
import team from '../src/data/team.json' with { type: 'json' };
import past from '../src/data/past.json' with { type: 'json' };

// the nav clouds float forever, so Playwright would wait for them to "settle" before clicking;
// reduced motion stops them (the site's own reduced-motion styles), like a user who prefers it
test.use({ reducedMotion: 'reduce' });

// while the teaser is up (site.json teaser.on), the full site isn't built; tests/teaser.spec.ts covers that page
test.skip(site.teaser.on, 'teaser is on');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

// the nav stays out of view over the hero, so nav tests scroll to the first section first
const pastHero = (page) => page.locator('#about').evaluate((el) => el.scrollIntoView());

test('nav is hidden over the hero and shows once you head down', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav).not.toBeInViewport();
  await page.getByRole('link', { name: 'Scroll to About' }).click();
  await expect(nav).toBeInViewport();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(nav).not.toBeInViewport();
});

test('page has a title and the logo as its main heading', async ({ page }) => {
  await expect(page).toHaveTitle(/SkyHacks/);
  await expect(page.getByRole('heading', { level: 1, name: /SkyHacks/ })).toBeVisible();
});

test('link preview image is set and served', async ({ page, request }) => {
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toMatch(/^https:\/\/systemshacks\.com\/og\.jpg$/);
  expect((await request.get('/og.jpg')).ok()).toBe(true); // same file, served locally
});

test('event details for search engines match the site', async ({ page }) => {
  const event = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(event).toMatchObject({ '@type': 'Event', name: site.name, startDate: site.startDate, endDate: site.endDate });
});

test('a wrong address shows our not-found page with a way home', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Page not\s*found/);
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
});

test('page never scrolls sideways', async ({ page }) => {
  // clientWidth, not innerWidth: phones widen innerWidth to fit the overflow (and zoom out), hiding it
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('every nav target section exists', async ({ page }) => {
  for (const id of ['top', 'about', 'ssss', 'sponsors', 'faq', 'team']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});

test.describe('desktop nav', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');

  for (const [name, id] of [['About', 'about'], ['Sponsors', 'sponsors'], ['FAQ', 'faq'], ['SSSS', 'ssss']]) {
    test(`${name} link scrolls to its section`, async ({ page }) => {
      await pastHero(page);
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toBeInViewport();
    });
  }

  // sections without their own link keep the link of the section above them lit
  for (const [id, name] of [['about', 'About'], ['past', 'SSSS'], ['workshops', 'Sponsors'], ['team', 'FAQ']]) {
    test(`reading #${id} highlights ${name}`, async ({ page }) => {
      await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }))
        .toHaveAttribute('aria-current', 'location');
    });
  }
});

test.describe('phone menu', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone only');

  // scoped to the header: Astro's dev toolbar also has a "Menu" button
  const menuButton = (page) => page.getByRole('banner').getByRole('button', { name: 'Menu' });
  const menu = (page) => page.locator('#nav-menu');

  test.beforeEach(async ({ page }) => pastHero(page));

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

test('every Apply button opens the Luma popup, or a new tab if Luma is blocked', async ({ page }) => {
  const buttons = page.locator(`a[data-luma-event-id="${site.cta.lumaEventId}"]`);
  await expect(buttons).toHaveCount(3); // hero, nav bar, phone menu
  for (const button of await buttons.all()) {
    await expect(button).toHaveAttribute('href', site.cta.href);
    await expect(button).toHaveAttribute('target', '_blank'); // or Umami's click tracking closes the popup
  }
  await expect(page.locator('script#luma-checkout')).toHaveCount(1);
});

test('Umami gets the sections people stop at and what they click', async ({ page }) => {
  // stand-in for Umami, which ignores localhost
  await page.evaluate(() => {
    (window as any).events = [];
    (window as any).umami = { track: (name) => (window as any).events.push(name) };
  });
  const events = () => page.evaluate(() => (window as any).events);
  const question = page.locator('#faq summary').first();
  await question.click(); // open: counted
  await question.click(); // close: not counted
  await expect.poll(events).toContain('Saw: faq');
  await page.locator('.play').first().click();
  const all = await events();
  expect(all.filter((e) => e.startsWith('FAQ: '))).toEqual([`FAQ: ${faqs[0].questions[0].q}`]);
  expect(all.filter((e) => e.startsWith('Click: Play the'))).toHaveLength(1);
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

test('workshops section shows the blurb and coming soon note', async ({ page }) => {
  const workshops = page.locator('#workshops');
  await expect(workshops.getByRole('heading', { name: 'Workshops' })).toBeVisible();
  await expect(workshops.getByText(site.workshops.blurb)).toBeVisible();
  await expect(workshops.getByText(site.workshops.comingSoon)).toBeVisible();
});

test('every FAQ question opens to show its answer, one category at a time', async ({ page }) => {
  const faq = page.locator('#faq');
  for (const { category, questions } of faqs) {
    await faq.getByRole('tab', { name: category }).click();
    await expect(faq.getByRole('tab', { name: category })).toHaveAttribute('aria-selected', 'true');
    for (const { q, a } of questions) {
      await expect(faq.getByText(a)).toBeHidden();
      await faq.getByText(q, { exact: true }).click();
      await expect(faq.getByText(a)).toBeVisible();
    }
  }
});

test('FAQ cloud arrows step through the categories and wrap around', async ({ page }) => {
  const faq = page.locator('#faq');
  const firstQ = (i: number) => faq.getByText(faqs[i].questions[0].q, { exact: true });
  await expect(firstQ(0)).toBeVisible();
  await expect(firstQ(1)).toBeHidden();

  await faq.getByRole('button', { name: 'Next FAQ category' }).click();
  await expect(firstQ(1)).toBeVisible();
  await expect(firstQ(0)).toBeHidden();

  // back from the first category goes to the last
  await faq.getByRole('button', { name: 'Previous FAQ category' }).click();
  await faq.getByRole('button', { name: 'Previous FAQ category' }).click();
  await expect(firstQ(faqs.length - 1)).toBeVisible();
});

test('team section shows every member, and their card links to LinkedIn when they have one', async ({ page }) => {
  const section = page.locator('#team');
  await expect(section.getByRole('heading', { name: /Meet the\s*Team/ })).toBeVisible();
  // the scrolling row draws every card twice; only the first copy counts
  await expect(section.locator('li:not([aria-hidden]) .card')).toHaveCount(team.length);
  for (const member of team.filter((m) => m.linkedin)) {
    await expect(section.getByRole('link', { name: `${member.name} on LinkedIn` })).toHaveAttribute('href', member.linkedin);
  }
});

test('footer links to every SSSS social and the email', async ({ page }) => {
  const footer = page.locator('footer');
  for (const [key, name] of [['discord', 'Discord'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn']] as const) {
    await expect(footer.getByRole('link', { name: `SSSS on ${name}` })).toHaveAttribute('href', site.socials[key]);
  }
  await expect(footer.getByRole('link', { name: site.email })).toHaveAttribute('href', `mailto:${site.email}`);
});

test('SSSS photo arrows switch the photo and its caption, and wrap around', async ({ page }) => {
  const gallery = page.getByRole('group', { name: 'xHacks 2026 photos' });
  const team = gallery.getByText('The xHacks 2026 organizing team');
  const everyone = gallery.getByText('XHacks 2026 attendees!');
  await expect(team).toBeVisible();
  await expect(everyone).toBeHidden();

  await gallery.getByRole('button', { name: 'Next photo' }).click();
  await expect(everyone).toBeVisible();
  await expect(team).toBeHidden();

  await gallery.getByRole('button', { name: 'Next photo' }).click();
  await expect(team).toBeVisible();
});

test('past hackathon arrows step through the years on phones, and wrap around', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only; desktop shows every year at once');
  const section = page.locator('#past');
  const year = (i: number) => section.getByRole('heading', { name: `${past[i].name} ${past[i].year}`, exact: true });
  // sideways only: on short phones the title can sit below the fold, under the video
  const expectShown = (i: number) =>
    expect(async () => {
      const box = (await year(i).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    }).toPass({ timeout: 5000 });
  await section.scrollIntoViewIfNeeded();
  await section.getByRole('button', { name: 'Next hackathon' }).click();
  await expectShown(1);
  await section.getByRole('button', { name: 'Previous hackathon' }).click();
  await section.getByRole('button', { name: 'Previous hackathon' }).click();
  await expectShown(past.length - 1);
});

test('past hackathons are all listed, and a video loads only when you press play', async ({ page }) => {
  const section = page.locator('#past');
  for (const { year, name, video } of past) {
    const row = section.locator('.year', { has: page.getByRole('heading', { name: `${name} ${year}`, exact: true }) });
    await expect(row).toBeVisible();
    await expect(row.locator('iframe')).toHaveCount(0);
    await row.getByRole('button', { name: `Play the ${name} ${year} video` }).click();
    await expect(row.locator('iframe')).toHaveAttribute('src', new RegExp(video));
  }
});
