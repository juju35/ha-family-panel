// ── The outings of the weekend, on the Today tab: a few around home, to put to the family's vote or in the calendar ──
// Read from Sorties France over its own subscription (what its cards show). The model (fpOutings) is a pure function.
import { fpAddDays, fpDate, fpDayKey, fpEsc, fpFmtNum, fpT, fpTime, fpWeekday } from "./core.js";
import { FamilyPanel } from "./panel.js";
import { FP_VOTE_CHOICES, fpLocalInput, fpVoteEnd, fpVoteIcon } from "./vote.js";

const FP_OUTINGS_SHOWN = 3;
// How many more at a tap: up to the last one
export const FP_MORE = 12;
const FP_SOURCE_RETRY = 30000;
// What fills in a question starts at least this late: an hour and a half; and the shortest vote
const FP_VOTE_AHEAD = 54e5;
const FP_VOTE_LEAST = 3e5;
const FP_OUTINGS_CHILD = 12;
export const FP_OUTINGS_ICONS = {
  market: "M5.06 3C4.63 3 4.22 3.14 3.84 3.42C3.46 3.7 3.24 4.06 3.14 4.5L2.11 8.91C1.86 10 2.06 10.92 2.69 11.73C2.81 11.85 2.93 11.97 3.04 12.07C3.63 12.64 4.28 13 5.22 13C6.16 13 6.91 12.59 7.47 12.05C8.1 12.67 8.86 13 9.8 13C10.64 13 11.44 12.63 12 12.07C12.68 12.7 13.45 13 14.3 13C15.17 13 15.91 12.67 16.54 12.05C17.11 12.62 17.86 13 18.81 13C19.76 13 20.43 12.65 21 12.06C21.09 11.97 21.18 11.87 21.28 11.77C21.94 10.95 22.14 10 21.89 8.91L20.86 4.5C20.73 4.06 20.5 3.7 20.13 3.42C19.77 3.14 19.38 3 18.94 3M18.89 4.97L19.97 9.38C20.06 9.81 19.97 10.2 19.69 10.55C19.44 10.86 19.13 11 18.75 11C18.44 11 18.17 10.9 17.95 10.66C17.73 10.43 17.61 10.16 17.58 9.84L16.97 5M5.06 5H7.03L6.42 9.84C6.3 10.63 5.91 11 5.25 11C4.84 11 4.53 10.86 4.31 10.55C4.03 10.2 3.94 9.81 4.03 9.38M9.05 5H11V9.7C11 10.05 10.89 10.35 10.64 10.62C10.39 10.88 10.08 11 9.7 11C9.36 11 9.07 10.88 8.84 10.59C8.61 10.3 8.5 10 8.5 9.66V9.5M13 5H14.95L15.5 9.5C15.58 9.92 15.5 10.27 15.21 10.57C14.95 10.87 14.61 11 14.2 11C13.89 11 13.61 10.88 13.36 10.62C13.11 10.35 13 10.05 13 9.7M3 14.03V19C3 20.11 3.89 21 5 21C9.67 21 14.33 21 19 21C20.1 21 21 20.11 21 19V14.05C20.45 14.63 19.75 14.96 19 15C18 15.03 17.25 14.74 16.54 14.05C15.94 14.65 15.14 15 14.3 15C13.4 15 12.6 14.64 12 14.07C11.43 14.64 10.65 15 9.78 15C8.87 15 8.07 14.65 7.47 14.05C6.89 14.64 6.1 15 5.23 15C4.33 15 3.66 14.65 3 14.03Z",
  workshop: "M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z",
  reading: "M19 2L14 6.5V17.5L19 13V2M6.5 5C4.55 5 2.45 5.4 1 6.5V21.16C1 21.41 1.25 21.66 1.5 21.66C1.6 21.66 1.65 21.59 1.75 21.59C3.1 20.94 5.05 20.5 6.5 20.5C8.45 20.5 10.55 20.9 12 22C13.35 21.15 15.8 20.5 17.5 20.5C19.15 20.5 20.85 20.81 22.25 21.56C22.35 21.61 22.4 21.59 22.5 21.59C22.75 21.59 23 21.34 23 21.09V6.5C22.4 6.05 21.75 5.75 21 5.5V19C19.9 18.65 18.7 18.5 17.5 18.5C15.8 18.5 13.35 19.15 12 20V6.5C10.55 5.4 8.45 5 6.5 5Z",
  music: "M12 3V13.55C11.41 13.21 10.73 13 10 13C7.79 13 6 14.79 6 17S7.79 21 10 21 14 19.21 14 17V7H18V3H12Z",
  show: "M4,15H6A2,2 0 0,1 8,17V19H9V17A2,2 0 0,1 11,15H13A2,2 0 0,1 15,17V19H16V17A2,2 0 0,1 18,15H20A2,2 0 0,1 22,17V19H23V22H1V19H2V17A2,2 0 0,1 4,15M11,7L15,10L11,13V7M4,2H20A2,2 0 0,1 22,4V13.54C21.41,13.19 20.73,13 20,13V4H4V13C3.27,13 2.59,13.19 2,13.54V4A2,2 0 0,1 4,2Z",
  cinema: "M18,4L20,8H17L15,4H13L15,8H12L10,4H8L10,8H7L5,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V4H18Z",
  exhibition: "M10,14.29L6.5,19H17.46L14.75,15.46L12.78,17.8L10,14.29M5,21V7H18.96V21H5M12,2.4L14.61,5.03H9.37L12,2.4M5,5.03C4.5,5.03 4,5.22 3.61,5.61C3.2,6 3,6.46 3,7V21C3,21.5 3.2,22 3.61,22.39C4,22.8 4.5,23 5,23H18.96C19.5,23 19.96,22.8 20.37,22.39C20.77,22 21,21.5 21,21V7C21,6.46 20.77,6 20.37,5.61C19.96,5.22 19.5,5.03 18.96,5.03H16L12,1L7.96,5.03H5Z",
  sport: "M13.5,5.5C14.59,5.5 15.5,4.58 15.5,3.5C15.5,2.38 14.59,1.5 13.5,1.5C12.39,1.5 11.5,2.38 11.5,3.5C11.5,4.58 12.39,5.5 13.5,5.5M9.89,19.38L10.89,15L13,17V23H15V15.5L12.89,13.5L13.5,10.5C14.79,12 16.79,13 19,13V11C17.09,11 15.5,10 14.69,8.58L13.69,7C13.29,6.38 12.69,6 12,6C11.69,6 11.5,6.08 11.19,6.08L6,8.28V13H8V9.58L9.79,8.88L8.19,17L3.29,16L2.89,18L9.89,19.38Z",
  nature: "M11,21V16.74C10.53,16.91 10.03,17 9.5,17C7,17 5,15 5,12.5C5,11.23 5.5,10.09 6.36,9.27C6.13,8.73 6,8.13 6,7.5C6,5 8,3 10.5,3C12.06,3 13.44,3.8 14.25,5C14.33,5 14.41,5 14.5,5A5.5,5.5 0 0,1 20,10.5A5.5,5.5 0 0,1 14.5,16C14,16 13.5,15.93 13,15.79V21H11Z",
  visit: "M2,13H4V15H6V13H8V15H10V13H12V15H14V10L17,7V1H19L23,3L19,5V7L22,10V22H11V19A2,2 0 0,0 9,17A2,2 0 0,0 7,19V22H2V13M18,10C17.45,10 17,10.54 17,11.2V13H19V11.2C19,10.54 18.55,10 18,10Z",
  talk: "M9,5A4,4 0 0,1 13,9A4,4 0 0,1 9,13A4,4 0 0,1 5,9A4,4 0 0,1 9,5M9,15C11.67,15 17,16.34 17,19V21H1V19C1,16.34 6.33,15 9,15M16.76,5.36C18.78,7.56 18.78,10.61 16.76,12.63L15.08,10.94C15.92,9.76 15.92,8.23 15.08,7.05L16.76,5.36M20.07,2C24,6.05 23.97,12.11 20.07,16L18.44,14.37C21.21,11.19 21.21,6.65 18.44,3.63L20.07,2Z",
  party: "M14.53 1.45L13.45 2.53L15.05 4.13C15.27 4.38 15.38 4.67 15.38 5S15.27 5.64 15.05 5.86L11.5 9.47L12.5 10.55L16.13 6.94C16.66 6.35 16.92 5.7 16.92 5C16.92 4.3 16.66 3.64 16.13 3.05L14.53 1.45M10.55 3.47L9.47 4.55L10.08 5.11C10.3 5.33 10.41 5.63 10.41 6S10.3 6.67 10.08 6.89L9.47 7.45L10.55 8.53L11.11 7.92C11.64 7.33 11.91 6.69 11.91 6C11.91 5.28 11.64 4.63 11.11 4.03L10.55 3.47M21 5.06C20.31 5.06 19.67 5.33 19.08 5.86L13.45 11.5L14.53 12.5L20.11 6.94C20.36 6.69 20.66 6.56 21 6.56S21.64 6.69 21.89 6.94L22.5 7.55L23.53 6.47L22.97 5.86C22.38 5.33 21.72 5.06 21 5.06M7 8L2 22L16 17L7 8M19 11.06C18.3 11.06 17.66 11.33 17.06 11.86L15.47 13.45L16.55 14.53L18.14 12.94C18.39 12.69 18.67 12.56 19 12.56C19.33 12.56 19.63 12.69 19.88 12.94L21.5 14.53L22.55 13.5L20.95 11.86C20.36 11.33 19.7 11.06 19 11.06Z",
  other: "M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z",
};
const FP_OUTINGS_COLORS = { market: "warn", workshop: "teal", reading: "teal", music: "info", exhibition: "info", nature: "good", sport: "good", party: "bad" };
export const FP_CALENDAR_ICONS = {
  add: "M19 19V8H5V19H19M16 1H18V3H19C20.11 3 21 3.9 21 5V19C21 20.11 20.11 21 19 21H5C3.89 21 3 20.1 3 19V5C3 3.89 3.89 3 5 3H6V1H8V3H16V1M11 9.5H13V12.5H16V14.5H13V17.5H11V14.5H8V12.5H11V9.5Z",
  added: "M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z",
};
const FP_FILTER_ICONS = {
  children: "M12,2A3,3 0 0,1 15,5A3,3 0 0,1 12,8A3,3 0 0,1 9,5A3,3 0 0,1 12,2M11,22H8V16H6V9H18V16H16V22H13V18H11V22Z",
  km: "M6.5,8.11C5.61,8.11 4.89,7.39 4.89,6.5A1.61,1.61 0 0,1 6.5,4.89C7.39,4.89 8.11,5.61 8.11,6.5V6.5A1.61,1.61 0 0,1 6.5,8.11M6.5,2C4,2 2,4 2,6.5C2,9.87 6.5,14.86 6.5,14.86C6.5,14.86 11,9.87 11,6.5C11,4 9,2 6.5,2M17.5,8.11A1.61,1.61 0 0,1 15.89,6.5C15.89,5.61 16.61,4.89 17.5,4.89C18.39,4.89 19.11,5.61 19.11,6.5A1.61,1.61 0 0,1 17.5,8.11M17.5,2C15,2 13,4 13,6.5C13,9.87 17.5,14.86 17.5,14.86C17.5,14.86 22,9.87 22,6.5C22,4 20,2 17.5,2M17.5,16C16.23,16 15.1,16.8 14.68,18H9.32C8.77,16.44 7.05,15.62 5.5,16.17C3.93,16.72 3.11,18.44 3.66,20C4.22,21.56 5.93,22.38 7.5,21.83C8.35,21.53 9,20.85 9.32,20H14.69C15.24,21.56 16.96,22.38 18.5,21.83C20.08,21.28 20.9,19.56 20.35,18C19.92,16.8 18.78,16 17.5,16V16M17.5,20.5A1.5,1.5 0 0,1 16,19A1.5,1.5 0 0,1 17.5,17.5A1.5,1.5 0 0,1 19,19A1.5,1.5 0 0,1 17.5,20.5Z",
  chevron: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
};
export const fpOutingIcon = (path, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
// What was last received, by source: Home Assistant builds the panel again at every visit, and a card that came late
// would push down what is under it
const FP_SOURCES_SEEN = new Map();

/** The days of this weekend still to come: Saturday and Sunday, or Sunday alone. */
export const fpWeekend = (now) => {
  const day = new Date(now).getDay();
  return (day === 0 ? [0] : [6 - day, 7 - day]).map((n) => fpDayKey(fpAddDays(now, n)));
};
/** Who an outing is for, when its ages are given. */
export const fpOutingAges = ({ age_min: min, age_max: max }) => {
  const upTo = max !== null && max !== undefined && max < 99 ? max : null;
  if ((min ?? null) === null && upTo === null) return max >= 99 ? fpT("outings_everyone") : "";
  if (min >= 18) return fpT("outings_adults");
  if (upTo !== null) return fpT("outings_ages", { a: min || 0, b: upTo });
  return min ? fpT("outings_from", { a: min }) : fpT("outings_everyone");
};
// The types, in the order the cards of Sorties France name them
const FP_OUTINGS_KINDS = ["market", "workshop", "reading", "music", "show", "cinema", "exhibition", "sport", "nature", "visit", "talk", "party", "other"];
/** Told to suit children: one without an age is not, nothing says it does. */
const fpForChildren = (o) => ((o.age_min ?? null) !== null || (o.age_max ?? null) !== null) && (o.age_min ?? 0) <= FP_OUTINGS_CHILD;
/** The distances the filter goes through: the one of Sorties France, then shorter ones. */
export const fpDistances = (radius) => [radius, ...[20, 10, 5, 2].filter((d) => d < radius)].slice(0, 4);
/**
 * The outings to come, soonest first, `shown` of them picked: those for children first in a family with some, those for
 * adults and the exhibitions last, one of each day in turn (past the weekend, the soonest). The ids of `keep` are always
 * among them. The filters are those of the cards: `weekend`, `children`, `km`, `kinds`.
 */
export const fpOutings = (seen, now, { kids = false, shown = FP_OUTINGS_SHOWN, keep = [], weekend = true, children = false, km = null, kinds = [] } = {}) => {
  const days = fpWeekend(now);
  const today = fpDayKey(now);
  const all = (seen?.outings || [])
    .filter((o) => Date.parse(o.end) > now && (!children || fpForChildren(o)) && (!km || o.km <= km) && (!kinds.length || kinds.includes(o.kind)))
    .map((o) => ({ ...o, day: fpDayKey(o.start) < today ? today : fpDayKey(o.start) }))
    .filter((o) => !weekend || days.includes(o.day))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.km - b.km);
  const rank = (o) => {
    if (keep.includes(o.id)) return -1;
    if (o.long_run) return 3;
    if (!kids) return 0;
    return o.age_min >= 18 ? 2 : fpForChildren(o) ? 0 : 1;
  };
  const turns = {};
  const picked = all
    .map((o) => ({ o, rank: rank(o) }))
    .map((x) => {
      const key = `${x.rank}|${x.o.day}`;
      turns[key] = (turns[key] || 0) + 1;
      return { ...x, turn: weekend ? turns[key] : 0 };
    })
    .sort((a, b) => a.rank - b.rank || a.turn - b.turn)
    .slice(0, Math.max(shown, keep.length))
    .map((x) => x.o);
  return { total: all.length, list: all.filter((o) => picked.includes(o)) };
};

