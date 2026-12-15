const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto('http://localhost:4321/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = [`innerWidth ${innerWidth} clientWidth ${W} scrollWidth ${document.documentElement.scrollWidth} visualViewport ${visualViewport.width} scale ${visualViewport.scale}`];
    const bodyCs = getComputedStyle(document.body), htmlCs = getComputedStyle(document.documentElement);
    out.push(`html overflow-x ${htmlCs.overflowX}, body overflow-x ${bodyCs.overflowX}`);
    const seen = new Set();
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 && r.width) {
        let a = el.parentElement, skip = false;
        while (a) { if (seen.has(a)) { skip = true; break; } a = a.parentElement; }
        if (skip) continue; seen.add(el);
        out.push(`${Math.round(r.right)} ${el.tagName.toLowerCase()}.${[...el.classList].join('.')} pos:${getComputedStyle(el).position} in:${el.closest('section,header,footer')?.className || ''}`);
      }
    }
    return out.slice(0, 30).join('\n');
  }));
  await p.screenshot({ path: '/private/tmp/claude-501/s/347365536006/scratchpad/m-top.png' });
  await b.close();
})();
