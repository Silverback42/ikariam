/*
 * Inselansicht als Liste: Sägewerk, Luxusgut, Wunder und alle Städte mit
 * Spieler, Allianz und Status. Ein Tipp löst denselben Klick aus wie auf der
 * Inselkarte (oder öffnet den normalen Spiel-Link). Nur Anzeige.
 */
IKM.island = (function () {
  'use strict';

  var M = IKM.model;
  var esc = function (s) { return IKM.ui.esc(s); };
  var TG = { 1: ['wine', 'Weinberg'], 2: ['marble', 'Steinbruch'], 3: ['crystal', 'Kristallmine'], 4: ['sulfur', 'Schwefelgrube'] };
  var STATE = { inactive: 'inaktiv', vacation: 'Urlaub', banned: 'gesperrt' };

  function feature(icon, title, level, sel, href) {
    return '<button type="button" class="b-tile" data-action="game" data-sel="' + esc(sel) + '" data-href="' + esc(href) + '">' +
      '<span class="b-icon" aria-hidden="true">' + icon + '</span>' +
      '<span class="b-text"><span class="b-name">' + esc(title) + '</span></span>' +
      '<span class="b-level" aria-label="Stufe">' + (level || '–') + '</span></button>';
  }

  function cityRow(c, d, live) {
    var sel = live ? '#js_cityLocation' + c.slot + 'Link|#cityLocation' + c.slot + ' a' : '';
    var href = c.own ? '?view=city&cityId=' + encodeURIComponent(c.id) :
      '?view=island&islandId=' + encodeURIComponent(d.id) + '&cityId=' + encodeURIComponent(c.id);
    var state = c.state && STATE[c.state] !== undefined ? STATE[c.state] : c.state;
    return '<button type="button" class="i-row' + (c.own ? ' own' : '') + (c.state ? ' st-' + esc(c.state) : '') + '"' +
      ' data-action="game" data-sel="' + esc(sel) + '" data-href="' + esc(href) + '">' +
      '<span class="b-level small" aria-label="Stadtgröße">' + (c.level || '–') + '</span>' +
      '<span class="i-text"><span class="b-name">' + esc(c.name) + (c.own ? ' <span class="badge">meine</span>' : '') + '</span>' +
        '<span class="i-owner">' + esc(c.ownerName || '') + (c.allyTag ? ' <b>[' + esc(c.allyTag) + ']</b>' : '') +
        (state ? ' <span class="state">' + esc(state) + '</span>' : '') + '</span></span>' +
      '<span class="chev" aria-hidden="true">›</span></button>';
  }

  function render(world, settings, now, ctx) {
    var d = world.screens && world.screens.island;
    if (!d) return '<p class="hint big">Öffne im Spiel einmal eine Insel, dann erscheinen hier alle Städte als Liste.</p>';
    var live = ctx.background === 'island';
    var tg = TG[d.tradegood] || ['', 'Luxusgut'];
    var cities = d.slots.slice().sort(function (a, b) { return (b.own ? 1 : 0) - (a.own ? 1 : 0) || a.slot - b.slot; });
    return '' +
      '<section class="card city-head">' +
        '<div class="card-head">' +
          '<span class="city-name plain">🏝 ' + esc(d.name) + '</span>' +
          '<span class="coords">' + esc(d.coords) + '</span>' +
          '<span class="age">' + (live ? 'Aktuelle Inselansicht · ' : 'Zuletzt gesehen · ') + M.formatAge(d.updatedAt, now) +
            ' · ' + d.slots.length + ' Städte, ' + d.free + ' frei</span>' +
        '</div>' +
        (!live ? '<div class="btn-row"><button type="button" class="btn" data-action="game" data-sel="" data-href="?view=island&islandId=' +
          esc(encodeURIComponent(d.id)) + '">Insel öffnen</button></div>' : '') +
      '</section>' +
      '<div class="b-grid">' +
        feature('🌲', 'Sägewerk', d.resourceLevel, live ? '#islandresource a' : '',
          '?view=resource&type=resource&islandId=' + encodeURIComponent(d.id)) +
        feature('<i class="dot big dot-' + tg[0] + '"></i>', tg[1], d.tradegoodLevel, live ? '#islandtradegood a' : '',
          '?view=tradegood&type=' + encodeURIComponent(d.tradegood || '') + '&islandId=' + encodeURIComponent(d.id)) +
        (d.wonder ? feature('🗿', d.wonderName || 'Wunder', d.wonderLevel, live ? '#islandwonder a' : '',
          '?view=wonder&islandId=' + encodeURIComponent(d.id)) : '') +
      '</div>' +
      '<section class="card list-card">' + (cities.length ? cities.map(function (c) { return cityRow(c, d, live); }).join('') :
        '<p class="hint">Keine Städte auf dieser Insel.</p>') + '</section>';
  }

  return { render: render };
})();