FamilyPanel.STYLE += `
  .filters { margin-bottom:10px; } .filters .chip { gap:6px; min-height:32px; padding:4px 12px; }
  .filters .hollow { border-style:dashed; color:var(--fp-muted); } .filters .hollow > * { opacity:.7; }
  .filters.kinds { padding-top:10px; border-top:1px solid var(--fp-line); }
  .filters .count { width:16px; height:16px; border-radius:50%; display:grid; place-items:center; font-size:11px; line-height:16px; background:color-mix(in srgb, var(--fp-accent) 22%, transparent); }
  .filters .turn { display:grid; margin:0 -4px 0 -2px; } .filters .turn.up { transform:rotate(180deg); }
  .out { display:flex; align-items:center; gap:12px; min-height:60px; padding:10px 12px; border-radius:10px; background:var(--fp-tile); }
  .out + .out { margin-top:8px; }
  .out .vic { color:color-mix(in srgb, var(--c) 75%, var(--primary-text-color)); }
  .out .t { flex:1 1 180px; min-width:0; overflow-wrap:anywhere; } .out .t > * { display:block; }
  .out .t b, .out .t a { font-size:14px; font-weight:600; line-height:1.3; color:inherit; text-decoration:none; } .out .t a:hover { text-decoration:underline; }
  .out .t a:focus-visible { outline:2px solid var(--fp-accent); outline-offset:2px; border-radius:4px; }
  .out .btns { flex:none; margin:0; flex-wrap:nowrap; } .out .btn, .omore { display:inline-flex; align-items:center; justify-content:center; gap:6px; }
  .out .btn[aria-pressed=true] { border-color:var(--fp-accent); box-shadow:inset 0 0 0 1px var(--fp-accent); }
  .out .obtn { display:grid; } .out .obtn > * { grid-area:1 / 1; } .out .obtn > [hidden] { display:block; visibility:hidden; }
  .out .in { display:inline-flex; align-items:center; gap:6px; min-height:34px; padding:0 4px; font-size:13px; font-weight:500; color:color-mix(in srgb, var(--fp-good) 80%, var(--primary-text-color)); }
  .omore { all:unset; box-sizing:border-box; display:flex; align-items:center; justify-content:center; width:100%; min-height:36px; margin:6px 0 -8px; border-radius:10px; cursor:pointer; font-size:13px; color:var(--fp-muted); }
  .omore:hover { background:color-mix(in srgb, var(--fp-accent) 8%, transparent); } .omore:focus-visible { outline:2px solid var(--fp-accent); outline-offset:-2px; }
  @container fp-main (max-width: 560px) { .out { flex-wrap:wrap; } .out .t { flex-basis:calc(100% - 60px); } .out .btns { width:100%; padding-left:52px; flex-wrap:wrap; } }
`;

