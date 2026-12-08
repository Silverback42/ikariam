// ==UserScript==
// @name        Ikariam Mobile
// @namespace   https://github.com/Silverback42/ikariam
// @version     0.6.0
// @description Handy-Oberfläche für Ikariam: Stadt, Insel, Gold, Ressourcen und Militär. Nur Anzeige, keine automatischen Aktionen.
// @match       https://*.ikariam.gameforge.com/*
// @exclude     https://lobby.ikariam.gameforge.com/*
// @grant       none
// @run-at      document-idle
// @noframes
// @updateURL   https://raw.githubusercontent.com/Silverback42/ikariam/HEAD/ikariam-mobile/dist/ikariam-mobile.meta.js
// @downloadURL https://raw.githubusercontent.com/Silverback42/ikariam/HEAD/ikariam-mobile/dist/ikariam-mobile.user.js
// @supportURL  https://github.com/Silverback42/ikariam/issues
// ==/UserScript==

(function () {
'use strict';
var IKM = {};
IKM.VERSION = "0.6.0";
IKM.css = ":host { all: initial; }\n* { box-sizing: border-box; }\n\n.layer {\n  --bg: #f6f3ec; --card: #ffffff; --text: #1f1b16; --muted: #6b6257; --line: #e4ddd0;\n  --accent: #8a5a1f; --accent-text: #ffffff; --bar: #ece6da;\n  --ok: #4f8a3a; --high: #d08a1c; --full: #c7362b; --pos: #2f7a2b; --neg: #b3261e;\n  --wood: #8b5a2b; --wine: #8e2c5a; --marble: #9aa3ad; --crystal: #3a8fb7; --sulfur: #c9a227;\n  position: fixed; left: 0; top: 0; transform-origin: 0 0; pointer-events: none;\n  font-family: system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif;\n  font-size: 16px; line-height: 1.4; color: var(--text);\n  -webkit-text-size-adjust: 100%; text-size-adjust: 100%;\n}\n@media (prefers-color-scheme: dark) {\n  .layer:not([data-theme=\"light\"]) {\n    --bg: #15130f; --card: #221f1a; --text: #f1ece3; --muted: #aaa093; --line: #36312a;\n    --accent: #d39a52; --accent-text: #1b150d; --bar: #36312a;\n    --pos: #7cc46a; --neg: #ff8a80; --marble: #b8c0c9;\n  }\n}\n.layer[data-theme=\"dark\"] {\n  --bg: #15130f; --card: #221f1a; --text: #f1ece3; --muted: #aaa093; --line: #36312a;\n  --accent: #d39a52; --accent-text: #1b150d; --bar: #36312a;\n  --pos: #7cc46a; --neg: #ff8a80; --marble: #b8c0c9;\n}\n\nbutton, select, input { font: inherit; color: inherit; }\na { color: inherit; text-decoration: none; }\n\n/* ---------- schwebender Button ---------- */\n.fab {\n  position: absolute; bottom: 20px; right: 16px; width: 60px; height: 60px; border-radius: 50%;\n  border: 0; background: var(--accent); color: var(--accent-text); pointer-events: auto;\n  box-shadow: 0 4px 14px rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center;\n  font-size: 26px; cursor: pointer; -webkit-tap-highlight-color: transparent;\n}\n.fab.left { right: auto; left: 16px; }\n.fab svg { width: 28px; height: 28px; }\n.fab .alert-dot {\n  position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; border-radius: 50%;\n  background: var(--full); border: 2px solid #fff; display: none;\n}\n.fab.has-alert .alert-dot { display: block; }\n.layer.open .fab { display: none; }\n\n/* ---------- Panel ---------- */\n.panel {\n  position: absolute; inset: 0; background: var(--bg); pointer-events: auto;\n  display: none; flex-direction: column; overscroll-behavior: contain;\n}\n.layer.open .panel { display: flex; }\n/* Medienabfragen sehen die (breite) Desktop-Seite, deshalb setzt panel.js die Klasse selbst. */\n.layer.wide .panel { left: auto; width: 480px; box-shadow: -6px 0 24px rgba(0,0,0,.25); }\n.topbar {\n  display: flex; align-items: center; gap: 8px; padding: 6px 8px 6px 16px;\n  border-bottom: 1px solid var(--line); background: var(--card);\n}\n.topbar h1 { font-size: 18px; margin: 0; flex: 1; font-weight: 650; }\n.icon-btn {\n  min-width: 48px; min-height: 48px; border: 0; background: transparent; border-radius: 12px;\n  font-size: 24px; cursor: pointer; display: flex; align-items: center; justify-content: center;\n}\n.icon-btn:active { background: var(--line); }\n.tabs { display: flex; background: var(--card); border-bottom: 1px solid var(--line); }\n.tab {\n  flex: 1; min-height: 48px; border: 0; background: transparent; cursor: pointer;\n  font-size: 16px; color: var(--muted); border-bottom: 3px solid transparent;\n}\n.tab[aria-selected=\"true\"] { color: var(--text); border-bottom-color: var(--accent); font-weight: 600; }\n.content {\n  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;\n  padding: 12px 12px 32px;\n}\n\n/* ---------- Angriffs-Hinweis ---------- */\n.alert-banner {\n  display: none; align-items: center; gap: 10px; min-height: 48px; padding: 10px 16px;\n  background: var(--full); color: #fff; font-weight: 600;\n}\n.alert-banner.show { display: flex; }\n.alert-banner a { text-decoration: underline; margin-left: auto; padding: 8px 0; }\n\n/* ---------- Karten ---------- */\n.card {\n  background: var(--card); border: 1px solid var(--line); border-radius: 14px;\n  padding: 4px 14px 12px; margin-bottom: 12px;\n}\n.card.is-stale { opacity: .8; }\n.card-head {\n  display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; min-height: 48px;\n  padding: 10px 0 8px; border-bottom: 1px solid var(--line); margin-bottom: 8px;\n}\n.city-name { font-size: 18px; font-weight: 650; text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }\n.coords { color: var(--muted); }\n.age { color: var(--muted); font-size: 14px; flex-basis: 100%; }\n.age.stale { color: var(--high); font-weight: 600; }\n.badge { font-size: 12px; background: var(--accent); color: var(--accent-text); border-radius: 8px; padding: 1px 7px; vertical-align: 2px; text-decoration: none; display: inline-block; }\n.card-title { font-weight: 650; padding: 10px 0 8px; }\n.hint { color: var(--muted); margin: 6px 0; }\n.hint.big { font-size: 17px; padding: 24px 8px; text-align: center; }\n.hint.small { font-size: 14px; margin: 2px 0; }\n\n.res { padding: 6px 0; }\n.res-head, .res-foot { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }\n.res-name { display: inline-flex; align-items: center; gap: 6px; }\n.res-amount { font-variant-numeric: tabular-nums; font-weight: 600; }\n.res-amount small { color: var(--muted); font-weight: 400; font-size: 14px; }\n.res-foot { font-size: 14px; }\n.dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }\n.dot-wood { background: var(--wood); } .dot-wine { background: var(--wine); }\n.dot-marble { background: var(--marble); } .dot-crystal { background: var(--crystal); }\n.dot-sulfur { background: var(--sulfur); }\n.bar { height: 10px; background: var(--bar); border-radius: 5px; overflow: hidden; margin: 4px 0; }\n.fill { height: 100%; border-radius: 5px; }\n.fill-ok { background: var(--ok); } .fill-high { background: var(--high); } .fill-full { background: var(--full); }\n.rate { font-variant-numeric: tabular-nums; color: var(--muted); }\n.rate.pos { color: var(--pos); } .rate.neg { color: var(--neg); }\n.note { color: var(--muted); }\n.note.warn { color: var(--full); font-weight: 600; }\n\n.sum-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }\n.sum-cell { display: flex; flex-direction: column; }\n.sum-cell strong { font-size: 18px; font-variant-numeric: tabular-nums; }\n.sum-cell .rate { font-size: 14px; }\n\n.mil-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 6px 14px; }\n.mil-title { font-weight: 600; color: var(--muted); font-size: 14px; text-transform: uppercase; letter-spacing: .04em; margin: 4px 0; }\n.mil-list { list-style: none; margin: 0; padding: 0; }\n.mil-list li { display: flex; justify-content: space-between; gap: 8px; padding: 6px 0; border-bottom: 1px dashed var(--line); }\n.mil-list li:last-child { border-bottom: 0; }\n.mil-list strong { font-variant-numeric: tabular-nums; }\n\n/* ---------- Einstellungen ---------- */\n.setting {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px;\n  padding: 8px 0; border-bottom: 1px solid var(--line);\n}\n.setting:last-child { border-bottom: 0; }\n.setting .label { flex: 1; }\n.setting .label small { display: block; color: var(--muted); font-size: 14px; }\n.switch { position: relative; width: 56px; height: 32px; flex: none; }\n.switch input { position: absolute; inset: -8px; opacity: 0; width: 72px; height: 48px; margin: 0; cursor: pointer; z-index: 1; }\n.switch span { position: absolute; inset: 0; background: var(--bar); border-radius: 16px; transition: background .15s; }\n.switch span::after {\n  content: \"\"; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%;\n  background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform .15s;\n}\n.switch input:checked + span { background: var(--accent); }\n.switch input:checked + span::after { transform: translateX(24px); }\nselect { min-height: 44px; min-width: 120px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--card); }\n.btn {\n  min-height: 48px; padding: 0 18px; border-radius: 12px; border: 1px solid var(--line);\n  background: var(--card); cursor: pointer; font-weight: 600;\n}\n.btn.primary { background: var(--accent); color: var(--accent-text); border-color: var(--accent); }\n.btn.danger { color: var(--full); }\n.btn-row { display: flex; flex-wrap: wrap; gap: 10px; padding: 10px 0; }\ntextarea.debug {\n  width: 100%; height: 160px; font: 12px/1.3 ui-monospace, monospace; border-radius: 10px;\n  border: 1px solid var(--line); background: var(--bg); color: var(--text); padding: 8px; display: none;\n}\ntextarea.debug.show { display: block; }\n.status { color: var(--pos); font-size: 14px; min-height: 20px; }\n.footer-note { color: var(--muted); font-size: 14px; padding: 8px 2px; }\n\n/* ---------- Gold-Chip über dem Button ---------- */\n.gold-chip {\n  position: absolute; bottom: 88px; right: 12px; pointer-events: auto; display: none;\n  flex-direction: column; align-items: flex-end; gap: 0; min-height: 44px; padding: 4px 12px;\n  border: 1px solid var(--line); border-radius: 14px; background: var(--card); color: var(--text);\n  box-shadow: 0 3px 10px rgba(0,0,0,.25); font-size: 14px; line-height: 1.25; font-weight: 600;\n  font-variant-numeric: tabular-nums; cursor: pointer; -webkit-tap-highlight-color: transparent;\n}\n.gold-chip.show { display: flex; }\n.gold-chip.left { right: auto; left: 12px; align-items: flex-start; }\n.gold-chip .rate { font-size: 13px; }\n.layer.no-chip .gold-chip, .layer.open .gold-chip { display: none; }\n.topbar h1 { font-variant-numeric: tabular-nums; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.topbar h1 .rate { font-size: 15px; font-weight: 600; margin-left: 6px; }\n.tab.narrow { flex: 0 0 52px; font-size: 20px; }\n.tab { font-size: 15px; padding: 0 2px; }\n\n/* ---------- Gold-Karte ---------- */\n.gold-main { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }\n.gold-main strong { font-size: 26px; font-variant-numeric: tabular-nums; }\n.rate.big { font-size: 18px; font-weight: 650; }\n.gold-list { margin-top: 6px; }\n\n/* ---------- Stadt / Insel ---------- */\n.city-name.plain { text-decoration: none; }\n.badge.alt { background: var(--line); color: var(--text); }\n.busy-line { margin: 6px 0; font-weight: 600; color: var(--high); }\n.city-head { padding-bottom: 6px; }\n.city-head .btn-row { padding: 4px 0 6px; }\n.b-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 12px; }\n.layer.wide .b-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n.b-tile {\n  display: flex; align-items: center; gap: 8px; min-height: 64px; padding: 8px 10px; text-align: left;\n  background: var(--card); border: 1px solid var(--line); border-radius: 12px; cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n.b-tile:active, .i-row:active { background: var(--line); }\n.b-tile.is-busy { border-color: var(--high); box-shadow: inset 0 0 0 1px var(--high); }\n.b-tile.can-up { border-color: var(--ok); }\n.b-tile.free { border-style: dashed; color: var(--muted); min-height: 48px; }\n.b-icon { font-size: 22px; width: 28px; text-align: center; flex: none; }\n.b-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }\n.b-name { font-size: 15px; font-weight: 600; line-height: 1.2; overflow-wrap: break-word; -webkit-hyphens: auto; hyphens: auto; }\n.b-status { font-size: 12px; color: var(--muted); }\n.b-status.busy { color: var(--high); font-weight: 600; }\n.b-status.up { color: var(--pos); }\n.b-level {\n  flex: none; min-width: 36px; height: 36px; padding: 0 6px; border-radius: 18px; background: var(--accent);\n  color: var(--accent-text); font-weight: 700; font-size: 17px; display: flex; align-items: center; justify-content: center;\n  font-variant-numeric: tabular-nums;\n}\n.b-level.small { min-width: 32px; height: 32px; font-size: 15px; }\n.dot.big { width: 18px; height: 18px; }\n.list-card { padding: 2px 0; overflow: hidden; }\n.i-row {\n  display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; padding: 8px 14px; text-align: left;\n  background: transparent; border: 0; border-bottom: 1px solid var(--line); cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n.i-row:last-child { border-bottom: 0; }\n.i-row.own { background: color-mix(in srgb, var(--accent) 12%, transparent); }\n.i-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }\n.i-owner { font-size: 14px; color: var(--muted); }\n.i-owner b { color: var(--text); font-weight: 600; }\n.state { font-size: 12px; border-radius: 6px; padding: 0 6px; background: var(--line); color: var(--text); }\n.st-inactive .state { background: var(--high); color: #fff; }\n.st-vacation .state { background: var(--crystal); color: #fff; }\n.chev { color: var(--muted); font-size: 24px; }\n\n/* ---------- Hafen-Timer ---------- */\n.fab .harbor-dot {\n  position: absolute; bottom: -2px; left: -2px; min-width: 22px; height: 22px; border-radius: 11px; font-size: 13px;\n  font-style: normal; line-height: 22px; text-align: center; background: var(--high); color: #fff;\n  border: 2px solid #fff; display: none;\n}\n.fab.harbor-soon .harbor-dot { display: block; }\n.fab.harbor-late .harbor-dot { display: block; background: var(--full); }\n.tab.urgent { color: var(--high); font-weight: 700; }\n.hb-main { font-size: 17px; margin: 4px 0; }\n.hb-main strong { font-size: 22px; font-variant-numeric: tabular-nums; }\n.hb-in { color: var(--muted); font-size: 15px; }\n.hb-line { color: var(--muted); font-size: 14px; margin: 2px 0; }\n.hb-line b { color: var(--text); font-weight: 600; }\n.hb-line.warn { color: var(--high); font-weight: 600; }\n.hb-badge { font-size: 13px; font-weight: 700; border-radius: 8px; padding: 1px 8px; background: var(--line); }\n.hb-soon { border-color: var(--high); box-shadow: inset 0 0 0 1px var(--high); }\n.hb-soon .hb-badge { background: var(--high); color: #fff; }\n.hb-late { border-color: var(--full); box-shadow: inset 0 0 0 2px var(--full); }\n.hb-late .hb-badge { background: var(--full); color: #fff; }\n.hb-back { opacity: .7; }\n.card select[data-harbor-pick] { flex: 1; min-width: 0; }\n\n/* ---------- Generalsübersicht ---------- */\n.layer { --in: #d2342a; --out: #2f6fd0; --sea: #dfe9ef; --grid: rgba(40,70,90,.10); --grid5: rgba(40,70,90,.25); }\n@media (prefers-color-scheme: dark) {\n  .layer:not([data-theme=\"light\"]) { --in: #ff6b5e; --out: #6aa5ff; --sea: #17242c; --grid: rgba(180,210,230,.08); --grid5: rgba(180,210,230,.22); }\n}\n.layer[data-theme=\"dark\"] { --in: #ff6b5e; --out: #6aa5ff; --sea: #17242c; --grid: rgba(180,210,230,.08); --grid5: rgba(180,210,230,.22); }\n.g-chips { display: flex; gap: 8px; margin-bottom: 10px; }\n.g-chip {\n  flex: 1; min-height: 44px; border-radius: 22px; border: 1px solid var(--line); background: var(--card);\n  font-size: 15px; cursor: pointer; padding: 0 8px; white-space: nowrap;\n}\n.g-chip b { font-variant-numeric: tabular-nums; }\n.g-chip.on { background: var(--accent); color: var(--accent-text); border-color: var(--accent); }\n.g-chip.incoming.on { background: var(--in); border-color: var(--in); color: #fff; }\n.g-chip.outgoing.on { background: var(--out); border-color: var(--out); color: #fff; }\n.g-map-card { padding: 8px; }\n.g-map { display: block; width: 100%; height: auto; max-height: 62vh; border-radius: 10px; touch-action: manipulation; }\n.g-sea { fill: var(--sea); }\n.g-grid { stroke: var(--grid); stroke-width: .05; }\n.g-grid5 { stroke: var(--grid5); stroke-width: .09; }\n.g-axis { fill: var(--muted); text-anchor: middle; font-family: inherit; }\n.g-own { fill: var(--muted); opacity: .75; }\n.g-line { fill: none; stroke-linecap: round; opacity: .8; }\n.g-line.incoming { stroke: var(--in); }\n.g-line.outgoing { stroke: var(--out); stroke-dasharray: 1 .6; }\n.g-head.incoming { fill: var(--in); }\n.g-head.outgoing { fill: var(--out); }\n.g-hit { fill: transparent; }\n.g-pt { cursor: pointer; }\n.g-dot { stroke: #fff; }\n.g-dot.incoming { fill: var(--in); }\n.g-dot.outgoing { fill: var(--out); }\n.g-dot.sel, .g-src.sel { stroke: var(--text); }\n.g-ring { fill: none; stroke: var(--out); }\n.g-src { fill: var(--sea); }\n.g-src.incoming { stroke: var(--in); }\n.g-src.outgoing { stroke: var(--out); }\n.g-num { fill: #fff; text-anchor: middle; font-weight: 700; font-family: inherit; pointer-events: none; }\n.g-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 13px; color: var(--muted); padding: 8px 4px 2px; }\n.g-legend .lg { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 5px; vertical-align: -1px; }\n.lg.incoming { background: var(--in); }\n.lg.outgoing { background: var(--out); }\n.lg.own { background: var(--muted); border-radius: 3px; }\n.g-focus { align-self: center; font-weight: 600; flex: 1; }\n.g-section { font-weight: 700; margin: 16px 4px 6px; font-size: 15px; text-transform: uppercase; letter-spacing: .03em; }\n.g-section.incoming { color: var(--in); }\n.g-section.outgoing { color: var(--out); }\n.g-card.incoming { border-left: 4px solid var(--in); }\n.g-card.outgoing { border-left: 4px solid var(--out); }\n.g-badge { border-radius: 8px; padding: 1px 8px; font-size: 14px; font-weight: 700; color: #fff; }\n.g-badge.incoming { background: var(--in); }\n.g-badge.outgoing { background: var(--out); }\n.g-city { color: var(--muted); font-weight: 400; }\n.coords.warn { color: var(--high); }\n.g-rows { list-style: none; margin: 0; padding: 0; }\n.g-row { display: flex; gap: 12px; padding: 8px 0; border-top: 1px solid var(--line); align-items: flex-start; }\n.g-when { flex: 0 0 76px; display: flex; flex-direction: column; }\n.g-when b { font-size: 18px; font-variant-numeric: tabular-nums; }\n.g-when small { color: var(--muted); font-size: 13px; }\n.g-when.running b { color: var(--in); font-size: 15px; }\n.g-what { flex: 1; min-width: 0; font-size: 15px; }\n.g-mission { font-weight: 600; }\n.g-mission.fight { color: var(--in); }\n.g-from { display: block; color: var(--muted); font-size: 14px; }\n.g-from a, .g-card .city-name a { text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }\n.g-src-line { display: flex; align-items: center; gap: 10px; padding: 6px 0; border-top: 1px solid var(--line); }\n.g-src-line span { flex: 1; display: flex; flex-direction: column; }\n.g-src-line small { color: var(--muted); font-size: 13px; }\n.hint.warn { color: var(--high); }\n.g-row:first-child { border-top: 0; }\n.g-toggle { display: flex; align-items: center; gap: 8px; min-height: 40px; font-size: 14px; color: var(--muted); padding: 0 4px 6px; }\n.g-toggle input { width: 20px; height: 20px; }\n";
// ---- src/core/model.js ----
/*
 * Reine Berechnungsfunktionen (kein DOM, kein Speicher) – werden mit Node getestet.
 * Alle Raten sind pro Stunde, alle Zeitstempel in Millisekunden.
 */
IKM.model = (function () {
  'use strict';

  var RESOURCES = ['wood', 'wine', 'marble', 'crystal', 'sulfur'];
  var LABELS = { wood: 'Holz', wine: 'Wein', marble: 'Marmor', crystal: 'Kristallglas', sulfur: 'Schwefel' };
  var HOUR = 3600 * 1000;

  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'string') {
      var n = parseFloat(v.replace(/[^\d.\-]/g, ''));
      return isFinite(n) ? n : 0;
    }
    return 0;
  }

  /** Netto-Rate pro Stunde (Wein: Produktion minus Verbrauch). */
  function netRate(city, res) {
    var prod = num(city.production && city.production[res]);
    if (res === 'wine') prod -= num(city.wineSpendings);
    return prod;
  }

  /** Hochgerechneter Bestand einer Ressource zum Zeitpunkt `now`. */
  function projectAmount(city, res, now) {
    var base = num(city.resources && city.resources[res]);
    var max = num(city.max && city.max[res]);
    var hours = Math.max(0, (now - num(city.updatedAt)) / HOUR);
    var value = base + netRate(city, res) * hours;
    if (value < 0) value = 0;
    if (max > 0 && value > max) value = Math.max(max, base); // nie über das Lager hinaus wachsen
    return Math.floor(value);
  }

  /** Stunden, bis das Lager voll ist. 0 = schon voll, null = wird nie voll. */
  function hoursUntilFull(city, res, now) {
    var max = num(city.max && city.max[res]);
    if (max <= 0) return null;
    var cur = projectAmount(city, res, now);
    if (cur >= max) return 0;
    var rate = netRate(city, res);
    if (rate <= 0) return null;
    return (max - cur) / rate;
  }

  /** Stunden, bis der Wein aufgebraucht ist. null = kein Netto-Verbrauch. */
  function wineHoursLeft(city, now) {
    var rate = netRate(city, 'wine');
    if (rate >= 0) return null;
    return projectAmount(city, 'wine', now) / -rate;
  }

  function fillRatio(city, res, now) {
    var max = num(city.max && city.max[res]);
    if (max <= 0) return 0;
    return Math.min(1, projectAmount(city, res, now) / max);
  }

  function isStale(city, now, staleHours) {
    if (!city.updatedAt) return true;
    return now - city.updatedAt > (staleHours || 6) * HOUR;
  }

  /** Summen über alle Städte (hochgerechnet). */
  function totals(cities, now) {
    var out = { amount: {}, rate: {} };
    RESOURCES.forEach(function (r) { out.amount[r] = 0; out.rate[r] = 0; });
    cities.forEach(function (c) {
      if (!c.updatedAt) return;
      RESOURCES.forEach(function (r) {
        out.amount[r] += projectAmount(c, r, now);
        out.rate[r] += netRate(c, r);
      });
    });
    return out;
  }

  function formatNumber(n) {
    n = Math.round(num(n));
    var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + s;
  }

  function formatSigned(n) {
    n = Math.round(num(n));
    return (n > 0 ? '+' : '') + formatNumber(n);
  }

  /** Dauer in Stunden -> "3 T 4 Std", "5 Std 12 Min", "12 Min". */
  function formatHours(h) {
    if (h === null || h === undefined || !isFinite(h)) return '–';
    if (h <= 0) return 'jetzt';
    var mins = Math.round(h * 60);
    var d = Math.floor(mins / 1440);
    var hr = Math.floor((mins % 1440) / 60);
    var m = mins % 60;
    if (d > 0) return d + ' T ' + hr + ' Std';
    if (hr > 0) return hr + ' Std ' + m + ' Min';
    return Math.max(1, m) + ' Min';
  }

  /** "vor 5 Min", "vor 3 Std", "vor 2 T". */
  function formatAge(ts, now) {
    if (!ts) return 'nie';
    var mins = Math.floor((now - ts) / 60000);
    if (mins < 1) return 'gerade eben';
    if (mins < 60) return 'vor ' + mins + ' Min';
    var h = Math.floor(mins / 60);
    if (h < 48) return 'vor ' + h + ' Std';
    return 'vor ' + Math.floor(h / 24) + ' T';
  }

  /** Kurzform für knappe Anzeigen: 950, 12,3 Tsd, 1,25 Mio. */
  function formatCompact(n) {
    n = num(n);
    var a = Math.abs(n), sign = n < 0 ? '-' : '';
    var fmt = function (v, d) { return v.toFixed(d).replace(/\.0+$/, '').replace('.', ','); };
    if (a >= 1e6) return sign + fmt(a / 1e6, a >= 1e8 ? 0 : 2) + ' Mio';
    if (a >= 1e4) return sign + fmt(a / 1e3, a >= 1e5 ? 0 : 1) + ' Tsd';
    return formatNumber(n);
  }

  /** Hochgerechneter Goldbestand (nie unter 0). */
  function projectGold(gold, now) {
    if (!gold || gold.amount === null || gold.amount === undefined) return null;
    var hours = Math.max(0, (now - num(gold.updatedAt)) / HOUR);
    return Math.max(0, Math.floor(num(gold.amount) + num(gold.net) * hours));
  }

  /** Stunden, bis das Gold aufgebraucht ist. null = Bilanz nicht negativ. */
  function goldHoursLeft(gold, now) {
    if (!gold || !(num(gold.net) < 0)) return null;
    return projectGold(gold, now) / -num(gold.net);
  }

  return {
    RESOURCES: RESOURCES,
    formatCompact: formatCompact,
    projectGold: projectGold,
    goldHoursLeft: goldHoursLeft,
    LABELS: LABELS,
    num: num,
    netRate: netRate,
    projectAmount: projectAmount,
    hoursUntilFull: hoursUntilFull,
    wineHoursLeft: wineHoursLeft,
    fillRatio: fillRatio,
    isStale: isStale,
    totals: totals,
    formatNumber: formatNumber,
    formatSigned: formatSigned,
    formatHours: formatHours,
    formatAge: formatAge
  };
})();

