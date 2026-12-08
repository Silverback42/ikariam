// Tests für die reinen Berechnungen und Parser. Start: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = (n) => JSON.parse(readFileSync(join(root, 'test/fixtures', n), 'utf8'));

// model.js und capture.js in einer Sandbox laden (ohne Browser).
const ctx = { IKM: {}, window: {}, location: { hostname: 'test', search: '' }, console };
vm.createContext(ctx);
for (const f of ['src/core/model.js', 'src/core/capture.js']) {
  vm.runInContext(readFileSync(join(root, f), 'utf8'), ctx, { filename: f });
}
const M = ctx.IKM.model;
const C = ctx.IKM.capture;
const HOUR = 3600 * 1000;
const T0 = 1_764_000_000_000;

const city = (over = {}) => ({
  id: '1', name: 'Test', updatedAt: T0,
  resources: { wood: 1000, wine: 500, marble: 0, crystal: 0, sulfur: 0 },
  max: { wood: 2000, wine: 2000, marble: 2000, crystal: 2000, sulfur: 2000 },
  production: { wood: 100, wine: 0, marble: 0, crystal: 0, sulfur: 0 },
  wineSpendings: 50,
  ...over,
});

test('Hochrechnung: Bestand wächst mit der Produktionsrate', () => {
  assert.equal(M.projectAmount(city(), 'wood', T0), 1000);
  assert.equal(M.projectAmount(city(), 'wood', T0 + 3 * HOUR), 1300);
  assert.equal(M.projectAmount(city(), 'wood', T0 + 1.5 * HOUR), 1150);
});

test('Hochrechnung: nie über die Lagergröße, nie unter 0', () => {
  assert.equal(M.projectAmount(city(), 'wood', T0 + 100 * HOUR), 2000);
  assert.equal(M.projectAmount(city(), 'wine', T0 + 100 * HOUR), 0);
});

test('Hochrechnung: Bestand über dem Lager bleibt stehen', () => {
  const c = city({ resources: { wood: 2500, wine: 0, marble: 0, crystal: 0, sulfur: 0 } });
  assert.equal(M.projectAmount(c, 'wood', T0 + 5 * HOUR), 2500);
});

test('Lager voll in', () => {
  assert.equal(M.hoursUntilFull(city(), 'wood', T0), 10);
  assert.equal(M.hoursUntilFull(city(), 'wood', T0 + 4 * HOUR), 6);
  assert.equal(M.hoursUntilFull(city(), 'wood', T0 + 20 * HOUR), 0);
  assert.equal(M.hoursUntilFull(city(), 'marble', T0), null, 'ohne Produktion nie voll');
  assert.equal(M.hoursUntilFull(city({ max: {} }), 'wood', T0), null, 'ohne Lagerangabe unbekannt');
});

test('Wein reicht noch', () => {
  assert.equal(M.netRate(city(), 'wine'), -50);
  assert.equal(M.wineHoursLeft(city(), T0), 10);
  assert.equal(M.wineHoursLeft(city(), T0 + 2 * HOUR), 8);
  const winery = city({ production: { wood: 0, wine: 80, marble: 0, crystal: 0, sulfur: 0 } });
  assert.equal(M.wineHoursLeft(winery, T0), null, 'Überschuss: kein Ende');
  assert.equal(M.netRate(winery, 'wine'), 30);
});

test('Veraltet-Markierung', () => {
  assert.equal(M.isStale(city(), T0 + 5 * HOUR, 6), false);
  assert.equal(M.isStale(city(), T0 + 7 * HOUR, 6), true);
  assert.equal(M.isStale({}, T0, 6), true);
});

test('Summen über alle Städte', () => {
  const t = M.totals([city(), city({ id: '2' }), { id: '3' }], T0 + HOUR);
  assert.equal(t.amount.wood, 2200);
  assert.equal(t.rate.wine, -100);
});

test('Formatierung (deutsch)', () => {
  assert.equal(M.formatNumber(1234567), '1.234.567');
  assert.equal(M.formatNumber(-1500.4), '-1.500');
  assert.equal(M.formatSigned(250), '+250');
  assert.equal(M.formatHours(0.5), '30 Min');
  assert.equal(M.formatHours(5.2), '5 Std 12 Min');
  assert.equal(M.formatHours(50), '2 T 2 Std');
  assert.equal(M.formatHours(null), '–');
  assert.equal(M.formatAge(T0 - 3 * HOUR, T0), 'vor 3 Std');
  assert.equal(M.num('12.345'), 12.345);
});

