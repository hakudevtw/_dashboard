// Reads the public sources for the daily digest with a real browser and prints JSON.
// Usage: NODE_PATH=$(npm root -g) node tools/fetch-sources.js
// Each source is independent: a failure becomes {error: "..."} and the rest still run.
const { chromium } = require('playwright');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const TICKERS = ['VOO', 'QQQM', 'SMH', 'IBIT'];
(async () => {
  const out = { fetched_at: new Date().toISOString() };
  const b = await chromium.launch();
  const ctx = await b.newContext({ userAgent: UA, locale: 'ja-JP' });
  const get = async (u) => { const r = await ctx.request.get(u, { timeout: 25000 }); return { s: r.status(), t: await r.text() }; };
  const page = async (u, fn, wait = 1500) => {
    const p = await ctx.newPage();
    try { await p.goto(u, { timeout: 25000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(wait); return await p.evaluate(fn); }
    finally { await p.close(); }
  };
  const run = async (k, f) => { try { out[k] = await f(); } catch (e) { out[k] = { error: String(e.message).split('\n')[0].slice(0, 120) }; } };
  const links = () => [...document.querySelectorAll('a')].map(a => [a.innerText.replace(/\s+/g, ' ').trim().slice(0, 140), a.href]).filter(x => x[0].length > 18);

  await run('fx_usd_jpy', async () => { const r = await get('https://api.frankfurter.dev/v1/latest?base=USD&symbols=JPY'); const j = JSON.parse(r.t); return { date: j.date, jpy: j.rates.JPY, source: 'frankfurter.dev' }; });
  await run('etfs', async () => {
    const res = {};
    for (const s of TICKERS) {
      const r = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${s}?range=5d&interval=1d`);
      const j = JSON.parse(r.t).chart.result[0]; const c = j.indicators.quote[0].close.filter(x => x != null);
      res[s] = { close: +c[c.length - 1].toFixed(2), prev: +c[c.length - 2].toFixed(2), pct: +(((c[c.length - 1] / c[c.length - 2]) - 1) * 100).toFixed(2), asof: new Date(j.meta.regularMarketTime * 1000).toISOString() };
    }
    return res;
  });
  await run('nhk', () => page('https://www.nhk.or.jp/rss/news/cat0.xml', () => [...document.querySelectorAll('item')].slice(0, 5).map(i => [i.querySelector('pubDate')?.textContent, i.querySelector('title')?.textContent, i.querySelector('link')?.textContent]), 300));
  await run('anthropic', async () => (await page('https://www.anthropic.com/news', links)).slice(0, 14));
  await run('openai', async () => (await page('https://openai.com/news/', links)).filter(x => /20\d\d年\d+月\d+日|20\d\d/.test(x[0])).slice(0, 10));
  await run('google_ai', async () => (await page('https://blog.google/technology/ai/', links)).slice(0, 16));
  await run('hn', async () => {
    const ids = JSON.parse((await get('https://hacker-news.firebaseio.com/v0/topstories.json')).t).slice(0, 20); const res = [];
    for (const id of ids) { const x = JSON.parse((await get(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)).t); res.push([x.score, x.title, x.url || `https://news.ycombinator.com/item?id=${id}`]); }
    return res;
  });
  await run('isa_press', async () => {
    const r = await get('https://www.moj.go.jp/isa/publications/press/press2026.html');
    if (r.s !== 200) return { error: 'status ' + r.s };
    const txt = r.t.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const start = txt.indexOf('のプレスリリース 2026年');
    const body = start >= 0 ? txt.slice(start) : txt;
    const rows = [...body.matchAll(/(20\d\d年\d+月\d+日)\s+(.+?)(?=\s20\d\d年\d+月\d+日|$)/g)].slice(0, 8).map(m => [m[1], m[2].trim().slice(0, 90)]);
    return rows.length ? { page: 'https://www.moj.go.jp/isa/publications/press/press2026.html', items: rows } : { error: 'could not parse list' };
  });
  await b.close();
  console.log(JSON.stringify(out, null, 1));
})();
