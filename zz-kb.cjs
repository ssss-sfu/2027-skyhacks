const { chromium } = require('playwright');
const W = +process.argv[2] || 1280;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 900 } });
  await p.goto('http://localhost:4321/', { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: 'astro-dev-toolbar{display:none!important} html{scroll-behavior:auto!important}' });
  const seen = []; 
  for (let i = 0; i < 90; i++) {
    await p.keyboard.press('Tab'); await p.waitForTimeout(120);
    const r = await p.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null;
      const cs = getComputedStyle(el); const box = el.getBoundingClientRect();
      const nav = document.querySelector('.nav').getBoundingClientRect();
      const name = (el.getAttribute('aria-label') || el.innerText || el.querySelector('img')?.alt || '').trim().replace(/\s+/g, ' ').slice(0, 35);
      const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 ? 'outline' : (cs.boxShadow !== 'none' ? 'shadow' : 'NONE');
      const inNav = !!el.closest('.nav');
      const hidden = box.bottom < 0 || box.top > innerHeight ? 'OFFSCREEN' : (!inNav && box.top < nav.bottom && document.querySelector('.nav').classList.contains('shown') ? 'UNDER-NAV' : '');
      return `${el.tagName.toLowerCase()} "${name}" ring:${ring} ${hidden}`;
    });
    if (!r) break;
    if (seen.length && r === seen[0] ) break;
    seen.push(r);
  }
  console.log(`${W}px, ${seen.length} tab stops`); seen.forEach((s, i) => console.log(i + 1, s));
  // names
  console.log(await p.evaluate(() => {
    const bad = [];
    document.querySelectorAll('a, button').forEach(el => { const n = (el.getAttribute('aria-label') || el.innerText || [...el.querySelectorAll('img')].map(i => i.alt).join('')).trim(); if (!n) bad.push('unnamed ' + el.outerHTML.slice(0, 80)); });
    document.querySelectorAll('img').forEach(i => { if (!i.hasAttribute('alt')) bad.push('no alt ' + i.src.slice(-40)); });
    const hs = [...document.querySelectorAll('h1,h2,h3,h4')].map(h => h.tagName + ':' + h.innerText.trim().replace(/\s+/g, ' ').slice(0, 25));
    return 'problems: ' + JSON.stringify(bad) + '\nheadings: ' + hs.join(' / ') + '\nlang=' + document.documentElement.lang + ' landmarks=' + [...document.querySelectorAll('header,nav,main,footer')].map(e => e.tagName).join(',');
  }));
  await b.close();
})();
