// ── What each tab shows, from the states (pure functions, tested in test/model.test.mjs) ──
import { fpAddDays, fpDate, fpDayKey, fpDurationMin, fpItem, fpKeyOf, fpList, fpNum, fpState, fpStored, fpT, fpTime, fpValid } from "./core.js";

const count = (s) => (fpValid(s) ? fpNum(s.state) : null);
const sortByDay = (a, b) => a.day.localeCompare(b.day) || a.subject.localeCompare(b.subject);

const fpJoin = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x).join(", ") : "");
/**
 * A lesson of the timetable sensors: canceled, changed (Pronote's status), a test, an outing, a detention. Pronote's
 * `start_at` / `classroom` / `teacher_name`, Skolengo's `start` (an instant in UTC) / `location` / `teachers`,
 * EcoleDirecte's `start_at` (« 2026-12-19 08:00 », local) / `salle` / `prof` / `is_modifie` (it leaves canceled
 * lessons out of its sensors).
 */
// « 2026-12-19 08:00 » as « 2026-12-19T08:00 »: Safari reads no date with a space before its time
const fpIso = (v) => String(v || "").replace(/^(\d{4}-\d{2}-\d{2}) (\d)/, "$1T$2");
export const fpLesson = (l) => ({
  start: fpIso(l.start_at || l.start),
  end: fpIso(l.end_at || l.end),
  subject: l.lesson || l.subject || "",
  room: l.classroom || fpJoin(l.classrooms) || l.location || l.salle || "",
  teacher: l.teacher_name || fpJoin(l.teacher_names) || fpJoin(l.teachers) || l.prof || "",
  canceled: l.canceled === true || l.is_annule === true,
  status: l.status || (l.is_modifie === true ? fpT("lesson_changed") : ""),
  color: l.background_color || l.subject_color || "",
  test: l.test === true,
  outing: l.outing === true || l.is_outing === true,
  detention: l.detention === true || l.is_detention === true,
});
const fpLessons = (s) => [...fpList(s, "lessons"), ...fpList(s, "Emploi du temps")].map(fpLesson).sort((a, b) => a.start.localeCompare(b.start));

/**
 * A grade on its own scale, with the class average, min and max: Pronote's `grade` / `out_of`, Skolengo's evaluations
 * (`mark` / `scale`, their title as the comment), EcoleDirecte's `note` / `sur` / `moyenne_classe` (« 12,5 »).
 */
export const fpGrade = (g) => ({
  subject: g.subject || g.matiere || "",
  comment: g.comment || g.title || g.commentaire || "",
  day: fpKeyOf(g.date),
  value: fpNum(g.grade ?? g.mark ?? g.note),
  raw: String(g.grade ?? g.mark ?? g.note ?? ""),
  // A scale of 0 (a missing value read as 0) would divide by zero: out of 20 then
  outOf: fpNum(g.out_of ?? g.scale ?? g.sur) || 20,
  classAvg: fpNum(g.class_average ?? g.moyenne_classe),
  min: fpNum(g.min),
  max: fpNum(g.max),
  // EcoleDirecte's non-significant grade counts for nothing: coefficient 0
  coef: g.non_significatif === true ? 0 : fpNum(g.coefficient),
});
/**
 * An average per subject, with the class's (Pronote's `class`, Skolengo's `class_average`, EcoleDirecte's disciplines:
 * `nom` in lower case, `moyenne`, `moyenneClasse`, `moyenneMin`, `moyenneMax`).
 */
const fpCap = (s) => String(s || "").replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase());
export const fpAverage = (a) => ({
  subject: a.subject || fpCap(a.nom),
  value: fpNum(a.average ?? a.moyenne),
  outOf: fpNum(a.out_of) || 20,
  classAvg: fpNum(a.class ?? a.class_average ?? a.moyenneClasse),
  min: fpNum(a.min ?? a.moyenneMin),
  max: fpNum(a.max ?? a.moyenneMax),
});
// A grade worth a line: a mark, or a text Pronote gives instead ("Abs"); Skolengo's skill-only evaluations have none
const fpMarked = (g) => g.value !== null || g.raw !== "";
const fpGrades = (items) =>
  items
    .map(fpGrade)
    .filter(fpMarked)
    .sort((a, b) => b.day.localeCompare(a.day));
