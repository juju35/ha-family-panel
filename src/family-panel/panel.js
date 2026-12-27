import { schoolNotice } from "./school.js";
import { fpViews, fpRules } from "./details.js";
// ── The panel ──
import {
  FAMILY_PANEL_VERSION,
  FP_ACCENT,
  FP_PALETTE,
  FP_TABS,
  fpAddDays,
  fpDate,
  fpDayKey,
  fpEsc,
  fpFmtNum,
  fpInitial,
  fpLoadStrings,
  fpMinutes,
  fpStartOfDay,
  fpState,
  fpT,
  fpTime,
  fpValid,
  fpWeekday,
} from "./core.js";
import { fpChild, fpCountdowns, fpEvent, fpMealWeek, fpProgress, fpSchoolTomorrow, fpWaste } from "./model.js";
import { fpFold } from "./fold.js";
import { HD_STYLE, hdHeader } from "./header.js";
import { FP_PHONE_CSS, fpPhoneWatch } from "./phone.js";
import { FP_FAMILY_LINK_SVG, fpDevice } from "./scene.js";
import { fpVote } from "./vote.js";
import { rcMorph } from "./in-place-redraw.js";

// Contrast (ha-* charter: soft-shadowed cards): the cards stand out from the page and their rows from the cards, in a
// light theme (deeper soft shadow, rows tinted from the text colour) as in a dark one (cards raised a step with a thin
// edge). An adopted stylesheet, so it survives every render and comes after the panel's own styles.
const HA_PANEL_CONTRAST_CSS = `:host { --ha-card-box-shadow:0 1px 3px rgba(31,35,40,.10), 0 12px 30px rgba(47,111,222,.16); --secondary-background-color:color-mix(in srgb, var(--primary-text-color, #1f2328) 7%, var(--card-background-color, #fff)); --fp-tile:var(--secondary-background-color); }
:host(.contrast-dark) { --card-background-color:color-mix(in srgb, #fff 12%, var(--primary-background-color, #111)); --ha-card-background:var(--card-background-color); --secondary-background-color:color-mix(in srgb, #fff 19%, var(--primary-background-color, #111)); --ha-card-box-shadow:inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 26px rgba(0,0,0,.45); }
.card { box-shadow:var(--ha-card-box-shadow); }`;

/** Applies the contrast stylesheet once the shadow root exists, and follows Home Assistant's dark mode. */
function haPanelContrast(el, hass) {
  el.classList?.toggle("contrast-dark", Boolean(hass?.themes?.darkMode));
  const root = el.shadowRoot;
  if (el._contrastSheet) return;
  if (!root) {
    // The shadow root comes with the first render: try again right after it
    setTimeout(() => el.shadowRoot && !el._contrastSheet && haPanelContrast(el, hass), 0);
    return;
  }
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(HA_PANEL_CONTRAST_CSS);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    el._contrastSheet = sheet;
  } catch (_err) {
    // No constructable stylesheet (tests): the panel keeps its own styles
  }
}