test('ikariam.model wird normalisiert (Produktion pro Sekunde -> pro Stunde)', () => {
  const h = C.normalizeHeader(fixture('model.json'));
  assert.equal(h.cityId, '1001');
  assert.deepEqual({ ...h.resources }, { wood: 18250, wine: 4120, marble: 9800, crystal: 2100, sulfur: 7600 });
  assert.equal(h.max.wood, 32000);
  assert.equal(h.production.wood, 1800);
  assert.equal(h.production.marble, 900);
  assert.equal(h.production.wine, 0);
  assert.equal(h.wineSpendings, 1260);
  assert.deepEqual([...h.cityList].map((c) => c.name), ['Athen', 'Sparta', 'Korinth'], 'nur eigene Städte');
  assert.equal(h.cityList[0].coords, '[50:50]');
});

test('AJAX-Antwort: Kopfdaten und Angriffshinweis werden gefunden', () => {
  const payload = fixture('ajax-update.json');
  const header = C.findWithKey(payload, 'currentResources');
  const h = C.normalizeHeader(header);
  assert.equal(h.cityId, '1002');
  assert.equal(h.production.wine, 360);
  assert.equal(h.resources.wood, 30500);
  const adv = C.findWithKey(payload, 'advisors');
  assert.equal(C.alertFromClass(adv.advisors.military.cssclass).active, true);
  assert.equal(C.alertFromClass('normalactive').active, false);
  assert.equal(C.alertFromClass('premium').active, false);
});

test('Fehlende Felder werden toleriert', () => {
  assert.equal(C.normalizeHeader({}), null);
  assert.equal(C.normalizeHeader(null), null);
  const h = C.normalizeHeader({ currentResources: { resource: '1200' }, maxResources: 5000 });
  assert.equal(h.resources.wood, 1200);
  assert.equal(h.resources.wine, 0, 'fehlender Wert -> 0');
  assert.equal(h.max.sulfur, 5000, 'eine Zahl gilt für alle Lager');
  assert.equal(h.cityId, null);
});

test('Debug-Export entfernt Sicherheitsschlüssel', () => {
  const s = C.sanitize(fixture('model.json'));
  assert.equal(s.actionRequest, '[entfernt]');
  assert.equal(s.currentResources.resource, 18250);
});

test('Gold: Bilanz pro Stunde aus Einnahmen, Unterhalt und Forschern', () => {
  const g = C.normalizeGold({ gold: '1234567.4', income: 4200, upkeep: -1500, scientistsUpkeep: -800, godGoldResult: 100, badTaxAccountant: 0 });
  assert.equal(g.amount, 1234567.4);
  assert.equal(g.net, 2000);
  assert.equal(C.normalizeGold({ currentResources: {} }), null);
  assert.equal(C.normalizeGold({ gold: '64,860,123' }).amount, 64860123);
  const gold = { amount: 1000, net: -100, updatedAt: T0 };
  assert.equal(M.projectGold(gold, T0 + 2 * HOUR), 800);
  assert.equal(M.goldHoursLeft(gold, T0), 10);
  assert.equal(M.goldHoursLeft({ amount: 5, net: 10, updatedAt: T0 }, T0), null);
  assert.equal(M.formatCompact(1234567), '1,23 Mio');
  assert.equal(M.formatCompact(12345), '12,3 Tsd');
});