// ---- src/core/storage.js ----
/*
 * Speicherung im localStorage der Ikariam-Domain, getrennt pro Welt (Hostname,
 * z. B. s45-de.ikariam.gameforge.com). Funktioniert im Userscript und in der
 * Erweiterung gleich, weil beide im Seitenkontext laufen.
 */
IKM.storage = (function () {
  'use strict';

  var VERSION = 1;
  var SETTINGS_KEY = 'ikariamMobile:settings';
  var DEFAULT_SETTINGS = {
    fitViewport: false,
    fillBlank: true,
    noInputZoom: true,  // kein Autozoom in Eingabefelder (nur mit fitViewport)
    stretchWindows: true, // Spielfenster bis zum Bildschirmende (nur mit fitViewport)    // weißen Bereich beim Rauszoomen dunkel füllen
    goldChip: true,     // Gold über dem Button anzeigen
    staleHours: 6,
    theme: 'auto',      // auto | light | dark
    debug: false,
    fabSide: 'right',   // right | left
    shipSpeed: 40,      // Tempo des Schiffs für den Hafen-Timer (Dampframme = 40)
    poseidon: 5,        // Stufe von Poseidons Brunnen (0 = aus), +10/30/50/70/100 % Tempo
    harborHours: 4,     // Schiffe kommen nach so vielen Stunden zurück
    harborBuffer: 5     // Minuten Puffer beim Losschicken
  };

  function worldKey(host) {
    return 'ikariamMobile:v' + VERSION + ':' + (host || location.hostname);
  }

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  function emptyWorld() {
    return { cities: {}, order: [], alert: null, updatedAt: 0 };
  }

  function loadWorld(host) {
    var raw = safeGet(worldKey(host));
    if (!raw) return emptyWorld();
    try {
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || !data.cities) return emptyWorld();
      if (!Array.isArray(data.order)) data.order = Object.keys(data.cities);
      return data;
    } catch (e) {
      return emptyWorld();
    }
  }

  function saveWorld(data, host) {
    data.updatedAt = Date.now();
    return safeSet(worldKey(host), JSON.stringify(data));
  }

  function clearWorld(host) {
    try { localStorage.removeItem(worldKey(host)); } catch (e) { /* egal */ }
  }

  function loadSettings() {
    var out = {};
    var stored = {};
    try { stored = JSON.parse(safeGet(SETTINGS_KEY) || '{}') || {}; } catch (e) { stored = {}; }
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      out[k] = k in stored ? stored[k] : DEFAULT_SETTINGS[k];
    });
    return out;
  }

  function saveSettings(settings) {
    return safeSet(SETTINGS_KEY, JSON.stringify(settings));
  }

  return {
    worldKey: worldKey,
    loadWorld: loadWorld,
    saveWorld: saveWorld,
    clearWorld: clearWorld,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS
  };
})();

