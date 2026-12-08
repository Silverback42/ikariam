// Lädt das gebaute Userscript in eine nachgestellte Ikariam-Seite und macht
// Handy-Screenshots (Pixel 7). Start: npm run preview
// Prüft: Panel öffnet sich, Karten stimmen, AJAX-Update wird übernommen,
// Militär wird erfasst, Viewport-Schalter entfernt das seitliche Scrollen.
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.env.SHOT_DIR || join(root, 'docs', 'screenshots');
mkdirSync(out, { recursive: true });

const read = (p) => readFileSync(join(root, p), 'utf8');
const ORIGIN = 'https://s1-de.ikariam.gameforge.com';
const model = JSON.parse(read('test/fixtures/model.json'));
const page = read('test/fixtures/mock-page.html')
  .replace('__MODEL__', JSON.stringify(model))
  .replace('__CITY__', read('test/fixtures/city-screen.json'));
const islandResponse = JSON.stringify([['updateBackgroundData', JSON.parse(read('test/fixtures/island-screen.json'))]]);
const script = read('dist/ikariam-mobile.user.js');
const ajax = read('test/fixtures/ajax-update.json');
const militaryHtml = read('test/fixtures/military.html');
const militaryResponse = JSON.stringify([
  ['updateGlobalData', JSON.parse(ajax)[0][1]],
  ['changeView', ['cityMilitary', militaryHtml, {}]],
]);

// Generalsansicht: Zeiten relativ zu jetzt (Sekunden wie im Countdown-Skript)
const generalHtml = (file) => {
  const now = Math.floor(Date.now() / 1000);
  const ends = { A: 25 * 60, B: 70 * 60, C: 40 * 60, D: 2 * 3600 + 5 * 60, E: 3 * 3600 };
  let html = read('test/fixtures/' + file).replace(/__NOW__/g, String(now));
  for (const [k, v] of Object.entries(ends)) html = html.replace(`__END_${k}__`, String(now + v));
  return html;
};

const browser = await chromium.launch();
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FEHLER', name + ': ' + e.message]); }
};

