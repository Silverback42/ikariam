/*
 * Hafen-Timer: Nach einem gewonnenen Kampf um einen Hafen kommen dort
 * verbliebene Schiffe (z. B. Tender) nach einigen Stunden zurück. Der Timer
 * zeigt pro Zielstadt, wann sie zurück sind und wann du spätestens ein Schiff
 * von deiner nächstgelegenen Stadt losschicken musst. Nur Anzeige: losschicken
 * musst du selbst.
 *
 * Reisezeit nach Ikariam-Formel: 20 Minuten pro Insel-Abstand bei Tempo 60,
 * also Minuten = Abstand × 1200 / Tempo. Gleiche Insel zählt als Abstand 0,5.
 */
IKM.harbor = (function () {
  'use strict';

  var M = IKM.model;
  var esc = function (s) { return IKM.ui.esc(s); };
  var HOUR = 3600 * 1000;
  var MIN = 60 * 1000;
  var SOON_MIN = 30;
  // Poseidons Brunnen: Tempo-Bonus für Kriegs- und Handelsschiffe je Stufe
  var POSEIDON = [0, 0.1, 0.3, 0.5, 0.7, 1.0]; // so viele Minuten vor „losschicken bis“ wird es orange

  function parseCoords(c) {
    var m = /\[?\s*(\d{1,3})\s*:\s*(\d{1,3})\s*\]?/.exec(String(c || ''));
    return m ? { x: +m[1], y: +m[2] } : null;
  }

  /** Abstand in Inseln, gleiche Insel = 0,5. null bei fehlenden Koordinaten. */
  function distance(a, b) {
    a = parseCoords(a); b = parseCoords(b);
    if (!a || !b) return null;
    var d = Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
    return d === 0 ? 0.5 : d;
  }

  /** Reisezeit in Millisekunden. */
  function travelMs(dist, speed) {
    if (dist === null || dist === undefined || !(speed > 0)) return null;
    return Math.round(dist * 1200 / speed * MIN);
  }

  /** Eigene Stadt mit dem kürzesten Weg zu den Koordinaten. */
  function nearestCity(world, coords) {
    var best = null;
    (world.order || []).forEach(function (id) {
      var c = world.cities[id];
      if (!c) return;
      var d = distance(c.coords, coords);
      if (d === null) return;
      if (!best || d < best.dist) best = { id: id, name: c.name, coords: c.coords, dist: d };
    });
    return best;
  }

  /** Zielkoordinaten: aus dem Bericht, sonst aus gesehenen Inseln. */
  function targetCoords(world, h) {
    if (h.coords) return h.coords;
    var f = world.foreign && world.foreign[h.cityId];
    if (f && f.coords) return f.coords;
    if (h.islandId && world.islands && world.islands[h.islandId]) return world.islands[h.islandId];
    return '';
  }

  /**
   * Rechnet einen Timer aus. state: 'ok' | 'soon' | 'late' (losschicken-Zeit
   * vorbei, Schiffe aber noch nicht zurück) | 'back' (Schiffe zurück).
   */
  function compute(world, h, settings, now) {
    var hours = M.num(settings.harborHours) || 4;
    var base = M.num(settings.shipSpeed) || 40;
    var pos = POSEIDON[M.num(settings.poseidon)] || 0;
    var speed = base * (1 + pos);
    var buffer = M.num(settings.harborBuffer) * MIN;
    var coords = targetCoords(world, h);
    var from = coords ? nearestCity(world, coords) : null;
    var travel = from ? travelMs(from.dist, speed) : null;
    var returnAt = h.clearedAt + hours * HOUR;
    var sendBy = travel !== null ? returnAt - travel - buffer : returnAt - buffer;
    var state = 'ok';
    if (now >= returnAt) state = 'back';
    else if (now >= sendBy) state = 'late';
    else if (sendBy - now <= SOON_MIN * MIN) state = 'soon';
    return { coords: coords, from: from, travel: travel, returnAt: returnAt, sendBy: sendBy, state: state, speed: speed, base: base, poseidon: M.num(settings.poseidon) };
  }

  function list(world, settings, now) {
    var hs = world.harbors || {};
    return Object.keys(hs).map(function (k) {
      return { h: hs[k], t: compute(world, hs[k], settings, now) };
    }).sort(function (a, b) {
      var ra = a.t.state === 'back' ? 1 : 0, rb = b.t.state === 'back' ? 1 : 0;
      return ra - rb || (ra ? b.t.returnAt - a.t.returnAt : a.t.sendBy - b.t.sendBy);
    });
  }

  /** Für den runden Button: 'late' oder 'soon', wenn ein Timer drängt. */
  function urgency(world, settings, now) {
    var out = null;
    list(world, settings, now).forEach(function (e) {
      if (e.t.state === 'late') out = 'late';
      else if (e.t.state === 'soon' && !out) out = 'soon';
    });
    return out;
  }

  function clock(ts, now) {
    var d = new Date(ts);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var t = p(d.getHours()) + ':' + p(d.getMinutes());
    var today = new Date(now);
    if (d.toDateString() === today.toDateString()) return t;
    var tomorrow = new Date(now + 24 * HOUR);
    if (d.toDateString() === tomorrow.toDateString()) return 'morgen ' + t;
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '. ' + t;
  }

  function inText(ms) {
    if (ms <= 0) return 'jetzt';
    return 'in ' + M.formatHours(ms / HOUR);
  }

  function islandLink(world, h) {
    var f = world.foreign && world.foreign[h.cityId];
    var island = h.islandId || (f && f.islandId);
    return island ? '?view=island&islandId=' + encodeURIComponent(island) + '&cityId=' + encodeURIComponent(h.cityId) :
      '?view=island&cityId=' + encodeURIComponent(h.cityId);
  }

  var LABEL = { ok: '', soon: 'bald losschicken', late: 'jetzt losschicken!', back: 'Schiffe zurück' };

  function card(world, e, now) {
    var h = e.h, t = e.t;
    var f = world.foreign && world.foreign[h.cityId];
    var owner = f && f.owner ? f.owner : '';
    var main;
    if (t.state === 'back') {
      main = '<div class="hb-main">Schiffe sind seit ' + esc(clock(t.returnAt, now)) + ' zurück</div>';
    } else {
      main = '<div class="hb-main">Losschicken bis <strong>' + esc(clock(t.sendBy, now)) + '</strong> ' +
        '<span class="hb-in">(' + esc(inText(t.sendBy - now)) + ')</span></div>' +
        '<div class="hb-line">Schiffe zurück um ' + esc(clock(t.returnAt, now)) + ' (' + esc(inText(t.returnAt - now)) + ')</div>';
    }
    var route = t.from ?
      '<div class="hb-line">Von <b>' + esc(t.from.name) + '</b> ' + esc(t.from.coords) + ': ~' +
        esc(M.formatHours(t.travel / HOUR)) + ' Fahrt (Tempo ' + t.base +
        (t.poseidon ? ' + Poseidon St. ' + t.poseidon + ' = ' + Math.round(t.speed) : '') + ')</div>' :
      '<div class="hb-line warn">Reisezeit unbekannt: Öffne einmal die Insel dieser Stadt.</div>';
    var src = 'Geräumt ' + clock(h.clearedAt, now) +
      (h.source === 'manual' ? ' (von Hand)' : (h.exactTime ? ' (Kampfbericht)' : ' (Bericht ohne Uhrzeit, Öffnungszeit)')) +
      (h.won === null && h.source !== 'manual' ? ' · Ergebnis nicht erkannt' : '');
    return '<section class="card hb hb-' + t.state + '">' +
      '<div class="card-head">' +
        '<a class="city-name" href="' + esc(islandLink(world, h)) + '" data-close>' + esc(h.name) + '</a>' +
        '<span class="coords">' + esc(t.coords || '') + '</span>' +
        (LABEL[t.state] ? '<span class="hb-badge">' + LABEL[t.state] + '</span>' : '') +
        '<span class="age">' + esc(owner ? owner + ' · ' : '') + esc(src) + '</span>' +
      '</div>' + main + route +
      '<div class="btn-row">' +
        '<button type="button" class="btn" data-action="harbor-now" data-id="' + esc(h.cityId) + '">Gerade geräumt</button>' +
        '<button type="button" class="btn danger" data-action="harbor-del" data-id="' + esc(h.cityId) + '">Entfernen</button>' +
      '</div></section>';
  }

  function manualCard(world) {
    var isl = world.screens && world.screens.island;
    var harbors = world.harbors || {};
    var opts = isl ? isl.slots.filter(function (s) { return !s.own && !harbors[s.id]; }) : [];
    if (!opts.length) return '';
    return '<section class="card"><div class="card-title">Timer von Hand starten</div>' +
      '<p class="hint small">Städte auf ' + esc(isl.name) + ' ' + esc(isl.coords) + ' (zuletzt gesehene Insel). Startet jetzt.</p>' +
      '<div class="btn-row"><select data-harbor-pick>' + opts.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + (s.ownerName ? ' (' + esc(s.ownerName) + ')' : '') + '</option>';
      }).join('') + '</select>' +
      '<button type="button" class="btn" data-action="harbor-add">Starten</button></div></section>';
  }

  function settingsCard(settings) {
    var opt = function (val, label, cur) {
      return '<option value="' + val + '"' + (String(cur) === String(val) ? ' selected' : '') + '>' + label + '</option>';
    };
    return '<section class="card"><div class="card-title">Einstellungen für Häfen</div>' +
      '<label class="setting"><span class="label">Tempo deines Schiffs' +
        '<small>Steht im Spiel bei der Einheit (Dampframme: 40). Reisezeit = 20 Min pro Insel bei Tempo 60.</small></span>' +
        '<select data-setting="shipSpeed">' + [20, 30, 40, 50, 60, 80].map(function (v) { return opt(v, v === 40 ? '40 (Dampframme)' : String(v), settings.shipSpeed); }).join('') + '</select></label>' +
      '<label class="setting"><span class="label">Poseidons Brunnen' +
        '<small>Wunder aktiv: +10 / 30 / 50 / 70 / 100 % Tempo (Stufe 1 bis 5). Wirkt 4 Std.</small></span>' +
        '<select data-setting="poseidon">' + [0, 1, 2, 3, 4, 5].map(function (v) {
          return opt(v, v ? 'Stufe ' + v + ' (+' + Math.round(POSEIDON[v] * 100) + ' %)' : 'aus', settings.poseidon);
        }).join('') + '</select></label>' +
      '<label class="setting"><span class="label">Schiffe kommen zurück nach</span>' +
        '<select data-setting="harborHours">' + [1, 2, 3, 4, 5, 6, 8].map(function (v) { return opt(v, v + ' Std', settings.harborHours); }).join('') + '</select></label>' +
      '<label class="setting"><span class="label">Puffer<small>So viel früher losschicken.</small></span>' +
        '<select data-setting="harborBuffer">' + [0, 5, 10, 15, 30].map(function (v) { return opt(v, v + ' Min', settings.harborBuffer); }).join('') + '</select></label>' +
      '</section>';
  }

  function render(world, settings, now) {
    var items = list(world, settings, now);
    // Erledigte Timer nach 12 Std ausblenden
    var visible = items.filter(function (e) { return e.t.state !== 'back' || now - e.t.returnAt < 12 * HOUR; });
    var head = visible.length ? visible.map(function (e) { return card(world, e, now); }).join('') :
      '<p class="hint big">Noch keine geräumten Häfen. Öffne nach einem gewonnenen Kampf den Kampfbericht, ' +
        'dann startet hier der Timer.</p>';
    return head + manualCard(world) + settingsCard(settings) +
      '<p class="footer-note">Nur Erinnerung: Das Schiff schickst du selbst los. Die Zeit stammt aus dem Kampfbericht, ' +
        'die Reisezeit ist geschätzt (ohne Boni von Wundern oder Regierungsform).</p>';
  }

  /** Timer jetzt (neu) starten, z. B. nach einem Kampf ohne erkannten Bericht. */
  function startNow(world, cityId, now) {
    world.harbors = world.harbors || {};
    var cur = world.harbors[cityId];
    var f = world.foreign && world.foreign[cityId];
    world.harbors[cityId] = {
      cityId: cityId,
      name: (cur && cur.name) || (f && f.name) || ('Stadt ' + cityId),
      islandId: (cur && cur.islandId) || (f && f.islandId) || null,
      coords: (cur && cur.coords) || (f && f.coords) || '',
      clearedAt: now,
      exactTime: false,
      won: true,
      reportId: null,
      source: 'manual'
    };
  }

  function remove(world, cityId) {
    if (world.harbors) delete world.harbors[cityId];
  }

  return {
    render: render,
    urgency: urgency,
    compute: compute,
    distance: distance,
    travelMs: travelMs,
    nearestCity: nearestCity,
    startNow: startNow,
    remove: remove
  };
})();