const fpAverages = (items) => items.map(fpAverage).filter((a) => a.value !== null);
const fpObj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
const fpArr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);

/**
 * Skolengo's terms (the `periods` of its grades and average sensors) and the one shown by default: the current one,
 * else the last one started, else the first.
 */
const fpTerms = (grades, average, now = Date.now()) => {
  const list = [...fpList(average, "periods"), ...fpList(grades, "periods")].filter((p, i, all) => p.id && all.findIndex((x) => x.id === p.id) === i);
  const today = fpDayKey(now);
  const started = list.filter((p) => !p.start_date || String(p.start_date) <= today);
  const current = list.find((p) => p.current === true) || started.at(-1) || list[0];
  return { list: list.map((p) => ({ id: String(p.id), label: String(p.label || p.id) })), current: current ? String(current.id) : "" };
};
/**
 * The grades, overall average and averages per subject of a Skolengo term, from the `evaluations_by_period` and
 * `average_by_period` breakdowns; a term they leave out has no grades yet. Null without a breakdown.
 */
export const fpTermData = (grades, average, id) => {
  const evals = fpValid(grades) ? fpObj(grades.attributes?.evaluations_by_period) : null;
  const avgs = fpValid(average) ? fpObj(average.attributes?.average_by_period) : null;
  if (!id || (!evals && !avgs)) return null;
  const e = evals ? fpObj(evals[id]) || {} : null;
  const a = avgs ? fpObj(avgs[id]) || {} : null;
  return {
    average: fpNum(a?.average ?? e?.average),
    grades: fpGrades(e ? fpArr(e.evaluations) : fpList(grades, "evaluations")),
    averages: fpAverages(a ? fpArr(a.by_subject) : fpList(average, "by_subject")),
  };
};

// The text of a homework's HTML (Skolengo's), without its tags; the panel escapes it when it writes it
const FP_ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", rsquo: "’", laquo: "«", raquo: "»", hellip: "…", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç" };
export const fpHtmlText = (html) =>
  String(html ?? "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c) => {
      if (c[0] !== "#") return FP_ENTITIES[c] ?? m;
      const n = c[1] === "x" || c[1] === "X" ? Number.parseInt(c.slice(2), 16) : Number.parseInt(c.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    })
    .replace(/\s+/g, " ")
    .trim();
/** Is an absence or a late arrival justified: Pronote and EcoleDirecte say so, Skolengo gives its reason once justified. */
const fpJustified = (a) => (a.justified !== undefined ? a.justified === true : a.justifie !== undefined ? a.justifie === true : !!(a.reason || a.reason_code));
const fpReasons = (a) => (Array.isArray(a.reasons) ? a.reasons.join(", ") : a.reasons || a.reason || a.motif || "");
/** The canteen's next lunch (Pronote's menus): its courses, the foods of each. */
export const fpMenu = (s, now = Date.now()) => {
  const today = fpDayKey(now);
  const menus = fpList(s, "menus")
    .filter((m) => fpKeyOf(m.date) >= today)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const m = menus.find((x) => x.is_lunch !== false) || menus[0];
  if (!m) return null;
  const foods = ["first_meal", "main_meal", "side_meal", "cheese", "dessert", "other_meal"].flatMap((k) => (Array.isArray(m[k]) ? m[k] : []).map((f) => (typeof f === "string" ? f : f?.name)).filter(Boolean));
  return foods.length ? { day: fpKeyOf(m.date), foods } : null;
};