// ---- src/core/capture.js ----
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

// ---- src/ui/viewport.js ----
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

  /* Eigene Änderungen am Stil merken und wieder entfernen können. */
  var PROPS = ['height', 'max-height', 'overflow-y'];

  function override(el, values) {
    if (!el.hasAttribute('data-ikm-orig')) {
      var orig = {};
      PROPS.forEach(function (p) { orig[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]; });
      el.setAttribute('data-ikm-orig', JSON.stringify(orig));
    }
    Object.keys(values).forEach(function (p) { el.style.setProperty(p, values[p], 'important'); });
  }

  function restore(el) {
    var raw = el && el.getAttribute('data-ikm-orig');
    if (!raw) return;
    var orig = {};
    try { orig = JSON.parse(raw); } catch (e) { orig = {}; }
    PROPS.forEach(function (p) {
      var o = orig[p];
      if (o && o[0]) el.style.setProperty(p, o[0], o[1] || ''); else el.style.removeProperty(p);
    });
    el.removeAttribute('data-ikm-orig');
    el.removeAttribute('data-ikm-applied');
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
   *
   * Aufbau im echten Spiel (Rohdaten 0.3.3, Truppenbewegungen):
   *   .templateView > .mainContentBox > .mainHeader, .mainContentScroll, .footer
   * Ikariam setzt die Höhe des Scrollbereichs inline auf die volle Inhaltshöhe
   * (z. B. 1252px) und begrenzt sie per CSS-max-height (z. B. auf 460px).
   * Maßgeblich ist darum die tatsächlich angezeigte Höhe, nicht style.height.
   */
  function stretchWindows() {
    if (!stretchOn || !active) return;
    var footer = document.getElementById('footer');
    var fh = footer && getComputedStyle(footer).position === 'fixed' ? footer.offsetHeight : 0;
    var bottom = window.innerHeight - fh - 8;
    var wins = document.querySelectorAll(WINDOW_SEL);
    for (var i = 0; i < wins.length; i++) {
      var w = wins[i];
      var box = w.querySelector('.mainContentBox') || w;
      var scroll = box.querySelector('.mainContentScroll') || box;
      if (!scroll.offsetHeight) continue; // unsichtbar
      var applied = scroll.getAttribute('data-ikm-applied');
      // Hat Ikariam die Höhe inzwischen selbst neu gesetzt (neuer Inhalt), fangen wir neu an.
      if (applied !== null && scroll.style.height !== applied) { restore(scroll); restore(box); restore(w); applied = null; }
      var natural;
      if (applied === null) {
        natural = scroll.offsetHeight;
        scroll.setAttribute('data-ikm-natural', String(natural));
      } else {
        natural = parseFloat(scroll.getAttribute('data-ikm-natural')) || scroll.offsetHeight;
      }
      var sr = scroll.getBoundingClientRect();
      // Fußzeile/Rahmen unterhalb des Scrollbereichs (Fenster oder Box, was tiefer reicht).
      var tail = Math.max(0, Math.max(box.getBoundingClientRect().bottom, w.getBoundingClientRect().bottom) - sr.bottom);
      var avail = bottom - sr.top - tail;
      var target = Math.round(Math.max(natural, Math.min(contentHeight(scroll), avail)));
      if (target <= natural + 2) {
        if (applied !== null) { restore(scroll); restore(box); restore(w); }
        continue;
      }
      if (applied !== null && Math.abs(parseFloat(applied) - target) < 2) continue;
      override(scroll, { height: target + 'px', 'max-height': 'none', 'overflow-y': 'auto' });
      scroll.style.setProperty('-webkit-overflow-scrolling', 'touch');
      scroll.setAttribute('data-ikm-applied', scroll.style.height);
      if (box !== scroll) override(box, { height: 'auto', 'max-height': 'none' });
      if (w !== box && (w.style.height || getComputedStyle(w).maxHeight !== 'none')) override(w, { height: 'auto', 'max-height': 'none' });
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

// ---- src/features/gold.js ----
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

// ---- src/features/city.js ----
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

// ---- src/features/island.js ----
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

// ---- src/features/resources.js ----
/*
 * Ressourcen-Übersicht: eine Karte pro Stadt, Bestände als Füllstandsbalken.
 * Nur Anzeige – ein Tipp auf den Stadtnamen ist ein normaler Spiel-Link.
 */
IKM.resources = (function () {
  'use strict';

  var M = IKM.model;
  var esc = function (s) { return IKM.ui.esc(s); };

  function cityLink(city) {
    return '?view=city&cityId=' + encodeURIComponent(city.id);
  }

  function resourceRow(city, r, now) {
    var amount = M.projectAmount(city, r, now);
    var max = M.num(city.max && city.max[r]);
    var ratio = M.fillRatio(city, r, now);
    var rate = M.netRate(city, r);
    var level = ratio >= 0.9 ? 'full' : ratio >= 0.75 ? 'high' : 'ok';
    var note = '';
    if (r === 'wine') {
      var left = M.wineHoursLeft(city, now);
      if (left !== null) {
        note = '<span class="note ' + (left < 12 ? 'warn' : '') + '">reicht ' + M.formatHours(left) + '</span>';
      }
    }
    if (!note) {
      var full = M.hoursUntilFull(city, r, now);
      if (full === 0) note = '<span class="note warn">Lager voll</span>';
      else if (full !== null) note = '<span class="note ' + (full < 3 ? 'warn' : '') + '">voll in ' + M.formatHours(full) + '</span>';
    }
    return '' +
      '<div class="res res-' + r + '">' +
        '<div class="res-head">' +
          '<span class="res-name"><i class="dot dot-' + r + '"></i>' + M.LABELS[r] + '</span>' +
          '<span class="res-amount">' + M.formatNumber(amount) +
            (max ? '<small> / ' + M.formatNumber(max) + '</small>' : '') + '</span>' +
        '</div>' +
        '<div class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(ratio * 100) + '">' +
          '<div class="fill fill-' + level + '" style="width:' + (ratio * 100).toFixed(1) + '%"></div>' +
        '</div>' +
        '<div class="res-foot">' +
          '<span class="rate ' + (rate < 0 ? 'neg' : rate > 0 ? 'pos' : '') + '">' +
            (rate ? M.formatSigned(rate) + '/Std' : 'keine Produktion') + '</span>' +
          note +
        '</div>' +
      '</div>';
  }

  function cityCard(city, now, settings, currentId) {
    var stale = M.isStale(city, now, settings.staleHours);
    var head = '' +
      '<a class="card-head" href="' + cityLink(city) + '" data-close>' +
        '<span class="city-name">' + esc(city.name) + (city.id === currentId ? ' <span class="badge">aktuell</span>' : '') + '</span>' +
        '<span class="coords">' + esc(city.coords || '') + '</span>' +
        '<span class="age ' + (stale ? 'stale' : '') + '">' +
          (city.updatedAt ? (stale ? 'veraltet · ' : 'Stand ') + M.formatAge(city.updatedAt, now) : 'noch nicht besucht') +
        '</span>' +
      '</a>';
    if (!city.updatedAt) {
      return '<section class="card empty">' + head +
        '<p class="hint">Öffne die Stadt einmal, dann erscheinen hier ihre Bestände.</p></section>';
    }
    var rows = M.RESOURCES.map(function (r) { return resourceRow(city, r, now); }).join('');
    return '<section class="card' + (stale ? ' is-stale' : '') + '">' + head + '<div class="res-list">' + rows + '</div></section>';
  }

  function summaryCard(cities, now) {
    var visited = cities.filter(function (c) { return c.updatedAt; });
    if (visited.length < 2) return '';
    var t = M.totals(visited, now);
    var cells = M.RESOURCES.map(function (r) {
      var rate = t.rate[r];
      return '<div class="sum-cell"><span class="res-name"><i class="dot dot-' + r + '"></i>' + M.LABELS[r] + '</span>' +
        '<strong>' + M.formatNumber(t.amount[r]) + '</strong>' +
        '<span class="rate ' + (rate < 0 ? 'neg' : rate > 0 ? 'pos' : '') + '">' + M.formatSigned(rate) + '/Std</span></div>';
    }).join('');
    return '<section class="card summary"><div class="card-title">Alle Städte (' + visited.length + ')</div>' +
      '<div class="sum-grid">' + cells + '</div></section>';
  }

  function render(world, settings, now, currentId) {
    var cities = (world.order || []).map(function (id) { return world.cities[id]; }).filter(Boolean);
    if (!cities.length) {
      return '<p class="hint big">Noch keine Daten. Wechsle im Spiel einmal durch deine Städte, ' +
        'dann füllt sich diese Übersicht von selbst.</p>';
    }
    return summaryCard(cities, now) + cities.map(function (c) { return cityCard(c, now, settings, currentId); }).join('');
  }

  return { render: render };
})();

// ---- src/features/military.js ----
/*
 * Militär-Übersicht: Truppen und Schiffe pro Stadt. Die Daten stammen aus der
 * Ansicht „Truppen in der Stadt“ (view=cityMilitary), sobald du sie öffnest.
 */
IKM.military = (function () {
  'use strict';

  var M = IKM.model;
  var esc = function (s) { return IKM.ui.esc(s); };

  function militaryLink(city) {
    return '?view=cityMilitary&activeTab=tabUnits&cityId=' + encodeURIComponent(city.id);
  }

  function list(title, items) {
    var visible = items.filter(function (u) { return u.count > 0; });
    if (!visible.length) return '<div class="mil-group"><div class="mil-title">' + title + '</div><p class="hint small">keine</p></div>';
    return '<div class="mil-group"><div class="mil-title">' + title + '</div><ul class="mil-list">' +
      visible.map(function (u) {
        return '<li><span>' + esc(u.name) + '</span><strong>' + M.formatNumber(u.count) + '</strong></li>';
      }).join('') + '</ul></div>';
  }

  function cityCard(city, now, settings) {
    var mil = city.military;
    var stale = mil && M.isStale({ updatedAt: mil.updatedAt }, now, settings.staleHours);
    var head = '<a class="card-head" href="' + militaryLink(city) + '" data-close>' +
      '<span class="city-name">' + esc(city.name) + '</span>' +
      '<span class="coords">' + esc(city.coords || '') + '</span>' +
      '<span class="age ' + (stale ? 'stale' : '') + '">' +
        (mil ? (stale ? 'veraltet · ' : 'Stand ') + M.formatAge(mil.updatedAt, now) : 'noch nicht erfasst') + '</span>' +
      '</a>';
    if (!mil) {
      return '<section class="card empty">' + head +
        '<p class="hint">Tippe auf die Stadt und öffne „Truppen in der Stadt“, dann erscheinen hier die Einheiten.</p></section>';
    }
    return '<section class="card' + (stale ? ' is-stale' : '') + '">' + head +
      '<div class="mil-cols">' + list('Truppen', mil.units || []) + list('Schiffe', mil.ships || []) + '</div></section>';
  }

  function totalsCard(cities) {
    var withMil = cities.filter(function (c) { return c.military; });
    if (withMil.length < 2) return '';
    var units = {}, ships = {};
    withMil.forEach(function (c) {
      (c.military.units || []).forEach(function (u) { units[u.name] = (units[u.name] || 0) + u.count; });
      (c.military.ships || []).forEach(function (u) { ships[u.name] = (ships[u.name] || 0) + u.count; });
    });
    var toList = function (o) { return Object.keys(o).map(function (k) { return { name: k, count: o[k] }; }); };
    return '<section class="card summary"><div class="card-title">Gesamt (' + withMil.length + ' Städte)</div>' +
      '<div class="mil-cols">' + list('Truppen', toList(units)) + list('Schiffe', toList(ships)) + '</div></section>';
  }

  function render(world, settings, now) {
    var cities = (world.order || []).map(function (id) { return world.cities[id]; }).filter(Boolean);
    if (!cities.length) return '<p class="hint big">Noch keine Städte erfasst.</p>';
    return totalsCard(cities) + cities.map(function (c) { return cityCard(c, now, settings); }).join('');
  }

  return { render: render };
})();

// ---- src/features/harbor.js ----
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

// ---- src/features/general.js ----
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

// ---- src/ui/panel.js ----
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

// ---- src/main.js ----
/*
 * Einstieg. Wartet, bis Ikariam sein Seitenmodell geladen hat, und startet dann
 * Erfassung und Oberfläche. Läuft nur einmal pro Seite.
 */
(function () {
  'use strict';
  if (window.__ikariamMobile) return;
  window.__ikariamMobile = true;
  if (window.top !== window.self) return; // nicht in iframes

  function ready() {
    return document.body && (window.ikariam && window.ikariam.model || document.getElementById('GF_toolbar'));
  }

  var tries = 0;
  (function wait() {
    if (ready()) {
      try {
        IKM.capture.start();
        IKM.ui.start();
        window.IkariamMobile = IKM; // für Fehlersuche in der Konsole
      } catch (e) {
        if (window.console) console.error('[Ikariam Mobile]', e);
      }
      return;
    }
    if (++tries < 60) setTimeout(wait, 250);
  })();
})();

})();
