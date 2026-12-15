const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const css of ['', '.hero-cloud{display:none!important}', '.cloud--sm{display:none!important}', '.track{display:none!important}', '#past,#about,#ssss{display:none!important}', '#sponsors,#workshops,#faq{display:none!important}', '#team,footer{display:none!important}', 'html{overflow-x:clip}']) {
    const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto('http://localhost:4321/', { waitUntil: 'networkidle' });

    // the layout viewport is decided at load; reload with the style injected early
    await p.addInitScript(c => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = c; document.head.append(s); }), css);
    await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(500);
    console.log((css || 'baseline').padEnd(50), await p.evaluate(() => innerWidth + ' ' + document.documentElement.scrollWidth));
    await ctx.close();
  }
  await b.close();
})();
