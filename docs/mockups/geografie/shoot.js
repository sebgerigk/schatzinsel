// Screenshots der Entwürfe: node docs/mockups/geografie/shoot.js (Server: python3 tools/serve.py 8137)
const { chromium } = require('playwright');
const path = require('path');
const SIZES = [['11-quer', 1194, 834], ['11-hoch', 834, 1194], ['13-quer', 1376, 1032], ['13-hoch', 1032, 1376]];
const VIEWS = ['map', 'island', 'vonoben', 'weg', 'tiere'];
(async () => {
  const b = await chromium.launch();
  const only = process.argv[2];
  for (const [name, w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), reducedMotion: 'reduce' });
    for (const v of VIEWS) {
      if (only && v !== only) continue;
      await p.goto(`http://localhost:8137/docs/mockups/geografie/mockup.html?view=${v}`);
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(__dirname, `${v}-${name}.png`) });
    }
    await p.close();
  }
  await b.close();
})();
