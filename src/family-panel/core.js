/*
 * Family panel for Home Assistant
 * https://github.com/juju35/ha-family-panel
 *
 * A sidebar panel for the family, over the integrations it already has: school (Pronote, ENT ONE, Educartable,
 * Skolengo), calendars, meal plans (Mealie…), shopping lists and chores (to-do lists), screen time (Family Link),
 * waste collections and the saint of the day. It reads their states in the browser and acts through their services;
 * the integration's own command (family_panel/inventory) only says which entity is which.
 * An illustrated header as its top bar, one picture per tab (header.js), pill tabs under it:
 * Today, School, Agenda, Meals, Chores, Screens, Settings.
 * English is built in; the other languages are loaded on demand from /family_panel/i18n/<lang>.json.
 */

export const FAMILY_PANEL_VERSION = "2.9.1";
// Every day first, then the weekend, then what is looked at now and then
export const FP_TABS = ["today", "agenda", "school", "meals", "chores", "outings", "library", "screens", "settings"];
export const FP_ACCENT = "#7c4ddb";
// One colour per calendar, in order, for the agenda and the timeline
export const FP_PALETTE = ["#7c4ddb", "#0e9aa7", "#1e8e5a", "#c77700", "#2f6fde", "#d93838"];

export const FP_EN = {
  title: "Family",
  overview: "Overview",
  canteen: "Canteen",
  dates_collections: "Dates & collections",
  school_news: "School news",
  detailed_list: "Detailed list",
  lunch_dinner: "Lunch & dinner",
  by_list: "By list",
  rules_for: "Rules for {name}",
  apply_rules: "Apply",
  rule_app: "App",
  rule_minutes: "Minutes",
  rule_mode: "Rule",
  rule_start: "Start",
  rule_end: "End",
  rule_kind: "Kind",
  rule_days: "Days",
  mode_limit: "Daily limit",
  mode_block: "Block",
  mode_always_allow: "Always allow",
  mode_default: "Default (no app rule)",
  tab_today: "Today",
  tab_school: "School",
  tab_library: "Library",
  tab_agenda: "Agenda",
  tab_meals: "Meals",
  tab_chores: "Chores",
  tab_outings: "Outings",
  tab_screens: "Screens",
  tab_settings: "Settings",
  refresh: "Refresh",
  to_handle: "{n} to handle",
  all_good: "All good",
  tomorrow_school: "School tomorrow",
  tomorrow_no_school: "No school tomorrow",
  tomorrow_unknown: "Tomorrow",
  waste_tonight: "{type} out tonight",
  saint: "Saint {name}",
  average: "Average",
  no_lessons: "No lessons",
  school_break: "School break",
  canceled: "Canceled",
  lesson_now: "Now",
  homework_list: "Homework",
  no_homework: "No homework due",
  grades: "Averages",
  no_grades: "No grades yet",
  school_life: "School life",
  absences: "Absences",
  delays: "Late arrivals",
  unread: "Unread messages",
  tonight_tomorrow: "Tonight and tomorrow",
  calendars_n: "{n} calendars",
  no_events: "Nothing planned",
  week_of: "Week of {date}",
  today: "Today",
  previous: "Previous week",
  next: "Next week",
  tonight: "Tonight",
  tomorrow: "Tomorrow",
  lunch: "Lunch",
  dinner: "Dinner",
  to_plan: "To plan",
  shopping: "Shopping list",
  add_item: "Add an item",
  no_meals: "No meal plan found",
  chores: "Chores of the week",
  done: "Done",
  due: "due {day}",
  no_chores: "No chores list found",
  remaining: "{time} left",
  limit_reached: "Limit reached",
  bedtime: "Bedtime",
  lock: "Lock",
  unlock: "Unlock",
  locked: "Locked",
  ring: "Ring",
  no_family_link: "Family Link is not set up",
  countdown: "{n} days",
  countdown_today: "Today",
  members: "Members",
  child: "child",
  adult: "adult",
  sources: "Sources",
  connected: "connected",
  not_found: "not found",
  found_n: "{n} found",
  appearance: "Appearance",
  illustration_theme: "Header picture",
  theme_auto: "Follows the theme",
  theme_day: "Always day",
  theme_night: "Always night",
  phone_header: "Header on phones",
  phone_normal: "Normal",
  phone_tall: "Tall",
  admin_only: "Administrators only",
  admin_only_hint: "Hide the panel from the other users",
  options_hint: "Calendars, meal plans, lists and countdowns are found by integration; pick them yourself in Settings → Devices & services → Family Panel → Configure.",
  school_source: "School",
  calendars: "Calendars",
  meal_plans: "Meal plans",
  shopping_lists: "Shopping lists",
  chore_lists: "Chores",
  waste: "Waste collections",
  countdowns: "Countdowns",
  family_link: "Family Link",
  saint_of_day: "Saint of the day",
  library_loans: "Library loans",
  the_shelf: "The shelf",
  shelf_legend: "red bookmark: overdue · yellow: due soon",
  books_n: "Books: {n}",
  return_soon: "To return soon",
  nothing_to_return: "Nothing to return in the next days.",
  later: "Later",
  no_due_date: "No date",
  no_books: "No other book on loan.",
  return_book: "Return “{title}”",
  renew: "Renew",
  returned: "Returned",
  add_book: "Add a book",
  book_title: "Title of the book",
  return_date: "Return date",
  reservations: "Reservations",
  ready: "Ready",
  ready_n: "ready: {n}",
  waiting: "Waiting",
  pick_up_by: "to pick up by {day}",
  queue_n: "place in the queue: {n}",
  per_child: "Per child",
  overdue_n: "overdue: {n}",
  soon_n: "due soon: {n}",
  empty_family: "No child found yet: set up Pronote, ENT ONE, Educartable, Skolengo, EcoleDirecte or Family Link.",
  failed: "Could not reach Home Assistant",
  school_at: "School tomorrow at {time}",
  in_days: "in {n} days",
  waste_today: "{type} collected today",
  lesson_canceled: "{subject} canceled",
  lesson_changed: "Changed",
  last_lesson: "until {time}",
  to_handle_title: "To handle",
  nothing_to_handle: "Nothing to handle, all is fine.",
  word_to_sign: "to sign: {title}",
  to_sign_n: "{n} to sign",
  due_tomorrow: "due tomorrow",
  unread_n: "{n} unread from the school",
  since_yesterday: "since yesterday",
  since_days: "for {n} days",
  sign: "Sign",
  open: "Open",
  read: "Read",
  to_do: "To do",
  whos_home: "Who's home",
  home: "Home",
  at_home: "home",
  away: "away",
  unknown: "unknown",
  for_time: "for {time}",
  arriving: "arriving",
  leaving: "leaving",
  phone_battery: "phone {n} %",
  coming_up: "Coming up",
  servings: "{n} servings",
  nothing_tonight: "Nothing planned tonight",
  to_buy_n: "{n} to buy",
  timetable: "Timetable",
  test: "test",
  outing: "outing",
  detention: "detention",
  until: "until {time}",
  undated: "No date",
  liaison_book: "Liaison book",
  to_do_n: "{n} to do",
  grades_title: "Grades",
  current_period: "Current",
  class_avg: "class {v}",
  coef: "coef. {v}",
  new_grades: "New grades",
  this_week: "This week",
  due_tomorrow_n: "{n} due tomorrow",
  to_sign_title: "To sign",
  not_justified_n: "{n} not justified",
  absence: "Absence",
  late: "Late",
  punishment: "Punishment",
  exemption: "Exemption",
  observation: "Observation",
  positive: "positive",
  negative: "negative",
  justified: "justified",
  not_justified: "not justified",
  nothing_to_report: "Nothing to report",
  canteen_lunch: "Lunch {day}",
  canteen_news: "Canteen and news",
  unread_one: "unread",
  change: "Change",
  plan: "Plan",
  tap_to_plan: "tap a day to plan it",
  plan_day: "Plan {day} · {meal}",
  planned: "Now: {name}",
  search_recipe: "Search a recipe or type a note",
  search: "Search",
  save_note: "Save as a note",
  random: "Random recipe",
  clear: "Clear",
  cancel: "Cancel",
  other: "Other",
  bought: "Bought",
  nothing_to_buy: "Nothing to buy",
  all: "All",
  overdue_title: "Overdue",
  left_n: "{n} left",
  pts: "{n} pts",
  points: "Points",
  all_points: "Every chore done!",
  points_left: "{n} points left to earn",
  tracked: "Tracked",
  attention: "Attention",
  not_tracked: "Not tracked",
  top_apps: "Top apps today",
  blocked: "blocked",
  always_allowed: "always allowed",
  app_limit: "limit {time}",
  seen_ago: "seen {time} ago",
  locate: "Locate",
  next_restriction: "next restriction in {time}",
  active: "now",
  school_time: "School time",
  school_mode: "School mode",
  school_mode_pronote: "follows the Pronote timetable",
  school_mode_hint: "only the essential apps",
  revoke: "Revoke bonus",
  of_limit: "of {limit}",
  bonus_running: "bonus {time} running",
  devices_rules: "Devices and rules",
  confirm_sign: "Sign “{title}” in the liaison book?",
  confirm_lock: "Lock {name}'s devices?",
  vote_running: "1 vote in progress",
  vote_count: "{n} of {total} voted",
  vote_asked_by: "Asked by {name}, until {time}",
  vote_until: "Until {time}",
  vote_who: "Who is voting?",
  vote_touch: "{name}, tap your choice",
  vote_touch_own: "Tap your choice",
  vote_missing_one: "{name} hasn't voted yet",
  vote_missing: "Still to vote: {names}",
  vote_end: "End the vote",
  vote_confirm_end: "End the vote now?",
  vote_tie: "It's a tie",
  vote_none: "Nobody voted",
  vote_invite: "A question for the family?",
  vote_invite_hint: "A film, an outing, a meal: everyone has a say",
  vote_ask: "Ask",
  vote_new: "New question",
  vote_question: "Question",
  vote_choice: "Choice {n}",
  vote_ends: "Ends",
  vote_send: "Ask the question",
  vote_refused: "The question could not be asked: check its end, or whether another one is running.",
  outings_title: "This weekend's outings",
  outings_vote: "Put to a vote",
  outings_in_vote: "In the vote",
  outings_calendar: "Calendar",
  outings_question: "What shall we do this weekend?",
  outings_added: "In the calendar",
  outings_add: "Add to the calendar",
  outings_more: "{n} more",
  outings_everyone: "Everyone",
  outings_adults: "Adults",
  outings_from: "From {a} years",
  outings_ages: "{a} to {b} years",
  outings_failed: "Home Assistant refused: {msg}",
  outings_weekend: "This weekend",
  outings_children: "Children",
  outings_none_days: "Nothing in the coming days",
  outings_none_weekend: "Nothing this weekend with these filters",
  outings_kinds: "Types",
  outings_k_market: "Markets",
  outings_k_workshop: "Workshops",
  outings_k_reading: "Reading and tales",
  outings_k_music: "Music",
  outings_k_show: "Shows",
  outings_k_cinema: "Cinema",
  outings_k_exhibition: "Exhibitions",
  outings_k_sport: "Sport",
  outings_k_nature: "Nature and walks",
  outings_k_visit: "Visits",
  outings_k_talk: "Talks",
  outings_k_party: "Fairs and games",
  outings_k_other: "Other",
  outings_question_any: "What shall we do?",
  outings_loading: "Loading",
  outings_none: "Nothing to suggest for now",
  outings_home: "This weekend and at the cinema",
  outings_count: "Outings: {n}",
  cinema_count: "Films: {n}",
  cinema_title: "At the cinema",
  film_close: "Close",
  film_directed_by: "Directed by {name}",
  film_synopsis: "Synopsis",
  film_cast: "Cast",
  film_trailer: "Trailer",
  film_page: "Film page",
  film_showings: "Showings",
  film_prices: "Prices",
  film_like: "Add {name} to your favourites",
  film_unlike: "Remove {name} from your favourites",
  film_not_that_day: "No showing that day",
  cinema_question: "Which film shall we see?",
  event_calendar: "Calendar for outings and films",
  event_calendar_none: "Not chosen",
  event_calendar_hint: "Where the Calendar button of Today adds them.",
};

