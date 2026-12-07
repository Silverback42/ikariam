/*
 * „Seite an Bildschirmbreite anpassen“: setzt das Viewport-Meta-Tag auf die
 * tatsächliche Breite der Desktop-Seite, damit sie ohne seitliches Scrollen
 * auf den Bildschirm passt. Außerdem liefert dieses Modul den Skalierungsfaktor,
 * mit dem unser Panel unabhängig vom Seiten-Zoom gut lesbar bleibt.
 */
IKM.viewport = (function () {
  'use strict';

  var META_ID = 'ikariam-mobile-viewport';
  var original = null;      // ursprünglicher content-Wert (oder '' wenn kein Tag existierte)
  var active = false;
  var timer = null;

  function pageWidth() {
    var de = document.documentElement;
    var b = document.body;
    var w = Math.max(de ? de.scrollWidth : 0, b ? b.scrollWidth : 0);
    // Ikariam-Desktopseite ist mindestens ~1000px breit; Ausreißer begrenzen.
    return Math.min(Math.max(w, 320), 2400);
  }

  function metaTag() {
    return document.querySelector('meta[name="viewport"]');
  }

  function apply() {
    if (!active) return;
    var meta = metaTag();
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'viewport';
      meta.id = META_ID;
      (document.head || document.documentElement).appendChild(meta);
    }
    var w = pageWidth();
    // Nicht weiter rauszoomen lassen als „ganze Breite“: dahinter liegt nur leere Fläche.
    var s = Math.min(1, deviceWidth() / w);
    var sc = (Math.ceil(s * 1000) / 1000).toString(); // aufrunden, sonst wird die Seite 1px breiter
    var content = 'width=' + w + ', initial-scale=' + sc + ', minimum-scale=' + sc + ', user-scalable=yes';
    baseContent = content;
    fitScale = sc;
    if (zoomLocked) content = lockedContent();
    if (meta.getAttribute('content') !== content) {
      meta.setAttribute('content', content);
      // Ikariam passt die Höhe der Kartenansicht beim resize-Ereignis an.
      setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) { /* alt */ } }, 50);
    }
  }

  /* ---- Kein Reinzoomen beim Tippen ----------------------------------------
   * Mobile Browser zoomen automatisch in ein Eingabefeld, wenn dessen Schrift
   * auf dem Bildschirm kleiner als 16px ist; bei der verkleinerten Desktopseite
   * ist das immer so (z. B. Truppen senden). Der Zoom bleibt danach stehen und
   * das Menü oben ist weg. Deshalb: solange ein Feld bedient wird, Zoom auf
   * „ganze Breite“ festhalten; danach Zoom und Scrollposition zurücksetzen.
   */
  var baseContent = null, fitScale = null, zoomLocked = false, zoomGuardOn = false;
  var unlockTimer = null, savedScroll = null;
  var FIELD = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=image]), select, textarea';

  function lockedContent() {
    return baseContent.replace('user-scalable=yes', 'maximum-scale=' + fitScale + ', user-scalable=no');
  }

  function isField(el) {
    return !!(el && el.matches && el.matches(FIELD) && !(el.getRootNode && el.getRootNode() instanceof ShadowRoot));
  }

  function lockZoom() {
    if (!zoomGuardOn || !active || !baseContent) return;
    clearTimeout(unlockTimer);
    if (!zoomLocked) savedScroll = { x: window.scrollX, y: window.scrollY };
    zoomLocked = true;
    var meta = metaTag();
    if (meta) meta.setAttribute('content', lockedContent());
  }

  function unlockZoom() {
    if (!zoomLocked) return;
    clearTimeout(unlockTimer);
    // Kurz festhalten (zoomt sicher auf ganze Breite zurück), dann wieder freigeben.
    unlockTimer = setTimeout(function () {
      if (isField(document.activeElement)) return; // nächstes Feld wird schon bedient
      zoomLocked = false;
      var meta = metaTag();
      if (meta && baseContent) meta.setAttribute('content', baseContent);
      if (savedScroll) window.scrollTo(savedScroll.x, savedScroll.y);
      savedScroll = null;
    }, 350);
  }

  function onPointer(e) { if (isField(e.target)) lockZoom(); }
  function onFocusIn(e) { if (isField(e.target)) lockZoom(); }
  function onFocusOut(e) { if (isField(e.target)) unlockZoom(); }

  function setZoomGuard(on) {
    on = !!on;
    if (on === zoomGuardOn) return;
    zoomGuardOn = on;
    var m = on ? 'addEventListener' : 'removeEventListener';
    document[m]('touchstart', onPointer, true);
    document[m]('pointerdown', onPointer, true);
    document[m]('focusin', onFocusIn, true);
    document[m]('focusout', onFocusOut, true);
    document[m]('submit', unlockZoom, true);
    if (!on && zoomLocked) { savedScroll = null; zoomLocked = true; unlockZoom(); }
  }

  /* ---- Weißen Bereich füllen ---------------------------------------------
   * Das Spiel ist im Querformat gebaut. Im Hochformat (vor allem rausgezoomt)
   * endet die Seite, bevor der Bildschirm endet, und darunter ist es weiß.
   * Wir färben den Seitenhintergrund dunkel und ziehen html/body auf volle Höhe.
   */
  var FILL_ID = 'ikariam-mobile-fill';
  var FILL_CSS = 'html{background:#1c1610 !important;min-height:100%;}' +
    'body{min-height:100%;}';

  function setFill(on) {
    var el = document.getElementById(FILL_ID);
    if (on && !el) {
      el = document.createElement('style');
      el.id = FILL_ID;
      el.textContent = FILL_CSS;
      (document.head || document.documentElement).appendChild(el);
    } else if (!on && el) {
      el.parentNode.removeChild(el);
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(function () { apply(); scheduleStretch(); }, 300);
  }

  function setFit(on) {
    if (on === active) { if (on) apply(); return; }
    var meta = metaTag();
    if (on) {
      original = meta ? (meta.getAttribute('content') || '') : null;
      active = true;
      apply();
      window.addEventListener('resize', schedule);
      window.addEventListener('load', schedule);
      scheduleStretch();
    } else {
      active = false;
      window.removeEventListener('resize', schedule);
      window.removeEventListener('load', schedule);
      if (meta) {
        if (original === null || meta.id === META_ID) meta.parentNode.removeChild(meta);
        else meta.setAttribute('content', original);
      }
      original = null;
    }
  }

  /** Breite des Geräts in CSS-Pixeln bei Zoom 1 (Hoch- bzw. Querformat). */
  function deviceWidth() {
    var sw = screen.width || 0, sh = screen.height || 0;
    var landscape = window.matchMedia && window.matchMedia('(orientation: landscape)').matches;
    var w = landscape ? Math.max(sw, sh) : Math.min(sw, sh);
    return w || window.innerWidth;
  }

  /**
   * Sichtbarer Bereich und Faktor, um den unser Panel vergrößert werden muss,
   * damit 16px auch bei herausgezoomter Desktopseite echte 16px sind.
   */
  function visible() {
    var vv = window.visualViewport;
    var width = vv ? vv.width : window.innerWidth;
    var height = vv ? vv.height : window.innerHeight;
    var f = Math.max(1, width / deviceWidth());
    return {
      left: vv ? vv.offsetLeft : 0,
      top: vv ? vv.offsetTop : 0,
      width: width,
      height: height,
      scale: f
    };
  }

  /* ---- Spielfenster nach unten verlängern ---------------------------------
   * Mit „Seite anpassen“ ist die Seite im Hochformat viel höher als das Spiel
   * erwartet; Fenster wie Militärübersicht oder Kampfberichte bleiben aber oben
   * als kleiner Block. Wir ziehen das offene Fenster (und seinen Scrollbereich)
   * bis kurz über die Fußleiste. Läuft nur bei aktivem „Seite anpassen“.
   */
  var stretchOn = false;
  var stretchTimers = [];
  var WINDOW_SEL = '#templateView, .templateView';
  var GROW_SEL = '.mainContentBox, .mainContentScroll';

  function fixedHeight(el) {
    return parseFloat(el.style.height) || parseFloat(getComputedStyle(el).height) || el.offsetHeight;
  }

  /**
   * Ursprüngliche Höhe (vor unserer Änderung). Hat Ikariam die Höhe inzwischen
   * selbst neu gesetzt, gilt dessen Wert als neue Basis.
   */
  function baseHeight(el) {
    var applied = el.getAttribute('data-ikm-applied');
    if (applied !== null && el.style.height === applied) return parseFloat(el.getAttribute('data-ikm-base'));
    var h = fixedHeight(el);
    el.setAttribute('data-ikm-base', String(h));
    el.removeAttribute('data-ikm-applied');
    return h;
  }

  function setExtra(el, extra) {
    var base = baseHeight(el);
    var v = Math.round(base + extra) + 'px';
    el.style.setProperty('height', v, 'important');
    el.style.setProperty('max-height', 'none', 'important');
    el.setAttribute('data-ikm-applied', el.style.height);
  }

  /**
   * Wie hoch ist der Inhalt des Scrollbereichs wirklich? Ikariam schiebt den
   * Inhalt mit eigener Scrollleiste (absolut positioniert, abgeschnitten), daher
   * zählt die Unterkante aller sichtbaren Nachfahren, nicht scrollHeight.
   */
  function contentHeight(scroll) {
    var sr = scroll.getBoundingClientRect();
    var max = 0;
    var all = scroll.getElementsByTagName('*');
    var n = Math.min(all.length, 3000);
    for (var i = 0; i < n; i++) {
      var el = all[i];
      if (/scroll_(area|arrow|bar)|scrollbar/i.test(el.className && el.className.baseVal === undefined ? el.className : '')) continue;
      var r = el.getBoundingClientRect();
      if (!r.height) continue;
      if (r.bottom - sr.top > max) max = r.bottom - sr.top;
    }
    // Inhalte, die per Scrollleiste nach oben geschoben sind, zählen mit.
    max += scroll.scrollTop;
    return Math.max(max, scroll.scrollHeight > scroll.clientHeight + 1 ? scroll.scrollHeight : 0);
  }

  /**
   * Verlängert jedes offene Fenster nur so weit, wie sein Inhalt es braucht,
   * höchstens bis kurz über die Fußleiste. Ist der Inhalt länger, wird gescrollt.
   */
  function stretchWindows() {
    if (!stretchOn || !active) return;
    var footer = document.getElementById('footer');
    var fh = footer && getComputedStyle(footer).position === 'fixed' ? footer.offsetHeight : 0;
    var bottom = window.innerHeight - fh - 8;
    var wins = document.querySelectorAll(WINDOW_SEL);
    for (var i = 0; i < wins.length; i++) {
      var w = wins[i];
      if (!w.offsetParent && getComputedStyle(w).position !== 'fixed') continue; // unsichtbar
      var scroll = w.querySelector('.mainContentScroll') || w.querySelector('.mainContentBox');
      if (!scroll) continue;
      var parts = [];
      var all = w.querySelectorAll(GROW_SEL);
      for (var k = 0; k < all.length; k++) parts.push(all[k]);
      var growWin = !!(w.style.height || getComputedStyle(w).maxHeight !== 'none');
      if (growWin) parts.unshift(w);
      // Aktuell angewendete Verlängerung (am Scrollbereich gemessen).
      var applied = scroll.getAttribute('data-ikm-applied') === scroll.style.height ?
        parseFloat(scroll.style.height) - parseFloat(scroll.getAttribute('data-ikm-base')) : 0;
      var baseScroll = baseHeight(scroll);
      var room = bottom - (w.getBoundingClientRect().bottom - applied); // Platz bis zum Bildschirmende
      var need = contentHeight(scroll) - baseScroll;                    // was der Inhalt zusätzlich braucht
      var extra = Math.max(0, Math.min(room, need));
      if (Math.abs(extra - applied) < 2) continue;
      parts.forEach(function (el) { setExtra(el, extra); });
      scroll.style.setProperty('overflow-y', 'auto', 'important');
      scroll.style.setProperty('-webkit-overflow-scrolling', 'touch');
      // Ikariams eigene Scrollleiste an die neue Höhe anpassen lassen.
      try { if (window.ikariam && ikariam.controller && ikariam.controller.adjustSizes) ikariam.controller.adjustSizes(); } catch (e) { /* egal */ }
    }
  }

  /** Nach einem Ansichtswechsel mehrmals versuchen (Ikariam baut Fenster animiert auf). */
  function scheduleStretch() {
    if (!stretchOn || !active) return;
    stretchTimers.forEach(clearTimeout);
    stretchTimers = [150, 500, 1200].map(function (ms) { return setTimeout(stretchWindows, ms); });
  }

  function setStretch(on) {
    stretchOn = !!on;
    if (stretchOn) scheduleStretch();
  }

  return { setFit: setFit, setFill: setFill, setStretch: setStretch, setZoomGuard: setZoomGuard, scheduleStretch: scheduleStretch,
    stretchWindows: stretchWindows, visible: visible, pageWidth: pageWidth };
})();
