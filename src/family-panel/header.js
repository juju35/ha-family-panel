// ── The top bar ──
// Each tab has its own: its name (Family on Today), a status pill, a line about what comes next and its scene
// (header-scenes.js), all from the same data as the tab itself.
import { FP_PALETTE, fpAddDays, fpDate, fpDayKey, fpEsc, fpInitial, fpMinutes, fpStartOfDay, fpT, fpTime, fpWeekday } from "./core.js";
import { fpDayIn } from "./film-sheet.js";
import { fpEvent, fpWaste } from "./model.js";
import { fpClosureSvg, fpSnowSvg } from "./scene.js";
import { HD_SCENES } from "./header-scenes.js";
import { HD_ICONS } from "./header-icons.js";
import { hdKit } from "./header-kit.js";

const hdJoin = (...parts) => parts.filter(Boolean).join(" · ");
const HD_MEMBERS = ["#e2574c", "#3f8fe0", "#4aa564", "#f2b03d"];
/** A day told as today, tomorrow, else its weekday (its date past a week). */
const hdDay = (hass, key, now) => {
  if (!key) return "";
  if (key === fpDayKey(now)) return fpT("today");
  if (key === fpDayKey(fpAddDays(now, 1))) return fpT("tomorrow");
  const day = `${key}T12:00:00`;
  return Math.abs(Date.parse(day) - now) < 6.5 * 864e5 ? fpWeekday(hass, day) : fpDate(hass, day, { day: "numeric", month: "short" });
};