async function run(colorScheme) {
  const context = await browser.newContext({ ...devices['Pixel 7'], colorScheme });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  const p = await context.newPage();
  p.on('pageerror', (e) => results.push(['FEHLER', 'Seitenfehler: ' + e.message]));
  await p.route(ORIGIN + '/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/__ikariam-mobile.user.js') return route.fulfill({ body: script, contentType: 'text/javascript' });
    if (url.searchParams.get('mock') === 'switch') return route.fulfill({ body: ajax, contentType: 'application/json' });
    if (url.searchParams.get('mock') === 'military') return route.fulfill({ body: militaryResponse, contentType: 'application/json' });
    if (url.searchParams.get('mock') === 'long') {
      const rows = Array.from({ length: 120 }, (_, i) => `<p>Kampfbericht ${i + 1}</p>`).join('');
      return route.fulfill({ body: JSON.stringify([['changeView', ['militaryAdvisor', rows, {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'real') {
      const n = Number(url.searchParams.get('rows') || 60);
      const rows = Array.from({ length: n }, (_, i) => `<p>Truppenbewegung ${i + 1}</p>`).join('');
      return route.fulfill({ body: JSON.stringify([['changeView', ['realLong', rows, {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'report') {
      // Kampfbericht: vor 145 Min gewonnen, Ziel Megara [53:54] (5 Inseln von Athen)
      const d = new Date(Date.now() - 145 * 60000);
      const p2 = (n) => String(n).padStart(2, '0');
      const when = `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
      const html = `<div id="militaryAdvisorReportView"><h3>Seeschlacht vor <a href="?view=island&islandId=321&cityId=5555">Megara</a> [53:54]</h3>
        <p class="date">${when}</p><p>Angreifer: Felix aus <a href="?view=city&cityId=1001">Athen</a></p>
        <p class="result">Du hast die Schlacht gewonnen!</p></div>`;
      return route.fulfill({ body: JSON.stringify([['changeView', ['militaryAdvisorReportView', html, {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'defense') {
      const html = `<div><h3>Kampf um <a href="?view=city&cityId=1002">Sparta</a></h3><p>07.12.2026 10:00:00</p>
        <p>Angreifer aus <a href="?view=island&cityId=8888">Böse Stadt</a></p><p>gewonnen</p></div>`;
      return route.fulfill({ body: JSON.stringify([['changeView', ['militaryAdvisorReportView', html, {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'general-in') {
      return route.fulfill({ body: JSON.stringify([['changeView', ['embassyGeneralAttacksToAlly', generalHtml('general-to-ally.html'), {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'general-out') {
      return route.fulfill({ body: JSON.stringify([['changeView', ['embassyGeneralAttacksFromAlly', generalHtml('general-from-ally.html'), {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'members') {
      return route.fulfill({ body: JSON.stringify([['changeView', ['allyMemberList', read('test/fixtures/ally-members.html'), {}]]]), contentType: 'application/json' });
    }
    if (url.searchParams.get('mock') === 'island') return route.fulfill({ body: islandResponse, contentType: 'application/json' });
    return route.fulfill({ body: page, contentType: 'text/html' });
  });
  await p.goto(ORIGIN + '/index.php');
  await p.waitForFunction(() => window.IkariamMobile);
  const shot = (n) => p.screenshot({ path: join(out, `${n}${colorScheme === 'dark' ? '-dunkel' : ''}.png`) });
  const root = p.locator('#ikariam-mobile-root');

  if (colorScheme === 'light') await shot('0-seite-ohne-anpassung');

  await check(`[${colorScheme}] Button ist mindestens 44px groß (auf dem Bildschirm)`, async () => {
    const size = await p.evaluate(() => {
      const fab = document.querySelector('#ikariam-mobile-root').shadowRoot.querySelector('.fab');
      const r = fab.getBoundingClientRect();
      const vv = window.visualViewport;
      return (r.width / vv.width) * screen.width; // Breite in Geräte-CSS-Pixeln
    });
    assert.ok(size >= 44, 'Button nur ' + size.toFixed(1) + 'px');
  });

  await check(`[${colorScheme}] Gold steht über dem Button`, async () => {
    const chip = root.locator('.gold-chip');
    assert.ok(await chip.isVisible(), 'Gold-Chip fehlt');
    const text = await chip.innerText();
    assert.match(text, /1,23 Mio/);
    assert.match(text, /\+1\.900\/Std/);
  });

  await root.locator('.fab').click();
  await check(`[${colorScheme}] In der Stadtansicht öffnet sich das Gebäude-Raster`, async () => {
    await root.locator('.panel').waitFor({ state: 'visible' });
    assert.equal(await root.locator('[data-tab="city"]').getAttribute('aria-selected'), 'true');
    assert.equal(await root.locator('.b-tile:not(.free)').count(), 12);
    assert.equal(await root.locator('.b-tile.free').count(), 2);
    assert.equal(await root.locator('.b-tile.is-busy').count(), 1, 'nur das Lagerhaus ist im Bau');
    assert.match(await root.locator('.b-tile').filter({ hasText: 'Kaserne' }).innerText(), /bildet aus/);
    const wh = root.locator('.b-tile').filter({ hasText: 'Lagerhaus' });
    assert.match(await wh.innerText(), /Ausbau/);
    assert.match(await root.locator('.busy-line').innerText(), /Lagerhaus → Stufe 16/);
    const noHScroll = await p.evaluate(() => {
      const c = document.querySelector('#ikariam-mobile-root').shadowRoot.querySelector('.content');
      return c.scrollWidth <= c.clientWidth + 1;
    });
    assert.ok(noHScroll, 'Raster scrollt seitlich');
  });
  await shot('7-stadt');

  await check(`[${colorScheme}] Tipp auf ein Gebäude klickt das Gebäude im Spiel`, async () => {
    await root.locator('.b-tile').filter({ hasText: 'Lagerhaus' }).click();
    assert.equal(await p.evaluate(() => window.__clicked), 'pos4');
    assert.ok(!(await root.locator('.panel').isVisible()), 'Panel sollte zu sein');
  });

  await check(`[${colorScheme}] Inselansicht wird zur Städteliste`, async () => {
    await p.evaluate(() => window.mockAjax('/index.php?mock=island'));
    await p.waitForTimeout(400);
    await root.locator('.fab').click();
    assert.equal(await root.locator('[data-tab="island"]').getAttribute('aria-selected'), 'true');
    const rows = await root.locator('.i-row .b-name').allInnerTexts();
    assert.deepEqual(rows.map((r) => r.replace(/\s*meine$/, '').trim()), ['Athen', 'Theben', 'Delos']);
    assert.match(await root.locator('.i-row').nth(1).innerText(), /inaktiv/);
    assert.match(await root.locator('.b-grid').innerText(), /Sägewerk[\s\S]*18/);
  });
  await shot('8-insel');

  await check(`[${colorScheme}] Tipp auf eine Stadt klickt die Stadt auf der Insel`, async () => {
    await root.locator('.i-row').filter({ hasText: 'Theben' }).click();
    assert.equal(await p.evaluate(() => window.__clicked), 'loc2');
  });

  await root.locator('.fab').click();
  await root.locator('[data-tab="resources"]').click();
  await check(`[${colorScheme}] Panel öffnet sich mit Ressourcen-Karten`, async () => {
    await root.locator('.panel').waitFor({ state: 'visible' });
    const gold = await root.locator('.gold-card').innerText();
    assert.match(gold, /1\.234\.567/);
    assert.match(gold, /Forscher/);
    const names = await root.locator('.card:not(.gold-card) .city-name').allInnerTexts();
    assert.deepEqual(names.map((n) => n.replace(/\s*aktuell$/, '').trim()), ['Athen', 'Sparta', 'Korinth']);
    const athen = root.locator('.card').filter({ hasText: 'Athen' });
    assert.match(await athen.innerText(), /18\.250/);
    assert.match(await athen.innerText(), /\+1\.800\/Std/);
    assert.match(await athen.innerText(), /reicht 3 Std/);
  });
  await shot('1-ressourcen');

  await check(`[${colorScheme}] Simulierte AJAX-Antwort aktualisiert Sparta und zeigt den Angriff`, async () => {
    await root.locator('[data-action="close"]').click();
    await p.evaluate(() => window.mockAjax('/index.php?mock=switch'));
    await p.waitForTimeout(400);
    await root.locator('.fab').click();
    await root.locator('[data-tab="resources"]').click();
    const sparta = root.locator('.card').filter({ hasText: 'Sparta' });
    assert.match(await sparta.innerText(), /30\.500/);
    assert.match(await sparta.innerText(), /aktuell/);
    assert.ok(await root.locator('.alert-banner.show').isVisible(), 'Angriffs-Banner fehlt');
    assert.ok(await sparta.locator('.fill-full').count() >= 1, 'Holz bei 95 % sollte rot sein');
  });
  await shot('2-nach-stadtwechsel-angriff');

  await check(`[${colorScheme}] Militär wird aus der Truppenansicht erfasst`, async () => {
    await p.evaluate(() => window.mockAjax('/index.php?mock=military'));
    await p.waitForTimeout(400);
    await root.locator('[data-tab="military"]').click();
    const sparta = root.locator('.card').filter({ hasText: 'Sparta' });
    const text = await sparta.innerText();
    assert.match(text, /Hoplit\s*120/);
    assert.match(text, /Bogenschütze\s*1\.250/);
    assert.match(text, /Rammschiff\s*8/);
    assert.doesNotMatch(text, /Schwertkämpfer/, 'Einheiten mit 0 werden ausgeblendet');
  });
  await shot('3-militaer');

  await check(`[${colorScheme}] Kampfbericht startet den Hafen-Timer mit Reisezeit von der nächsten Stadt`, async () => {
    await root.locator('[data-action="close"]').click();
    await p.evaluate(() => window.mockAjax('/index.php?mock=defense'));
    await p.evaluate(() => window.mockAjax('/index.php?mock=report'));
    await p.waitForTimeout(400);
    assert.ok(await root.locator('.fab.harbor-soon').count() === 1, 'Hafen-Hinweis am Button fehlt');
    await root.locator('.fab').click();
    assert.equal(await root.locator('[data-tab="harbor"]').getAttribute('aria-selected'), 'true', 'öffnet nicht die Häfen');
    const cards = root.locator('.card.hb');
    assert.equal(await cards.count(), 1, 'Verteidigung darf keinen Timer starten');
    const text = await cards.first().innerText();
    assert.match(text, /Megara/);
    assert.match(text, /bald losschicken/);
    assert.match(text, /in 15 Min/);
    assert.match(text, /Von Athen \[50:50\]: ~1 Std 15 Min Fahrt \(Tempo 40 \+ Poseidon St\. 5 = 80\)/);
    assert.match(text, /Kampfbericht/);
  });
  await shot('9-haefen');

  await check(`[${colorScheme}] Generalsübersicht: Angriffe auf Karte und Liste`, async () => {
    await root.locator('[data-tab="general"]').click();
    assert.match(await root.locator('.content').innerText(), /Generalsansicht/, 'Hinweis ohne Daten fehlt');
    await root.locator('[data-action="close"]').click();
    await p.evaluate(() => window.mockAjax('/index.php?mock=members'));
    await p.evaluate(() => window.mockAjax('/index.php?view=embassyGeneralAttacksToAlly&cityId=1001&position=9&actionRequest=geheim123&ajax=1&mock=general-in'));
    await p.evaluate(() => window.mockAjax('/index.php?mock=general-out'));
    await p.waitForTimeout(400);
    await root.locator('.fab').click();
    await root.locator('[data-tab="general"]').click();
    assert.ok(await root.locator('[data-tab="general"].urgent').count() === 1, 'Tab-Hinweis fehlt');
    assert.match(await root.locator('.g-chip').nth(1).innerText(), /Auf uns\s*3/);
    assert.match(await root.locator('.g-chip').nth(2).innerText(), /Von uns\s*3/);
    const cards = root.locator('.g-card');
    assert.equal(await cards.count(), 4, 'Gruppen: Troja, Sparta, Olymp, Unterwelt');
    const first = await cards.first().innerText();
    assert.match(first, /Troja/);
    assert.match(first, /\[54:47\]/, 'Koordinaten aus der Mitgliederliste');
    assert.match(first, /Seeschlacht[\s\S]*Plündern/, 'laufender Kampf zuerst');
    assert.match(first, /Kleon \(Theben\) \[50:50\]/, 'Angreifer-Koordinaten aus der Insel');
    assert.match(await cards.nth(1).innerText(), /Sparta[\s\S]*1\.500 Einh/);
    assert.match(await root.locator('.g-card.outgoing').last().innerText(), /Unterwelt\) \[\?\]/);
    assert.equal(await root.locator('.g-dot.incoming').count(), 2);
    assert.equal(await root.locator('.g-line').count(), 5, 'doppelte Wege nur einmal');
    const t1 = await root.locator('[data-end]').first().innerText();
    await p.waitForTimeout(2200);
    assert.notEqual(await root.locator('[data-end]').first().innerText(), t1, 'Countdown läuft nicht');
    assert.match(await root.locator('a.btn[href*="embassyGeneralAttacksToAlly"]').getAttribute('href'), /position=9/);
    assert.doesNotMatch(await root.locator('a.btn[href*="embassyGeneralAttacksToAlly"]').getAttribute('href'), /geheim|ajax/);
  });
  await shot('10-general');

  await check(`[${colorScheme}] Generalsübersicht: Tipp auf Insel filtert`, async () => {
    await root.locator('.g-pt[data-key="60:52"]').click();
    assert.equal(await root.locator('.g-card').count(), 1);
    assert.match(await root.locator('.g-card').innerText(), /Olymp[\s\S]*Hektor[\s\S]*Felix/);
    await root.locator('[data-action="gen-dir"][data-dir="incoming"]').click();
    assert.equal(await root.locator('.g-card.outgoing').count(), 0);
    await root.locator('[data-action="gen-dir"][data-dir="outgoing"]').click();
    assert.doesNotMatch(await root.locator('.content').innerText(), /Station fleets/, 'Stationierungen standardmäßig aus');
    await root.locator('input[data-action="gen-support"]').click();
    assert.match(await root.locator('.content').innerText(), /Station fleets/);
    assert.match(await root.locator('.g-chip').nth(2).innerText(), /Von uns\s*4/);
    await root.locator('input[data-action="gen-support"]').click();
    await root.locator('[data-action="gen-dir"][data-dir="all"]').click();
  });

  await root.locator('[data-tab="settings"]').click();
  await check(`[${colorScheme}] Debug-Export ohne Sicherheitsschlüssel`, async () => {
    await root.locator('[data-action="copy-debug"]').click();
    await p.waitForTimeout(200);
    const text = await root.locator('textarea.debug').inputValue();
    assert.match(text, /currentResources/);
    assert.doesNotMatch(text, /geheim123|neu456/);
  });
  await shot('4-einstellungen');

  if (colorScheme === 'light') {
    await check('Unter dem Spiel ist es nicht mehr weiß', async () => {
      const bg = await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
      assert.notEqual(bg, 'rgb(255, 255, 255)');
    });
    await check('Viewport-Schalter: kein seitliches Scrollen mehr', async () => {
      await root.locator('[data-setting="fitViewport"]').check();
      await p.waitForTimeout(600);
      const after = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(after <= 1, 'immer noch ' + after + 'px seitlich scrollbar');
      const meta = await p.evaluate(() => document.querySelector('meta[name=viewport]')?.content);
      assert.match(meta || '', /^width=1100\b/, 'Viewport-Tag: ' + meta);
      assert.match(meta || '', /minimum-scale=0\.3/, 'Rauszoomen nicht begrenzt: ' + meta);
    });
    await root.locator('[data-action="close"]').click();
    await p.waitForTimeout(1500);
    await check('Eingabefeld: Zoom wird festgehalten und danach freigegeben', async () => {
      const meta = () => p.evaluate(() => document.querySelector('meta[name=viewport]').content);
      await p.locator('#mockTroops').tap();
      assert.match(await meta(), /maximum-scale=0\.3\d*, user-scalable=no/, 'beim Tippen: ' + await meta());
      await p.locator('#mockTroops').fill('100');
      await p.locator('#mockSendBtn').tap();
      await p.waitForTimeout(600);
      const after = await meta();
      assert.doesNotMatch(after, /maximum-scale|user-scalable=no/, 'nach dem Absenden: ' + after);
      assert.match(after, /minimum-scale=0\.3/);
    });
    const winBox = () => p.evaluate(() => ({ bottom: document.getElementById('templateView').getBoundingClientRect().bottom,
      h: window.innerHeight, scroll: document.querySelector('#templateView .mainContentScroll').clientHeight }));
    await check('Kurzes Fenster bleibt kurz', async () => {
      const r = await winBox();
      assert.ok(r.scroll <= 300, 'Scrollbereich unnötig verlängert: ' + r.scroll);
    });
    await p.evaluate(() => window.mockAjax('/index.php?mock=long'));
    await p.waitForTimeout(1600);
    await check('Langes Fenster reicht bis zum Bildschirmende und scrollt', async () => {
      const r = await winBox();
      assert.ok(r.bottom > r.h - 60 && r.bottom <= r.h - 30, 'Fensterunterkante ' + r.bottom + ' von ' + r.h);
    });
    await shot('5-seite-angepasst');
    const realBox = () => p.evaluate(() => {
      const box = document.querySelector('#templateView .mainContentBox');
      const sc = box.querySelector('.mainContentScroll');
      return { bottom: box.getBoundingClientRect().bottom, scroll: sc.clientHeight, h: window.innerHeight };
    });
    await p.evaluate(() => window.mockAjax('/index.php?mock=real&rows=150'));
    await p.waitForTimeout(1600);
    await check('Echter Aufbau (Truppenbewegungen): langes Fenster reicht bis unten', async () => {
      const r = await realBox();
      assert.ok(r.bottom > r.h - 60 && r.bottom <= r.h - 30, 'Fensterunterkante ' + r.bottom + ' von ' + r.h);
    });
    await p.evaluate(() => window.mockAjax('/index.php?mock=real&rows=30'));
    await p.waitForTimeout(1600);
    await check('Echter Aufbau: mittleres Fenster nur so lang wie der Inhalt', async () => {
      const r = await realBox();
      const content = await p.evaluate(() => document.querySelector('#templateView .mainContent').offsetHeight);
      assert.ok(r.scroll > 460 && r.scroll >= content && r.scroll <= content + 30, 'Scrollbereich ' + r.scroll + ', Inhalt ' + content);
    });
    await p.evaluate(() => window.mockAjax('/index.php?mock=real&rows=5'));
    await p.waitForTimeout(1600);
    await check('Echter Aufbau: kurzes Fenster bleibt wie im Spiel', async () => {
      const r = await realBox();
      assert.ok(r.scroll <= 460, 'Scrollbereich ' + r.scroll);
    });
    await p.evaluate(() => window.mockAjax('/index.php?mock=military'));
    await p.waitForTimeout(1600);
    await check('Fenster wird wieder kurz, wenn der Inhalt kürzer wird', async () => {
      const r = await winBox();
      assert.ok(r.scroll <= 300, 'bleibt verlängert: ' + r.scroll);
    });
    await check('Panel bleibt nach dem Anpassen lesbar groß', async () => {
      await root.locator('.fab').click();
      await root.locator('[data-tab="resources"]').click();
      const fontPx = await p.evaluate(() => {
        const sr = document.querySelector('#ikariam-mobile-root').shadowRoot;
        const el = sr.querySelector('.city-name');
        const r = el.getBoundingClientRect();
        return (r.height / window.visualViewport.width) * screen.width;
      });
      assert.ok(fontPx >= 18, 'Stadtname nur ' + fontPx.toFixed(1) + 'px hoch');
    });
    await shot('6-panel-nach-anpassung');
  }
  await context.close();
}

await run('light');
await run('dark');
await browser.close();

for (const [s, m] of results) console.log(`${s.padEnd(6)} ${m}`);
console.log(`Screenshots: ${out}`);
if (results.some(([s]) => s !== 'ok')) process.exit(1);
