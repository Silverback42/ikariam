/*
 * Datenerfassung. Liest nur, was Ikariam ohnehin an den Browser schickt:
 *  - window.ikariam.model (aktuelle Stadt, Bestände, Produktion, Stadtliste)
 *  - die Kopfzeile im DOM (Produktion pro Stunde, Weinverbrauch)
 *  - AJAX-Antworten (JSON-Arrays wie ["updateGlobalData", {...}]), mitgelesen über
 *    einen Haken in XMLHttpRequest. Es werden KEINE eigenen Anfragen geschickt.
 *
 * Alle Feldnamen stehen hier gebündelt. Wenn Ikariam etwas umbenennt, wird nur
 * diese Datei angepasst. Fehlende Felder werden toleriert.
 */
IKM.capture = (function () {
  'use strict';

  var M = IKM.model;
  var TRADEGOODS = { 1: 'wine', 2: 'marble', 3: 'crystal', 4: 'sulfur' };
  var RES_KEYS = { wood: 'resource', wine: '1', marble: '2', crystal: '3', sulfur: '4' };
  var SENSITIVE = /actionrequest|token|session|password|passwort|email|mail|login|cookie/i;

  var listeners = [];
  var debugLog = { xhr: [], model: null, dom: null, military: null, report: null, general: null, links: null, errors: [] };

  /* ------------------------------------------------------------------ helpers */

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  /** Sucht (begrenzt tief) das erste Objekt, das `key` besitzt. */
  function findWithKey(root, key, depth) {
    if (depth === undefined) depth = 6;
    if (!root || typeof root !== 'object' || depth < 0) return null;
    if (!Array.isArray(root) && Object.prototype.hasOwnProperty.call(root, key)) return root;
    var keys = Object.keys(root);
    for (var i = 0; i < keys.length; i++) {
      var found = findWithKey(root[keys[i]], key, depth - 1);
      if (found) return found;
    }
    return null;
  }

  function pickResources(obj) {
    var out = {};
    M.RESOURCES.forEach(function (r) {
      var v = null;
      if (isObj(obj)) {
        if (obj[RES_KEYS[r]] !== undefined) v = obj[RES_KEYS[r]];
        else if (obj[r] !== undefined) v = obj[r];
      } else if (typeof obj === 'number' || typeof obj === 'string') {
        v = obj; // ein gemeinsamer Wert für alle Ressourcen
      }
      out[r] = M.num(v);
    });
    return out;
  }

  /** Stadtliste aus relatedCityData / cityDropdownMenu. Nur eigene Städte. */
  function normalizeCityList(rel) {
    var out = { cities: [], selectedId: null };
    if (!isObj(rel)) return out;
    Object.keys(rel).forEach(function (k) {
      var c = rel[k];
      if (!isObj(c) || c.id === undefined) return;
      var own = !c.relationship || c.relationship === 'ownCity';
      if (!own) return;
      out.cities.push({
        id: String(c.id),
        name: String(c.name || ('Stadt ' + c.id)).trim(),
        coords: String(c.coords || '').trim(),
        tradegood: M.num(c.tradegood) || null
      });
    });
    var sel = rel.selectedCity;
    if (sel && isObj(rel[sel]) && rel[sel].id !== undefined) {
      var rs = rel[sel].relationship;
      if (!rs || rs === 'ownCity') out.selectedId = String(rel[sel].id);
    }
    return out;
  }

  /**
   * Normalisiert einen Datensatz aus ikariam.model oder aus headerData einer
   * AJAX-Antwort. Gibt null zurück, wenn keine Bestände enthalten sind.
   * Produktion im Modell ist pro Sekunde, Weinverbrauch pro Stunde.
   */
  function normalizeHeader(src) {
    if (!isObj(src) || !isObj(src.currentResources)) return null;
    var list = normalizeCityList(src.relatedCityData || src.cityDropdownMenu);
    var production = { wood: 0, wine: 0, marble: 0, crystal: 0, sulfur: 0 };
    production.wood = M.num(src.resourceProduction) * 3600;
    var tg = TRADEGOODS[M.num(src.producedTradegood)];
    if (tg) production[tg] = M.num(src.tradegoodProduction) * 3600;
    return {
      cityId: list.selectedId,
      cityList: list.cities,
      resources: pickResources(src.currentResources),
      max: pickResources(src.maxResources),
      production: production,
      wineSpendings: M.num(src.wineSpendings),
      producedTradegood: tg || null
    };
  }

  /** Militärberater-Status aus einer CSS-Klasse ("normalalert" = Angriff). */
  function alertFromClass(cls) {
    cls = String(cls || '');
    return { active: /alert/i.test(cls), cls: cls };
  }

  /* ------------------------------------------------------- Gold */

  /**
   * Goldbilanz aus ikariam.model bzw. headerData. Felder wie bei Ikariam:
   * gold (Bestand), income (Einnahmen), upkeep (Unterhalt, negativ),
   * scientistsUpkeep (Forscher, negativ), godGoldResult, badTaxAccountant.
   * Alle Raten pro Stunde. null, wenn nichts davon enthalten ist.
   */
  function normalizeGold(src) {
    if (!isObj(src)) return null;
    var has = ['gold', 'income', 'upkeep', 'scientistsUpkeep'].some(function (k) { return src[k] !== undefined && src[k] !== null; });
    if (!has) return null;
    var g = {
      amount: src.gold !== undefined && src.gold !== null ? M.num(src.gold) : null,
      income: M.num(src.income),
      upkeep: M.num(src.upkeep),
      scientists: M.num(src.scientistsUpkeep),
      gods: M.num(src.godGoldResult),
      badTax: M.num(src.badTaxAccountant)
    };
    g.hasRates = ['income', 'upkeep', 'scientistsUpkeep'].some(function (k) { return src[k] !== undefined && src[k] !== null; });
    g.net = g.income + g.upkeep + g.scientists + g.gods + g.badTax;
    return g;
  }

  /* ------------------------------------------------------- Stadt- und Inselansicht */

  /** Erkennt die Daten der Stadtansicht (updateBackgroundData / backgroundView.screen.data). */
  function isCityScreen(o) { return isObj(o) && Array.isArray(o.position) && o.id !== undefined; }
  /** Erkennt die Daten der Inselansicht. */
  function isIslandScreen(o) {
    return isObj(o) && Array.isArray(o.cities) && (o.xCoord !== undefined || o.resourceLevel !== undefined || o.tradegood !== undefined);
  }

  /** Sucht (begrenzt tief) das erste Objekt, auf das `pred` zutrifft. */
  function findWhere(root, pred, depth) {
    if (depth === undefined) depth = 6;
    if (!root || typeof root !== 'object' || depth < 0) return null;
    if (pred(root)) return root;
    var keys = Object.keys(root);
    for (var i = 0; i < keys.length; i++) {
      var found = findWhere(root[keys[i]], pred, depth - 1);
      if (found) return found;
    }
    return null;
  }

  function str(v) { return v === undefined || v === null ? '' : String(v).trim(); }
  function decode(s) {
    s = str(s);
    if (s.indexOf('&') === -1) return s;
    return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
  }

  /**
   * Stadtansicht -> { id, name, islandId, ..., buildings: [...], free: [...] }.
   * building enthält bei Baustellen den Zusatz "constructionSite", leere Plätze
   * heißen "buildingGround <typ>" (wie in Ikariam).
   */
  function normalizeCityScreen(d) {
    if (!isCityScreen(d)) return null;
    var buildings = [];
    var free = [];
    d.position.forEach(function (p, i) {
      if (!isObj(p)) return;
      var b = str(p.building);
      if (!b || /buildingGround/.test(b) || (p.level === undefined && !p.name)) {
        free.push({ pos: i, ground: b.replace('buildingGround', '').trim() || 'land' });
        return;
      }
      // Nur die Baustelle zählt als Ausbau. isBusy heißt bei Kaserne/Werft „bildet gerade aus“.
      var busy = /constructionSite/.test(b) || M.num(p.completed) > 0;
      var type = b.replace('constructionSite', '').trim().split(/\s+/)[0];
      buildings.push({
        pos: i,
        type: type,
        name: decode(p.name) || type,
        level: M.num(p.level),
        busy: busy,
        working: !busy && !!p.isBusy,
        canUpgrade: p.canUpgrade === undefined ? null : !!p.canUpgrade,
        maxLevel: !!p.isMaxLevel,
        completed: M.num(p.completed) || null
      });
    });
    var end = M.num(d.endUpgradeTime);
    return {
      id: str(d.id),
      name: decode(d.name),
      ownerId: str(d.ownerId),
      ownerName: decode(d.ownerName),
      islandId: str(d.islandId),
      islandName: decode(d.islandName),
      coords: d.islandXCoord !== undefined ? '[' + str(d.islandXCoord) + ':' + str(d.islandYCoord) + ']' : '',
      endUpgradeTime: end > 0 ? end : null,
      buildings: buildings,
      free: free
    };
  }

  /** Inselansicht -> { id, name, x, y, Rohstoff-/Luxus-/Wunderstufen, slots: [...] }. */
  function normalizeIslandScreen(d) {
    if (!isIslandScreen(d)) return null;
    var slots = [];
    var free = 0;
    d.cities.forEach(function (c, i) {
      if (!isObj(c)) return;
      if (c.type !== 'city') { free++; return; }
      slots.push({
        slot: i,
        id: str(c.id),
        name: decode(c.name),
        level: M.num(c.level),
        ownerId: str(c.ownerId || c.Id),
        ownerName: decode(c.ownerName || c.Name),
        allyTag: decode(c.ownerAllyTag || c.AllyTag),
        state: str(c.state)
      });
    });
    return {
      id: str(d.id),
      name: decode(d.name),
      coords: d.xCoord !== undefined ? '[' + str(d.xCoord) + ':' + str(d.yCoord) + ']' : '',
      tradegood: M.num(d.tradegood) || null,
      resourceLevel: M.num(d.resourceLevel),
      tradegoodLevel: M.num(d.tradegoodLevel),
      wonder: str(d.wonder),
      wonderName: decode(d.wonderName),
      wonderLevel: M.num(d.wonderLevel),
      slots: slots,
      free: free
    };
  }

  /* ------------------------------------------------------- Militär-Tabellen */

  function textOf(el) { return (el && el.textContent || '').replace(/\s+/g, ' ').trim(); }

  function unitInfo(cell) {
    var el = cell.querySelector('[title]') || (cell.hasAttribute && cell.hasAttribute('title') ? cell : null);
    var img = cell.querySelector('img[alt]');
    var name = (el && el.getAttribute('title')) || (img && img.getAttribute('alt')) || '';
    var idMatch = null;
    var withClass = cell.querySelectorAll('[class]');
    for (var i = 0; i < withClass.length && !idMatch; i++) {
      idMatch = /\bs(\d{3})\b/.exec(withClass[i].getAttribute('class'));
    }
    if (!name) {
      var t = textOf(cell);
      if (t && !/^[\d.,\s\-]*$/.test(t)) name = t;
    }
    return name ? { name: name.trim(), typeId: idMatch ? idMatch[1] : null } : null;
  }

  function countOf(cell) {
    var t = textOf(cell);
    if (t === '' || t === '-' || t === '–') return 0;
    if (!/^[\d.,\s]+$/.test(t)) return null;
    return parseInt(t.replace(/[^\d]/g, ''), 10) || 0;
  }

  /**
   * Liest Truppen- und Schifftabellen. Erwartet Zeilenpaare: eine Zeile mit
   * Einheiten (title/alt), darunter eine Zeile mit Anzahlen. Einheiten-IDs 3xx
   * sind Landtruppen, 2xx Schiffe; sonst entscheidet der umgebende Tab.
   */
  function parseMilitary(root) {
    var out = { units: [], ships: [] };
    if (!root || !root.querySelectorAll) return out;
    var seen = {};
    var tables = root.querySelectorAll('table');
    for (var t = 0; t < tables.length; t++) {
      var table = tables[t];
      var inShips = !!(table.closest && table.closest('#tabShips, .tabShips, [id*="hip"], [id*="leet"]'));
      var rows = table.rows || table.querySelectorAll('tr');
      for (var i = 0; i < rows.length - 1; i++) {
        var nameCells = rows[i].cells;
        var infos = [];
        var named = 0;
        for (var c = 0; c < nameCells.length; c++) {
          var info = unitInfo(nameCells[c]);
          infos.push(info);
          if (info) named++;
        }
        if (!named) continue;
        var countCells = rows[i + 1].cells;
        var counts = [];
        var numeric = 0;
        for (var d = 0; d < countCells.length; d++) {
          var n = countOf(countCells[d]);
          counts.push(n);
          if (n !== null) numeric++;
        }
        if (numeric < Math.max(1, Math.ceil(named / 2))) continue;
        // Spalten angleichen, falls die Anzahl-Zeile eine Beschriftungsspalte mehr hat
        var offset = countCells.length - nameCells.length;
        if (offset < 0) offset = 0;
        for (var k = 0; k < infos.length; k++) {
          if (!infos[k]) continue;
          var cnt = counts[k + offset];
          if (cnt === null || cnt === undefined) continue;
          var info2 = infos[k];
          var key = (info2.typeId || '') + '|' + info2.name;
          if (seen[key]) continue;
          seen[key] = true;
          var isShip = info2.typeId ? info2.typeId.charAt(0) === '2' : inShips;
          (isShip ? out.ships : out.units).push({ name: info2.name, typeId: info2.typeId, count: cnt });
        }
        i++; // Anzahl-Zeile überspringen
      }
    }
    return out;
  }


  /* ------------------------------------------------------- Kampfberichte */

  // Ansichten, die Kampfberichte enthalten (Liste oder Einzelbericht). Nicht am echten Spiel bestätigt.
  var REPORT_VIEW = /combat|report/i;
  var WIN = /gewonnen|gesiegt|\bsieg\b|siegreich|victor|\bwon\b|\bwin(?:ner|s)?\b/i;
  var LOSS = /verloren|niederlage|besiegt wurde|defeat|\blost\b/i;

  /** "07.12.2026 14:03:22", "07.12.26 14:03" oder "2026-12-07 14:03" -> ms (Gerätezeit). */
  function parseGameTime(text) {
    var m = /(\d{1,2})\.(\d{1,2})\.(\d{2,4})\D{1,4}(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(text);
    var y, mo, d, h, mi, se;
    if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; h = +m[4]; mi = +m[5]; se = +(m[6] || 0); }
    else {
      m = /(\d{4})-(\d{2})-(\d{2})\D{1,4}(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(text);
      if (!m) return null;
      y = +m[1]; mo = +m[2]; d = +m[3]; h = +m[4]; mi = +m[5]; se = +(m[6] || 0);
    }
    if (y < 100) y += 2000;
    var t = new Date(y, mo - 1, d, h, mi, se).getTime();
    return isFinite(t) ? t : null;
  }

  function paramOf(href, name) {
    var m = new RegExp('[?&]' + name + '=(\\d+)').exec(String(href || ''));
    return m ? m[1] : null;
  }

  /**
   * Liest einen Kampfbericht. Ziel ist die erste fremde Stadt, die verlinkt ist
   * (Links mit cityId=). Ist die erste verlinkte Stadt eine eigene, war es eine
   * Verteidigung -> null. Ergebnis: { reportId, time, targetCityId, targetName,
   * islandId, coords, won (true/false/null) }.
   */
  function parseCombatReport(root, ownIdList, reportId) {
    if (!root || !root.querySelectorAll) return null;
    var own = ownIdList || [];
    var links = root.querySelectorAll('a[href*="cityId="], a[href*="cityid="]');
    var target = null;
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      var cid = paramOf(href, 'cityId') || paramOf(href, 'cityid');
      if (!cid) continue;
      if (own.indexOf(cid) !== -1) {
        if (!target && i === 0) return null; // Kampf in eigener Stadt
        continue;
      }
      target = { id: cid, name: textOf(links[i]), islandId: paramOf(href, 'islandId') };
      break;
    }
    if (!target) return null;
    if (!target.islandId) {
      var il = root.querySelector('a[href*="islandId="]');
      if (il) target.islandId = paramOf(il.getAttribute('href'), 'islandId');
    }
    var text = textOf(root.body || root);
    var cm = /\[(\d{1,3}):(\d{1,3})\]/.exec(text);
    var won = WIN.test(text) ? true : (LOSS.test(text) ? false : null);
    if (won === true && LOSS.test(text) && !/gewonnen|won/i.test(text)) won = null;
    var time = parseGameTime(text);
    return {
      reportId: reportId || null,
      time: time,
      timeFromReport: time !== null,
      targetCityId: target.id,
      targetName: target.name.replace(/\s*\[\d+:\d+\]\s*$/, ''),
      islandId: target.islandId || null,
      coords: cm ? '[' + cm[1] + ':' + cm[2] + ']' : '',
      won: won
    };
  }

  /**
   * Bericht oder Berichtsliste: Enthält die Ansicht mehrere Tabellenzeilen mit
   * eigenem Datum, wird jede Zeile einzeln gelesen (Kampfberichte-Liste),
   * sonst das Ganze als ein Bericht. Gibt immer ein Array zurück.
   */
  function parseCombatReports(root, ownIdList, reportId) {
    if (!root || !root.querySelectorAll) return [];
    var rows = root.querySelectorAll('tr');
    var dated = [];
    for (var i = 0; i < rows.length; i++) {
      if (parseGameTime(textOf(rows[i])) !== null && rows[i].querySelector('a[href*="cityId="]')) dated.push(rows[i]);
    }
    if (dated.length > 1) {
      return dated.map(function (row) {
        var link = row.querySelector('a[href*="combatId="], a[href*="CombatId="]');
        return parseCombatReport(row, ownIdList, link ? reportIdFrom(link.getAttribute('href')) : null);
      }).filter(Boolean);
    }
    var one = parseCombatReport(root, ownIdList, reportId);
    return one ? [one] : [];
  }

  /* ------------------------------------------------------- Generalsansicht */

  // Botschaft -> Generalsansicht. Aufbau (table.embassyTable, Spalten Zeit | Auftrag |
  // Einheiten | von | nach, Zeit als Countdown-Skript mit enddate) stammt aus einem
  // öffentlichen Parser, ist aber nicht an Felix' Server bestätigt.
  var GENERAL_VIEWS = { embassyGeneralAttacksToAlly: 'incoming', embassyGeneralAttacksFromAlly: 'outgoing' };
  var COORD_RE = /\[\s*(\d{1,3})\s*:\s*(\d{1,3})\s*\]/;

  function coordsIn(text) {
    var m = COORD_RE.exec(String(text || ''));
    return m ? '[' + m[1] + ':' + m[2] + ']' : '';
  }

  /** "1T 2h 5m 3s", "2 Std. 5 Min.", "12m 4s" -> ms, sonst null. */
  function parseDuration(text) {
    var t = String(text || '').toLowerCase();
    var re = /(\d+)\s*(t|d|tag|tage|day|days|h|std|stunde|stunden|hour|hours|m|min|minute|minuten|s|sek|sec|sekunde|sekunden)\b\.?/g;
    var ms = 0, hit = false, m;
    var UNIT = { t: 86400, d: 86400, tag: 86400, tage: 86400, day: 86400, days: 86400,
      h: 3600, std: 3600, stunde: 3600, stunden: 3600, hour: 3600, hours: 3600,
      m: 60, min: 60, minute: 60, minuten: 60, s: 1, sek: 1, sec: 1, sekunde: 1, sekunden: 1 };
    while ((m = re.exec(t))) { ms += +m[1] * UNIT[m[2]] * 1000; hit = true; }
    return hit ? ms : null;
  }

  /** Ankunft aus der Zeitspalte: Countdown-Skript (enddate/currentdate in Sekunden) oder Text. */
  function arrivalOf(cell, now) {
    var scripts = cell.querySelectorAll ? cell.querySelectorAll('script') : [];
    for (var i = 0; i < scripts.length; i++) {
      var src = scripts[i].textContent || '';
      var e = /enddate['"]?\s*[:=]\s*(\d{9,13})/i.exec(src);
      if (!e) continue;
      var end = +e[1]; if (end < 1e12) end *= 1000;
      var c = /currentdate['"]?\s*[:=]\s*(\d{9,13})/i.exec(src);
      if (c) { var cur = +c[1]; if (cur < 1e12) cur *= 1000; return now + (end - cur); }
      return end;
    }
    var text = textOf(cell);
    var d = parseDuration(text);
    if (d !== null) return now + d;
    var abs = parseGameTime(text);
    return abs;
  }

  /** Spieler und Stadt aus einer Zelle („Spieler (Stadt)“, beides verlinkt). */
  function sideOf(cell) {
    var links = cell.querySelectorAll('a');
    var city = null, player = null;
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      var cid = paramOf(href, 'cityId') || paramOf(href, 'cityid');
      if (cid) city = { el: links[i], id: cid, href: href };
      else if (!player) player = links[i];
    }
    if (!player && links.length > 1 && city && links[0] !== city.el) player = links[0];
    var text = textOf(cell);
    var cityName = city ? textOf(city.el) : '';
    var playerName = player ? textOf(player) : text.replace(cityName, '').replace(/[()[\]\d:]/g, '').trim();
    var coords = coordsIn(city ? textOf(city.el) + ' ' + (city.el.getAttribute('title') || '') : '') || coordsIn(text);
    return {
      player: playerName,
      city: cityName.replace(COORD_RE, '').replace(/[()]/g, '').trim(),
      cityId: city ? city.id : null,
      islandId: city ? paramOf(city.href, 'islandId') : null,
      coords: coords
    };
  }

  /** Liest die Tabelle der Generalsansicht. Zeilen ohne 5 Spalten (Kopf, „keine Angriffe“) fallen weg. */
  function parseGeneral(root, now) {
    if (!root || !root.querySelectorAll) return null;
    now = now || Date.now();
    // Vor der Tabelle steht ein Filter (table.search: Alle / Landeinheiten / Schiffe), deshalb
    // alle Zeilen aller Tabellen prüfen; Filterzeilen haben keine Stadt-Links und fallen weg.
    var scope = root.querySelector('table.embassyTable') ? root.querySelectorAll('table.embassyTable tr') : root.querySelectorAll('tr');
    if (!scope.length && !root.querySelector('table')) return null;
    var rows = scope;
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var cells = rows[i].querySelectorAll('td');
      if (cells.length < 5) continue;
      var from = sideOf(cells[3]), to = sideOf(cells[4]);
      if (!from.cityId && !to.cityId) continue;
      out.push({
        arrival: arrivalOf(cells[0], now),
        mission: textOf(cells[1]),
        units: M.num(textOf(cells[2]).replace(/[.,\s]/g, '')),
        from: from,
        to: to
      });
    }
    return out;
  }

  /** Merkt sich Koordinaten aus Stadt-Links mit „[x:y]“ im Text oder Tooltip (z. B. Mitgliederliste). */
  function harvestCoords(world, root) {
    if (!root || !root.querySelectorAll) return 0;
    // Stadt-Links heißen je nach Ansicht cityId= oder selectCity= (Mitgliederliste der Botschaft:
    // verstecktes Lupen-Popup mit <a href="?view=island&islandId=358&selectCity=1471">Name [38:40]</a>).
    var SEL = 'a[href*="cityId="], a[href*="selectCity="]';
    var links = root.querySelectorAll(SEL);
    var n = 0;
    world.coords = world.coords || {};
    world.islands = world.islands || {};
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href');
      var cid = paramOf(href, 'cityId') || paramOf(href, 'selectCity');
      var c = coordsIn(textOf(links[i]) + ' ' + (links[i].getAttribute('title') || ''));
      if (!c && links[i].closest) {
        // Koordinaten in einer eigenen Spalte derselben Zeile, aber nur bei genau einer Stadt pro Zeile
        var row = links[i].closest('tr, li');
        if (row && row.querySelectorAll(SEL).length === 1) {
          var all = textOf(row).match(/\[\s*\d{1,3}\s*:\s*\d{1,3}\s*\]/g);
          if (all && all.length === 1) c = coordsIn(all[0]);
        }
      }
      if (cid && c && world.coords[cid] !== c) { world.coords[cid] = c; n++; }
      var iid = paramOf(href, 'islandId');
      if (iid && c && world.islands[iid] !== c) world.islands[iid] = c;
    }
    return n;
  }

  /**
   * Für die Fehlersuche: Ausschnitte rund um Stadt-/Insel-Links und Zahlenpaare „x:y“ der
   * zuletzt geöffneten Ansicht (z. B. Mitgliederliste mit Städte-Popup), ohne Sicherheitsschlüssel.
   */
  function linkSnippets(view, html) {
    var out = { view: view, laenge: html.length, stellen: [] };
    var seen = 0;
    [/cityId=\d+/g, /islandId=\d+/g, /\d{1,3}\s*:\s*\d{1,3}/g, /coord/gi].forEach(function (re) {
      var m, n = 0;
      while ((m = re.exec(html)) && n < 4 && seen < 12) {
        var from = Math.max(0, m.index - 500);
        if (out.stellen.some(function (st) { return Math.abs(st.at - from) < 600; })) continue;
        out.stellen.push({ at: from, text: html.slice(from, m.index + 400).replace(/actionRequest=[0-9a-f]+/gi, 'actionRequest=[entfernt]') });
        n++; seen++;
      }
    });
    return out;
  }

  /** Link zum erneuten Öffnen der Ansicht (ohne Sicherheitsschlüssel und ajax). */
  function cleanViewLink(url, view) {
    var s = String(url || '');
    if (s.indexOf('view=' + view) === -1) return '';
    var q = s.slice(s.indexOf('?') + 1).split('&').filter(function (kv) {
      return kv && !/^(actionRequest|ajax|backgroundView|templateView|currentCityId)=/i.test(kv);
    });
    return '?' + q.join('&');
  }

  function applyGeneral(world, kind, rows, link) {
    if (!rows) return false;
    world.general = world.general || {};
    world.general[kind] = { rows: rows.slice(0, 300), updatedAt: Date.now(), link: link || (world.general[kind] && world.general[kind].link) || '' };
    world.coords = world.coords || {};
    rows.forEach(function (r) {
      [r.from, r.to].forEach(function (s) { if (s.cityId && s.coords) world.coords[s.cityId] = s.coords; });
    });
    var ids = Object.keys(world.coords);
    if (ids.length > 3000) ids.slice(0, ids.length - 3000).forEach(function (id) { delete world.coords[id]; });
    return true;
  }

  /* ------------------------------------------------------- Seite auslesen */

  function gameModel() {
    try { return window.ikariam && window.ikariam.model ? window.ikariam.model : null; } catch (e) { return null; }
  }

  function domNumber(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    var t = textOf(el);
    if (!t || t === '-') return 0;
    var neg = /^[-−]/.test(t);
    var n = parseInt(t.replace(/[^\d]/g, ''), 10);
    if (!isFinite(n)) return null;
    return neg ? -n : n;
  }

  /** Produktion pro Stunde, wie sie in der Kopfzeile angezeigt wird. */
  function readDomProduction() {
    return {
      wood: domNumber('js_GlobalMenu_resourceProduction'),
      wine: domNumber('js_GlobalMenu_production_wine'),
      marble: domNumber('js_GlobalMenu_production_marble'),
      crystal: domNumber('js_GlobalMenu_production_crystal'),
      sulfur: domNumber('js_GlobalMenu_production_sulfur'),
      wineSpendings: domNumber('js_GlobalMenu_WineConsumption')
    };
  }

  function readDomAlert() {
    // Reihenfolge wichtig: der Link trägt die Status-Klasse, nicht der umgebende Container.
    var sels = ['#advMilitary a', '#js_GlobalMenu_military', '#advMilitary'];
    for (var i = 0; i < sels.length; i++) {
      var el = document.querySelector(sels[i]);
      if (el) return alertFromClass(el.className);
    }
    return null;
  }

  /** Hintergrundansicht: 'city', 'island', 'worldmap_iso' … */
  function backgroundId() {
    try {
      var bv = window.ikariam && window.ikariam.backgroundView;
      if (bv && bv.id) return String(bv.id);
    } catch (e) { /* ignorieren */ }
    return document.body ? document.body.id || null : null;
  }

  function screenData() {
    try {
      var bv = window.ikariam && window.ikariam.backgroundView;
      return bv && bv.screen && bv.screen.data ? bv.screen.data : null;
    } catch (e) { return null; }
  }

  function readDomGold() {
    // Nur ausgeschriebene Zahlen übernehmen (keine Kurzformen wie „64.8M“).
    var el = document.getElementById('js_GlobalMenu_gold');
    if (!el) return null;
    var t = textOf(el);
    if (!/^[\d.,\s\u00a0\u202f']+$/.test(t)) return null;
    var n = parseInt(t.replace(/[^\d]/g, ''), 10);
    return isFinite(n) ? n : null;
  }

  function currentViewId() {
    try {
      var tv = window.ikariam && window.ikariam.templateView;
      if (tv && tv.id) return tv.id;
    } catch (e) { /* ignorieren */ }
    var m = /[?&]view=([^&]+)/.exec(location.search);
    return m ? m[1] : null;
  }

  /* ------------------------------------------------------- Speichern */

  function applyCityList(world, list) {
    if (!list || !list.length) return;
    var order = [];
    list.forEach(function (c) {
      var cur = world.cities[c.id] || { id: c.id };
      cur.name = c.name;
      cur.coords = c.coords;
      if (c.tradegood) cur.tradegood = c.tradegood;
      world.cities[c.id] = cur;
      order.push(c.id);
    });
    world.order = order;
  }

  function applyHeader(world, h, dom) {
    applyCityList(world, h.cityList);
    if (!h.cityId) return false;
    var city = world.cities[h.cityId] || { id: h.cityId, name: 'Stadt ' + h.cityId };
    var production = h.production;
    if (dom) {
      // Werte aus der Kopfzeile sind bereits pro Stunde und genau das, was der Spieler sieht.
      // Bei Luxusgütern nur das Gut der Stadt übernehmen (ausgeblendete Felder können veraltet sein).
      M.RESOURCES.forEach(function (r) {
        var relevant = r === 'wood' || r === h.producedTradegood;
        if (relevant && dom[r] !== null && dom[r] !== undefined && dom[r] > 0) production[r] = dom[r];
      });
      if (dom.wineSpendings !== null && dom.wineSpendings !== undefined && !h.wineSpendings) h.wineSpendings = dom.wineSpendings;
    }
    city.resources = h.resources;
    city.max = h.max;
    city.production = production;
    city.wineSpendings = h.wineSpendings;
    city.updatedAt = Date.now();
    world.cities[h.cityId] = city;
    if (world.order.indexOf(h.cityId) === -1) world.order.push(h.cityId);
    return true;
  }

  function selectedCityId() {
    var m = gameModel();
    if (!m) return null;
    return normalizeCityList(m.relatedCityData).selectedId;
  }

  function applyMilitary(world, cityId, mil, raw) {
    if (!cityId) return false;
    if (!mil.units.length && !mil.ships.length) {
      debugLog.military = { cityId: cityId, note: 'keine Einheiten erkannt', html: raw ? String(raw).slice(0, 6000) : null };
      return false;
    }
    var city = world.cities[cityId] || { id: cityId, name: 'Stadt ' + cityId };
    city.military = { units: mil.units, ships: mil.ships, updatedAt: Date.now() };
    world.cities[cityId] = city;
    debugLog.military = { cityId: cityId, parsed: mil, html: raw ? String(raw).slice(0, 6000) : null };
    return true;
  }

  function applyGold(world, g, domAmount) {
    if (!g && (domAmount === null || domAmount === undefined)) return false;
    var cur = world.gold || {};
    var hasDom = domAmount !== null && domAmount !== undefined;
    var amount = g && g.amount !== null ? g.amount : null;
    if (hasDom && (amount === null || (amount === 0 && domAmount > 0))) amount = domAmount;
    if (amount === null || (amount === 0 && cur.amount > 0 && !hasDom)) amount = cur.amount; // verdächtige 0 nicht übernehmen
    var out = {
      amount: amount,
      income: g && g.hasRates ? g.income : cur.income,
      upkeep: g && g.hasRates ? g.upkeep : cur.upkeep,
      scientists: g && g.hasRates ? g.scientists : cur.scientists,
      gods: g && g.hasRates ? g.gods : cur.gods,
      badTax: g && g.hasRates ? g.badTax : cur.badTax,
      net: g && g.hasRates ? g.net : cur.net,
      updatedAt: Date.now()
    };
    if (out.amount === undefined || out.amount === null) return false;
    world.gold = out;
    return true;
  }

  function ownIds(world) { return world.order || []; }

  /** Speichert Stadt- bzw. Inselansicht (die zuletzt gesehene) und die Gebäude eigener Städte. */
  function applyScreen(world, kind, data) {
    if (!data) return false;
    data.updatedAt = Date.now();
    world.screens = world.screens || {};
    if (kind === 'city') {
      data.own = ownIds(world).indexOf(data.id) !== -1;
      world.screens.city = data;
      if (data.own) {
        var c = world.cities[data.id] || { id: data.id, name: data.name };
        c.buildings = { list: data.buildings, free: data.free, endUpgradeTime: data.endUpgradeTime, updatedAt: data.updatedAt };
        if (data.islandId) c.islandId = data.islandId;
        world.cities[data.id] = c;
      }
    } else {
      var own = ownIds(world);
      var avatar = '';
      try { avatar = String(window.ikariam.model.avatarId || ''); } catch (e) { avatar = ''; }
      data.slots.forEach(function (s) { s.own = own.indexOf(s.id) !== -1 || (!!avatar && s.ownerId === avatar); });
      world.screens.island = data;
      rememberIsland(world, data);
    }
    return true;
  }


  /** Merkt sich fremde Städte und Inselkoordinaten aus der Inselansicht (für die Reisezeit). */
  function rememberIsland(world, data) {
    if (!data || !data.id) return;
    world.islands = world.islands || {};
    if (data.coords) world.islands[data.id] = data.coords;
    world.foreign = world.foreign || {};
    data.slots.forEach(function (s) {
      if (s.own) return;
      world.foreign[s.id] = { name: s.name, owner: s.ownerName, islandId: data.id, coords: data.coords, at: Date.now() };
    });
    var ids = Object.keys(world.foreign);
    if (ids.length > 1500) {
      ids.sort(function (a, b) { return world.foreign[a].at - world.foreign[b].at; });
      ids.slice(0, ids.length - 1500).forEach(function (id) { delete world.foreign[id]; });
    }
  }

  /** Übernimmt einen Kampfbericht als Hafen-Timer (nur Siege bzw. unklares Ergebnis, nur neuere). */
  function applyCombatReport(world, r, raw) {
    debugLog.report = { parsed: r, html: raw ? String(raw).slice(0, 8000) : null };
    if (!r || r.won === false) return false;
    world.harbors = world.harbors || {};
    var cur = world.harbors[r.targetCityId];
    var time = r.time || Date.now();
    if (cur && cur.reportId && r.reportId && cur.reportId === r.reportId) return false;
    if (cur && cur.clearedAt >= time) return false;
    world.harbors[r.targetCityId] = {
      cityId: r.targetCityId,
      name: r.targetName || (cur && cur.name) || ('Stadt ' + r.targetCityId),
      islandId: r.islandId || (cur && cur.islandId) || null,
      coords: r.coords || (cur && cur.coords) || '',
      clearedAt: time,
      exactTime: !!r.timeFromReport,
      won: r.won,
      reportId: r.reportId,
      source: 'report'
    };
    return true;
  }

  function reportIdFrom(url) {
    var m = /[?&](?:detailedCombatId|combatId)=(\d+)/i.exec(String(url || ''));
    return m ? m[1] : null;
  }

  function applyAlert(world, a) {
    if (!a) return;
    world.alert = { active: a.active, cls: a.cls, updatedAt: Date.now() };
  }

  /* ------------------------------------------------------- Ablauf */

  var world = null;

  function emit() {
    IKM.storage.saveWorld(world);
    listeners.forEach(function (cb) { try { cb(world); } catch (e) { logError(e); } });
  }

  function logError(e) {
    debugLog.errors.push(String(e && e.stack || e).slice(0, 500));
    if (debugLog.errors.length > 10) debugLog.errors.shift();
  }

  /** Liest den aktuellen Stand direkt von der Seite. */
  function captureFromPage() {
    try {
      var m = gameModel();
      var dom = readDomProduction();
      debugLog.dom = dom;
      if (m) {
        debugLog.model = sanitize(pickModel(m));
        var h = normalizeHeader(m);
        if (h) applyHeader(world, h, dom);
        else applyCityList(world, normalizeCityList(m.relatedCityData).cities);
      }
      applyGold(world, m ? normalizeGold(m) : null, readDomGold());
      var bg = backgroundId();
      var sd = screenData();
      if (bg === 'city' || isCityScreen(sd)) applyScreen(world, 'city', normalizeCityScreen(sd));
      else if (bg === 'island' || isIslandScreen(sd)) applyScreen(world, 'island', normalizeIslandScreen(sd));
      applyAlert(world, readDomAlert());
      if (currentViewId() === 'cityMilitary' || document.getElementById('cityMilitary')) {
        var root = document.getElementById('cityMilitary') || document;
        applyMilitary(world, selectedCityId(), parseMilitary(root), root.innerHTML);
      }
      var vid = currentViewId();
      if (vid && GENERAL_VIEWS[vid] && document.getElementById(vid)) {
        var gv = document.getElementById(vid);
        applyGeneral(world, GENERAL_VIEWS[vid], parseGeneral(gv), cleanViewLink(location.href, vid));
        harvestCoords(world, gv);
      }
      if (vid && REPORT_VIEW.test(vid) && document.getElementById(vid)) {
        var rv = document.getElementById(vid);
        parseCombatReports(rv, ownIds(world), reportIdFrom(location.search)).forEach(function (r) {
          applyCombatReport(world, r, rv.innerHTML);
        });
      }
      emit();
    } catch (e) { logError(e); }
  }

  /** Verarbeitet eine mitgelesene AJAX-Antwort. */
  function handlePayload(payload, url) {
    try {
      var changed = false;
      var header = findWithKey(payload, 'currentResources');
      if (header) {
        var h = normalizeHeader(header);
        if (h) {
          if (!h.cityId) h.cityId = selectedCityId();
          changed = applyHeader(world, h, null) || changed;
        }
      }
      var hd = findWithKey(payload, 'headerData');
      if (hd && isObj(hd.headerData)) changed = applyGold(world, normalizeGold(hd.headerData), null) || changed;
      var cityScreen = findWhere(payload, isCityScreen);
      if (cityScreen) changed = applyScreen(world, 'city', normalizeCityScreen(cityScreen)) || changed;
      var islandScreen = findWhere(payload, isIslandScreen);
      if (islandScreen) changed = applyScreen(world, 'island', normalizeIslandScreen(islandScreen)) || changed;
      var adv = findWithKey(payload, 'advisors');
      if (adv && isObj(adv.advisors) && adv.advisors.military) {
        var mc = adv.advisors.military;
        applyAlert(world, alertFromClass(isObj(mc) ? (mc.cssclass || mc.cssClass || mc['class']) : mc));
        changed = true;
      }
      if (Array.isArray(payload)) {
        payload.forEach(function (entry) {
          if (!Array.isArray(entry) || entry[0] !== 'changeView' || !Array.isArray(entry[1])) return;
          var view = String(entry[1][0] || '');
          if (typeof entry[1][1] !== 'string') return;
          if (GENERAL_VIEWS[view]) {
            var gdoc = new DOMParser().parseFromString(entry[1][1], 'text/html');
            var grows = parseGeneral(gdoc);
            var gh = entry[1][1], gi = gh.indexOf('id="mainview"');
            gh = gh.slice(gi > 0 ? gi : 0, (gi > 0 ? gi : 0) + 16000);
            // in 3500er-Stücken, damit der Debug-Export (kürzt lange Texte) alles behält
            debugLog.general = { view: view, rows: grows ? grows.length : null, erkannt: grows ? grows.slice(0, 3) : null,
              html: gh.match(/[\s\S]{1,3500}/g) };
            changed = applyGeneral(world, GENERAL_VIEWS[view], grows, cleanViewLink(url, view)) || changed;
            harvestCoords(world, gdoc);
          } else if (/\[\s*\d{1,3}\s*:\s*\d{1,3}\s*\]/.test(entry[1][1])) {
            // Jede Ansicht mit „[x:y]“ an Stadt-Links (Mitgliederliste, Spielerprofil, …) liefert Koordinaten.
            changed = harvestCoords(world, new DOMParser().parseFromString(entry[1][1], 'text/html')) > 0 || changed;
          }
          if (view !== 'cityMilitary' && /cityId=|islandId=/.test(entry[1][1])) debugLog.links = linkSnippets(view, entry[1][1]);
          if (view === 'cityMilitary') {
            var doc = new DOMParser().parseFromString(entry[1][1], 'text/html');
            changed = applyMilitary(world, selectedCityId(), parseMilitary(doc), entry[1][1]) || changed;
          } else if (REPORT_VIEW.test(view)) {
            var rdoc = new DOMParser().parseFromString(entry[1][1], 'text/html');
            var reps = parseCombatReports(rdoc, ownIds(world), reportIdFrom(url));
            if (!reps.length) debugLog.report = { view: view, note: 'kein Ziel erkannt', html: entry[1][1].slice(0, 8000) };
            reps.forEach(function (rep) {
              rep.view = view;
              changed = applyCombatReport(world, rep, entry[1][1]) || changed;
            });
          }
        });
      }
      if (changed) emit();
    } catch (e) { logError(e); }
    // Ikariam überträgt die Antwort kurz danach ins Modell und die Kopfzeile.
    setTimeout(captureFromPage, 250);
  }

  function hookXhr() {
    var X = window.XMLHttpRequest;
    if (!X || X.prototype.__ikmHooked) return;
    X.prototype.__ikmHooked = true;
    var origSend = X.prototype.send;
    X.prototype.send = function () {
      var xhr = this;
      xhr.addEventListener('load', function () {
        var text;
        try {
          if (xhr.responseType && xhr.responseType !== 'text') return;
          text = xhr.responseText;
        } catch (e) { return; }
        if (!text || text.charAt(0) !== '[') return;
        var payload;
        try { payload = JSON.parse(text); } catch (e) { return; }
        recordXhr(xhr.responseURL, payload);
        handlePayload(payload, xhr.responseURL);
      });
      return origSend.apply(this, arguments);
    };
  }

  /* ------------------------------------------------------- Debug */

  function pickModel(m) {
    var keys = ['currentResources', 'maxResources', 'resourceProduction', 'tradegoodProduction',
      'producedTradegood', 'wineSpendings', 'relatedCityData', 'isOwnCity', 'requestTime', 'serverTime',
      'gold', 'income', 'upkeep', 'scientistsUpkeep', 'godGoldResult', 'badTaxAccountant', 'avatarId'];
    var out = {};
    keys.forEach(function (k) { if (m[k] !== undefined) out[k] = m[k]; });
    out._alleSchluessel = Object.keys(m);
    return out;
  }

  function sanitize(v, depth) {
    depth = depth || 0;
    if (depth > 8) return '[zu tief]';
    if (typeof v === 'string') return v.length > 4000 ? v.slice(0, 4000) + '…[gekürzt]' : v;
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.slice(0, 50).map(function (x) { return sanitize(x, depth + 1); });
    var out = {};
    Object.keys(v).forEach(function (k) {
      out[k] = SENSITIVE.test(k) ? '[entfernt]' : sanitize(v[k], depth + 1);
    });
    return out;
  }

  function recordXhr(url, payload) {
    var u = String(url || '').replace(/actionRequest=[^&]*/gi, 'actionRequest=[entfernt]');
    debugLog.xhr.push({ at: new Date().toISOString(), url: u, payload: sanitize(payload) });
    if (debugLog.xhr.length > 5) debugLog.xhr.shift();
  }

  /** Aufbau der offenen Spielfenster (Klassen, Höhen) für die Fehlersuche. */
  function windowInfo() {
    var out = [];
    var wins = document.querySelectorAll('#templateView, .templateView');
    for (var i = 0; i < wins.length && i < 3; i++) {
      var walk = function (el, depth) {
        if (depth > 3 || out.length > 40) return;
        out.push({ tiefe: depth, tag: el.tagName, id: el.id, klasse: String(el.className).slice(0, 80),
          hoehe: el.offsetHeight, stil: (el.getAttribute('style') || '').slice(0, 120) });
        for (var c = 0; c < el.children.length && c < 8; c++) walk(el.children[c], depth + 1);
      };
      walk(wins[i], 0);
    }
    return { innerHeight: window.innerHeight, elemente: out };
  }

  function debugExport() {
    return JSON.stringify({
      tool: 'Ikariam Mobile',
      version: IKM.VERSION,
      host: location.hostname,
      view: currentViewId(),
      background: backgroundId(),
      backgroundDaten: sanitize(screenData()),
      goldDom: readDomGold(),
      fenster: windowInfo(),
      userAgent: navigator.userAgent,
      at: new Date().toISOString(),
      gespeichert: world,
      roh: debugLog
    }, null, 2);
  }

  /* ------------------------------------------------------- Start */

  function start() {
    world = IKM.storage.loadWorld();
    hookXhr();
    captureFromPage();
  }

  return {
    start: start,
    captureFromPage: captureFromPage,
    handlePayload: handlePayload,
    getWorld: function () { return world; },
    currentCityId: selectedCityId,
    backgroundId: backgroundId,
    resetWorld: function () { IKM.storage.clearWorld(); world = IKM.storage.loadWorld(); emit(); },
    onChange: function (cb) { listeners.push(cb); },
    save: emit,
    debugExport: debugExport,
    // für Tests
    normalizeHeader: normalizeHeader,
    normalizeCityList: normalizeCityList,
    alertFromClass: alertFromClass,
    parseMilitary: parseMilitary,
    findWithKey: findWithKey,
    normalizeGold: normalizeGold,
    normalizeCityScreen: normalizeCityScreen,
    normalizeIslandScreen: normalizeIslandScreen,
    sanitize: sanitize,
    parseCombatReport: parseCombatReport,
    parseCombatReports: parseCombatReports,
    parseGameTime: parseGameTime,
    applyCombatReport: applyCombatReport,
    parseDuration: parseDuration,
    parseGeneral: parseGeneral,
    cleanViewLink: cleanViewLink,
    applyGeneral: applyGeneral,
    linkSnippets: linkSnippets,
    harvestCoords: harvestCoords
  };
})();
