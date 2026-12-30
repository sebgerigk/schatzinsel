// Bildschirmfotos und kurzer Durchlauf des Entwurfs. Aufruf: node shoot.js [Zielordner] (Server auf Port 8137)
const { chromium } = require('playwright');
const OUT = process.argv[2] || __dirname, URL = 'http://localhost:8137/docs/mockups/europa/index.html';
const SIZE = { quer: [1194, 834], hoch: [834, 1194] };
const JOBS = [
  ['1-hoch', 1, 1900], ['1-frage', 1, 'frage'], ['1-hilfe', 1, 'hoch-hilfe'], ['2-puzzle', 2, 'frage'], ['3-puzzle-fehler', 3, 'hilfe'], ['4-nachbarn', 4, 'drei'], ['4-fertig', 4, 'fertig'],
  ['5-reise', 5, 'frage'], ['5-zuweit', 5, 'zuweit'], ['7-ziel', 7, 'ziel'], ['8-wahl', 8, 'frage'], ['8-kosovo', 8, 'kosovo'],
];
(async () => {
  const b = await chromium.launch();
  setTimeout(() => { console.log('Zeit abgelaufen'); process.exit(1); }, 80000).unref();
  await Promise.all(Object.entries(SIZE).flatMap(([lage, [width, height]]) => JOBS.filter(j => lage === 'quer' || ['2-puzzle', '5-reise', '8-wahl'].includes(j[0])).map(async ([name, nr, was]) => {
    const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log(name, lage, 'FEHLER', e.message));
    await p.route('**/assets/audio/index.json', r => r.fulfill({ json: {} }));
    await p.addInitScript(() => { speechSynthesis.speak = u => setTimeout(() => u.onend && u.onend(), 350); speechSynthesis.cancel = () => {}; });
    await p.goto(`${URL}?aufgabe=${nr}`); await p.waitForSelector('.start'); await p.click('.start', { force: true });
    const w = ms => p.waitForTimeout(ms), tip = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('fehlt ' + s); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, s);
    if (typeof was === 'number') await w(was);
    else {
      await w(nr === 1 ? 9500 : 1500);
      const land = async (k, ms = 700) => { await tip(`.eu-land[data-land=${k}]`); await w(ms); };
      if (was === 'hoch-hilfe') for (let i = 0; i < 2; i++) { await tip('.eu-kreis:not(.no):not([data-land=CHE])'); await w(900); }
      if (was === 'hilfe') for (const k of ['PRT', 'GBR']) { await tip(`.eu-luecke[data-land=${k}] .loch`); await w(900); }
      if (was === 'drei') { await land('FRA'); await land('BEL', 900); await land('ITA'); }
      if (was === 'fertig') for (const k of ['FRA', 'ITA', 'AUT', 'DEU']) await land(k, k === 'DEU' ? 500 : 700);
      if (was === 'zuweit') for (let i = 0; i < 2; i++) { await tip('.eu-ziel circle'); await w(900); }
      if (was === 'ziel') { const z = await p.evaluate(() => document.querySelector('.eu-ziel').dataset.land); for (const k of { ROU: ['AUT', 'HUN', 'ROU'], PRT: ['FRA', 'ESP', 'PRT'], HRV: ['ITA', 'SVN', 'HRV'] }[z]) await land(k, 1700); }
      if (was === 'kosovo') { await tip('.eu-flagge[data-wahl=TUR]'); await w(3600); await tip('.eu-flagge[data-wahl=KOS]'); await w(2100); }
    }
    await p.screenshot({ path: `${OUT}/${name}-${lage}.png` }); await p.close();
  })));
  await b.close();
})();
