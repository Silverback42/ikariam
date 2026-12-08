/*
 * Mobile Oberfläche: schwebender Button + Vollbild-Panel mit Tabs, komplett im
 * Shadow-DOM, damit weder Ikariam- noch ikaeasy-CSS hineinfunkt.
 */
IKM.ui = (function () {
  'use strict';

  var M = IKM.model;
  var host, shadow, layer, fab, panel, content, banner, tabs, chip, title;
  var state = { open: false, tab: 'resources', copyStatus: '', confirmReset: false, debugText: '', lastBg: null };
  var BG_TABS = { city: 'city', island: 'island' };
  var settings;
  var tickTimer = null;
  var secTimer = null;

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
    '<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="18" height="4" rx="1"/><rect x="3" y="16" width="18" height="4" rx="1"/></svg>';

  function build() {
    host = document.createElement('div');
    host.id = 'ikariam-mobile-root';
    host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;';
    shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + IKM.css + '</style>' +
      '<div class="layer">' +
        '<button class="gold-chip" type="button" data-action="gold" aria-label="Gold"></button>' +
        '<button class="fab" type="button" aria-label="Ikariam Mobile öffnen">' + ICON + '<i class="alert-dot"></i><i class="harbor-dot">⚓</i></button>' +
        '<div class="panel" role="dialog" aria-label="Ikariam Mobile" lang="de">' +
          '<div class="topbar"><h1 data-action="gold">Übersicht</h1>' +
            '<button class="icon-btn" type="button" data-action="close" aria-label="Schließen">✕</button></div>' +
          '<div class="alert-banner" role="alert"><span>⚠ Angriff gemeldet!</span>' +
            '<a href="?view=militaryAdvisor" data-close>Militärberater öffnen</a></div>' +
          '<div class="tabs" role="tablist">' +
            '<button class="tab" role="tab" data-tab="city">Stadt</button>' +
            '<button class="tab" role="tab" data-tab="island">Insel</button>' +
            '<button class="tab" role="tab" data-tab="resources">Lager</button>' +
            '<button class="tab" role="tab" data-tab="military">Militär</button>' +
            '<button class="tab narrow" role="tab" data-tab="harbor" aria-label="Häfen">⚓</button>' +
            '<button class="tab narrow" role="tab" data-tab="general" aria-label="Generalsübersicht">⚔</button>' +
            '<button class="tab narrow" role="tab" data-tab="settings" aria-label="Einstellungen">⚙</button>' +
          '</div>' +
          '<div class="content"></div>' +
        '</div>' +
      '</div>';
    (document.body || document.documentElement).appendChild(host);

    layer = shadow.querySelector('.layer');
    fab = shadow.querySelector('.fab');
    panel = shadow.querySelector('.panel');
    content = shadow.querySelector('.content');
    banner = shadow.querySelector('.alert-banner');
    tabs = shadow.querySelectorAll('.tab');
    chip = shadow.querySelector('.gold-chip');
    title = shadow.querySelector('.topbar h1');

    fab.addEventListener('click', function () { setOpen(true); });
    shadow.addEventListener('click', onClick);
    shadow.addEventListener('change', onChange);

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', position);
      window.visualViewport.addEventListener('scroll', position);
    }
    window.addEventListener('resize', position);
    window.addEventListener('orientationchange', function () { setTimeout(position, 300); });
  }

  /** Legt die Ebene genau über den sichtbaren Bereich und gleicht den Seiten-Zoom aus. */
  function position() {
    var v = IKM.viewport.visible();
    var w = v.width / v.scale;
    var h = v.height / v.scale;
    layer.style.left = v.left + 'px';
    layer.style.top = v.top + 'px';
    layer.style.width = w + 'px';
    layer.style.height = h + 'px';
    layer.style.transform = 'scale(' + v.scale + ')';
    layer.classList.toggle('wide', w >= 700);
  }

  function applySettings() {
    layer.setAttribute('data-theme', settings.theme);
    fab.classList.toggle('left', settings.fabSide === 'left');
    chip.classList.toggle('left', settings.fabSide === 'left');
    layer.classList.toggle('no-chip', !settings.goldChip);
    IKM.viewport.setFit(!!settings.fitViewport);
    IKM.viewport.setFill(!!settings.fillBlank);
    IKM.viewport.setStretch(!!settings.stretchWindows);
    IKM.viewport.setZoomGuard(!!settings.noInputZoom);
    setTimeout(position, 350);
  }

  function setOpen(open) {
    state.open = open;
    layer.classList.toggle('open', open);
    clearInterval(tickTimer);
    clearInterval(secTimer);
    if (open) {
      // Beim Öffnen passend zur Spielansicht: Stadt -> Gebäude, Insel -> Städte.
      var bg = IKM.capture.backgroundId();
      if (bg !== state.lastBg) {
        state.lastBg = bg;
        if (BG_TABS[bg]) state.tab = BG_TABS[bg];
      }
      // Drängt ein Hafen-Timer, zuerst die Häfen zeigen.
      if (IKM.harbor.urgency(IKM.capture.getWorld(), settings, Date.now())) state.tab = 'harbor';
      position();
      render();
      tickTimer = setInterval(render, 30000); // Hochrechnung aktuell halten
      secTimer = setInterval(function () { if (state.tab === 'general') IKM.general.tick(content, Date.now()); }, 1000);
    }
  }

  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-action],[data-tab],[data-close]') : null;
    if (!t) return;
    if (t.hasAttribute('data-tab')) {
      state.tab = t.getAttribute('data-tab');
      state.copyStatus = '';
      state.confirmReset = false;
      render();
      content.scrollTop = 0;
      return;
    }
    if (t.hasAttribute('data-close')) { setOpen(false); return; } // Link läuft normal weiter
    var action = t.getAttribute('data-action');
    if (action === 'close') setOpen(false);
    else if (action === 'game') { e.preventDefault(); openGame(t.getAttribute('data-sel'), t.getAttribute('data-href')); }
    else if (action === 'gold') {
      state.tab = 'resources';
      state.lastBg = IKM.capture.backgroundId();
      if (!state.open) setOpen(true); else render();
      content.scrollTop = 0;
    }
    else if (action === 'gen-dir' || action === 'gen-focus' || action === 'gen-support') { IKM.general.action(action, t); render(); }
    else if (action === 'harbor-now' || action === 'harbor-del' || action === 'harbor-add') harborAction(action, t);
    else if (action === 'copy-debug') copyDebug();
    else if (action === 'share-debug') shareDebug();
    else if (action === 'reset') {
      if (!state.confirmReset) { state.confirmReset = true; render(); return; }
      state.confirmReset = false;
      IKM.capture.resetWorld();
      IKM.capture.captureFromPage();
      state.copyStatus = 'Gespeicherte Daten gelöscht.';
      render();
    }
  }

  function harborAction(action, t) {
    var world = IKM.capture.getWorld();
    if (action === 'harbor-add') {
      var pick = shadow.querySelector('[data-harbor-pick]');
      if (!pick || !pick.value) return;
      IKM.harbor.startNow(world, pick.value, Date.now());
    } else if (action === 'harbor-now') IKM.harbor.startNow(world, t.getAttribute('data-id'), Date.now());
    else IKM.harbor.remove(world, t.getAttribute('data-id'));
    IKM.capture.save();
  }

  function onChange(e) {
    var el = e.target;
    var key = el.getAttribute && el.getAttribute('data-setting');
    if (!key) return;
    var val = el.type === 'checkbox' ? el.checked : el.value;
    if (key === 'staleHours') val = parseInt(val, 10) || 6;
    if (key === 'shipSpeed' || key === 'harborHours' || key === 'harborBuffer' || key === 'poseidon') val = parseInt(val, 10) || 0;
    settings[key] = val;
    IKM.storage.saveSettings(settings);
    applySettings();
    render();
  }

  /**
   * Tipp auf einen Eintrag: Panel schließen und dasselbe tun wie ein Tipp auf
   * der Spielkarte (Klick auf das Original-Element). Gibt es das Element nicht,
   * wird der normale Spiel-Link geöffnet. Das ist immer eine Aktion des Spielers.
   */
  function openGame(sel, href) {
    setOpen(false);
    var el = null;
    (sel || '').split('|').some(function (q) {
      if (!q) return false;
      try { el = document.querySelector(q); } catch (err) { el = null; }
      return !!el;
    });
    if (el) { el.click(); return; }
    if (href) location.href = href;
  }

  function copyDebug() {
    var text = IKM.capture.debugExport();
    state.debugText = text;
    var done = function (ok) {
      state.copyStatus = ok ? 'Rohdaten kopiert. Füge sie im Chat mit Claude ein.' :
        'Kopieren nicht erlaubt. Markiere den Text unten und kopiere ihn von Hand.';
      render();
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
        return;
      }
    } catch (e) { /* weiter mit Fallback */ }
    done(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function shareDebug() {
    var text = IKM.capture.debugExport();
    state.debugText = text;
    navigator.share({ title: 'Ikariam Mobile Debug', text: text }).catch(function () { /* abgebrochen */ });
    render();
  }

  function renderSettings() {
    var opt = function (val, label, cur) {
      return '<option value="' + val + '"' + (String(cur) === String(val) ? ' selected' : '') + '>' + label + '</option>';
    };
    return '' +
      '<section class="card">' +
        '<label class="setting"><span class="label">Seite an Bildschirmbreite anpassen' +
          '<small>Die ganze Spielseite passt ohne seitliches Scrollen auf den Bildschirm.</small></span>' +
          '<span class="switch"><input type="checkbox" data-setting="fitViewport"' + (settings.fitViewport ? ' checked' : '') + '><span></span></span></label>' +
        '<label class="setting"><span class="label">Kein Reinzoomen beim Tippen' +
          '<small>Nur mit „Seite anpassen“: Eingabefelder (z. B. Truppen senden) zoomen nicht mehr rein, danach passt die Seite wieder.</small></span>' +
          '<span class="switch"><input type="checkbox" data-setting="noInputZoom"' + (settings.noInputZoom ? ' checked' : '') + '><span></span></span></label>' +
        '<label class="setting"><span class="label">Fenster bis unten verlängern' +
          '<small>Nur mit „Seite anpassen“: Militär, Berichte usw. reichen bis zum Bildschirmende.</small></span>' +
          '<span class="switch"><input type="checkbox" data-setting="stretchWindows"' + (settings.stretchWindows ? ' checked' : '') + '><span></span></span></label>' +
        '<label class="setting"><span class="label">Weißen Rand füllen' +
          '<small>Beim Rauszoomen ist unter dem Spiel dunkler Hintergrund statt Weiß.</small></span>' +
          '<span class="switch"><input type="checkbox" data-setting="fillBlank"' + (settings.fillBlank ? ' checked' : '') + '><span></span></span></label>' +
        '<label class="setting"><span class="label">Gold am Button anzeigen' +
          '<small>Goldbestand und Bilanz pro Stunde über dem runden Button.</small></span>' +
          '<span class="switch"><input type="checkbox" data-setting="goldChip"' + (settings.goldChip ? ' checked' : '') + '><span></span></span></label>' +
        '<label class="setting"><span class="label">Darstellung</span>' +
          '<select data-setting="theme">' + opt('auto', 'Automatisch', settings.theme) + opt('light', 'Hell', settings.theme) + opt('dark', 'Dunkel', settings.theme) + '</select></label>' +
        '<label class="setting"><span class="label">Als veraltet markieren nach</span>' +
          '<select data-setting="staleHours">' + [1, 3, 6, 12, 24, 48].map(function (h) { return opt(h, h + ' Std', settings.staleHours); }).join('') + '</select></label>' +
        '<label class="setting"><span class="label">Button-Position</span>' +
          '<select data-setting="fabSide">' + opt('right', 'Rechts', settings.fabSide) + opt('left', 'Links', settings.fabSide) + '</select></label>' +
      '</section>' +
      '<section class="card">' +
        '<div class="card-title">Fehlersuche</div>' +
        '<p class="hint">Wenn Werte fehlen oder falsch sind: Rohdaten kopieren und an Claude schicken. ' +
          'Sicherheitsschlüssel (actionRequest) werden vorher entfernt.</p>' +
        '<div class="btn-row">' +
          '<button class="btn primary" type="button" data-action="copy-debug">Rohdaten kopieren</button>' +
          (navigator.share ? '<button class="btn" type="button" data-action="share-debug">Teilen</button>' : '') +
        '</div>' +
        '<div class="status">' + esc(state.copyStatus) + '</div>' +
        '<textarea class="debug' + (state.debugText ? ' show' : '') + '" readonly>' + esc(state.debugText) + '</textarea>' +
        '<div class="btn-row"><button class="btn danger" type="button" data-action="reset">' +
          (state.confirmReset ? 'Wirklich alle gespeicherten Daten löschen?' : 'Gespeicherte Daten löschen') + '</button></div>' +
      '</section>' +
      '<p class="footer-note">Ikariam Mobile ' + esc(IKM.VERSION) + ' · zeigt nur an, was Ikariam ohnehin lädt. ' +
        'Es werden keine Spielaktionen automatisch ausgeführt.</p>';
  }

  function render() {
    var world = IKM.capture.getWorld();
    var alert = world && world.alert && world.alert.active;
    fab.classList.toggle('has-alert', !!alert);
    var now = Date.now();
    var urgent = world ? IKM.harbor.urgency(world, settings, now) : null;
    fab.classList.toggle('harbor-soon', urgent === 'soon');
    fab.classList.toggle('harbor-late', urgent === 'late');
    var hTab = shadow.querySelector('[data-tab="harbor"]');
    hTab.classList.toggle('urgent', !!urgent);
    shadow.querySelector('[data-tab="general"]').classList.toggle('urgent', !!(world && IKM.general.activeIncoming(world, now)));
    banner.classList.toggle('show', !!alert);
    var g = IKM.gold.summary(world, now);
    chip.innerHTML = g ? '<span>🪙 ' + esc(g.amountText) + '</span>' + (g.netText ? '<span class="rate ' + g.netClass + '">' + esc(g.netText) + '</span>' : '') : '';
    chip.classList.toggle('show', !!g);
    title.innerHTML = g ? '🪙 ' + M.formatNumber(g.amount) + (g.netText ? ' <span class="rate ' + g.netClass + '">' + esc(g.netText) + '</span>' : '') : 'Übersicht';
    if (!state.open) return;
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-tab') === state.tab ? 'true' : 'false');
    }
    var scroll = content.scrollTop;
    var ctx = { background: IKM.capture.backgroundId(), currentCityId: IKM.capture.currentCityId() };
    if (state.tab === 'city') content.innerHTML = IKM.city.render(world, settings, now, ctx);
    else if (state.tab === 'island') content.innerHTML = IKM.island.render(world, settings, now, ctx);
    else if (state.tab === 'resources') content.innerHTML = IKM.gold.card(world, now) + IKM.resources.render(world, settings, now, ctx.currentCityId);
    else if (state.tab === 'military') content.innerHTML = IKM.military.render(world, settings, now);
    else if (state.tab === 'harbor') content.innerHTML = IKM.harbor.render(world, settings, now);
    else if (state.tab === 'general') content.innerHTML = IKM.general.render(world, settings, now);
    else content.innerHTML = renderSettings();
    content.scrollTop = scroll;
  }

  function start() {
    settings = IKM.storage.loadSettings();
    build();
    position();
    applySettings();
    IKM.capture.onChange(render);
    IKM.capture.onChange(function () { IKM.viewport.scheduleStretch(); });
    render();
    setInterval(function () { if (!state.open) render(); }, 60000); // Hafen-Hinweis am Button aktuell halten
  }

  return { start: start, esc: esc, render: render, open: function () { setOpen(true); } };
})();
