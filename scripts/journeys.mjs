// Runs the visitor journeys against a built site (dist/) and writes src/data/journeys.json.
// Usage: npm run build && node scripts/journeys.mjs
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { chromium } = (() => { try { return req('playwright'); } catch { return req('/opt/node-tools/node_modules/playwright'); } })();
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'); const base = '/indigooak-site-mockup'; const port = 4333;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.yml': 'text/yaml' };
const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (!p.startsWith(base)) { res.writeHead(404); return res.end(); } p = p.slice(base.length); let f = path.join(root, p); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': 'text/html' }); return fs.createReadStream(path.join(root, '404.html')).pipe(res); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }).listen(port);
const U = p => `http://localhost:${port}${base}${p}`;
const results = []; const bad = [];
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const pg = await ctx.newPage();
pg.on('response', r => { if (r.status() >= 400) bad.push(r.url()); }); pg.on('pageerror', e => bad.push('JS error: ' + e.message));
async function journey(name, steps, fn) { try { await fn(); results.push({ name, steps, status: 'pass' }); } catch (e) { results.push({ name, steps, status: 'fail', note: String(e.message || e).slice(0, 160) }); } }
await journey('Buyer: search from the home page with filters in the URL', 'Home → choose Lowcountry and $1M+ → Search → Buy page reads the filters → save the search', async () => {
  await pg.goto(U('/')); await pg.selectOption('#q-where', 'lowcountry'); await pg.selectOption('#q-price', '1000000'); await pg.click('.search button');
  await pg.waitForURL(/\/buy\/\?region=lowcountry&min=1000000/); const t = await pg.textContent('#results-sub'); if (!/Lowcountry/.test(t) || !/1,000,000/.test(t)) throw new Error('filters not read: ' + t);
  await pg.fill('#saved-search-name', 'Test'); await pg.fill('#saved-search-email', 'test@example.com'); await pg.click('form.lead button'); await pg.waitForSelector('form.lead.sent .done', { state: 'visible' });
});
await journey('Buyer: find a community without knowing the office', 'Communities → Grand Strand hub → Pawleys Island → ask about it', async () => {
  await pg.goto(U('/communities/')); await pg.click('.region-feature a[href$="/communities/grand-strand/"]'); await pg.waitForURL(/grand-strand\/$/);
  await pg.click('a.ccard[href$="/pawleys-island/"]'); await pg.waitForURL(/pawleys-island\/$/); const h = await pg.textContent('h1'); if (h.trim() !== 'Pawleys Island') throw new Error('wrong page ' + h);
  await pg.fill('input[name=name]', 'Test'); await pg.fill('input[name=email]', 'test@example.com'); await pg.click('form.lead button'); await pg.waitForSelector('form.lead.sent .done', { state: 'visible' });
});
await journey('Buyer: refine with more filters and share the link', 'Buy → More filters → condos up to $2.5M, 3+ baths → Search → URL carries every filter → the same link reopens with the controls set', async () => {
  await pg.goto(U('/buy/')); await pg.click('.morefilters summary'); await pg.selectOption('#q-type', 'condo'); await pg.selectOption('#q-max', '2500000'); await pg.selectOption('#q-baths', '3'); await pg.click('.search button');
  await pg.waitForURL(/type=condo/); const url = pg.url(); if (!/max=2500000/.test(url) || !/baths=3/.test(url)) throw new Error('filters missing from URL ' + url);
  const t = await pg.textContent('#results-sub'); if (!/Condos and townhomes/.test(t) || !/up to \$2,500,000/.test(t) || !/3\+ bathrooms/.test(t)) throw new Error('summary wrong: ' + t);
  await pg.goto(url); if ((await pg.inputValue('#q-type')) !== 'condo' || (await pg.inputValue('#q-baths')) !== '3') throw new Error('controls not restored'); if (!(await pg.isVisible('#clear'))) throw new Error('clear link hidden');
  await pg.click('#clear'); await pg.waitForURL(/\/buy\/\?$/);
});
await journey('Buyer: open a listing and return to the same search', 'Buy with filters → listing template → Back restores the filters → listing shows under Recently viewed', async () => {
  await pg.goto(U('/buy/?region=lowcountry&min=1000000')); await pg.click('#results a[href$="/buy/listing/"]'); await pg.waitForURL(/\/buy\/listing\/$/);
  const back = await pg.getAttribute('#back', 'href'); if (!/region=lowcountry&min=1000000/.test(back)) throw new Error('back link lost filters: ' + back);
  await pg.click('#back'); await pg.waitForURL(/region=lowcountry&min=1000000/); const rec = await pg.textContent('#recent'); if (!/Listing template/.test(rec)) throw new Error('not in recently viewed');
});
await journey('Buyer: saved homes stay on this device', 'Listing → Save this home → Buy page lists it → unsave removes it', async () => {
  await pg.goto(U('/buy/listing/')); await pg.click('#save'); if ((await pg.getAttribute('#save', 'aria-pressed')) !== 'true') throw new Error('save did not stick');
  await pg.goto(U('/buy/')); if (await pg.isHidden('#saved-wrap')) throw new Error('saved list hidden'); const t = await pg.textContent('#saved'); if (!/Listing template/.test(t)) throw new Error('saved home missing');
  await pg.goto(U('/buy/listing/')); await pg.click('#save'); await pg.goto(U('/buy/')); if (await pg.isVisible('#saved-wrap')) throw new Error('unsave failed');
});
await journey('Buyer: every community page has a permanent URL that resolves', 'Open each community link from the directory', async () => {
  await pg.goto(U('/communities/')); const links = await pg.$$eval('.dir a', as => as.map(a => a.getAttribute('href'))); if (links.length < 30) throw new Error('only ' + links.length + ' links');
  for (const l of links) { const r = await pg.goto('http://localhost:' + port + l); if (r.status() !== 200) throw new Error(l + ' → ' + r.status()); }
});
await journey('Seller: request a home valuation', 'Sell → fill the valuation form → confirmation', async () => {
  await pg.goto(U('/sell/')); await pg.fill('#home-valuation-name', 'Test'); await pg.fill('#home-valuation-email', 'test@example.com'); await pg.fill('#home-valuation-addr', '1 Test St'); await pg.click('form.lead button'); await pg.waitForSelector('form.lead.sent .done', { state: 'visible' });
});
await journey('Relocating buyer: concierge request', 'Relocation → choose an area → send', async () => {
  await pg.goto(U('/relocation/')); await pg.fill('#relocation-name', 'Test'); await pg.fill('#relocation-email', 'test@example.com'); await pg.selectOption('#relocation-area', { index: 1 }); await pg.click('form.lead button'); await pg.waitForSelector('form.lead.sent .done', { state: 'visible' });
});
await journey('Visitor: office page and contact form', 'Offices → Charleston → details shown → contact form', async () => {
  await pg.goto(U('/offices/')); await pg.click('a.office[href$="/offices/charleston/"]'); await pg.waitForURL(/charleston\/$/); const t = await pg.textContent('aside.info'); if (!/716 Meeting Street/.test(t)) throw new Error('address missing');
  await pg.fill('#c-name', 'Test'); await pg.fill('#c-email', 'test@example.com'); await pg.click('#contact form button'); await pg.waitForSelector('#contact form.sent .done', { state: 'visible' });
});
await journey('Visitor: find an agent by name', 'Offices → Charleston → advisors → Our people → every advisor and team member listed with a title', async () => {
  await pg.goto(U('/offices/charleston/')); const n = await pg.$$eval('.people .person', ps => ps.length); if (n !== 14) throw new Error('expected 14 advisors, saw ' + n);
  await pg.click('a.btn.ghost[href$="/people/"]'); await pg.waitForURL(/\/people\/$/); const all = await pg.$$eval('.person', ps => ps.map(p => p.querySelector('h3').textContent + ' | ' + p.querySelector('p').textContent));
  if (all.length !== 24) throw new Error('expected 24 people, saw ' + all.length); if (!all.some(t => t.startsWith('Denise Piper | Real Estate Advisor, Broker Associate'))) throw new Error('title mismatch');
});
await journey('Seller: find a stager or builder', 'Sell → preparation step → Partners → every partner has a phone and website', async () => {
  await pg.goto(U('/sell/')); await pg.click('a[href$="/partners/"]'); await pg.waitForURL(/\/partners\/$/);
  const n = await pg.$$eval('.hood', hs => hs.filter(h => h.querySelector('a[href^="tel:"]') && h.querySelector('a[href^="https://"]')).length); if (n !== 13) throw new Error('expected 13 partners with phone and site, saw ' + n);
});
await journey('Reader: journal subscribe', 'Journal → open the latest article → back → email → subscribe', async () => {
  await pg.goto(U('/journal/')); const n = await pg.$$eval('.post', ps => ps.length); if (n < 4) throw new Error('expected 4 articles, saw ' + n);
  await pg.click('.post h2 a'); await pg.waitForURL(/\/journal\/[a-z0-9-]+\/$/); const h = await pg.textContent('h1'); if (!/Market Perspective/.test(h)) throw new Error('wrong article ' + h);
  const ext = await pg.getAttribute('a.btn[rel=noopener]', 'href'); if (!/indigooakrealestate\.com/.test(ext)) throw new Error('no link to the original');
  await pg.goto(U('/journal/')); await pg.fill('#journal-subscribe-email', 'test@example.com'); await pg.click('form.lead button'); await pg.waitForSelector('form.lead.sent .done', { state: 'visible' });
});
await journey('Visitor: home hero opens on film, then alternates Charleston and Columbia', 'Home → video slide first, third dot shows Columbia caption', async () => {
  await pg.goto(U('/')); const v = await pg.$('#hero .slide.on video'); if (!v) throw new Error('no video in the first slide'); await pg.click('#hero .dots button:nth-child(3)'); const t = await pg.textContent('#hero-cap'); if (!/Columbia/.test(t)) throw new Error('caption ' + t);
});
await journey('Visitor: wrong address gets the 404 page', 'Open a path that does not exist', async () => {
  const r = await pg.goto(U('/communities/nowhere/')); if (r.status() !== 404) throw new Error('status ' + r.status()); const h = await pg.textContent('h1'); if (!/not found/i.test(h)) throw new Error(h);
});
const m = await ctx.browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const mp = await m.newPage();
await journey('Phone: search from the home page', 'Phone width → search card usable → Buy page', async () => {
  await mp.goto(U('/')); await mp.selectOption('#q-where', 'midlands'); await mp.click('.search button'); await mp.waitForURL(/region=midlands/);
  const w = await mp.evaluate(() => document.documentElement.scrollWidth); if (w > 390) throw new Error('horizontal overflow ' + w);
});
await journey('Phone: every nav item reachable', 'Phone width → nav scrolls → each link opens', async () => {
  for (const p of ['/buy/', '/sell/', '/communities/', '/offices/', '/journal/']) { await mp.goto(U('/')); await mp.click(`nav a[href$="${p}"]`); await mp.waitForURL(new RegExp(p.replace(/\//g, '\\/') + '$')); }
});
await journey('Site: no broken images, scripts or styles', 'Every page type loaded; every request answered', async () => {
  for (const p of ['/', '/buy/', '/sell/', '/communities/', '/communities/lowcountry/', '/communities/lowcountry/mount-pleasant/', '/offices/columbia/', '/journal/', '/verification/', '/relocation/', '/mockup/']) await pg.goto(U(p), { waitUntil: 'networkidle' });
  const real = bad.filter(x => !/nowhere/.test(x)); if (real.length) throw new Error(real.slice(0, 3).join('; '));
});
await b.close(); srv.close();
fs.writeFileSync('src/data/journeys.json', JSON.stringify({ checked: new Date().toISOString().slice(0, 10), results }, null, 2) + '\n');
console.table(results.map(r => ({ journey: r.name, status: r.status, note: r.note || '' })));