/** HTML-escaped text, for every value written into the panel. */
export const fpEsc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// The language strings, English until the user's language is loaded
let FP_STRINGS = FP_EN;
const FP_LOADED = new Map();
export const fpLang = (hass) => String(hass?.locale?.language || hass?.language || "en");
/** Loads the strings of the user's language (once), falling back on English for missing keys. */
export const fpLoadStrings = async (hass) => {
  const lang = fpLang(hass);
  const base = lang === "sr-Latn" ? lang : lang.split("-")[0];
  if (base === "en") return (FP_STRINGS = FP_EN);
  if (!FP_LOADED.has(base)) {
    FP_LOADED.set(
      base,
      fetch(`/family_panel/i18n/${base}.json?v=${FAMILY_PANEL_VERSION}`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    );
  }
  FP_STRINGS = { ...FP_EN, ...(await FP_LOADED.get(base)) };
  return FP_STRINGS;
};
/** A string of the current language, its {placeholders} filled. */
export const fpT = (key, vars = {}) =>
  String(FP_STRINGS[key] ?? FP_EN[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

// ── Dates ──
export const fpDayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const fpAddDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const fpStartOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
/** The day of a date-only string ("2026-11-28") or of a date-time, as a local day key. */
export const fpKeyOf = (v) => {
  if (!v) return "";
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const t = Date.parse(s);
  return Number.isNaN(t) ? "" : fpDayKey(t);
};
const fpHour12 = (hass) => {
  const f = hass?.locale?.time_format;
  if (f === "12") return true;
  if (f === "24") return false;
  return undefined;
};
// `zone`: in the time of that place, else the one of the browser
export const fpTime = (hass, v, zone) => {
  const t = typeof v === "number" ? v : Date.parse(v);
  if (Number.isNaN(t)) return "";
  const h12 = fpHour12(hass);
  return new Intl.DateTimeFormat(fpLang(hass), { hour: h12 ? "numeric" : "2-digit", minute: "2-digit", hour12: h12, timeZone: zone }).format(t);
};
export const fpWeekday = (hass, v, style = "long", zone = undefined) => new Intl.DateTimeFormat(fpLang(hass), { weekday: style, timeZone: zone }).format(new Date(v));
export const fpDate = (hass, v, opts = { day: "numeric", month: "long" }) => new Intl.DateTimeFormat(fpLang(hass), opts).format(new Date(v));
/** Minutes as "1 h 10" or "45 min". */
export const fpMinutes = (m) => {
  if (m === null || m === undefined || Number.isNaN(m)) return "—";
  const v = Math.max(0, Math.round(m));
  return v >= 60 ? `${Math.floor(v / 60)} h${v % 60 ? ` ${String(v % 60).padStart(2, "0")}` : ""}` : `${v} min`;
};

// ── States ──
export const FP_NO_VALUE = new Set(["unknown", "unavailable", "", undefined, null]);
export const fpState = (hass, id) => (id ? hass?.states?.[id] : undefined);
export const fpValid = (s) => !!s && !FP_NO_VALUE.has(s.state);
/** A number from a state ("15,2", "45 min", "1:10:00" as minutes), else null. */
export const fpNum = (v) => {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).trim();
  const hms = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (hms) return +hms[1] * 60 + +hms[2] + (hms[3] ? +hms[3] / 60 : 0);
  const n = Number.parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
/** Minutes of a duration state, read from its unit (h, min, s). */
export const fpDurationMin = (s) => {
  if (!fpValid(s)) return null;
  const n = fpNum(s.state);
  if (n === null) return null;
  const unit = String(s.attributes?.unit_of_measurement || "min").toLowerCase();
  if (unit.startsWith("h")) return n * 60;
  if (unit === "s") return n / 60;
  return n;
};
/** The list attribute of a state (Pronote's `homework`, `lessons`…), objects only. */
// An attribute too big for the state machine is replaced by a placeholder ({ stored_in_store: true }, EcoleDirecte):
// not an item, left out
export const fpList = (s, attr) => (fpValid(s) && Array.isArray(s.attributes?.[attr]) ? s.attributes[attr].filter((x) => x && typeof x === "object" && !x.stored_in_store) : []);
/** Was a list attribute too big and kept out of the state (EcoleDirecte's placeholder)? */
export const fpStored = (s, attr) => fpValid(s) && Array.isArray(s.attributes?.[attr]) && s.attributes[attr].some((x) => x?.stored_in_store === true);
/** A homework-like item read the same way whatever the integration (Pronote, ENT ONE, Educartable, to-do item). */
// A subject's colour (#16): the one Pronote or Skolengo gives (`background_color`, `subject_color`), else a colour of
// this palette picked from the subject's name, the same for the same subject everywhere (ENT ONE, Educartable…).
const FP_SUBJECT_COLORS = ["#5b8def", "#e0705f", "#e0a63b", "#46a874", "#a77bd8", "#d96aa7", "#3fa7b5", "#8a9a5b", "#c98a4b", "#7a86b8"];
const FP_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i;
export const fpSubjectColor = (subject, color) => {
  if (FP_COLOR_RE.test(String(color || "").trim())) return String(color).trim();
  const name = String(subject || "").trim().toLowerCase();
  if (!name) return "var(--fp-muted)";
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return FP_SUBJECT_COLORS[h % FP_SUBJECT_COLORS.length];
};
export const fpItem = (x) => ({
  subject: x.subject || x.book || x.lesson || x.matiere || "",
  text: x.short_description || x.description || x.title || x.summary || x.text || "",
  day: fpKeyOf(x.date || x.due || x.due_date || x.for_date || x.start_at),
  done: x.done === true || x.status === "completed",
  color: x.background_color || x.subject_color || "",
});
/** A number in the user's language (15.2 → "15,2" in French). */
export const fpFmtNum = (hass, v) => (v === null || v === undefined ? "—" : new Intl.NumberFormat(fpLang(hass), { maximumFractionDigits: 2 }).format(v));
export const fpInitial = (name) => (String(name || "?").trim()[0] || "?").toUpperCase();