// What each tab's bar says and draws: `pill` (ok, warn, bad or idle, and its text), `line`, and the scene's data
const HD_HEADS = {
  today: (panel, { now, tomorrow }) => {
    const [w] = fpWaste(panel._hass, panel._inv.waste, now);
    const when = w && (w.days === 0 ? fpT("today") : w.days === 1 ? fpT("tonight") : hdDay(panel._hass, fpDayKey(fpAddDays(now, w.days)), now));
    return { waste: w ? { when, soon: w.days <= 1 } : null, first: tomorrow?.school && tomorrow.first ? fpTime(panel._hass, tomorrow.first).replace(/\s*[ap]\.?\s?m\.?$/i, "") : "" };
  },
  school: (panel, { kids, now, tomorrow }) => {
    const school = kids.filter((k) => k.source);
    const homework = school.flatMap((k) => k.homework.map((h) => ({ ...h, who: k.name })));
    const sign = school.reduce((n, k) => n + (k.toSign || 0), 0);
    const [next] = homework;
    return {
      homework: homework.length,
      label: fpT("tab_school").toLocaleUpperCase(),
      pill: !school.length ? ["idle", fpT("not_found")] : sign ? ["warn", fpT("to_sign_n", { n: sign })] : homework.length ? ["warn", fpT("to_do_n", { n: homework.length })] : ["ok", fpT("no_homework")],
      line: next ? hdJoin(next.who, next.subject || next.text, hdDay(panel._hass, next.day, now)) : hdJoin(...school.map((k) => k.name), tomorrow && fpT(tomorrow.school ? "tomorrow_school" : "tomorrow_no_school").toLowerCase()),
    };
  },
  library: (panel, { now }) => {
    const { loans } = panel._library(now);
    const late = loans.filter((b) => b.late).length;
    const soon = loans.filter((b) => b.soon).length;
    const [next] = loans;
    const when = next ? panel._bookWhen(next, now) : "";
    return {
      loans: loans.length,
      next: next && { late: next.late, soon: next.soon, when },
      label: fpT("tab_library"),
      pill: late ? ["bad", fpT("overdue_n", { n: late })] : soon ? ["warn", fpT("soon_n", { n: soon })] : ["ok", fpT("books_n", { n: loans.length })],
      line: next ? hdJoin(next.title, when) : fpT("nothing_to_return"),
    };
  },
  agenda: (panel, { now }) => {
    const { calendars } = panel._inv;
    const events = panel._events.map(([cal, ev]) => fpEvent(cal, ev, calendars.indexOf(cal))).sort((a, b) => a.start.localeCompare(b.start));
    const today = fpDayKey(now);
    const next = events.find((e) => (e.allDay ? e.day >= today : Date.parse(e.start) >= now));
    const monday = fpAddDays(fpStartOfDay(now), -((new Date(now).getDay() + 6) % 7));
    const when = next && hdJoin(hdDay(panel._hass, next.day, now), next.allDay ? "" : fpTime(panel._hass, next.start));
    return {
      week: Array.from({ length: 7 }, (_, i) => {
        const d = fpAddDays(monday, i);
        const key = fpDayKey(d);
        return { name: fpWeekday(panel._hass, d, "short").replace(".", "").toLocaleUpperCase(), date: d.getDate(), today: key === today, events: events.filter((e) => e.day === key).map((e) => ({ name: e.summary || "—", color: FP_PALETTE[Math.max(0, e.index) % FP_PALETTE.length] })) };
      }),
      pill: next ? [next.day === today ? "warn" : "ok", when] : ["idle", fpT("no_events")],
      line: next ? hdJoin(next.summary, next.where) : "",
    };
  },
  meals: (panel, { now }) => {
    const inv = panel._inv;
    const dinner = panel._plan()[fpDayKey(now)]?.dinner;
    const time = dinner?.time ? fpTime(panel._hass, dinner.time) : "";
    const buy = inv.shopping.reduce((n, id) => n + (panel._todos[id] || []).filter((x) => x.status !== "completed").length, 0);
    const planned = inv.meals.length || inv.mealie?.length;
    return {
      dinner: dinner ? { name: dinner.name, time } : null,
      tonight: fpT("tonight"),
      toPlan: fpT("to_plan"),
      pill: planned && !dinner ? ["warn", fpT("to_plan")] : buy ? ["warn", fpT("to_buy_n", { n: buy })] : planned ? ["ok", fpT("all_good")] : ["idle", fpT("not_found")],
      line: dinner ? hdJoin(fpT("tonight"), dinner.name, time) : planned ? fpT("nothing_tonight") : "",
    };
  },
  chores: (panel, { now }) => {
    const all = panel._choreItems(now);
    const left = all.filter((c) => !c.done);
    const late = left.filter((c) => c.overdue);
    const owners = [...new Set(all.map((c) => c.owner))].map((name, i) => {
      const mine = all.filter((c) => c.owner === name);
      return { name, color: HD_MEMBERS[i % 4], total: mine.length, done: mine.filter((c) => c.done).length, late: mine.some((c) => c.overdue) };
    });
    return {
      owners,
      label: fpT("chores"),
      pill: !all.length ? ["idle", fpT("no_chores")] : left.length ? [late.length ? "bad" : "warn", fpT("left_n", { n: left.length })] : ["ok", fpT("all_points")],
      line: [...late, ...left.filter((c) => !c.overdue)].slice(0, 2).map((c) => hdJoin(c.owner, c.name)).join(", "),
    };
  },
  outings: (panel, { now }) => {
    const { list, total } = panel._outWeekend(now);
    const [next] = list;
    const { cinema, day, zone } = panel._cineNow(now);
    const [film] = day?.films || [];
    const time = film ? fpTime(panel._hass, film.shows[0].start, zone) : "";
    const films = day?.films.length || 0;
    const today = fpDayIn(now, zone);
    const counts = [total ? fpT("outings_count", { n: total }) : "", films ? fpT("cinema_count", { n: films }) : ""];
    return {
      outings: total,
      // Another day than today is told with the time
      film: film && { name: film.title, time: day.key === today ? time : `${panel._cineDay(day.key, now, "short")} ${time}`, wide: day.key !== today },
      cinema: cinema?.name || fpT("cinema_title"),
      pill: total || films ? ["ok", hdJoin(...counts)] : ["idle", panel._outNone()],
      line: next ? hdJoin(next.title, hdDay(panel._hass, next.day, now), next.place) : film ? hdJoin(film.title, panel._cineDay(day.key, now, "long"), time) : "",
    };
  },
  screens: (_panel, { kids }) => {
    const tracked = kids.filter((k) => k.screen);
    const over = tracked.filter((k) => k.screen.locked || k.screen.reached);
    const timed = tracked.filter((k) => k.screen.remaining !== null && !over.includes(k)).sort((a, b) => a.screen.remaining - b.screen.remaining);
    const [least] = timed;
    // Everything is drawn off once no child has any time left
    const off = tracked.length > 0 && over.length === tracked.length;
    return {
      over: off,
      left: off ? "0 min" : least ? fpMinutes(least.screen.remaining) : "—",
      share: least?.screen.limit ? least.screen.remaining / least.screen.limit : 0.7,
      pill: !tracked.length ? ["idle", fpT("not_found")] : over.length ? ["warn", hdJoin(over.length < tracked.length ? over[0].name : "", fpT(over[0].screen.locked ? "locked" : "limit_reached"))] : least ? ["ok", fpT("remaining", { time: fpMinutes(least.screen.remaining) })] : ["ok", fpT("tracked")],
      line: tracked.filter((k) => k.screen.used !== null).map((k) => `${k.name} ${fpMinutes(k.screen.used)}`).join(" · "),
    };
  },
  settings: (panel, { kids }) => {
    const inv = panel._inv;
    const name = (id) => panel._hass.states[id]?.attributes?.friendly_name || id;
    const first = (n) => String(n).toLowerCase().split(" ")[0];
    const names = [...kids.map((k) => k.name), ...inv.persons.map(name).filter((n) => !kids.some((k) => first(k.name) === first(n)))];
    const found = [kids.some((k) => k.source), kids.some((k) => k.screen), ...["calendars", "meals", "shopping", "chores", "library", "waste", "countdowns"].map((key) => inv[key]?.length > 0), !!inv.saint, !!inv.outings, !!inv.cinema].filter(Boolean).length;
    return {
      members: names.map((n, i) => ({ initial: fpInitial(n), color: HD_MEMBERS[i % 4] })),
      sources: [
        { icon: "school", label: fpT("school_source"), count: kids.filter((k) => k.source).length, color: "#7b5bd6" },
        { icon: "calendar", label: fpT("calendars"), count: inv.calendars.length, color: "#3f8fe0" },
        { icon: "cellphoneLock", label: fpT("family_link"), count: kids.filter((k) => k.screen).length, color: "#ef7f4d" },
      ],
      pill: ["idle", `${fpT("sources")} · ${found}`],
      line: names.join(" · "),
    };
  },
};

