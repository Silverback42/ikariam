/*
 * Gold: Bestand und Bilanz pro Stunde (Einnahmen minus Unterhalt und Forscher).
 * Die Werte schickt Ikariam ohnehin mit jeder Seite (headerData), hier werden
 * sie nur sichtbar gemacht. Ein Tipp öffnet die normale Finanzansicht.
 */
IKM.gold = (function () {
  'use strict';

  var M = IKM.model;

  function signClass(n) { return n < 0 ? 'neg' : n > 0 ? 'pos' : ''; }

  /** Knappe Zeile für den Button-Chip und die Kopfzeile. null ohne Daten. */
  function summary(world, now) {
    var g = world && world.gold;
    var amount = M.projectGold(g, now);
    if (amount === null) return null;
    var hasNet = g.net !== undefined && g.net !== null;
    return {
      amount: amount,
      amountText: M.formatCompact(amount),
      net: hasNet ? g.net : null,
      netText: hasNet ? M.formatSigned(g.net) + '/Std' : '',
      netClass: hasNet ? signClass(g.net) : ''
    };
  }

  function row(label, value) {
    if (value === undefined || value === null) return '';
    return '<li><span>' + label + '</span><strong class="rate ' + signClass(value) + '">' + M.formatSigned(value) + '</strong></li>';
  }

  function card(world, now) {
    var g = world && world.gold;
    var amount = M.projectGold(g, now);
    if (amount === null) {
      return '<section class="card gold-card"><div class="card-title">Gold</div>' +
        '<p class="hint">Noch keine Golddaten. Sie kommen mit der nächsten Spielseite.</p></section>';
    }
    var hasNet = g.net !== undefined && g.net !== null;
    var left = M.goldHoursLeft(g, now);
    var details = hasNet ?
      '<ul class="mil-list gold-list">' +
        row('Einnahmen (Steuern)', g.income) +
        (g.gods ? row('Götter', g.gods) : '') +
        (g.badTax ? row('Steuereintreiber', g.badTax) : '') +
        row('Unterhalt Truppen & Schiffe', g.upkeep) +
        row('Forscher', g.scientists) +
      '</ul>' : '<p class="hint small">Bilanz unbekannt: einmal die Finanzen öffnen hilft.</p>';
    return '' +
      '<section class="card gold-card">' +
        '<a class="card-head" href="?view=finances" data-action="game" data-sel="#js_GlobalMenu_gold" data-href="?view=finances">' +
          '<span class="city-name">🪙 Gold</span>' +
          '<span class="age">Stand ' + M.formatAge(g.updatedAt, now) + ' · tippen öffnet die Finanzen</span>' +
        '</a>' +
        '<div class="gold-main">' +
          '<strong>' + M.formatNumber(amount) + '</strong>' +
          (hasNet ? '<span class="rate big ' + signClass(g.net) + '">' + M.formatSigned(g.net) + '/Std</span>' : '') +
        '</div>' +
        (hasNet ? '<p class="hint small">Pro Tag: <span class="rate ' + signClass(g.net) + '">' + M.formatSigned(g.net * 24) + '</span>' +
          (left !== null ? ' · <span class="note warn">Gold reicht noch ' + M.formatHours(left) + '</span>' : '') + '</p>' : '') +
        details +
      '</section>';
  }

  return { summary: summary, card: card };
})();