/** Everything the panel shows of a child: school values and Family Link. */
export const fpChild = (hass, child, now = Date.now()) => {
  const e = child.school?.entities || {};
  const s = (role) => fpState(hass, e[role]);
  const today = fpDayKey(now);
  const books = child.school?.books || {};
  // Every homework still due (done ones kept, ticked), with the to-do list that marks it done (ENT ONE's notebooks)
  // Skolengo's homework: to do in `assignments`, done in `done_assignments`, its text in HTML
  // EcoleDirecte's: all in `Devoirs`, done when `effectue`, its text in HTML too
  const ed = child.school?.source === "ecole_directe";
  // Too many for its sensor (kept out of the state): today's, tomorrow's and the next school day's sensors instead
  const edDays = ed && fpStored(s("homework"), "Devoirs") ? ["homework_today", "homework_tomorrow", "homework_next_day"].flatMap((r) => fpList(s(r), "Devoirs")) : [];
  const edMore = edDays.filter((x, i) => x.devoir_id == null || edDays.findIndex((y) => y.devoir_id === x.devoir_id) === i);
  const allHomework = [...fpList(s("homework"), "homework"), ...fpList(s("homework"), "assignments"), ...fpList(s("homework"), "done_assignments"), ...fpList(s("homework"), "Devoirs"), ...edMore, ...fpList(s("homework_list"), "items")]
    .map((x) => {
      const item = fpItem(x);
      return {
        ...item,
        ...(ed ? { text: fpHtmlText(item.text), done: item.done || x.effectue === true } : {}),
        detail: [fpHtmlText(x.html), x.teacher || "", ed && x.interrogation === true ? fpT("test") : ""].filter(Boolean).join(" · "),
        id: String(x.id ?? x.uid ?? x.devoir_id ?? ""),
        todo: books[x.book_id] || "",
      };
    })
    .filter((h) => !h.day || h.day >= today)
    .sort(sortByDay);
  const homework = allHomework.filter((h) => !h.done);
  const info = fpList(s("information"), "information_and_surveys");
  const unreadInfo = info.filter((i) => i.read === false).length;
  const tomorrow = fpDayKey(fpAddDays(now, 1));
  // Tomorrow's lessons: Pronote's sensor for tomorrow, else the next school day's when it is tomorrow (Skolengo)
  const lessons = e.lessons_tomorrow ? fpLessons(s("lessons_tomorrow")) : fpLessons(s("lessons_next_day")).filter((l) => fpKeyOf(l.start) === tomorrow);
  const lessonsToday = fpLessons(s("lessons_today"));
  // The next school day's timetable: tomorrow's, else the next day's (after a weekend)
  const nextDay = lessons.length ? lessons : fpLessons(s("lessons_next_day"));
  // Infer a long gap from the timetable, not a regional holiday calendar. Keep ordinary weekends.
  const schoolBreak = fpValid(s("lessons_today")) && !lessonsToday.length && nextDay.some((l) => !l.canceled) && fpKeyOf(nextDay[0].start) > fpDayKey(fpAddDays(now, 3));
  const childId = child.school?.child_id ? String(child.school.child_id) : "";
  const rawWords = fpList(s("to_sign"), "words");
  const pendingWords = (childId ? rawWords.filter((w) => String(w.child_id ?? "") === childId) : rawWords).filter((w) => !w.signed);
  const wordsCount = childId && Array.isArray(s("to_sign")?.attributes?.words) ? pendingWords.length : count(s("to_sign")) ?? 0;
  const toSign = wordsCount + (count(s("documents_to_sign")) ?? 0);
  const absences = [...fpList(s("absences"), "absences"), ...fpList(s("absences"), "Absences")];
  const delays = [...fpList(s("delays"), "delays"), ...fpList(s("delays"), "Retards")];
  const status = f0(child, hass, "status");
  const sa = status?.attributes || {};
  const fl = child.family_link?.entities || {};
  const f = (role) => fpState(hass, fl[role]);
  const used = fpDurationMin(f("screen_time"));
  // Skolengo's terms: the current one's grades and averages, the others picked with the term chips
  const terms = fpTerms(s("grades"), s("average"), now);
  const term = fpTermData(s("grades"), s("average"), terms.current);
  // A time span of Skolengo's records (instants): "08:00 – 12:00", or up to another day
  const span = (from, to) => {
    if (!/T\d/.test(String(from)) || !Date.parse(from)) return "";
    if (!Date.parse(to)) return fpTime(hass, from);
    return fpKeyOf(to) === fpKeyOf(from) ? `${fpTime(hass, from)} – ${fpTime(hass, to)}` : `→ ${fpDate(hass, to, { day: "numeric", month: "short" })}`;
  };
  const limit = fpDurationMin(f("daily_limit"));
  return {
    id: child.id,
    name: child.name,
    source: child.school?.source || "",
    // EcoleDirecte counts every homework, done ones too: its `A faire` says how many are left
    homeworkCount: fpNum(s("homework")?.attributes?.["A faire"]) ?? count(s("homework")) ?? homework.length,
    homework,
    toSign: e.to_sign || e.documents_to_sign ? toSign : null,
    // Skolengo's school news has no read state: no unread count
    messages: e.messages ? (count(s("messages")) ?? 0) : e.information && !("news" in (s("information")?.attributes || {})) ? unreadInfo : null,
    average: term ? term.average : count(s("average")),
    lessons,
    lessonsToday,
    schoolBreak,
    nextDay,
    allHomework,
    entities: e,
    periods: child.school?.periods || {},
    averages: term ? term.averages : fpAverages([...fpList(s("averages"), "averages"), ...fpList(s("average"), "by_subject"), ...fpList(s("average"), "Disciplines")]),
    grades: term ? term.grades : fpGrades([...fpList(s("grades"), "grades"), ...fpList(s("grades"), "evaluations"), ...fpList(s("grades"), "notes")]),
    // The term chips, when there are several terms to pick from
    terms: terms.list.length > 1 ? terms.list : [],
    term: terms.current,
    // ENT ONE's words still to sign (the liaison book), Pronote's school information and ENT ONE's messages
    words: pendingWords.map((w) => ({ id: String(w.id ?? ""), child: String(w.child_id ?? ""), title: w.title || "", author: w.author || "", day: fpKeyOf(w.date) })),
    infos: [
      ...info.map((i) => ({ body: fpHtmlText(i.content || i.body || i.text || i.description), title: i.title || "", author: i.author || "", day: fpKeyOf(i.creation_date || i.start_date), unread: i.read === false, entity: e.information })),
      ...fpList(s("messages"), "messages").map((m) => ({ body: fpHtmlText(m.content || m.body || m.text || m.description), title: m.subject || "", author: m.sender || "", day: fpKeyOf(m.date), unread: m.unread === true, entity: e.messages })),
      ...fpList(s("information"), "news").map((n) => ({ body: fpHtmlText(n.content || n.body || n.text || n.description), title: n.title || "", author: n.author || "", day: fpKeyOf(n.date), unread: false, entity: e.information })),
    ].sort((a, b) => Number(b.unread) - Number(a.unread) || b.day.localeCompare(a.day)),
    absenceList: absences.map((a) => ({
      from: a.from || a.start || a.date || "",
      to: a.to || a.end || "",
      justified: fpJustified(a),
      hours: a.hours || span(a.start, a.end),
      reason: [fpReasons(a), a.comment || ""].filter(Boolean).join(" · "),
    })),
    delayList: delays.map((d) => ({
      day: fpKeyOf(d.date || d.start),
      // Skolengo gives the arrival as the end of the late arrival
      minutes: fpNum(d.minutes) ?? (Date.parse(d.end) && Date.parse(d.start) ? Math.round((Date.parse(d.end) - Date.parse(d.start)) / 60000) : null),
      justified: fpJustified(d),
      reason: d.justification || fpReasons(d),
    })),
    punishments: [...fpList(s("punishments"), "punishments"), ...fpList(s("punishments"), "Sanctions")].map((p) => ({ day: fpKeyOf(p.date || p.due), nature: p.nature || p.category || p.libelle || "", reason: [fpReasons(p), p.issuer || "", p.assigned_work || ""].filter(Boolean).join(" · ") })),
    // Skolengo's exemptions (sport…) and observations (positive or negative)
    exemptions: fpList(s("exemptions"), "exemptions").map((x) => ({ from: x.start || "", to: x.end || "", reason: [x.reason || "", x.comment || ""].filter(Boolean).join(" · ") })),
    observations: fpList(s("observations"), "observations")
      .map((o) => ({ day: fpKeyOf(o.date), reason: o.reason || "", detail: [o.issuer || "", o.comment || ""].filter(Boolean).join(" · "), tone: o.tone === "POSITIVE" ? "good" : o.tone === "NEGATIVE" ? "bad" : "" }))
      .sort((a, b) => b.day.localeCompare(a.day)),
    menu: fpMenu(s("menus"), now),
    points: child.points || "",
    absences: e.absences ? (absences.length || count(s("absences")) || 0) : null,
    delays: e.delays ? (delays.length || count(s("delays")) || 0) : null,
    screen: child.family_link
      ? {
          used,
          limit,
          remaining: fpDurationMin(f("remaining_time")) ?? (used !== null && limit ? Math.max(0, limit - used) : null),
          reached: f("limit_reached")?.state === "on" || (used !== null && !!limit && used >= limit),
          locked: f("lock")?.state === "on",
          bedtime: fpValid(f("bedtime_start")) ? String(f("bedtime_start").state).slice(0, 5) : "",
          blocked: count(f("blocked_apps")),
          lockId: fl.lock || "",
          bonusId: fl.add_bonus || "",
          ringId: fl.ring || "",
          // The Family Link card's own data, on the child's status sensor
          name: sa.child_name || child.name,
          status: fpValid(status) ? status.state : "",
          week: Array.isArray(sa.week) ? sa.week : [],
          apps: Array.isArray(sa.top_apps) ? sa.top_apps : [],
          devices: Array.isArray(sa.devices) ? sa.devices : [],
          location: sa.location && typeof sa.location === "object" ? sa.location : null,
          schoolMode: sa.school_mode && typeof sa.school_mode === "object" ? sa.school_mode : null,
          bonus: (Array.isArray(sa.devices) ? sa.devices : []).reduce((n, d) => n + (fpNum(d?.bonus_remaining) ?? 0), 0),
          next: fpValid(f("next_restriction")) ? { at: f("next_restriction").state, kind: f("next_restriction").attributes?.kind || "" } : null,
        }
      : null,
  };
};

