/*
 * Stadtansicht als Raster: alle Gebäude mit Stufe auf einen Blick, ohne die
 * breite Stadtkarte hin und her zu schieben. Ein Tipp löst denselben Klick
 * aus wie auf der Karte (oder öffnet den normalen Spiel-Link). Nur Anzeige.
 */
IKM.city = (function () {
  'use strict';

  var M = IKM.model;
  var esc = function (s) { return IKM.ui.esc(s); };

  var ICONS = {
    townHall: '🏛', palace: '👑', palaceColony: '🏰', academy: '🎓', warehouse: '📦', dump: '🗃',
    tavern: '🍷', museum: '🏺', port: '⚓', shipyard: '🚢', barracks: '⚔', wall: '🧱',
    embassy: '🤝', branchOffice: '⚖', marketplace: '⚖', workshop: '🔧', safehouse: '🕵', forester: '🌲',
    glassblowing: '🔮', alchemist: '⚗', winegrower: '🍇', stonemason: '🪨', carpentering: '🪚',
    optician: '👓', fireworker: '🎆', vineyard: '🍾', architect: '📐', temple: '⛩',
    pirateFortress: '🏴', blackMarket: '🕶', marineChartArchive: '🗺', dockyard: '🛠', chronosForge: '⏳',
    shrineOfOlympus: '⚡'
  };
  var GROUND = { land: 'Bauplatz', shore: 'Küstenplatz', sea: 'Hafenplatz', wall: 'Mauerplatz' };

  function timeLeft(ts, now) {
    if (!ts) return null;
    var ms = ts * 1000 - now;
    return ms > 0 ? M.formatHours(ms / 3600000) : 'gleich fertig';
  }

  /** Welche Stadt zeigen wir? Live-Ansicht, sonst gespeicherte Gebäude der aktuellen Stadt. */
  function pick(world, ctx) {
    var screens = world.screens || {};
    var live = ctx.background === 'city' && screens.city;
    if (live) return { data: screens.city, live: true };
    var cur = ctx.currentCityId && world.cities[ctx.currentCityId];
    if (cur && cur.buildings) {
      return {
        data: {
          id: cur.id, name: cur.name, coords: cur.coords, islandId: cur.islandId, own: true,
          buildings: cur.buildings.list, free: cur.buildings.free,
          endUpgradeTime: cur.buildings.endUpgradeTime, updatedAt: cur.buildings.updatedAt
        },
        live: false
      };
    }
    return screens.city ? { data: screens.city, live: false } : null;
  }

  function tile(b, data, live, now) {
    var sel = live ? '#js_CityPosition' + b.pos + 'Link|#position' + b.pos + ' a' : '';
    var href = '?view=' + encodeURIComponent(b.type) + '&cityId=' + encodeURIComponent(data.id) + '&position=' + b.pos;
    var status = '';
    if (b.busy) {
      var t = timeLeft(b.completed || data.endUpgradeTime, now);
      status = '<span class="b-status busy">⚒ Ausbau' + (t ? ' · ' + t : '') + '</span>';
    } else if (b.working) {
      status = '<span class="b-status">' + (b.type === 'barracks' ? '⚔ bildet aus' : b.type === 'shipyard' ? '⚓ baut Schiffe' : '⚙ beschäftigt') + '</span>';
    } else if (b.maxLevel) {
      status = '<span class="b-status">max.</span>';
    } else if (b.canUpgrade) {
      status = '<span class="b-status up">↑ Ausbau möglich</span>';
    }
    return '<button type="button" class="b-tile' + (b.busy ? ' is-busy' : '') + (b.canUpgrade && !b.busy ? ' can-up' : '') + '"' +
      ' data-action="game" data-sel="' + esc(sel) + '" data-href="' + esc(href) + '">' +
      '<span class="b-icon" aria-hidden="true">' + (ICONS[b.type] || '🏠') + '</span>' +
      '<span class="b-text"><span class="b-name">' + esc(b.name) + '</span>' + status + '</span>' +
      '<span class="b-level" aria-label="Stufe">' + (b.level || '–') + '</span>' +
    '</button>';
  }

  function freeTile(f, data, live) {
    var sel = live ? '#js_CityPosition' + f.pos + 'Link|#position' + f.pos + ' a' : '';
    var href = '?view=buildingGround&cityId=' + encodeURIComponent(data.id) + '&position=' + f.pos;
    return '<button type="button" class="b-tile free" data-action="game" data-sel="' + esc(sel) + '" data-href="' + esc(href) + '">' +
      '<span class="b-icon" aria-hidden="true">＋</span>' +
      '<span class="b-text"><span class="b-name">' + esc(GROUND[f.ground] || 'Bauplatz') + '</span></span></button>';
  }

  function render(world, settings, now, ctx) {
    var picked = pick(world, ctx);
    if (!picked) {
      return '<p class="hint big">Öffne im Spiel einmal die Stadtansicht, dann erscheinen hier alle Gebäude als Liste.</p>';
    }
    var d = picked.data;
    var list = (d.buildings || []).slice();
    var busy = list.filter(function (b) { return b.busy; });
    var head = '' +
      '<section class="card city-head">' +
        '<div class="card-head">' +
          '<span class="city-name plain">' + esc(d.name) + (d.own === false && d.ownerName ? ' <span class="badge alt">' + esc(d.ownerName) + '</span>' : '') + '</span>' +
          '<span class="coords">' + esc(d.coords || '') + '</span>' +
          '<span class="age">' + (picked.live ? 'Aktuelle Stadtansicht · ' : 'Zuletzt gesehen · ') + M.formatAge(d.updatedAt, now) + '</span>' +
        '</div>' +
        (busy.length ? busy.map(function (b) {
          var t = timeLeft(b.completed || d.endUpgradeTime, now);
          var when = !t ? '' : t === 'gleich fertig' ? ' · gleich fertig' : ' · fertig in ' + t;
          return '<p class="busy-line">⚒ ' + esc(b.name) + ' → Stufe ' + (b.level + 1) + when + '</p>';
        }).join('') : (d.own !== false ? '<p class="hint small">Gerade wird nichts ausgebaut.</p>' : '')) +
        '<div class="btn-row">' +
          (d.islandId ? '<button type="button" class="btn" data-action="game" data-sel="" data-href="?view=island&islandId=' + esc(encodeURIComponent(d.islandId)) + '">🏝 Zur Insel</button>' : '') +
          (!picked.live ? '<button type="button" class="btn" data-action="game" data-sel="" data-href="?view=city&cityId=' + esc(encodeURIComponent(d.id)) + '">Stadt öffnen</button>' : '') +
        '</div>' +
      '</section>';
    var grid = '<div class="b-grid">' + list.map(function (b) { return tile(b, d, picked.live, now); }).join('') +
      (d.own !== false ? (d.free || []).map(function (f) { return freeTile(f, d, picked.live); }).join('') : '') + '</div>';
    return head + grid;
  }

  return { render: render, ICONS: ICONS };
})();