Object.assign(FamilyPanel.prototype, {
  /**
   * Follows what another integration sends its own cards (the outings, the cinemas), found in the inventory under `name`;
   * refused (it may still be starting), asked again with a later state.
   */
  async _watchSource(name, message) {
    const connection = this._hass?.connection;
    const id = this._inv?.[name];
    const sources = (this._followed ??= {});
    if (sources[name]?.on || !id || !connection?.subscribeMessage || Date.now() < (sources[name]?.again || 0)) return;
    const token = (sources[name] = { on: true, refused: sources[name]?.refused });
    try {
      const off = await connection.subscribeMessage((seen) => {
        const next = JSON.stringify(seen);
        if (sources[name] !== token || next === FP_SOURCES_SEEN.get(id)?.key) return;
        FP_SOURCES_SEEN.set(id, { key: next, seen });
        this._refresh();
      }, message);
      if (sources[name] === token) token.off = off;
      else off();
    } catch (_e) {
      if (sources[name] !== token) return;
      sources[name] = { again: Date.now() + FP_SOURCE_RETRY, refused: true };
      this._refresh();
    }
  },
  _watchOutings() {
    return this._watchSource("outings", { type: "sorties_france/subscribe", entity_id: this._inv?.outings });
  },
  _unwatchSources() {
    for (const source of Object.values(this._followed || {})) source.off?.();
    this._followed = {};
  },
  _seenOf(name) {
    return FP_SOURCES_SEEN.get(this._inv?.[name])?.seen || null;
  },
  /** Whether a source set up has yet to answer; not one that refused, asked again later. */
  _waitsFor(name) {
    return !!this._inv?.[name] && !this._seenOf(name) && !this._followed?.[name]?.refused;
  },
  _outNone() {
    return fpT(["outings", "cinema"].some((name) => this._waitsFor(name)) ? "outings_loading" : "outings_none");
  },
  _outSeen() {
    return this._seenOf("outings");
  },
  /** The calendar chosen in the panel's settings, for a user who may write in it. */
  _eventCalendar() {
    const id = this._inv?.event_calendar;
    return id && this._hass.states[id] ? id : null;
  },
  /** « In the calendar », or the button that adds; without a calendar, the button leads an administrator to the setting. */
  _calendarButton(added, can, data, busy) {
    if (added) return `<span class="in">${fpOutingIcon(FP_CALENDAR_ICONS.added, 18)}${fpEsc(fpT("outings_added"))}</span>`;
    if (!can && !this._hass.user?.is_admin) return "";
    const action = can ? data : 'data-action="event-settings"';
    return this._btn(fpT("outings_calendar"), `${action} aria-label="${fpEsc(fpT(can ? "outings_add" : "event_calendar"))}"${busy ? " disabled" : ""}`, "", fpOutingIcon(FP_CALENDAR_ICONS.add, 16));
  },
  /** The button that puts something in the question being written, or takes it out. */
  _voteButton(data, text) {
    if (!this._outMayVote()) return "";
    const choices = this._voteDraft?.choices;
    const chosen = !!choices?.includes(text);
    const full = !!choices && !chosen && choices.every((c) => c.trim());
    // Both labels in the same place: the button keeps its width, the text beside it its lines
    const label = `<span class="obtn"><span${chosen ? " hidden" : ""}>${fpEsc(fpT("outings_vote"))}</span><span${chosen ? "" : " hidden"}>${fpEsc(fpT("outings_in_vote"))}</span></span>`;
    return this._btn("", `${data} aria-pressed="${chosen}"${full ? " disabled" : ""}`, "acc", fpVoteIcon("bars", 16) + label);
  },
  /** Past a week: the weekday alone would not say which one. */
  _outFar(at, now) {
    return Date.parse(at) - now > 6.5 * 864e5;
  },
  /** « Winter tales · Sat 15:00 », « Orbit Nine · Sat 20:45 VO, The Lantern »: a choice of the vote, within its length. */
  _choiceOf(title, start, { version = "", place = "", zone } = {}) {
    const day = this._outFar(start, Date.now()) ? fpDate(this._hass, start, { weekday: "short", day: "numeric", month: "short", timeZone: zone }) : fpWeekday(this._hass, start, "short", zone);
    const when = ` · ${day} ${fpTime(this._hass, start, zone)}${version ? ` ${version.slice(0, 20)}` : ""}${place ? `, ${place.slice(0, 40)}` : ""}`;
    return `${title.slice(0, 120 - when.length).trim()}${when}`;
  },
  _outChoice(o) {
    return this._choiceOf(o.title, o.start);
  },
  /** The weekend as it is, whatever the filters say: for Today's line and the top bar. */
  _outWeekend(now) {
    return fpOutings(this._outSeen(), now, { kids: this._inv.children.length > 0 });
  },
  /** The filters of the card, as on the cards of Sorties France: kept until the panel is left. */
  _outFilters() {
    const f = { weekend: true, children: false, km: null, kinds: [], ...this._outFilter };
    // Sorties France may look less far than the distance picked since
    return { ...f, km: f.km < this._outSeen()?.radius ? f.km : null };
  },
  _outPills(now) {
    const seen = this._outSeen();
    const f = this._outFilters();
    const pill = (action, arg, icon, text, on, cls = "") =>
      `<button class="chip${on ? " sel" : ""}${cls}" data-action="${action}" data-arg="${arg}" aria-pressed="${on}">${icon ? fpOutingIcon(icon, 16) : ""}<span>${fpEsc(text)}</span></button>`;
    const kinds = FP_OUTINGS_KINDS.filter((k) => f.kinds.includes(k) || seen.outings.some((o) => o.kind === k));
    // Those with an outing under the other filters; the others are dashed, in their place
    const found = new Set(fpOutings(seen, now, { ...f, kinds: [], shown: Number.POSITIVE_INFINITY }).list.map((o) => o.kind));
    const says = [fpT("outings_kinds"), kinds.filter((k) => f.kinds.includes(k)).map((k) => fpT(`outings_k_${k}`)).join(", ")].filter(Boolean).join(" · ");
    // How many are chosen takes the place of the icon: the pill keeps its width
    const mark = f.kinds.length ? `<span class="count">${f.kinds.length}</span>` : fpOutingIcon(FP_OUTINGS_ICONS.other, 16);
    const open = !!this._outKinds;
    const types =
      kinds.length > 1
        ? `<button class="chip${f.kinds.length ? " sel" : ""}" data-action="outing-kinds" aria-expanded="${open}" aria-label="${fpEsc(says)}" title="${fpEsc(says)}">${mark}<span>${fpEsc(fpT("outings_kinds"))}</span><span class="turn${open ? " up" : ""}">${fpOutingIcon(FP_FILTER_ICONS.chevron, 16)}</span></button>`
        : "";
    const radius = Number(seen.radius) || 0;
    const far = radius && fpDistances(radius).length > 1 ? pill("outing-km", "", FP_FILTER_ICONS.km, `${fpFmtNum(this._hass, f.km || radius)} km`, !!f.km) : "";
    const choice =
      types && open
        ? `<div class="seg filters kinds" role="group" aria-label="${fpEsc(fpT("outings_kinds"))}">${kinds.map((k) => pill("outing-kind", k, FP_OUTINGS_ICONS[k], fpT(`outings_k_${k}`), f.kinds.includes(k), f.kinds.includes(k) || found.has(k) ? "" : " hollow")).join("")}</div>`
        : "";
    return `<div class="seg filters">${pill("outing-filter", "weekend", "", fpT("outings_weekend"), f.weekend)}${pill("outing-filter", "children", FP_FILTER_ICONS.children, fpT("outings_children"), f.children)}${types}${far}</div>${choice}`;
  },
  _outShown(now) {
    // Those in the question being written stay, whatever else comes
    const keep = this._voteDraft ? this._outSeen()?.outings.filter((o) => this._voteDraft.choices.includes(this._outChoice(o))).map((o) => o.id) : [];
    return fpOutings(this._outSeen(), now, { kids: this._inv.children.length > 0, shown: this._outMore || FP_OUTINGS_SHOWN, keep, ...this._outFilters() });
  },
  /** Can an outing be put to the vote: enough people, and no other question running. */
  _outMayVote() {
    const vote = this._voteData?.vote;
    return !!this._voteData && this._inv.persons.length >= 2 && (!vote || !!vote.ended);
  },

  _outingsCard(now) {
    const seen = this._outSeen();
    // Nothing to come at all: no card. Nothing under the filters: said so, and they stay
    if (!seen?.outings.some((o) => Date.parse(o.end) > now)) return "";
    const { list, total } = this._outShown(now);
    const { weekend } = this._outFilters();
    const today = fpDayKey(now);
    const tomorrow = fpDayKey(fpAddDays(now, 1));
    const target = this._eventCalendar();
    const rows = list
      .map((o) => {
        const started = Date.parse(o.start) < now;
        const day = o.day === today ? fpT("today") : o.day === tomorrow ? fpT("tomorrow") : this._outFar(`${o.day}T12:00:00`, now) ? fpDate(this._hass, `${o.day}T12:00:00`, { weekday: "short", day: "numeric", month: "short" }) : fpWeekday(this._hass, `${o.day}T12:00:00`);
        const time = started ? fpT("vote_until", { time: fpTime(this._hass, o.end) }).toLowerCase() : fpTime(this._hass, o.start);
        const line = [`${day.charAt(0).toLocaleUpperCase()}${day.slice(1)}, ${time}`, o.place, `${fpFmtNum(this._hass, o.km)} km`, fpOutingAges(o)].filter(Boolean).join(" · ");
        const data = `data-outing="${fpEsc(o.id)}"`;
        const vote = this._voteButton(`data-action="outing-vote" ${data}`, this._outChoice(o));
        const calendar = this._calendarButton(seen.added.includes(o.id), target || seen.can_add, `data-action="outing-add" ${data}`, this._outAdding === o.id);
        const title = /^https:\/\//.test(o.url) ? `<a href="${fpEsc(o.url)}" target="_blank" rel="noopener noreferrer">${fpEsc(o.title)}</a>` : `<b>${fpEsc(o.title)}</b>`;
        return `<div class="out" style="--c:var(--fp-${FP_OUTINGS_COLORS[o.kind] || "accent"})"><span class="vic">${fpOutingIcon(FP_OUTINGS_ICONS[o.kind] || FP_OUTINGS_ICONS.other, 22)}</span><span class="t">${title}<span class="small muted">${fpEsc(line)}</span></span>${vote || calendar ? `<span class="btns">${vote}${calendar}</span>` : ""}</div>`;
      })
      .join("");
    const more = total - list.length;
    const failed = this._outError ? `<p class="note" role="alert" style="color:var(--fp-bad);margin:10px 0 0">${fpEsc(this._outError)}</p>` : "";
    return `<div class="card outings"><div class="h"><b>${fpEsc(fpT(weekend ? "outings_title" : "tab_outings"))}</b><span class="small muted">${total}</span></div>${this._outPills(now)}${rows || `<div class="empty">${fpEsc(fpT(weekend ? "outings_none_weekend" : "outings_none_days"))}</div>`}${failed}${more > 0 ? `<button class="omore" data-action="outing-more">${fpEsc(fpT("outings_more", { n: more }))}</button>` : ""}</div>`;
  },

  async _outingAction(d) {
    if (d.action === "open-outings") {
      this._openTab("outings");
      // From further down Today: its first cards, not its middle
      this.scrollIntoView?.({ block: "start" });
      return true;
    }
    if (d.action === "event-settings") {
      this._openTab("settings");
      this.shadowRoot.querySelector('[data-setting="event_calendar"]')?.scrollIntoView?.({ block: "center" });
      return true;
    }
    if (!d.action?.startsWith("outing-")) return false;
    const now = Date.now();
    const o = this._outSeen()?.outings.find((x) => x.id === d.outing);
    const f = this._outFilters();
    const filter = (changes) => {
      this._outFilter = { ...this._outFilter, ...changes };
      this._outMore = 0;
      this._render();
    };
    if (d.action === "outing-filter") filter({ [d.arg]: !f[d.arg] });
    else if (d.action === "outing-kind") filter({ kinds: f.kinds.includes(d.arg) ? f.kinds.filter((k) => k !== d.arg) : [...f.kinds, d.arg] });
    else if (d.action === "outing-km") {
      const all = fpDistances(Number(this._outSeen()?.radius) || 0);
      const next = all[(all.indexOf(f.km || all[0]) + 1) % all.length];
      filter({ km: next === all[0] ? null : next });
    } else if (d.action === "outing-kinds") {
      this._outKinds = !this._outKinds;
      this._render();
    } else if (d.action === "outing-more") {
      this._outMore = (this._outMore || 0) + FP_MORE;
      this._render();
    } else if (d.action === "outing-vote" && o && this._outMayVote()) {
      const option = (x) => ({ text: this._outChoice(x), at: Date.parse(x.start) });
      const opened = !this._voteDraft;
      if (!opened) this._voteToggle(option(o));
      else {
        const others = this._outShown(now).list.filter((x) => x.id !== o.id && !x.long_run);
        this._voteWith(fpT(fpWeekend(now).includes(fpDayKey(Math.max(now, Date.parse(o.start)))) ? "outings_question" : "outings_question_any"), [o, ...others].map(option), now);
      }
      this._showVote(opened);
    } else if (d.action === "outing-add" && o && !this._outAdding) {
      const target = this._eventCalendar();
      this._outAdding = o.id;
      this._outError = null;
      this._render();
      try {
        await this._hass.callService("sorties_france", "add_to_calendar", { event: o.id, ...(target ? { calendar: target } : {}) }, { entity_id: this._inv.outings });
      } catch (err) {
        this._outError = fpT("outings_failed", { msg: err?.message || "" });
      }
      this._outAdding = null;
      this._render();
    }
    return true;
  },
  /** The question just opened is brought into sight; the page does not move for a change in it. */
  _showVote(opened) {
    this._render();
    if (opened) this.shadowRoot.querySelector(".card.vform")?.scrollIntoView?.({ block: "nearest" });
  },
  /** In the question being written: added to its first empty choice, or taken out. */
  _voteToggle({ text, at }) {
    const { choices } = this._voteDraft;
    const n = choices.includes(text) ? choices.indexOf(text) : choices.findIndex((c) => !c.trim());
    if (n >= 0) this._voteChoice(n, choices[n] === text ? null : { text, at });
  },
  /** A choice changed, or emptied: the end follows the first start, unless it was set by hand. */
  _voteChoice(n, option) {
    const d = this._voteDraft;
    d.choices[n] = option?.text || "";
    if (option) d.starts = { ...d.starts, [option.text]: option.at };
    if (d.starts && d.end === d.auto) d.end = d.auto = this._voteEndFor(d, Date.now());
  },
  /** At 20:00 or an hour before the first start; for one close to starting, half an hour at most, never after it. */
  _voteEndFor(d, now) {
    const first = Math.min(...d.choices.map((c) => d.starts[c]).filter((t) => t > now), Number.POSITIVE_INFINITY);
    const end = Math.min(fpVoteEnd(now), first - 36e5);
    return fpLocalInput(end >= now + 18e5 ? end : Math.max(now + FP_VOTE_LEAST, Math.min(now + 18e5, first)));
  },
  /** A new question with this choice and the next ones that leave the time to vote, to change before it is sent. */
  _voteWith(question, [picked, ...others], now) {
    const asked = [picked, ...others.filter((x) => x.at >= now + FP_VOTE_AHEAD)].slice(0, FP_VOTE_CHOICES);
    const choices = [...asked.map((x) => x.text), ...Array(FP_VOTE_CHOICES - asked.length).fill("")];
    const starts = Object.fromEntries(asked.map((x) => [x.text, x.at]));
    const end = this._voteEndFor({ choices, starts }, now);
    // They are long: one choice per line
    this._voteDraft = { stacked: true, question, choices, starts, end, auto: end };
  },
});