const f0 = (child, hass, role) => fpState(hass, child.family_link?.entities?.[role]);

/**
 * Is there school tomorrow? From the children's timetables first (a lesson not canceled), else from a Workday sensor
 * for tomorrow; null when nothing says.
 */
export const fpSchoolTomorrow = (hass, children, workday) => {
  const known = children.filter((c) => c.lessons.length);
  if (known.length) return { school: known.some((c) => c.lessons.some((l) => !l.canceled)), first: known.flatMap((c) => c.lessons).filter((l) => !l.canceled).map((l) => l.start).sort()[0] || "" };
  const w = fpState(hass, workday);
  if (fpValid(w) && /tomorrow|demain|morgen|mañana|domani/i.test(w.entity_id)) return { school: w.state === "on", first: "" };
  return null;
};

/** The next waste collection of each sensor (Waste Collection Schedule: `daysTo`, else a number of days or a date). */
export const fpWaste = (hass, ids, now = Date.now()) =>
  ids
    .map((id) => {
      const s = fpState(hass, id);
      if (!fpValid(s) || id.startsWith("calendar.")) return null;
      let days = fpNum(s.attributes?.daysTo);
      if (days === null && /^\d{4}-\d{2}-\d{2}/.test(s.state)) days = Math.round((Date.parse(fpKeyOf(s.state)) - Date.parse(fpDayKey(now))) / 864e5);
      if (days === null) days = fpNum(s.state);
      if (days === null || days < 0) return null;
      const types = Array.isArray(s.attributes?.types) ? s.attributes.types.join(", ") : "";
      return { id, type: types || s.attributes?.friendly_name || id, days };
    })
    .filter(Boolean)
    .sort((a, b) => a.days - b.days);