test('Stadtansicht: Gebäude, Baustelle und freie Plätze', () => {
  const c = C.normalizeCityScreen(fixture('city-screen.json'));
  assert.equal(c.id, '1001');
  assert.equal(c.coords, '[50:50]');
  assert.equal(c.buildings.length, 12);
  assert.deepEqual(JSON.parse(JSON.stringify(c.free.map((f) => [f.pos, f.ground]))), [[2, 'shore'], [10, 'land']]);
  const wh = c.buildings.find((b) => b.type === 'warehouse');
  assert.equal(wh.busy, true);
  assert.equal(wh.level, 15);
  assert.equal(wh.pos, 4);
  assert.equal(c.buildings.find((b) => b.type === 'townHall').canUpgrade, true);
  const barracks = c.buildings.find((b) => b.type === 'barracks');
  assert.equal(barracks.busy, false, 'isBusy (Ausbildung) ist kein Ausbau');
  assert.equal(barracks.working, true);
  assert.equal(c.buildings.filter((b) => b.busy).length, 1);
  assert.equal(c.buildings.find((b) => b.type === 'embassy').name, 'Botschaft & Rat');
  assert.equal(C.normalizeCityScreen({ id: 1 }), null);
});

test('Inselansicht: Städte, Spieler, Status und freie Plätze', () => {
  const i = C.normalizeIslandScreen(fixture('island-screen.json'));
  assert.equal(i.name, 'Ithaka');
  assert.equal(i.coords, '[50:50]');
  assert.equal(i.resourceLevel, 18);
  assert.equal(i.tradegoodLevel, 14);
  assert.equal(i.free, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(i.slots.map((s) => [s.slot, s.name, s.ownerName, s.allyTag, s.state]))), [
    [0, 'Athen', 'Felix', 'OLY', ''], [2, 'Theben', 'Kleon', '', 'inactive'], [3, 'Delos', 'Perikles', 'SPQR', 'vacation'],
  ]);
});

test('Hafen-Timer: Abstand, Reisezeit und nächste Stadt', () => {
  const ctx2 = { IKM: { model: M, ui: { esc: (s) => String(s) } } };
  vm.createContext(ctx2);
  vm.runInContext(readFileSync(join(root, 'src/features/harbor.js'), 'utf8'), ctx2);
  const H = ctx2.IKM.harbor;
  assert.equal(H.distance('[50:50]', '[53:54]'), 5);
  assert.equal(H.distance('[50:50]', '[50:50]'), 0.5, 'gleiche Insel');
  assert.equal(H.distance('', '[1:1]'), null);
  assert.equal(H.travelMs(1, 60), 20 * 60000, '20 Min pro Insel bei Tempo 60');
  assert.equal(H.travelMs(5, 40), 150 * 60000);
  const world = {
    order: ['1', '2'],
    cities: { 1: { name: 'Athen', coords: '[50:50]' }, 2: { name: 'Sparta', coords: '[60:60]' } },
    harbors: { 99: { cityId: '99', name: 'Ziel', coords: '[58:60]', clearedAt: T0 } },
  };
  const n = H.nearestCity(world, '[58:60]');
  assert.equal(n.name, 'Sparta');
  assert.equal(n.dist, 2);
  const settings = { shipSpeed: 40, poseidon: 0, harborHours: 4, harborBuffer: 5 };
  const t = H.compute(world, world.harbors[99], settings, T0);
  assert.equal(t.returnAt, T0 + 4 * HOUR);
  assert.equal(t.travel, 60 * 60000, '2 Inseln bei Tempo 40 = 60 Min');
  assert.equal(t.sendBy, T0 + 4 * HOUR - 65 * 60000);
  assert.equal(t.state, 'ok');
  assert.equal(H.compute(world, world.harbors[99], settings, t.sendBy - 10 * 60000).state, 'soon');
  assert.equal(H.compute(world, world.harbors[99], settings, t.sendBy + 1).state, 'late');
  assert.equal(H.compute(world, world.harbors[99], settings, T0 + 5 * HOUR).state, 'back');
  assert.equal(H.urgency(world, settings, t.sendBy + 1), 'late');
  const pos5 = H.compute(world, world.harbors[99], { ...settings, poseidon: 5 }, T0);
  assert.equal(pos5.speed, 80, 'Dampframme mit Poseidon Stufe 5');
  assert.equal(pos5.travel, 30 * 60000);
  assert.equal(H.compute(world, world.harbors[99], { ...settings, poseidon: 1 }, T0).speed, 44);
  // Koordinaten aus einer gesehenen Insel nachschlagen
  const w2 = { ...world, harbors: { 7: { cityId: '7', name: 'X', clearedAt: T0 } }, foreign: { 7: { coords: '[50:51]' } } };
  assert.equal(H.compute(w2, w2.harbors[7], settings, T0).from.name, 'Athen');
});