/** The bar of a tab: its picture with its colours (`style`), its pill and its line; `context`: the children, tomorrow, now and the closure. */
export const hdHeader = (panel, tab, night, context) => {
  const at = new Date(context.now);
  const d = { closed: Boolean(context.closure), cold: ["christmas", "winter"].includes(context.closure?.scene), clock: [at.getHours(), at.getMinutes()], ...HD_HEADS[tab](panel, context) };
  const { wall, back, scene, focus } = HD_SCENES[tab](hdKit(`hd-${tab}-`, night, fpEsc), d);
  const [top, bottom] = night ? wall.slice(2) : wall;
  // The season's picture stands where the garden of the former bar held it
  const season = tab === "today" ? context.closure?.scene : "";
  const at0 = (svg) => `<g transform="translate(-656 0)">${svg}</g>`;
  return {
    pill: d.pill,
    line: d.line,
    style: `--hd-top:${top};--hd-bottom:${bottom};--hd-from:${focus[0]}px;--hd-span:${focus[1]}px`,
    picture: `<div class="hd-pic" aria-hidden="true"><svg class="hd-back" width="100%" height="90" focusable="false">${back}</svg><div class="hd-win"><svg class="hd-scene ${tab}" viewBox="0 0 560 80" preserveAspectRatio="xMaxYMax meet" focusable="false">${["christmas", "winter"].includes(season) ? at0(fpSnowSvg(night)) : ""}${scene}${season ? at0(fpClosureSvg(season)) : ""}</svg></div></div>`,
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${HD_ICONS[{ today: "accountGroup", school: "school", library: "bookOpenPageVariant", agenda: "calendarMonth", meals: "silverwareForkKnife", chores: "broom", outings: "ticket", screens: "televisionClassic", settings: "cog" }[tab]]}"/></svg>`,
  };
};