/** Days left before each countdown (a date or timestamp sensor, an input_datetime). */
export const fpCountdowns = (hass, ids, now = Date.now()) =>
  ids
    .map((id) => {
      const s = fpState(hass, id);
      if (!fpValid(s)) return null;
      const a = s.attributes || {};
      const iso = a.has_date && a.year ? `${a.year}-${String(a.month).padStart(2, "0")}-${String(a.day).padStart(2, "0")}` : s.state;
      const day = fpKeyOf(iso);
      if (!day) return null;
      const days = Math.round((Date.parse(day) - Date.parse(fpDayKey(now))) / 864e5);
      return days < 0 ? null : { id, name: a.friendly_name || id, day, days };
    })
    .filter(Boolean)
    .sort((a, b) => a.days - b.days);

/** Lunch or dinner of a meal-plan event: from its calendar (Mealie has one per meal type), else from its time. */
export const fpMealKind = (calendarId, ev) => {
  if (/lunch|dejeuner|déjeuner|mittag|almuerzo|pranzo/i.test(calendarId)) return "lunch";
  if (/breakfast|petit|fruhstuck|frühstück|desayuno|colazione/i.test(calendarId)) return "breakfast";
  if (/dinner|diner|dîner|abend|cena/i.test(calendarId)) return "dinner";
  const start = ev.start?.dateTime || ev.start;
  if (typeof start === "string" && start.includes("T")) return new Date(start).getHours() < 15 ? "lunch" : "dinner";
  return "dinner";
};

