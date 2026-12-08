/*
 * Generalsübersicht: Angriffe auf die Allianz und Militäraktionen der Allianz
 * auf einer kleinen Weltkarte (Ikariam-Koordinaten 1–100) plus Liste nach Ziel.
 * Die Daten stammen aus der Generalsansicht der Botschaft, sobald du sie
 * öffnest. Koordinaten kommen aus eigenen Städten, besuchten Inseln und
 * Stadt-Links mit „[x:y]“. Nur Anzeige.
 */
IKM.general = (function () {
  'use strict';

  var M = IKM.model;
  var esc = function (s) { return IKM.ui.esc(s); };
  var HOUR = 3600 * 1000;
  var ui = { dir: 'all', focus: null, support: false };
  var DIR_LABEL = { incoming: 'Angriffe auf uns', outgoing: 'Unsere Angriffe' };

  function xy(c) {
    var m = /\[?\s*(\d{1,3})\s*:\s*(\d{1,3})\s*\]?/.exec(String(c || ''));
    return m ? { x: +m[1], y: +m[2], key: m[1] + ':' + m[2] } : null;
  }

  /** Koordinaten einer Seite (Spieler/Stadt) aus allem, was bekannt ist. */
  function coordsOf(world, side) {
    if (!side) return null;
    var id = side.cityId;
    var c = side.coords ||
      (id && world.cities && world.cities[id] && world.cities[id].coords) ||
      (id && world.foreign && world.foreign[id] && world.foreign[id].coords) ||
      (id && world.coords && world.coords[id]) ||
      (side.islandId && world.islands && world.islands[side.islandId]) || '';
    return xy(c);
  }

  /** Alle Bewegungen beider Ansichten mit Koordinaten. */
  function events(world) {
    var g = world.general || {};
    var out = [];
    ['incoming', 'outgoing'].forEach(function (dir) {
      ((g[dir] && g[dir].rows) || []).forEach(function (r, i) {
        out.push({ id: dir + i, dir: dir, r: r, from: coordsOf(world, r.from), to: coordsOf(world, r.to) });
      });
    });
    return out;
  }

  /** Stationieren, Reorganisieren, Transporte: keine Angriffe (bei „Von uns“ standardmäßig ausgeblendet). */
  function isSupport(mission) {
    return /station|reorgan|transport|stationier|verleg|verteidig|defend|garnison/i.test(mission || '');
  }

  function filtered(evts, dir, focus) {
    return evts.filter(function (e) {
      if (!ui.support && e.dir === 'outgoing' && isSupport(e.r.mission)) return false;
      if (dir !== 'all' && e.dir !== dir) return false;
      if (focus && !(e.to && e.to.key === focus) && !(e.from && e.from.key === focus)) return false;
      return true;
    });
  }

  /** Gruppen pro Zielstadt, die dringendste (früheste Ankunft, laufende Kämpfe zuerst) oben. */
  function groups(evts) {
    var map = {}, list = [];
    evts.forEach(function (e) {
      var k = e.dir + ':' + (e.r.to.cityId || e.r.to.city);
      if (!map[k]) { map[k] = { key: k, dir: e.dir, to: e.r.to, coords: e.to, items: [] }; list.push(map[k]); }
      map[k].items.push(e);
    });
    var first = function (g) {
      return g.items.reduce(function (m, e) { var a = e.r.arrival || 0; return Math.min(m, a); }, Infinity);
    };
    list.forEach(function (g) {
      g.items.sort(function (a, b) { return (a.r.arrival || 0) - (b.r.arrival || 0); });
      g.first = first(g);
    });
    list.sort(function (a, b) { return (a.dir === b.dir ? 0 : (a.dir === 'incoming' ? -1 : 1)) || a.first - b.first; });
    return list;
  }

  /** Kartenpunkte (pro Insel zusammengefasst), Linien und Ausschnitt. */
  function mapModel(world, evts) {
    var pts = {}, lines = [], seen = {};
    var add = function (c, kind) {
      if (!c) return null;
      var p = pts[c.key] || (pts[c.key] = { x: c.x, y: c.y, key: c.key, incoming: 0, outgoing: 0, srcIn: 0, srcOut: 0 });
      p[kind]++;
      return p;
    };
    evts.forEach(function (e) {
      add(e.to, e.dir);
      add(e.from, e.dir === 'incoming' ? 'srcIn' : 'srcOut');
      var lk = e.from && e.to ? e.dir + e.from.key + '>' + e.to.key : '';
      if (lk && e.from.key !== e.to.key && !seen[lk]) { seen[lk] = 1; lines.push({ dir: e.dir, a: e.from, b: e.to }); }
    });
    var list = Object.keys(pts).map(function (k) { return pts[k]; });
    var own = (world.order || []).map(function (id) { return world.cities[id] && xy(world.cities[id].coords); }).filter(Boolean);
    var base = list.length ? list : own;
    if (!base.length) return null;
    var minX = 100, maxX = 1, minY = 100, maxY = 1;
    base.forEach(function (p) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    });
    // Breite mindestens 12 Inseln, Höhe zwischen 60 % und 100 % der Breite (passt aufs Handy)
    var w = Math.max(12, maxX - minX + 4), h = maxY - minY + 4;
    if (h > w) w = h;
    h = Math.min(w, Math.max(h, w * 0.6));
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var box = { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    return { points: list, lines: lines, own: own, box: box };
  }

  function n(v) { return Math.round(v * 100) / 100; }

  function svgMap(model) {
    var b = model.box, s = b.w;
    var r = s * 0.034, sw = s * 0.006;
    var parts = [];
    // Raster wie auf der Weltkarte: jede Insel-Koordinate, alle 5 kräftiger und beschriftet
    var step = s > 40 ? 5 : 1;
    for (var gx = Math.ceil(b.x); gx <= b.x + b.w; gx += 1) {
      if (gx % step) continue;
      parts.push('<line class="g-grid' + (gx % 5 ? '' : ' g-grid5') + '" x1="' + gx + '" y1="' + n(b.y) + '" x2="' + gx + '" y2="' + n(b.y + b.h) + '"/>');
      if (gx % 5 === 0) parts.push('<text class="g-axis" x="' + gx + '" y="' + n(b.y + s * 0.035) + '" font-size="' + n(s * 0.028) + '">' + gx + '</text>');
    }
    for (var gy = Math.ceil(b.y); gy <= b.y + b.h; gy += 1) {
      if (gy % step) continue;
      parts.push('<line class="g-grid' + (gy % 5 ? '' : ' g-grid5') + '" x1="' + n(b.x) + '" y1="' + gy + '" x2="' + n(b.x + b.w) + '" y2="' + gy + '"/>');
      if (gy % 5 === 0) parts.push('<text class="g-axis" x="' + n(b.x + s * 0.012) + '" y="' + n(gy - s * 0.008) + '" font-size="' + n(s * 0.028) + '" text-anchor="start">' + gy + '</text>');
    }
    model.own.forEach(function (c) {
      var q = r * 0.45;
      parts.push('<rect class="g-own" x="' + n(c.x - q) + '" y="' + n(c.y - q) + '" width="' + n(2 * q) + '" height="' + n(2 * q) + '" rx="' + n(q * 0.3) + '"/>');
    });
    // Laufwege mit Pfeilspitze am Ziel
    model.lines.forEach(function (l) {
      var dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, len = Math.sqrt(dx * dx + dy * dy);
      var ux = dx / len, uy = dy / len;
      var ex = l.b.x - ux * r * 1.05, ey = l.b.y - uy * r * 1.05;
      var ah = r * 0.75;
      parts.push('<line class="g-line ' + l.dir + '" x1="' + n(l.a.x) + '" y1="' + n(l.a.y) + '" x2="' + n(ex - ux * ah * 0.6) + '" y2="' + n(ey - uy * ah * 0.6) + '" stroke-width="' + n(sw) + '"/>');
      parts.push('<polygon class="g-head ' + l.dir + '" points="' + n(ex) + ',' + n(ey) + ' ' +
        n(ex - ux * ah - uy * ah * 0.55) + ',' + n(ey - uy * ah + ux * ah * 0.55) + ' ' +
        n(ex - ux * ah + uy * ah * 0.55) + ',' + n(ey - uy * ah - ux * ah * 0.55) + '"/>');
    });
    // Herkunftsinseln (klein, hohl), dann Ziele (groß, mit Anzahl)
    model.points.forEach(function (p) {
      if (p.incoming || p.outgoing) return;
      var cls = p.srcIn && !p.srcOut ? 'incoming' : 'outgoing';
      parts.push('<g class="g-pt" data-action="gen-focus" data-key="' + p.key + '">' +
        '<circle class="g-hit" cx="' + p.x + '" cy="' + p.y + '" r="' + n(r * 1.5) + '"/>' +
        '<circle class="g-src ' + cls + (ui.focus === p.key ? ' sel' : '') + '" cx="' + p.x + '" cy="' + p.y + '" r="' + n(r * 0.5) + '" stroke-width="' + n(sw * 1.4) + '"/></g>');
    });
    model.points.forEach(function (p) {
      if (!p.incoming && !p.outgoing) return;
      var cls = p.incoming ? 'incoming' : 'outgoing';
      var count = p.incoming + p.outgoing;
      parts.push('<g class="g-pt" data-action="gen-focus" data-key="' + p.key + '">' +
        '<circle class="g-hit" cx="' + p.x + '" cy="' + p.y + '" r="' + n(r * 1.6) + '"/>' +
        (p.incoming && p.outgoing ? '<circle class="g-ring" cx="' + p.x + '" cy="' + p.y + '" r="' + n(r * 1.3) + '" stroke-width="' + n(sw * 2) + '"/>' : '') +
        '<circle class="g-dot ' + cls + (ui.focus === p.key ? ' sel' : '') + '" cx="' + p.x + '" cy="' + p.y + '" r="' + n(r) + '" stroke-width="' + n(sw * 1.2) + '"/>' +
        '<text class="g-num" x="' + p.x + '" y="' + n(p.y + r * 0.38) + '" font-size="' + n(r * 1.1) + '">' + count + '</text></g>');
    });
    return '<svg class="g-map" viewBox="' + n(b.x) + ' ' + n(b.y) + ' ' + n(b.w) + ' ' + n(b.h) + '" role="img" aria-label="Karte der Angriffe">' +
      '<rect class="g-sea" x="' + n(b.x) + '" y="' + n(b.y) + '" width="' + n(b.w) + '" height="' + n(b.h) + '"/>' + parts.join('') + '</svg>';
  }

  function p2(v) { return (v < 10 ? '0' : '') + v; }

  function clock(ts, now) {
    var d = new Date(ts);
    var t = p2(d.getHours()) + ':' + p2(d.getMinutes());
    if (d.toDateString() === new Date(now).toDateString()) return t;
    if (d.toDateString() === new Date(now + 24 * HOUR).toDateString()) return 'morgen ' + t;
    return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '. ' + t;
  }

  /** Restzeit „1:05:03“ / „4:12“; null, wenn keine Ankunftszeit. */
  function countdown(arrival, now) {
    if (!arrival) return null;
    var s = Math.ceil((arrival - now) / 1000);
    if (s <= 0) return 'angekommen';
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + p2(m) : m) + ':' + p2(sec);
  }

  function isFight(mission) { return /schlacht|kampf|battle|fight|gefecht/i.test(mission || ''); }

  function islandLink(side) {
    if (!side || !side.cityId) return '';
    return '?view=island&cityId=' + encodeURIComponent(side.cityId) + (side.islandId ? '&islandId=' + encodeURIComponent(side.islandId) : '');
  }

  function sideHtml(side, c) {
    var label = esc(side.player || '?') + (side.city ? ' <span class="g-city">(' + esc(side.city) + ')</span>' : '');
    var co = c ? ' <span class="coords">[' + c.key + ']</span>' : ' <span class="coords warn">[?]</span>';
    var link = islandLink(side);
    return link ? '<a href="' + esc(link) + '" data-close>' + label + co + '</a>' : label + co;
  }

  function rowHtml(e, now) {
    var r = e.r;
    var cd = countdown(r.arrival, now);
    var running = !r.arrival || r.arrival <= now;
    var when = r.arrival ?
      '<span class="g-when' + (running ? ' running' : '') + '"><b data-end="' + r.arrival + '">' + esc(cd) + '</b>' +
        '<small>' + (running ? '' : 'um ' + esc(clock(r.arrival, now))) + '</small></span>' :
      '<span class="g-when running"><b>läuft</b></span>';
    return '<li class="g-row">' + when +
      '<span class="g-what"><span class="g-mission' + (isFight(r.mission) ? ' fight' : '') + '">' + esc(r.mission || 'Bewegung') + '</span>' +
        (r.units ? ' · ' + M.formatNumber(r.units) + ' Einh.' : '') +
        '<span class="g-from">von ' + sideHtml(r.from, e.from) + '</span></span></li>';
  }

  function groupCard(g, now) {
    var head = sideHtml(g.to, g.coords);
    return '<section class="card g-card ' + g.dir + '">' +
      '<div class="card-head"><span class="g-badge ' + g.dir + '">' + (g.dir === 'incoming' ? '⚠ ' : '⚔ ') + g.items.length + '</span>' +
        '<span class="city-name">' + head + '</span></div>' +
      '<ul class="g-rows">' + g.items.map(function (e) { return rowHtml(e, now); }).join('') + '</ul></section>';
  }

  function sourceCard(world, now) {
    var g = world.general || {};
    var line = function (kind, title) {
      var d = g[kind];
      var link = d && d.link;
      var state = d ? 'Stand ' + M.formatAge(d.updatedAt, now) + ' · ' + d.rows.length + ' Bewegungen' : 'noch nicht geöffnet';
      return '<div class="g-src-line"><span><b>' + title + '</b><small>' + esc(state) + '</small></span>' +
        (link ? '<a class="btn" href="' + esc(link) + '" data-close>Neu laden</a>' : '') + '</div>';
    };
    return '<section class="card"><div class="card-title">Datenquellen</div>' +
      line('incoming', 'Angriffe auf Allianzmitglieder') + line('outgoing', 'Militäraktionen der Allianz') +
      '<p class="hint small">Botschaft → Generalsansicht. Öffne beide Seiten, dann ist die Karte aktuell. ' +
        'Ohne Koordinaten: Insel der Stadt einmal öffnen, danach steht sie auf der Karte.</p></section>';
  }

  function chip(dir, label, count, cls) {
    return '<button type="button" class="g-chip ' + (cls || '') + (ui.dir === dir ? ' on' : '') + '" data-action="gen-dir" data-dir="' + dir + '">' +
      esc(label) + ' <b>' + count + '</b></button>';
  }

  function render(world, settings, now) {
    var all = events(world);
    var g = world.general || {};
    if (!g.incoming && !g.outgoing) {
      return '<p class="hint big">Öffne im Spiel die <b>Botschaft → Generalsansicht</b>: „Angriffe auf Allianzmitglieder“ ' +
        'und „Militäraktionen“. Danach siehst du hier alle Angriffe auf einer Karte.</p>' + sourceCard(world, now);
    }
    var support = all.filter(function (e) { return e.dir === 'outgoing' && isSupport(e.r.mission); }).length;
    if (!ui.support) all = all.filter(function (e) { return !(e.dir === 'outgoing' && isSupport(e.r.mission)); });
    var inc = all.filter(function (e) { return e.dir === 'incoming'; }).length;
    var out = all.length - inc;
    var byDir = filtered(all, ui.dir, null);
    if (ui.focus && !byDir.some(function (e) { return (e.to && e.to.key === ui.focus) || (e.from && e.from.key === ui.focus); })) ui.focus = null;
    var shown = filtered(all, ui.dir, ui.focus);
    var model = mapModel(world, byDir);
    var unknown = shown.filter(function (e) { return !e.to; }).length;
    var onMap = shown.length - unknown;
    var html = '<div class="g-chips">' + chip('all', 'Alle', all.length) + chip('incoming', '⚠ Auf uns', inc, 'incoming') +
      chip('outgoing', '⚔ Von uns', out, 'outgoing') + '</div>' +
      (support ? '<label class="g-toggle"><input type="checkbox" data-action="gen-support"' + (ui.support ? ' checked' : '') + '> ' +
        'Stationierungen und Reorganisieren zeigen (' + support + ')</label>' : '');
    html += '<section class="card g-map-card">' + (model ? svgMap(model) : '<p class="hint">Keine Koordinaten bekannt.</p>') +
      '<div class="g-legend"><span><i class="lg incoming"></i>wird angegriffen</span><span><i class="lg outgoing"></i>greifen wir an</span>' +
        '<span><i class="lg own"></i>deine Städte</span></div>' +
      (ui.focus ? '<div class="btn-row"><span class="g-focus">Insel [' + esc(ui.focus) + ']</span>' +
        '<button type="button" class="btn" data-action="gen-focus" data-key="">Alle zeigen</button></div>' : '') +
      '</section>';
    if (!shown.length) html += '<p class="hint big">' + (all.length ? 'Nichts in dieser Auswahl.' : 'Gerade keine Angriffe. Ruhige Lage.') + '</p>';
    var gs = groups(shown);
    ['incoming', 'outgoing'].forEach(function (dir) {
      var list = gs.filter(function (x) { return x.dir === dir; });
      if (!list.length) return;
      html += '<div class="g-section ' + dir + '">' + DIR_LABEL[dir] + ' (' + list.reduce(function (s, x) { return s + x.items.length; }, 0) + ')</div>' +
        list.map(function (x) { return groupCard(x, now); }).join('');
    });
    if (unknown) html += '<p class="hint small warn">' + onMap + ' von ' + shown.length + ' Bewegungen auf der Karte. ' +
      'Bei „[?]“ fehlen die Koordinaten: Stadt antippen und ihre Insel öffnen, danach steht sie auf der Karte.</p>';
    return html + sourceCard(world, now);
  }

  /** Countdowns im offenen Panel jede Sekunde nachziehen, ohne neu zu zeichnen. */
  function tick(root, now) {
    var els = root.querySelectorAll('[data-end]');
    for (var i = 0; i < els.length; i++) {
      var t = countdown(+els[i].getAttribute('data-end'), now);
      if (t !== null && els[i].textContent !== t) els[i].textContent = t;
    }
    return els.length;
  }

  function action(name, el) {
    if (name === 'gen-support') ui.support = !ui.support;
    else if (name === 'gen-dir') { ui.dir = el.getAttribute('data-dir') || 'all'; ui.focus = null; }
    else if (name === 'gen-focus') {
      var k = el.getAttribute('data-key') || null;
      ui.focus = ui.focus === k ? null : k;
    }
  }

  /** Laufende oder kommende Angriffe auf die Allianz (für den Tab-Hinweis). */
  function activeIncoming(world, now) {
    var d = world.general && world.general.incoming;
    if (!d || now - d.updatedAt > 6 * HOUR) return 0;
    return d.rows.filter(function (r) { return !r.arrival || r.arrival > now - HOUR; }).length;
  }

  return {
    render: render,
    tick: tick,
    action: action,
    activeIncoming: activeIncoming,
    // für Tests
    events: events,
    isSupport: isSupport,
    groups: groups,
    mapModel: mapModel,
    countdown: countdown,
    coordsOf: coordsOf,
    _ui: ui
  };
})();