const ICONS = {
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  plus: "M12 5v14M5 12h14",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  bin: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  sun: "M12 3v3M12 18v3M3 12h3M18 12h3M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5Z",
};
export const fpIcon = (name, size = 16) =>
  `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
/** A progress ring (0–100) around `inner`. */
export const fpRing = (pct, color, size, inner, stroke = 4) => {
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct || 0));
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="color-mix(in srgb, ${color} 18%, transparent)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${((p / 100) * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><span class="rin">${inner}</span></span>`;
};
// The tabs' icons in the folded bar (Material Design Icons, filled): home, school, bookshelf, calendar, food, check, ticket, cellphone, cog
const FP_TAB_ICONS = {
  today: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  school: "M12,3L1,9L12,15L21,10.09V17H23V9M5,13.18V17.18L12,21L19,17.18V13.18L12,17L5,13.18Z",
  library: "M9 3V18H12V3H9M12 5L16 18L19 17L15 4L12 5M5 5V18H8V5H5M3 19V21H21V19H3Z",
  agenda: "M15,13H16.5V15.82L18.94,17.23L18.19,18.53L15,16.69V13M19,8H5V19H9.67C9.24,18.09 9,17.07 9,16A7,7 0 0,1 16,9C17.07,9 18.09,9.24 19,9.67V8M5,21C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V11.1C22.24,12.36 23,14.09 23,16A7,7 0 0,1 16,23C14.09,23 12.36,22.24 11.1,21H5M16,11.15A4.85,4.85 0 0,0 11.15,16C11.15,18.68 13.32,20.85 16,20.85A4.85,4.85 0 0,0 20.85,16C20.85,13.32 18.68,11.15 16,11.15Z",
  meals: "M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z",
  chores: "M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z",
  outings: "M15.58,16.8L12,14.5L8.42,16.8L9.5,12.68L6.21,10L10.46,9.74L12,5.8L13.54,9.74L17.79,10L14.5,12.68M20,12C20,10.89 20.9,10 22,10V6C22,4.89 21.1,4 20,4H4A2,2 0 0,0 2,6V10C3.11,10 4,10.9 4,12A2,2 0 0,1 2,14V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V14A2,2 0 0,1 20,12Z",
  screens: "M17,19H7V5H17M17,1H7C5.89,1 5,1.89 5,3V21A2,2 0 0,0 7,23H17A2,2 0 0,0 19,21V3C19,1.89 18.1,1 17,1Z",
  settings: "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z",
};
// The school integrations by their names
export const FP_SOURCES = { pronote: "Pronote", ent_one: "ENT ONE", educartable: "Educartable", skolengo: "Skolengo", ecole_directe: "EcoleDirecte" };
export const FP_SCHOOL_PIC = `<svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="color-mix(in srgb, #1e8e5a 16%, transparent)"/><path d="M14 30 32 21l18 9-18 9Z" fill="#1e8e5a"/><path d="M21 34v8c6 4 16 4 22 0v-8l-11 5Z" fill="#5bb98a"/><path d="M48 31v10" stroke="#1e8e5a" stroke-width="2.5" stroke-linecap="round"/><circle cx="48" cy="43" r="2.5" fill="#1e8e5a"/></svg>`;
export const FP_PLATE_PIC = `<svg width="48" height="48" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" fill="color-mix(in srgb, #c77700 14%, transparent)"/><ellipse cx="26" cy="31" rx="16" ry="6" fill="var(--card-background-color, #fff)" stroke="#e7b26a" stroke-width="2"/><path d="M14 30c2-8 22-8 24 0" fill="#f0a24a"/><path d="M20 14c1 2-1 3 0 5M26 13c1 2-1 3 0 5M32 14c1 2-1 3 0 5" stroke="#e7b26a" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
export const FP_CALENDAR_PIC = `<svg width="52" height="52" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="27" fill="color-mix(in srgb, #0e9aa7 16%, transparent)"/><rect x="16" y="18" width="26" height="24" rx="4" fill="none" stroke="#0e9aa7" stroke-width="2.4"/><path d="M16 25h26M23 14v7M35 14v7" stroke="#0e9aa7" stroke-width="2.4" stroke-linecap="round"/><circle cx="29" cy="33" r="3" fill="#0e9aa7"/></svg>`;

export class FamilyPanel extends HTMLElement {
  static STYLE = `
    .fp-tools {display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}
    .fp-tools button {border:1px solid color-mix(in srgb,var(--fp-accent) 24%,transparent);background:var(--card-background-color);color:var(--fp-accent);padding:9px 15px;border-radius:20px;cursor:pointer;font-family:inherit;font-weight:600}
    .fp-tools button:hover {background:color-mix(in srgb,var(--fp-accent) 12%,transparent)}
    .fp-tools button[aria-pressed=true] {border-color:var(--fp-accent);box-shadow:inset 0 0 0 1px var(--fp-accent)}
    .native-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;align-items:start}
    .slot {display:block;width:100%;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer;font:inherit;padding:0}
    .slot:hover {color:var(--fp-accent)}
    .native-grid .card {border-top:3px solid var(--fp-accent)}
    .native-grid .item {overflow-wrap:anywhere}
    .native-rules form {display:grid;gap:14px}
    .native-rules label {display:flex;align-items:center;justify-content:space-between}
    .native-rules [hidden] {display:none}
    .native-rules input,.native-rules select {padding:12px;border-radius:10px;border:1px solid var(--divider-color);color:inherit;background:var(--card-background-color)}


    :host { display:block; min-height:100%; background:transparent; color:var(--primary-text-color);
            --fp-accent:${FP_ACCENT}; --fp-card:var(--card-background-color, #fff); --fp-muted:var(--secondary-text-color, #5b6470);
            --fp-tile:color-mix(in srgb, var(--primary-text-color) 5%, var(--fp-card)); --fp-line:var(--divider-color, rgba(127,127,127,.2));
            --fp-good:#1e8e5a; --fp-warn:#c77700; --fp-bad:#d93838; --fp-info:#2f6fde; --fp-teal:#0e9aa7;
            font-family:var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); }
    * { box-sizing:border-box; }
    /* Top bar: the picture of the tab across the page (header.js), under its name, its pill and the refresh button */
    .banner { position:relative; height:90px; overflow:hidden; container:fp-bar / inline-size; }
    .banner.night { color:#fff; }
    .htext { position:absolute; left:12px; top:0; bottom:10px; right:200px; display:flex; align-items:center; gap:12px; min-width:0; }
    .htext ha-menu-button { flex:none; color:inherit; }
    .hicon { flex:none; width:44px; height:44px; border-radius:50%; display:grid; place-items:center; color:var(--fp-accent);
             background:#fff; box-shadow:0 2px 8px color-mix(in srgb, var(--fp-accent) 22%, transparent); }
    .night .hicon { background:rgba(255,255,255,.12); color:#cdbdf7; box-shadow:inset 0 0 0 1px rgba(255,255,255,.2); }
    .tt { min-width:0; display:flex; flex-direction:column; gap:2px; }
    .trow { display:flex; align-items:center; gap:8px; min-width:0; }
    .tt .n { font-size:20px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#1f2328; }
    .tt .s { font-size:13px; color:#4f4866; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    /* School closed: the closure's name stays whole, the date is cut first */
    .tt .s.closed { display:flex; } .s.closed > span { min-width:0; overflow:hidden; text-overflow:ellipsis; } .s.closed > .when { flex:0 9999 auto; margin-right:.3em; }
    .night .tt .n { color:#fff; } .night .tt .s { color:rgba(255,255,255,.78); }
    .pill { flex:none; display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:600; border-radius:999px; padding:4px 10px;
            background:#fff; color:#9a5b00; box-shadow:0 1px 4px rgba(31,35,40,.12); white-space:nowrap; }
    .pill::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor; }
    .pill.ok { color:#167048; }
    .pill.vote { color:#5b32b0; }
    .night .pill { background:rgba(255,255,255,.14); color:#ffc46b; box-shadow:inset 0 0 0 1px rgba(255,255,255,.22); }
    .night .pill.ok { color:#8fe0b4; }
    .night .pill.vote { color:#d4beff; }
    .hbtns { position:absolute; right:12px; top:0; bottom:10px; display:flex; align-items:center; gap:6px; }
    .hbtn { all:unset; box-sizing:border-box; cursor:pointer; width:38px; height:38px; border-radius:50%; display:grid; place-items:center;
            color:#33506b; background:#fff; box-shadow:0 1px 4px rgba(31,35,40,.14); }
    .night .hbtn { color:#fff; background:rgba(255,255,255,.12); box-shadow:inset 0 0 0 1px rgba(255,255,255,.2); }
    .hbtn:focus-visible, .btn:focus-visible, .chip:focus-visible { outline:2px solid var(--fp-accent); outline-offset:2px; }
    .tab:focus-visible { outline:2px solid var(--fp-accent); outline-offset:-2px; }
    .hbtn.spin .i { animation:fp-spin 1s linear infinite; }
    @keyframes fp-spin { to { transform:rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .hbtn.spin .i { animation:none; } }
    @container fp-bar (max-width: 960px) { .s.closed > .when { display:none; } }
    /* Text tabs under the top bar, the active one underlined (ha-* panels); icon pills once the bar folds (fold.js) */
    .tabs { display:flex; gap:4px; padding:0 12px; overflow-x:auto; scrollbar-width:none; background:var(--primary-background-color);
            border-bottom:1px solid var(--fp-line); position:sticky; top:0; z-index:2; }
    .tabs::-webkit-scrollbar { display:none; }
    .tab { all:unset; flex:none; cursor:pointer; padding:12px 10px 10px; font-size:14px; font-weight:500; white-space:nowrap;
           color:var(--fp-muted); border-bottom:2px solid transparent; }
    .tab:hover { color:var(--primary-text-color); }
    .tab.active { color:var(--primary-text-color); border-bottom-color:var(--fp-accent); }
    main { max-width:1200px; margin:0 auto; padding:18px 16px 32px; container:fp-main / inline-size; }
    /* Follow the HA theme independently of the day/night illustration. Keep controls
       opaque even over a bright part of a wallpaper or a translucent theme surface. */
    :host(.contrast-dark) {
      color-scheme:dark;
      --fp-card:#28324a;
    }
    @supports (color:rgb(from white r g b)) {
      :host(.contrast-dark) {
        --fp-card:color-mix(in srgb, rgb(from var(--card-background-color, #252733) r g b / 1) 80%, #101528);
      }
    }
    :host(.contrast-dark) {
      --fp-accent:#d4beff; --fp-muted:#ced5ea; --fp-good:#8ce7bb;
      --fp-warn:#ffce85; --fp-bad:#ffadb5; --fp-info:#aecfff; --fp-teal:#83e5ed;
      --fp-line:#77829e; --primary-text-color:#f5f6ff;
      color:var(--primary-text-color);
    }
    :host(.contrast-dark) .fp-tools button,
    :host(.contrast-dark) .picker button.chip {
      background:var(--fp-card); color:var(--primary-text-color); border-color:#8792b0; font-size:14px;
    }
    :host(.contrast-dark) .fp-tools button[aria-pressed=true],
    :host(.contrast-dark) .picker button.chip.sel {
      color:var(--fp-accent); border-color:currentColor; box-shadow:inset 0 0 0 1px currentColor;
    }
    :host(.contrast-dark) .fp-tools button:hover, :host(.contrast-dark) .picker button.chip:hover {
      background:color-mix(in srgb,var(--fp-card) 90%,var(--fp-accent));
    }
    :host(.contrast-dark) section > .h {
      background:var(--fp-card); padding:12px 16px; border-radius:16px; flex-wrap:wrap;
    }
    :host(.contrast-dark) .chip:not(button), :host(.contrast-dark) .tag {
      color:color-mix(in srgb,var(--c,var(--fp-accent)) 25%,white);
      background:color-mix(in srgb,var(--c,var(--fp-accent)) 8%,var(--fp-card));
      white-space:normal; overflow-wrap:anywhere; max-width:100%;
    }
    :host(.contrast-dark) .les.past, :host(.contrast-dark) .plate.past {opacity:1; color:var(--fp-muted)}
    :host(.contrast-dark) span.av {background:color-mix(in srgb,var(--avatar-color) 66%,#080d20)}
    :host(.contrast-dark) .chk:not(.on) {border-color:#b3bed8}
    :host(.contrast-dark) .chk.on::after {border-color:#142036}
    :host(.contrast-dark) .tg.on::after {background:#142036}
    :host(.contrast-dark) .btn, :host(.contrast-dark) .native-rules :is(select,input) {border-color:#8792b0}
    :host(.contrast-dark) input::placeholder {color:var(--fp-muted); opacity:1}
    :host(.contrast-dark) main :focus-visible {outline:3px solid var(--fp-accent); outline-offset:2px}
    section[hidden] { display:none; }
    .grid2 { display:grid; grid-template-columns:minmax(0,1.55fr) minmax(0,1fr); gap:16px; align-items:start; }
    .col { display:flex; flex-direction:column; gap:14px; min-width:0; }
    .cards { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:14px; }
    @container fp-main (max-width: 820px) { .grid2 { grid-template-columns:minmax(0,1fr); } }
    /* Tiles: rounded, shadowed, no border */
    .card { background:var(--fp-card); border-radius:20px; padding:16px; min-width:0;
            box-shadow:0 1px 2px rgba(31,35,40,.05), 0 6px 18px color-mix(in srgb, var(--fp-accent) 8%, transparent); }
    .h { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px; }
    .h b { font-size:15px; }
    .muted { color:var(--fp-muted); } .small { font-size:12px; } .note { font-size:13px; color:var(--fp-muted); }
    .hero { display:flex; align-items:center; gap:16px; }
    .hero .t { flex:1; min-width:0; }
    .hero .big { font-size:20px; font-weight:800; letter-spacing:-.01em; }
    .chips { display:flex; flex-direction:column; gap:6px; align-items:flex-end; }
    .chip { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:600; border-radius:999px; padding:5px 10px; white-space:nowrap;
            color:color-mix(in srgb, var(--c, var(--fp-accent)) 80%, var(--primary-text-color)); background:color-mix(in srgb, var(--c, var(--fp-accent)) 12%, transparent); }
    .bins { width:104px; height:62px; flex:none; border-radius:14px; background:color-mix(in srgb, #2f6fde 10%, transparent); display:flex; justify-content:center; padding-top:4px; }
    .bins svg { height:100%; width:auto; }
    .child .top { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
    .ring { position:relative; display:inline-grid; place-items:center; flex:none; }
    .ring svg { position:absolute; inset:0; }
    .rin { position:relative; font-size:12px; font-weight:800; }
    .avatar { width:36px; height:36px; border-radius:50%; display:grid; place-items:center; font-weight:800; font-size:15px; }
    .stats { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; }
    .stat { border-radius:10px; padding:9px 10px; background:color-mix(in srgb, var(--c) 10%, transparent); }
    .stat .v { font-size:22px; font-weight:800; letter-spacing:-.02em; color:color-mix(in srgb, var(--c) 82%, var(--primary-text-color)); }
    .stat .k { font-size:11.5px; color:var(--fp-muted); }
    .lines { display:flex; flex-direction:column; gap:7px; font-size:12.5px; margin-top:12px; }
    .line { display:flex; gap:8px; align-items:center; min-width:0; }
    .line span:last-child { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .dot { width:7px; height:7px; border-radius:50%; flex:none; background:var(--c, var(--fp-accent)); }
    .timeline { position:relative; display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:10px; }
    .timeline::before { content:""; position:absolute; left:8px; right:8px; top:7px; height:2px; background:color-mix(in srgb, var(--fp-accent) 16%, transparent); }
    .stop { position:relative; min-width:0; font-size:12.5px; }
    .stop .pt { display:block; width:16px; height:16px; border-radius:50%; background:var(--c); border:3px solid var(--fp-card); box-shadow:0 0 0 1px var(--c); }
    .stop b { display:block; font-size:13px; margin-top:8px; }
    .stop span { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    @container fp-main (max-width: 520px) { .timeline { grid-template-columns:repeat(2, minmax(0,1fr)); } .stats { grid-template-columns:repeat(2, minmax(0,1fr)); } }
    .meal { display:flex; align-items:center; gap:12px; }
    .meal .t { flex:1; min-width:0; }
    .meal .t b { display:block; font-size:15px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .sep { border-top:1px dashed var(--fp-line); margin-top:12px; padding-top:12px; display:flex; justify-content:space-between; gap:10px; font-size:13px; }
    .banner2 { height:70px; border-radius:14px; overflow:hidden; display:flex; justify-content:flex-end; margin-bottom:12px; background:#fbf1e6; }
    .night-ui .banner2 { background:color-mix(in srgb, #fbf1e6 12%, var(--fp-card)); }
    .banner2 .fp-device { width:100%; height:100%; display:block; }
    .screens { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; }
    .who { display:flex; align-items:center; gap:10px; min-width:0; }
    .who b { display:block; font-size:13px; }
    .btns { display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; }
    /* Buttons: outlined, never filled */
    .btn { font:inherit; font-size:13px; font-weight:500; min-height:34px; padding:6px 12px; border-radius:18px; cursor:pointer;
           background:transparent; color:var(--primary-text-color); border:1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .btn:not([disabled]):hover { background:color-mix(in srgb, var(--fp-accent) 8%, transparent); border-color:color-mix(in srgb, var(--fp-accent) 40%, transparent); }
    .btn.acc { border-color:color-mix(in srgb, var(--fp-accent) 60%, transparent); color:color-mix(in srgb, var(--fp-accent) 40%, var(--primary-text-color)); }
    .btn.bad { color:color-mix(in srgb, var(--fp-bad) 85%, var(--primary-text-color)); border-color:color-mix(in srgb, var(--fp-bad) 40%, transparent); }
    .btn[disabled] { opacity:.5; cursor:default; }
    .count { display:flex; align-items:center; gap:14px; }
    .count .num { font-size:30px; font-weight:800; letter-spacing:-.02em; color:color-mix(in srgb, var(--fp-teal) 80%, var(--primary-text-color)); line-height:1.1; }
    .rows { display:flex; flex-direction:column; gap:6px; font-size:13px; }
    .row { display:flex; justify-content:space-between; align-items:center; gap:10px; background:var(--fp-tile); border-radius:10px; padding:9px 12px; min-width:0; }
    .row > span:first-child { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .row label { display:flex; gap:10px; align-items:center; min-width:0; cursor:pointer; }
    .row.done { color:var(--fp-muted); text-decoration:line-through; }
    .bar { height:8px; border-radius:4px; background:color-mix(in srgb, var(--primary-text-color) 9%, transparent); overflow:hidden; }
    .bar > i { display:block; height:100%; border-radius:4px; background:var(--c, var(--fp-accent)); }
    .avg { display:grid; grid-template-columns:minmax(0,1fr) 44px; gap:4px 10px; align-items:center; font-size:12.5px; }
    .avg .bar { grid-column:1 / -1; margin-bottom:6px; }
    .picker { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px; }
    .chip { cursor:default; border:0; font-family:inherit; }
    /* Chips that are buttons (child, period, meal): outlined, never filled; the selected one in the accent */
    button.chip { cursor:pointer; background:transparent; color:var(--primary-text-color); border:1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); padding:4px 10px; }
    button.chip:hover { background:color-mix(in srgb, var(--fp-accent) 8%, transparent); border-color:color-mix(in srgb, var(--fp-accent) 40%, transparent); }
    button.chip.sel { border-color:color-mix(in srgb, var(--fp-accent) 60%, transparent); color:color-mix(in srgb, var(--fp-accent) 40%, var(--primary-text-color)); }
    .week { display:grid; grid-template-columns:repeat(7, minmax(0,1fr)); gap:10px; }
    .day { min-height:260px; padding:10px; }
    .day.today { box-shadow:inset 0 0 0 1.5px var(--fp-accent), 0 6px 18px color-mix(in srgb, var(--fp-accent) 8%, transparent); }
    .ev { margin-top:8px; font-size:12px; border-radius:10px; padding:6px 8px; background:color-mix(in srgb, var(--c) 12%, transparent); overflow-wrap:anywhere; }
    @container fp-main (max-width: 900px) { .week { grid-template-columns:repeat(2, minmax(0,1fr)); } .day { min-height:0; } }
    .menu { display:grid; grid-template-columns:70px minmax(0,1fr) minmax(0,1fr); gap:6px; font-size:13px; align-items:center; }
    .menu .cell { background:var(--fp-tile); border-radius:10px; padding:9px 10px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .menu .cell.now { box-shadow:inset 0 0 0 1px var(--fp-accent); }
    .add { display:flex; gap:8px; margin-top:12px; }
    .add input { flex:1; min-width:0; font:inherit; font-size:13px; padding:8px 12px; border-radius:999px; border:1px solid var(--fp-line); background:transparent; color:inherit; }
    .seg { display:flex; gap:6px; flex-wrap:wrap; }
    .pick { display:grid; gap:8px; margin-top:14px; }
    .pick select, .cinema select { font:inherit; font-size:13px; min-width:0; min-height:36px; padding:6px 12px; border-radius:999px; border:1px solid var(--fp-line); background:var(--fp-card); color:inherit; }
    .pick select:focus-visible, .cinema select:focus-visible { outline:2px solid var(--fp-accent); outline-offset:2px; }
    .switch { display:flex; justify-content:space-between; align-items:center; gap:12px; font-size:13px; }
    .empty { font-size:13px; color:var(--fp-muted); padding:6px 0; }
  `;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "today";
    this._child = null;
    this._week = 0;
    this._inv = null;
    this._events = []; // [calendarId, event][] of the calendars, from yesterday to next week
    this._meals = [];
    this._todos = {}; // to-do list entity -> items
    this._sig = "";
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("change", (ev) => this._onChange(ev));
    this.shadowRoot.addEventListener("input", (ev) => this._voteInput(ev.target) || ev.target.dataset?.draft && ev.target.dataset.draft !== "list" && this._onChange(ev));
    // What came while a question was being typed is drawn once its field is left (after the click that left it)
    this.shadowRoot.addEventListener("focusout", () => setTimeout(() => this._late && this._refresh(), 300));
    for (const type of ["focusin", "pointerdown"])
      this.shadowRoot.addEventListener(type, (ev) => {
        if (ev.target.localName === "select") this._listAt = Date.now();
      });
    this.shadowRoot.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.matches?.("input[data-add]")) this._addItem(ev.target);
      if (ev.key === "Enter" && ev.target.matches?.("input[data-mealq]")) this._searchRecipes();
      if (ev.key === "Escape" && this._ask) {
        this._ask = null;
        this._render();
      }
    });
  }

  _schoolNotice() {
    schoolNotice(this, true);
  }

  set hass(hass) {
    haPanelContrast(this, hass);
    const first = !this._hass;
    this._hass = hass;
    const closure = this._closure;
    this._schoolNotice();
    if (first) this._start();
    else if (this._inv && (closure !== this._closure || this._signature() !== this._sig)) this._refresh();
    if (this.isConnected) this._watchSources();
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) menu.hass = hass;
  }
  get hass() {
    return this._hass;
  }
  set narrow(v) {
    this._narrow = v;
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) menu.narrow = v;
  }
  set route(r) {
    const tab = String(r?.path || "").replace(/^\//, "").split("/")[0];
    if (FP_TABS.includes(tab) && tab !== this._tab) { this._tab = tab; this._view = null; }
  }
  set panel(p) {
    this._panel = p;
  }

  connectedCallback() {
    this._timer = setInterval(() => this._fetch(), 5 * 60 * 1000);
    this._watchVote?.();
    this._watchSources();
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    this._unwatchVote();
    this._closeFilm();
    this._unwatchSources();
    this._fold?.detach();
  }

  async _start() {
    await fpLoadStrings(this._hass);
    try {
      this._inv = await this._hass.callWS({ type: "family_panel/inventory" });
    } catch (_e) {
      this._inv = null;
      this._drawn = null;
      rcMorph(this.shadowRoot, `<style>${FamilyPanel.STYLE}${HD_STYLE}${FP_PHONE_CSS}</style><main><div class="card note">${fpEsc(fpT("failed"))}</div></main>`);
      return;
    }
    this._render();
    this._watchVote?.();
    this._watchSources();
    await this._fetch();
  }

  // ── Data that are not states: calendar events and to-do items ──
  async _fetchEvents(ids, from, to) {
    const out = [];
    await Promise.all(
      ids.map(async (id) => {
        try {
          const list = await this._hass.callApi("GET", `calendars/${id}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
          for (const ev of list || []) out.push([id, ev]);
        } catch (_e) {
          /* a calendar that fails is left out */
        }
      }),
    );
    return out;
  }
  async _fetch() {
    if (!this._inv || !this._hass) return;
    const start = fpAddDays(fpStartOfDay(Date.now()), -1 + Math.min(0, this._week * 7));
    const end = fpAddDays(fpStartOfDay(Date.now()), 9 + Math.max(0, this._week * 7));
    const lists = [...new Set([...this._inv.shopping, ...[...this._inv.chores, ...(this._inv.library || [])].filter((id) => id.startsWith("todo.")), ...this._homeworkLists()])];
    const [planned, , events, meals] = await Promise.all([
      this._fetchPlanned(),
      // Mealie's plan (times, servings, entries to change) when it is set up; its calendars otherwise
      this._fetchMealie().then(() => []),
      this._fetchEvents(this._inv.calendars, start, end),
      this._fetchEvents(
        this._inv.meals.filter((id) => id.startsWith("calendar.")),
        // From Monday (the week's plates) to next week
        fpAddDays(fpStartOfDay(Date.now()), -7),
        fpAddDays(fpStartOfDay(Date.now()), 8),
      ),
    ]);
    const todos = {};
    await Promise.all(
      lists.map(async (id) => {
        try {
          todos[id] = (await this._hass.callWS({ type: "todo/item/list", entity_id: id })).items || [];
        } catch (_e) {
          todos[id] = [];
        }
      }),
    );
    this._planned = planned;
    this._events = events;
    this._meals = meals;
    this._todos = todos;
    this._refresh();
  }
  _homeworkLists() {
    return (this._inv?.children || []).map((c) => c.school?.entities?.homework_list).filter((id) => id?.startsWith("todo."));
  }

  /** The states the panel shows, so that it is drawn again only when one of them changes. */
  _watched() {
    const inv = this._inv;
    const ids = [...inv.waste, ...inv.countdowns, ...inv.shopping, ...inv.chores, ...(inv.library || []), ...inv.persons, inv.saint, inv.workday];
    for (const c of inv.children) ids.push(...Object.values(c.school?.entities || {}), ...Object.values(c.family_link?.entities || {}), c.points);
    // Who is home: the Proximity sensors of each person (distance, direction), which change without the person;
    // looked up once per inventory, not at every state change
    if (this._proxFor !== inv) {
      const ends = inv.persons.flatMap((id) => [`_${id.slice(7)}_distance`, `_${id.slice(7)}_direction_of_travel`]);
      this._proxIds = Object.keys(this._hass.states).filter((id) => id.startsWith("sensor.") && ends.some((e) => id.endsWith(e)));
      this._proxFor = inv;
    }
    ids.push(...this._proxIds);
    return ids.filter(Boolean);
  }
  _signature() {
    const h = this._hass;
    return `${h.themes?.darkMode}|${h.locale?.language}|${this._watched()
      .map((id) => `${h.states[id]?.state}@${h.states[id]?.last_updated}`)
      .join(",")}`;
  }

  // ── Drawing ──
  /** Draws what came from Home Assistant, but never under someone typing a question (focus, keyboard, position). */
  _refresh() {
    const at = this.shadowRoot.activeElement;
    // A list just opened too, half a minute at most: closed without a choice, it keeps the focus
    this._late = at?.dataset?.vote !== undefined || (at?.localName === "select" && Date.now() - (this._listAt || 0) < 30000);
    if (!this._late) this._render(true);
  }
  _night() {
    const t = this._inv?.settings?.illustration_theme;
    return t === "night" || (t !== "day" && !!this._hass?.themes?.darkMode);
  }
  // `soft`: after a change of the states, nothing is written when the page stays the same.
  _render(soft = false) {
    if (!this._inv) return;
    // Under the sheet of a film, on the whole screen, nothing shows: drawn once it is closed
    if (this._film) {
      this._late = true;
      return this._drawFilm();
    }
    this._phone?.();
    this._sig = this._signature();
    const now = Date.now();
    const kids = this._inv.children.map((c) => fpChild(this._hass, c, now));
    if (!this._child || !kids.some((k) => k.id === this._child)) this._child = kids[0]?.id || null;
    const attention = this._handle(kids, now).length;
    const tomorrow = this._schoolClosedTomorrow ? { school: false, first: "" } : fpSchoolTomorrow(this._hass, kids, this._inv.workday);
    const night = this._night();
    // The Library and Outings tabs only where their sources are found
    const shown = { library: this._inv.library?.length, outings: this._inv.outings || this._inv.cinema };
    const tabs = FP_TABS.filter((t) => !(t in shown) || shown[t]);
    if (!tabs.includes(this._tab)) this._tab = "today";
    const sections = {
      today: () => this._today(kids, tomorrow, now),
      school: () => this._school(kids),
      library: () => this._libraryTab(now),
      agenda: () => this._agenda(now),
      meals: () => this._mealsTab(now),
      chores: () => this._choresTab(),
      outings: () => this._outingsTab(now),
      screens: () => this._screensTab(kids),
      settings: () => this._settings(kids),
    };
    const scroll = this.shadowRoot.host.parentElement?.scrollTop;
    // Drawn again while folded: the new top bar starts folded
    const folded = !!this.hasAttribute?.("pf-folded");
    // While school is closed: the closure's name instead of "no school tomorrow", with the season's picture
    const closure = this._closure;
    const date = fpDate(this._hass, now, { weekday: "long", day: "numeric", month: "long" });
    const next = `${tomorrow && (tomorrow.school || !closure) ? ` · ${fpT(tomorrow.school ? "tomorrow_school" : "tomorrow_no_school").toLowerCase()}` : ""}`;
    const subtitle = closure
      ? `<span class="s closed" title="${fpEsc(`${date} · ${closure.full}${next}`)}"><span class="when">${fpEsc(date)} ·</span><span> ${fpEsc(closure.text + next)}</span></span>`
      : `<span class="s">${fpEsc(date + next)}</span>`;
    // Today keeps the panel's name, what is to handle and the date; the other tabs say their own
    const own = this._tab !== "today";
    const head = hdHeader(this, this._tab, night, { kids, tomorrow, now, closure });
    // A question waiting for this user comes first: it has an end
    const vote = (!own || this._tab === "outings") && this._voteData && fpVote(this._voteData, now)?.waits;
    const [tone, status] = vote ? ["vote", fpT("vote_running")] : own ? head.pill : attention ? ["warn", fpT("to_handle", { n: attention })] : ["ok", fpT("all_good")];
    const line = own ? `<span class="s" title="${fpEsc(head.line)}">${fpEsc(head.line)}</span>` : subtitle;
    const html = `<style>${FamilyPanel.STYLE}${HD_STYLE}${FP_PHONE_CSS}</style>
      <div class="banner at-${this._tab}${night ? " night" : ""}" style="${head.style}">${head.picture}
        <div class="htext">
          <ha-menu-button></ha-menu-button>
          <span class="hicon">${head.icon}</span>
          <div class="tt"><div class="trow"><span class="n">${fpEsc(fpT(own ? `tab_${this._tab}` : "title"))}</span>
            <span class="pill ${tone}" title="${fpEsc(status)}"><span>${fpEsc(status)}</span></span></div>
            ${line}</div>
        </div>
        <div class="hbtns"><button class="hbtn" data-action="refresh" aria-label="${fpEsc(fpT("refresh"))}" title="${fpEsc(fpT("refresh"))}">${fpIcon("refresh", 17)}</button></div>
      </div>
      <nav class="tabs" role="tablist">${tabs.map((t) => `<button class="tab${t === this._tab ? " active" : ""}" role="tab" aria-selected="${t === this._tab}" data-tab="${t}">${fpEsc(fpT(`tab_${t}`))}</button>`).join("")}</nav>
      <main class="${night || this._hass.themes?.darkMode ? "night-ui" : ""}">${tabs.map((t) => `<section data-tab="${t}"${t === this._tab ? "" : " hidden"}>${t === this._tab ? fpViews(this,kids,now,sections[t]) : ""}</section>`).join("")}</main>${this._askHtml()}`;
    // The same page again (a sensor's last decimals, a state only read again): left as it is.
    if (soft && html === this._drawn) return;
    this._drawn = html;
    this._fold?.detach();
    const slid = this.shadowRoot.querySelector(".tabs")?.scrollLeft;
    rcMorph(this.shadowRoot, html);
    // The tabs stay where they were slid; another one chosen is brought into sight
    const bar = this.shadowRoot.querySelector(".tabs");
    const active = bar?.querySelector(".active");
    if (active) {
      if (this._tabShown === this._tab) bar.scrollLeft = slid;
      else if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = active.offsetLeft - bar.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
      this._tabShown = this._tab;
    }
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) {
      menu.hass = this._hass;
      menu.narrow = this._narrow;
    }
    const rules = this.shadowRoot.querySelector(".native-rules");
    if (rules?.dataset?.person) fpRules(this,rules,rules.dataset.person);
    this._fold = fpFold(this, {
      top: ".banner",
      tabs: ".tabs",
      tab: ".tab",
      key: (b) => b.dataset.tab,
      icons: FP_TAB_ICONS,
      name: ".tt .n",
      sub: ".tt .s",
      icon: ".hicon",
      status: ".tt .pill",
      acts: ".hbtns > .hbtn",
      statusColor: () => `var(--fp-${{ ok: "good", warn: "warn", bad: "bad", vote: "accent" }[tone] || "muted"})`,
      accent: "var(--fp-accent)",
      menu: () => ({ hass: this._hass, narrow: this._narrow }),
      folded,
    });
    if (scroll && this.shadowRoot.host.parentElement) this.shadowRoot.host.parentElement.scrollTop = scroll;
    if (this._ask) this.shadowRoot.querySelector('.ask [data-action="ask-ok"]')?.focus?.({ preventScroll: true });
  }

  _timeline(now) {
    const end = fpAddDays(fpStartOfDay(now), 2).getTime();
    const evs = this._events
      .map(([cal, ev]) => fpEvent(cal, ev, this._inv.calendars.indexOf(cal)))
      .filter((e) => !e.allDay && Date.parse(e.start) >= now - 30 * 60 * 1000 && Date.parse(e.start) < end)
      .sort((a, b) => a.start.localeCompare(b.start))
      .slice(0, 4);
    if (!this._inv.calendars.length) return "";
    const today = fpDayKey(now);
    return `<div class="card"><div class="h"><b>${fpEsc(fpT("tonight_tomorrow"))}</b><span class="small muted">${fpEsc(fpT("calendars_n", { n: this._inv.calendars.length }))}</span></div>
      ${
        evs.length
          ? `<div class="timeline">${evs
              .map(
                (e) =>
                  `<div class="stop" style="--c:${FP_PALETTE[e.index % FP_PALETTE.length]}"><span class="pt"></span><b>${fpEsc(`${e.day === today ? "" : `${fpWeekday(this._hass, e.start, "short")} `}${fpTime(this._hass, e.start)}`)}</b><span>${fpEsc(e.summary)}</span>${e.where ? `<span class="small muted">${fpEsc(e.where)}</span>` : ""}</div>`,
              )
              .join("")}</div>`
          : `<div class="empty">${fpEsc(fpT("no_events"))}</div>`
      }</div>`;
  }


  // ── Agenda ──
  _agenda(now) {
    if (!this._inv.calendars.length) return `<div class="card empty">${fpEsc(fpT("no_events"))}</div>`;
    const monday = fpAddDays(fpStartOfDay(now), -((new Date(now).getDay() + 6) % 7) + this._week * 7);
    const today = fpDayKey(now);
    const events = this._events.map(([cal, ev]) => fpEvent(cal, ev, this._inv.calendars.indexOf(cal)));
    const days = Array.from({ length: 7 }, (_, i) => fpAddDays(monday, i));
    return `<div class="h"><b>${fpEsc(fpT("week_of", { date: fpDate(this._hass, monday) }))}</b><div class="btns" style="margin:0">
        <button class="btn" data-action="week" data-step="-1" aria-label="${fpEsc(fpT("previous"))}">${fpIcon("left", 14)}</button>
        <button class="btn" data-action="week" data-step="0">${fpEsc(fpT("today"))}</button>
        <button class="btn" data-action="week" data-step="1" aria-label="${fpEsc(fpT("next"))}">${fpIcon("right", 14)}</button></div></div>
      <div class="week">${days
        .map((d) => {
          const key = fpDayKey(d);
          const evs = events.filter((e) => e.day === key).sort((a, b) => a.start.localeCompare(b.start));
          return `<div class="card day${key === today ? " today" : ""}"><div class="small ${key === today ? "" : "muted"}" style="${key === today ? "color:var(--fp-accent);font-weight:700" : ""}">${fpEsc(fpDate(this._hass, d, { weekday: "short", day: "numeric" }))}</div>
            ${evs.map((e) => `<div class="ev" style="--c:${FP_PALETTE[e.index % FP_PALETTE.length]}">${e.allDay ? "" : `<b>${fpEsc(fpTime(this._hass, e.start))}</b> `}${fpEsc(e.summary)}</div>`).join("")}</div>`;
        })
        .join("")}</div>
      <div class="btns">${this._inv.calendars.map((id, i) => `<span class="chip" style="--c:${FP_PALETTE[i % FP_PALETTE.length]}"><span class="dot"></span>${fpEsc(this._hass.states[id]?.attributes?.friendly_name || id)}</span>`).join("")}</div>`;
  }




  // ── Settings ──
  _settings(kids) {
    const inv = this._inv;
    const admin = !!this._hass.user?.is_admin;
    const st = inv.settings || {};
    const name = (id) => this._hass.states[id]?.attributes?.friendly_name || id;
    const members = [
      ...kids.map((k) => `<div class="row"><span><b>${fpEsc(k.name)}</b> · ${fpEsc(fpT("child"))}</span><span class="small muted">${fpEsc([FP_SOURCES[k.source] || k.source, k.screen ? "Family Link" : ""].filter(Boolean).join(" · "))}</span></div>`),
      ...inv.persons.filter((id) => !kids.some((k) => name(id).toLowerCase().startsWith(k.name.toLowerCase().split(" ")[0]))).map((id) => `<div class="row"><span><b>${fpEsc(name(id))}</b> · ${fpEsc(fpT("adult"))}</span><span class="small muted">${fpEsc(id)}</span></div>`),
    ];
    const src = [
      [fpT("school_source"), kids.filter((k) => k.source).length],
      [fpT("family_link"), kids.filter((k) => k.screen).length],
      [fpT("calendars"), inv.calendars.length],
      [fpT("meal_plans"), inv.meals.length],
      [fpT("shopping_lists"), inv.shopping.length],
      [fpT("chore_lists"), inv.chores.length],
      [fpT("library_loans"), (inv.library || []).length],
      [fpT("waste"), inv.waste.length],
      [fpT("countdowns"), inv.countdowns.length],
      [fpT("saint_of_day"), inv.saint ? 1 : 0],
      [fpT("outings_view"), inv.outings ? 1 : 0],
      [fpT("cinema_title"), inv.cinema ? 1 : 0],
    ];
    const themes = ["auto", "day", "night"];
    // The calendars an event can be created in, and the one chosen even when it cannot be read any more
    const chosen = st.event_calendar || "";
    const writable = Object.keys(this._hass.states).filter((id) => id.startsWith("calendar.") && (id === chosen || this._hass.states[id].attributes?.supported_features & 1));
    if (chosen && !writable.includes(chosen)) writable.push(chosen);
    const calendars = writable.map((id) => [id, name(id)]).sort((a, b) => a[1].localeCompare(b[1]));
    return `<div class="cards">
      <div class="card"><div class="h"><b>${fpEsc(fpT("members"))}</b></div><div class="rows">${members.join("") || `<div class="empty">${fpEsc(fpT("empty_family"))}</div>`}</div></div>
      <div class="card"><div class="h"><b>${fpEsc(fpT("sources"))}</b></div><div class="rows">${src.map(([l, n]) => `<div class="row"><span>${fpEsc(l)}</span><span class="small" style="font-weight:600;color:${n ? "var(--fp-good)" : "var(--fp-muted)"}">${fpEsc(n ? (n > 1 ? fpT("found_n", { n }) : fpT("connected")) : fpT("not_found"))}</span></div>`).join("")}</div>
        <p class="note">${fpEsc(fpT("options_hint"))}</p></div>
      <div class="card"><div class="h"><b>${fpEsc(fpT("appearance"))}</b></div>
        <div class="small muted" style="margin-bottom:8px">${fpEsc(fpT("illustration_theme"))}</div>
        <div class="seg">${themes.map((t) => `<button class="chip${st.illustration_theme === t ? " sel" : ""}" data-theme="${t}"${admin ? "" : " disabled"}>${fpEsc(fpT(`theme_${t}`))}</button>`).join("")}</div>
        <div class="small muted" style="margin:14px 0 8px">${fpEsc(fpT("phone_header"))}</div>
        <div class="seg">${["normal", "tall"].map((k) => `<button class="chip${(st.phone_header || "normal") === k ? " sel" : ""}" data-phone="${k}"${admin ? "" : " disabled"}>${fpEsc(fpT(`phone_${k}`))}</button>`).join("")}</div>
        <label class="pick"><span class="small muted">${fpEsc(fpT("event_calendar"))}</span>
          <select data-setting="event_calendar"${admin ? "" : " disabled"}>${[["", fpT("event_calendar_none")], ...calendars].map(([id, label]) => `<option value="${fpEsc(id)}"${id === chosen ? " selected" : ""}>${fpEsc(label)}</option>`).join("")}</select>
          <span class="small muted">${fpEsc(fpT("event_calendar_hint"))}</span></label>
        <label class="switch" style="margin-top:16px"><span><b>${fpEsc(fpT("admin_only"))}</b><br><span class="small muted">${fpEsc(fpT("admin_only_hint"))}</span></span>
          <input type="checkbox" data-setting="admin_only"${st.admin_only ? " checked" : ""}${admin ? "" : " disabled"}></label></div></div>`;
  }

  // ── Actions ──
  _openTab(tab) {
    this._view = null;
    this._tab = tab;
    history.replaceState(null, "", `/${this._panel?.url_path || "family"}/${tab}`);
    this._render();
  }
  _watchSources() {
    this._watchOutings?.();
    this._watchCinema?.();
  }
  async _onClick(ev) {
    // data-stop: a click inside the confirmation dialog does not reach the backdrop (which cancels it)
    const el = ev.composedPath().find((n) => n instanceof Element && (n.dataset?.tab || n.dataset?.action || n.dataset?.child || n.dataset?.theme || n.dataset?.phone || n.dataset?.stop));
    if (!el || el.dataset.stop) return;
    const d = el.dataset;
    if (d.action === "view") {
      this._view = d.view;
      this._render();
      return;
    }
    if (d.action && (await this._richAction(d, el))) return;
    if (d.tab && el.classList.contains("tab")) {
      this._openTab(d.tab);
    } else if (d.child) {
      this._child = d.child;
      this._render();
    } else if (d.theme && !el.disabled) {
      await this._saveSetting({ illustration_theme: d.theme });
    } else if (d.phone && !el.disabled) {
      await this._saveSetting({ phone_header: d.phone });
    } else if (d.action === "refresh") {
      el.classList.add("spin");
      this._inv = { ...(await this._hass.callWS({ type: "family_panel/inventory" })) };
      await this._fetch();
    } else if (d.action === "week") {
      this._week = +d.step ? this._week + +d.step : 0;
      this._render();
      await this._fetch();
    } else if (d.action === "press") {
      await this._hass.callService("button", "press", {}, { entity_id: d.entity });
    } else if (d.action === "toggle") {
      await this._hass.callService("switch", "toggle", {}, { entity_id: d.entity });
    } else if (d.action === "add") {
      this._addItem(this.shadowRoot.querySelector(`input[data-add="${CSS.escape(d.entity)}"]`));
    }
  }
  async _onChange(ev) {
    const t = ev.target;
    // A book being added: kept while it is typed, so drawing the panel again never empties the form
    if (t.dataset?.draft && this._bookDraft) {
      this._bookDraft = { ...this._bookDraft, [t.dataset.draft]: t.value };
      if (t.dataset.draft === "list") this._render();
      return;
    }
    if (t.dataset?.cinema !== undefined) {
      this._cineAt = { cinema: t.value, day: this._cineAt?.day };
      this._render();
      return;
    }
    if (t.dataset?.setting) {
      await this._saveSetting({ [t.dataset.setting]: t.type === "checkbox" ? t.checked : t.value });
    }
  }
  async _addItem(input) {
    const text = input?.value.trim();
    if (!text) return;
    await this._hass.callService("todo", "add_item", { item: text }, { entity_id: input.dataset.add });
    await this._fetch();
  }
  async _saveSetting(changes) {
    const res = await this._hass.callWS({ type: "family_panel/update_settings", ...changes });
    const moved = res.settings.event_calendar !== this._inv.settings?.event_calendar;
    // Only an administrator changes a setting: they may write in any calendar
    this._inv = { ...this._inv, settings: res.settings, ...(moved ? { event_calendar: res.settings.event_calendar || null } : {}) };
    this._render();
    if (moved) await this._fetch();
  }
}

// Home Assistant paints the custom panel's wrapper (ha-panel-custom) with the page color, as an inline style:
// make it transparent, so the page background a theme sets (ha-panel-background) shows behind the panel.
{
  const connected = FamilyPanel.prototype.connectedCallback;
  FamilyPanel.prototype.connectedCallback = function (...args) {
    const wrapper = this.parentElement;
    if (wrapper?.localName === "ha-panel-custom") wrapper.style.backgroundColor = "transparent";
    return connected?.apply(this, args);
  };
}
fpPhoneWatch(FamilyPanel, (panel) => panel._inv?.settings?.phone_header);
if (!customElements.get("family-panel")) customElements.define("family-panel", FamilyPanel);
console.info(`%c FAMILY-PANEL %c v${FAMILY_PANEL_VERSION} `, `color:#fff;background:${FP_ACCENT};font-weight:700`, "color:#7c4ddb");