/** The week's meals by day: { "2026-11-27": { lunch, dinner } }. `events` is [calendarId, event][]. */
export const fpMealWeek = (events) => {
  const week = {};
  for (const [cal, ev] of events) {
    const kind = fpMealKind(cal, ev);
    if (kind === "breakfast") continue;
    const day = fpKeyOf(ev.start?.date || ev.start?.dateTime || ev.start);
    if (!day) continue;
    week[day] ??= {};
    week[day][kind] ??= ev.summary || "";
  }
  return week;
};

/** A calendar event as the timeline and the agenda show it. */
export const fpEvent = (cal, ev, index) => {
  const start = ev.start?.dateTime || ev.start?.date || ev.start || "";
  const allDay = !!(ev.start?.date || (typeof start === "string" && !start.includes("T")));
  return { cal, index, start, day: fpKeyOf(start), allDay, summary: ev.summary || "", where: ev.location || "" };
};

/** Done / total of to-do items (chores). */
export const fpProgress = (items) => {
  const total = items.length;
  const done = items.filter((i) => i.status === "completed").length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
};

/** Each person: where they are, since when, how far and which way (Proximity), the battery of their phone. */
export const fpPresence = (hass, ids, now = Date.now()) =>
  ids
    .map((id) => {
      const s = fpState(hass, id);
      if (!s) return null;
      const a = s.attributes || {};
      const slug = id.slice(7);
      const prox = (end) => Object.values(hass.states || {}).find((x) => x.entity_id.startsWith("sensor.") && x.entity_id.endsWith(`_${slug}_${end}`));
      const dist = prox("distance");
      const dir = prox("direction_of_travel");
      // The battery of the person's tracker: its attribute, else a battery sensor of the tracker's device
      const tracker = a.source;
      const dev = hass.entities?.[tracker]?.device_id;
      const batteryId = dev ? Object.keys(hass.entities || {}).find((x) => x.startsWith("sensor.") && hass.entities[x].device_id === dev && hass.states?.[x]?.attributes?.device_class === "battery") : null;
      const battery = fpNum(hass.states?.[tracker]?.attributes?.battery_level) ?? (batteryId ? fpNum(hass.states[batteryId].state) : null);
      const home = s.state === "home";
      const zone = home || s.state === "not_home" || !fpValid(s) ? "" : hass.states?.[`zone.${s.state}`]?.attributes?.friendly_name || s.state;
      return {
        id,
        name: a.friendly_name || slug,
        picture: a.entity_picture || "",
        state: home ? "home" : zone ? "zone" : fpValid(s) ? "away" : "unknown",
        zone,
        since: Date.parse(s.last_changed) || null,
        minutes: Date.parse(s.last_changed) ? Math.max(0, Math.round((now - Date.parse(s.last_changed)) / 60000)) : null,
        distance: !home && fpValid(dist) ? { value: fpNum(dist.state), unit: dist.attributes?.unit_of_measurement || "km" } : null,
        direction: !home && fpValid(dir) ? dir.state : "",
        battery,
      };
    })
    .filter(Boolean);

/** "Make bed +5": a chore's name and its points. */
export const fpPoints = (text) => {
  const m = /(?:^|\s)\+(\d{1,4})(?:\s*(?:pts?|points?))?\s*$/i.exec(String(text ?? ""));
  return m ? { name: String(text).slice(0, m.index).trim(), points: Number(m[1]) } : { name: String(text ?? "").trim(), points: null };
};

/**
 * The chores of the lists, each with its person (the list's name: a child's or anyone's), its points (`+N`), overdue
 * or not. `lists` is [entity, name][]; `items` the to-do items per list.
 */
export const fpChores = (lists, items, now = Date.now()) => {
  const today = fpDayKey(now);
  return lists.flatMap(([id, owner]) =>
    (items[id] || []).map((x) => {
      const p = fpPoints(x.summary);
      const due = fpKeyOf(x.due);
      const done = x.status === "completed";
      return { list: id, uid: x.uid, owner, name: p.name, points: p.points, due, done, overdue: !done && !!due && due < today };
    }),
  );
};

/** The days since a chore was due, as "since yesterday" / "since Monday" text keys. */
export const fpLate = (due, now = Date.now()) => Math.max(1, Math.round((Date.parse(fpDayKey(now)) - Date.parse(due)) / 864e5));