test('Kampfbericht: Uhrzeit wird gelesen', () => {
  const t = C.parseGameTime('Kampf um Theben 07.12.2026 14:03:22');
  const d = new Date(t);
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()], [2026, 11, 7, 14, 3, 22]);
  assert.equal(new Date(C.parseGameTime('07.12.26 9:05')).getHours(), 9);
  assert.equal(new Date(C.parseGameTime('2026-12-07 14:03')).getDate(), 7);
  assert.equal(C.parseGameTime('kein Datum'), null);
});

test('Generalsansicht: Countdown-Text, Links ohne Sicherheitsschlüssel', () => {
  assert.equal(C.parseDuration('1T 2h 5m 3s'), ((24 + 2) * 3600 + 5 * 60 + 3) * 1000);
  assert.equal(C.parseDuration('2 Std. 5 Min.'), (2 * 3600 + 5 * 60) * 1000);
  assert.equal(C.parseDuration('-'), null);
  assert.equal(C.cleanViewLink('https://s1/index.php?view=embassyGeneralAttacksToAlly&cityId=5&position=9&actionRequest=abc&ajax=1', 'embassyGeneralAttacksToAlly'),
    '?view=embassyGeneralAttacksToAlly&cityId=5&position=9');
  assert.equal(C.cleanViewLink('https://s1/index.php', 'embassyGeneralAttacksToAlly'), '');
});

test('Generalsübersicht: Koordinaten, Gruppen und Kartenausschnitt', () => {
  const ctx2 = { IKM: { model: M, ui: { esc: (s) => String(s) } } };
  vm.createContext(ctx2);
  vm.runInContext(readFileSync(join(root, 'src/features/general.js'), 'utf8'), ctx2);
  const G = ctx2.IKM.general;
  const side = (player, city, cityId, coords = '') => ({ player, city, cityId, coords, islandId: null });
  const world = {
    cities: { 1: { id: '1', name: 'Athen', coords: '[50:50]' } }, order: ['1'],
    foreign: { 20: { coords: '[52:48]' } }, coords: { 30: '[55:47]' },
    general: {
      incoming: { updatedAt: T0, rows: [
        { arrival: T0 + 3600e3, mission: 'Plündern', units: 10, from: side('A', 'X', '20'), to: side('B', 'Troja', '30') },
        { arrival: null, mission: 'Seeschlacht', units: 5, from: side('A', 'X', '20'), to: side('B', 'Troja', '30') },
        { arrival: T0 + 600e3, mission: 'Besetzen', units: 99, from: side('C', 'Y', '40'), to: side('Felix', 'Athen', '1') },
      ] },
      outgoing: { updatedAt: T0, rows: [
        { arrival: T0 + 1200e3, mission: 'Plündern', units: 1, from: side('Felix', 'Athen', '1'), to: side('Z', 'Olymp', '50', '[60:52]') },
      ] },
    },
  };
  const ev = G.events(world);
  assert.equal(ev.length, 4);
  assert.equal(ev[0].from.key, '52:48');
  assert.equal(ev[0].to.key, '55:47');
  assert.equal(ev[2].from, null, 'unbekannte Herkunft');
  const gs = G.groups(ev);
  assert.deepEqual([...gs.map((g) => g.to.city)], ['Troja', 'Athen', 'Olymp']);
  assert.equal(gs[0].items[0].r.mission, 'Seeschlacht', 'laufender Kampf zuerst');
  const m = G.mapModel(world, ev);
  assert.equal(m.lines.length, 2, 'gleicher Weg nur einmal');
  assert.ok(m.box.x <= 50 && m.box.x + m.box.w >= 60 && m.box.w >= 12);
  assert.equal(G.countdown(T0 + 65e3, T0), '1:05');
  assert.equal(G.countdown(T0 + 3725e3, T0), '1:02:05');
  assert.equal(G.countdown(T0 - 1, T0), 'angekommen');
  assert.equal(G.activeIncoming(world, T0), 3);
  assert.equal(G.activeIncoming(world, T0 + 7 * HOUR), 0, 'alte Daten zählen nicht');
});