export const HD_STYLE = `
  .hd-pic { position:absolute; inset:0; overflow:hidden; background:linear-gradient(var(--hd-top), var(--hd-bottom)); }
  .hd-back { position:absolute; left:0; bottom:0; width:100%; height:90px; overflow:visible; }
  .hd-win { position:absolute; right:calc(60px + var(--ph-r,0px)); bottom:10px; width:min(560px, calc(100% - 440px)); height:80px; }
  .hd-scene { position:absolute; right:0; bottom:0; width:100%; height:80px; overflow:visible; font-family:Roboto, "Segoe UI", Helvetica, Arial, sans-serif; }
  .banner .htext { right:calc(min(560px, 100% - 440px) + 72px + var(--ph-r,0px)); }
  .banner .pill { flex:0 1 auto; min-width:36px; }
  .banner .pill > span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .banner .trow .n { flex:0 0 auto; max-width:100%; }
  .banner .pill::before { flex:none; }
  .pill.bad { color:#c22f2f; } .night .pill.bad { color:#ffadb5; }
  .pill.idle { color:#5b6470; } .night .pill.idle { color:#ced5ea; }
  /* A narrow page (a phone): the part of the scene that says the most, at its full size, beside the text. */
  @container fp-bar (max-width: 760px) {
    .hd-win { width:var(--hd-span); overflow:hidden; -webkit-mask-image:linear-gradient(90deg, transparent, #000 6px); mask-image:linear-gradient(90deg, transparent, #000 6px); }
    .hd-scene { right:auto; left:calc(var(--hd-from) * -1); width:560px; }
    .banner .htext { right:calc(var(--hd-span) + 66px + var(--ph-r,0px)); }
  }
  /* A phone: the pill under the name, in place of the line. */
  @container fp-bar (max-width: 480px) {
    .banner .htext { gap:10px; }
    .banner .hicon { width:40px; height:40px; }
    .banner .trow { flex-direction:column; align-items:flex-start; gap:4px; }
    .banner .tt .n { font-size:17px; }
    .banner .pill { max-width:100%; padding:3px 9px; }
    .banner .tt .s { display:none; }
    .banner .tt .s.closed { display:flex; }
  }
  @container fp-bar (max-width: 340px) { .hd-win { display:none; } .banner .htext { right:60px; } }
  .hd-pulse { transform-box:fill-box; transform-origin:center; animation:hd-pulse 1.8s ease-in-out infinite; }
  .hd-blink { animation:hd-blink 1.6s ease-in-out infinite; }
  .hd-glow { animation:hd-glow 2.6s ease-in-out infinite; }
  .hd-float { animation:hd-float 3.4s ease-in-out infinite; }
  .hd-sway { transform-box:fill-box; transform-origin:50% 0; animation:hd-sway 3.6s ease-in-out infinite; }
  @keyframes hd-pulse { 50% { transform:scale(1.12); } }
  @keyframes hd-blink { 50% { opacity:.3; } }
  @keyframes hd-glow { 50% { opacity:.45; } }
  @keyframes hd-float { 50% { transform:translateY(-3px); } }
  @keyframes hd-sway { 0%, 100% { transform:rotate(-3deg); } 50% { transform:rotate(3deg); } }
  @media (prefers-reduced-motion: reduce) { .hd-pulse, .hd-blink, .hd-glow, .hd-float, .hd-sway { animation:none; } }
`;
