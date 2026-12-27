// Mock data for the tests and the README screenshots: a family of two children (Alex, Noé), neutral names only.
// NOW is a fixed Thursday evening, so every capture shows the same day.
export const NOW = Date.parse("2026-11-26T17:40:00");
// Subject colours as Pronote and Skolengo give them (#16).
const SUBJECT_COLORS = { Mathematics: "#4f8fd6", Maths: "#4f8fd6", French: "#d36b5e", English: "#8a7bd8", Science: "#46a874", History: "#e0a64a", "History-Geography": "#e0a64a", Sports: "#c77dd1", "Physical Education": "#c77dd1", Music: "#3fa7b5", "Physics-Chemistry": "#46a874", Technology: "#8a9a5b" };
const day = (n, time = "") => {
  const d = new Date(NOW);
  d.setDate(d.getDate() + n);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return time ? `${key}T${time}:00` : key;
};
const st = (entity_id, state, attributes = {}) => ({ entity_id, state: String(state), attributes, last_updated: "2026-11-26T16:00:00Z", last_changed: "2026-11-26T16:00:00Z" });

// Library books (made-up titles): the same ones read from an integration's sensors or from one to-do list per child
const BOOKS = [
  ["Atlas of the Oceans", "alex", 1, "M. Reed"],
  ["Lighthouse Wolves", "alex", 14, "S. Quinn"],
  ["Nino's Long Voyage", "alex", 14, "A. Costa"],
  ["Winter Tales", "alex", 21, "I. Berg"],
  ["The Squeezed Giraffe", "noe", -3, "T. Moss"],
  ["Good Night, Bear", "noe", 14, "E. Lind"],
  ["My Book of Woods", "noe", 21, "R. Vale"],
];
const loanOf = ([title, , n, author], i) => ({ title, author, due_date: day(n), is_renewable: n >= 0, loan_id: 1000 + i });

export const inventory = {
  outings: "calendar.sorties_outings",
  cinema: "sensor.lantern_movies",
  event_calendar: "calendar.family",
  children: [
    {
      id: "alex",
      name: "Alex",
      school: {
        source: "ent_one",
        entities: { homework: "sensor.ent_alex_homework", to_sign: "sensor.ent_alex_words_to_sign", messages: "sensor.ent_alex_unread_messages", calendar: "calendar.ent_alex_school" },
        books: { b_reading: "todo.ent_alex_reading", b_maths: "todo.ent_alex_maths" },
      },
      points: "sensor.alex_points",
      family_link: {
        source: "family_link",
        entities: {
          status: "sensor.alex_status",
          next_restriction: "sensor.alex_next_restriction",
          screen_time: "sensor.alex_screen_time",
          daily_limit: "sensor.alex_daily_limit",
          remaining_time: "sensor.alex_remaining_time",
          bedtime_start: "time.alex_bedtime_start",
          blocked_apps: "sensor.alex_blocked_apps",
          lock: "switch.alex_lock",
          add_bonus: "button.alex_add_bonus",
        },
      },
    },
    {
      id: "noe",
      name: "Noé",
      school: {
        source: "pronote",
        entities: {
          homework: "sensor.pronote_noe_homework",
          average: "sensor.pronote_noe_overall_average",
          averages: "sensor.pronote_noe_averages",
          lessons_tomorrow: "sensor.pronote_noe_lessons_tomorrow",
          lessons_today: "sensor.pronote_noe_lessons_today",
          grades: "sensor.pronote_noe_grades",
          punishments: "sensor.pronote_noe_punishments",
          menus: "sensor.pronote_noe_menus",
          current_period: "sensor.pronote_noe_current_period",
          absences: "sensor.pronote_noe_absences",
          delays: "sensor.pronote_noe_delays",
          information: "sensor.pronote_noe_information_and_surveys",
        },
        periods: { trimestre_1: { grades: "sensor.pronote_noe_grades_trimestre_1", averages: "sensor.pronote_noe_averages_trimestre_1", average: "sensor.pronote_noe_overall_average_trimestre_1" } },
      },
      points: null,
      family_link: {
        source: "family_link",
        entities: {
          status: "sensor.noe_status",
          next_restriction: "sensor.noe_next_restriction",
          screen_time: "sensor.noe_screen_time",
          daily_limit: "sensor.noe_daily_limit",
          remaining_time: "sensor.noe_remaining_time",
          bedtime_start: "time.noe_bedtime_start",
          blocked_apps: "sensor.noe_blocked_apps",
          lock: "switch.noe_lock",
          add_bonus: "button.noe_add_bonus",
        },
      },
    },
  ],
  calendars: ["calendar.activities", "calendar.family", "calendar.school_events"],
  shopping: ["todo.shopping_list"],
  chores: ["todo.chores_alex", "todo.chores_noe", "todo.chores_adults"],
  library: ["sensor.alex_library_loans", "sensor.alex_library_reservations", "sensor.noe_library_loans", "sensor.noe_library_reservations"],
  meals: ["calendar.mealie_lunch", "calendar.mealie_dinner"],
  waste: ["sensor.waste_recycling", "sensor.waste_general"],
  countdowns: ["sensor.christmas_holidays"],
  persons: ["person.alex", "person.noe", "person.parent_1", "person.parent_2"],
  saint: "sensor.saint_of_the_day",
  workday: "binary_sensor.workday_tomorrow",
  mealie: ["mealie_entry"],
  settings: { admin_only: false, illustration_theme: "auto", event_calendar: "calendar.family" },
};

export const states = Object.fromEntries(
  [
    st("sensor.ent_alex_homework", 2, {
      homework: [
        { id: "h1", book_id: "b_reading", book: "Reading", title: "Chapter 4", date: day(1), done: false },
        { id: "h2", book_id: "b_maths", book: "Maths", title: "Times table of 7", date: day(4), done: false },
        { id: "h3", book_id: "b_maths", book: "Maths", title: "Count to 100", date: day(1), done: true },
      ],
    }),
    st("sensor.ent_alex_words_to_sign", 1, {
      words: [
        { id: "w1", child_id: "c-alex", child: "Alex", title: "School trip on the 4th", author: "Mrs Martin", date: `${day(-2)}T09:00:00`, signed: false },
        { id: "w0", child_id: "c-alex", child: "Alex", title: "Photo day", author: "Mrs Martin", date: `${day(-9)}T09:00:00`, signed: true },
      ],
    }),
    st("sensor.ent_alex_unread_messages", 0, { messages: [{ id: "m1", subject: "Library books", sender: "Mr Petit", date: `${day(-1)}T16:00:00`, unread: false }] }),
    st("sensor.pronote_noe_homework", 3, {
      homework: [
        { subject: "English", background_color: SUBJECT_COLORS["English"], description: "Oral presentation", date: day(5), done: false },
        { subject: "Science", background_color: SUBJECT_COLORS["Science"], description: "Heart diagram", date: day(6), done: false },
        { subject: "Maths", background_color: SUBJECT_COLORS["Maths"], description: "Exercises 4 to 7", date: day(1), done: false },
        { subject: "French", background_color: SUBJECT_COLORS["French"], description: "Read chapter 3", date: day(1), done: true },
      ],
    }),
    st("sensor.pronote_noe_overall_average", "15.2"),
    st("sensor.pronote_noe_averages", 5, {
      averages: [
        { subject: "History", average: "17", class: "12,5", out_of: "20" },
        { subject: "Maths", average: "15,5", class: "12,8", out_of: "20" },
        { subject: "English", average: "14", class: "13,2", out_of: "20" },
        { subject: "French", average: "13", class: "12", out_of: "20" },
        { subject: "Science", average: "11,5", class: "13,4", out_of: "20" },
      ],
    }),
    st("sensor.pronote_noe_lessons_tomorrow", 6, {
      lessons: [
        { lesson: "Mathematics", background_color: SUBJECT_COLORS["Mathematics"], classroom: "Room 12", start_at: day(1, "08:30"), end_at: day(1, "09:25") },
        { lesson: "French", background_color: SUBJECT_COLORS["French"], classroom: "Room 4", start_at: day(1, "09:30"), end_at: day(1, "10:25") },
        { lesson: "English", background_color: SUBJECT_COLORS["English"], classroom: "Room 21", start_at: day(1, "10:45"), end_at: day(1, "11:40") },
        { lesson: "Science", background_color: SUBJECT_COLORS["Science"], classroom: "Lab", start_at: day(1, "11:45"), end_at: day(1, "12:40") },
        { lesson: "History", background_color: SUBJECT_COLORS["History"], classroom: "Room 8", start_at: day(1, "14:00"), end_at: day(1, "14:55"), canceled: true },
        { lesson: "Sports", background_color: SUBJECT_COLORS["Sports"], classroom: "Gym", start_at: day(1, "15:30"), end_at: day(1, "16:25") },
      ],
    }),
    st("sensor.pronote_noe_absences", 2, {
      absences: [
        { from: `${day(-3)}T08:00:00`, to: `${day(-3)}T12:00:00`, justified: false, hours: "4h00", reasons: [] },
        { from: `${day(-14)}T08:00:00`, to: `${day(-14)}T17:00:00`, justified: true, hours: "8h00", reasons: ["Illness"] },
      ],
    }),
    st("sensor.pronote_noe_delays", 1, { delays: [{ date: `${day(-8)}T08:40:00`, minutes: 10, justified: false }] }),
    st("sensor.pronote_noe_punishments", 1, { punishments: [{ date: day(-17), nature: "Extra work", reasons: ["Homework not done"] }] }),
    st("sensor.pronote_noe_information_and_surveys", 2, {
      information_and_surveys: [
        { title: "Christmas show", author: "Head teacher", creation_date: `${day(-1)}T10:00:00`, read: false },
        { title: "Parents' meeting", author: "Mrs Durand", creation_date: `${day(-6)}T10:00:00`, read: true },
      ],
    }),
    st("sensor.pronote_noe_lessons_today", 6, {
      lessons: [
        { lesson: "Mathematics", background_color: SUBJECT_COLORS["Mathematics"], classroom: "B12", start_at: day(0, "08:30"), end_at: day(0, "09:25") },
        { lesson: "English", background_color: SUBJECT_COLORS["English"], classroom: "B04", start_at: day(0, "09:30"), end_at: day(0, "10:25") },
        { lesson: "Science", background_color: SUBJECT_COLORS["Science"], classroom: "Lab", start_at: day(0, "10:45"), end_at: day(0, "11:40"), canceled: true, status: "Teacher absent" },
        { lesson: "History", background_color: SUBJECT_COLORS["History"], classroom: "C03", start_at: day(0, "11:45"), end_at: day(0, "12:40"), status: "Room changed" },
        { lesson: "Sports", background_color: SUBJECT_COLORS["Sports"], classroom: "Gym", start_at: day(0, "14:00"), end_at: day(0, "15:55"), test: true },
        { lesson: "Music", background_color: SUBJECT_COLORS["Music"], classroom: "A02", start_at: day(0, "16:30"), end_at: day(0, "18:25") },
      ],
    }),
    st("sensor.pronote_noe_grades", 4, {
      grades: [
        { subject: "Maths", comment: "Fractions", date: day(-2), grade: "17", out_of: "20", class_average: "12,4", min: "6", max: "19", coefficient: "1" },
        { subject: "English", comment: "Vocabulary", date: day(-4), grade: "14", out_of: "20", class_average: "13", min: "8", max: "18", coefficient: "1" },
        { subject: "History", comment: "Quiz", date: day(-9), grade: "5", out_of: "10", class_average: "6,1", min: "2", max: "10", coefficient: "0,5" },
      ],
    }),
    st("sensor.pronote_noe_menus", 2, {
      menus: [{ date: day(1), is_lunch: true, first_meal: [{ name: "Leek soup" }], main_meal: [{ name: "Fish and rice" }], dessert: [{ name: "Apple tart" }] }],
    }),
    st("sensor.pronote_noe_current_period", "Term 2"),
    st("sensor.pronote_noe_grades_trimestre_1", 2, { grades: [{ subject: "Maths", date: day(-60), grade: "13", out_of: "20", class_average: "11" }] }),
    st("sensor.pronote_noe_averages_trimestre_1", 2, { averages: [{ subject: "Maths", average: "13", class: "11", out_of: "20" }] }),
    st("sensor.pronote_noe_overall_average_trimestre_1", "13.4"),
    st("sensor.alex_status", "tracked", {
      child_name: "Alex",
      week: [50, 75, 60, 90, 70, 40, 45].map((m, i) => ({ date: day(i - 6), minutes: m })),
      top_apps: [
        { title: "YouTube Kids", minutes: 22, limit: 30 },
        { title: "Minecraft", minutes: 14 },
        { title: "Duolingo", minutes: 9, always_allowed: true },
      ],
      devices: [{ id: "d1", name: "Phone", model: "Pixel 7a", locked: false, bonus: 0, bedtime: { start: day(0, "19:30"), end: day(1, "07:00"), active: false }, last_activity: day(0, "17:38") }],
      location: { place: "Home", battery: 34, device: "Phone" },
      school_mode: { active: false, pronote: false },
    }),
    st("sensor.alex_next_restriction", day(0, "19:30"), { kind: "bedtime" }),
    st("sensor.noe_status", "tracked", {
      child_name: "Noé",
      week: [80, 95, 70, 130, 100, 60, 70].map((m, i) => ({ date: day(i - 6), minutes: m })),
      top_apps: [
        { title: "WhatsApp", minutes: 28 },
        { title: "Spotify", minutes: 22, always_allowed: true },
        { title: "TikTok", minutes: 0, blocked: true },
      ],
      devices: [{ id: "d2", name: "Phone", model: "Pixel 8", locked: false, bonus: 15, bonus_remaining: 15, bedtime: { start: day(0, "21:30"), end: day(1, "07:00"), active: false }, last_activity: day(0, "17:39") }],
      location: { place: "Gym", battery: 71, device: "Phone" },
      school_mode: { active: true, pronote: true },
    }),
    st("sensor.noe_next_restriction", day(0, "21:30"), { kind: "bedtime" }),
    st("sensor.alex_screen_time", 45, { unit_of_measurement: "min" }),
    st("sensor.alex_daily_limit", 60, { unit_of_measurement: "min" }),
    st("sensor.alex_remaining_time", 15, { unit_of_measurement: "min" }),
    st("time.alex_bedtime_start", "19:30:00"),
    st("sensor.alex_blocked_apps", 1),
    st("switch.alex_lock", "off"),
    st("button.alex_add_bonus", "unknown"),
    st("sensor.noe_screen_time", 70, { unit_of_measurement: "min" }),
    st("sensor.noe_daily_limit", 120, { unit_of_measurement: "min" }),
    st("sensor.noe_remaining_time", 50, { unit_of_measurement: "min" }),
    st("time.noe_bedtime_start", "21:30:00"),
    st("sensor.noe_blocked_apps", 3),
    st("switch.noe_lock", "off"),
    st("button.noe_add_bonus", "unknown"),
    st("calendar.activities", "off", { friendly_name: "Activities", supported_features: 1 }),
    st("calendar.family", "off", { friendly_name: "Family", supported_features: 1 }),
    st("calendar.school_events", "off", { friendly_name: "School" }),
    st("calendar.mealie_lunch", "off", { friendly_name: "Mealie Lunch" }),
    st("calendar.mealie_dinner", "off", { friendly_name: "Mealie Dinner" }),
    st("sensor.alex_library_loans", 4, { friendly_name: "Alex library loans", type: "library_loan", data: BOOKS.filter((b) => b[1] === "alex").map(loanOf) }),
    st("sensor.noe_library_loans", 3, { friendly_name: "Noé library loans", type: "library_loan", data: BOOKS.filter((b) => b[1] === "noe").map(loanOf) }),
    st("sensor.alex_library_reservations", 1, { friendly_name: "Alex library reservations", type: "library_reservation", data: [{ title: "Volcanoes and Dinosaurs", author: "L. Marsh", pickup_deadline: day(9), number_in_queue: null }] }),
    st("sensor.noe_library_reservations", 0, { friendly_name: "Noé library reservations", type: "library_reservation", data: [{ title: "The Garden Dragon", author: "P. Holm", pickup_deadline: null, number_in_queue: 2 }] }),
    st("todo.library_alex", 4, { friendly_name: "Library Alex", supported_features: 127 }),
    st("todo.library_noe", 3, { friendly_name: "Library Noé", supported_features: 127 }),
    st("todo.shopping_list", 4, { friendly_name: "Shopping list" }),
    st("todo.chores_alex", 1, { friendly_name: "Alex" }),
    st("todo.chores_noe", 2, { friendly_name: "Noé" }),
    st("todo.chores_adults", 2, { friendly_name: "Adults" }),
    st("sensor.waste_recycling", "1", { daysTo: 0, types: ["Recycling"], friendly_name: "Recycling" }),
    st("sensor.waste_general", "4", { daysTo: 4, types: ["General waste"], friendly_name: "General waste" }),
    st("sensor.christmas_holidays", day(23), { device_class: "date", friendly_name: "Christmas holidays" }),
    st("sensor.saint_of_the_day", "Catherine"),
    st("binary_sensor.workday_tomorrow", "on"),
    st("person.alex", "home", { friendly_name: "Alex" }),
    st("person.noe", "gym", { friendly_name: "Noé" }),
    st("person.parent_1", "home", { friendly_name: "Sam" }),
    st("person.parent_2", "not_home", { friendly_name: "Charlie" }),
    st("zone.gym", "1", { friendly_name: "Gym" }),
    st("sensor.home_parent_2_distance", "12.4", { unit_of_measurement: "km" }),
    st("sensor.home_parent_2_direction_of_travel", "towards"),
    st("sensor.alex_points", "85", { unit_of_measurement: "points" }),
  ].map((s) => [s.entity_id, s]),
);

const ev = (summary, start, end, location = "") => ({ summary, start: { dateTime: start }, end: { dateTime: end }, location });
export const events = {
  "calendar.activities": [
    ev("Judo · Alex", day(0, "18:00"), day(0, "19:00"), "Gym"),
    ev("Piano · Noé", day(-2, "17:30"), day(-2, "18:15")),
    ev("Swimming", day(-1, "14:00"), day(-1, "15:00")),
    ev("Football match", day(2, "15:00"), day(2, "16:30")),
  ],
  "calendar.family": [
    ev("Birthday party", day(1, "17:00"), day(1, "19:00"), "Bring the present"),
    ev("Family lunch", day(3, "12:30"), day(3, "15:00")),
    ev("Market", day(2, "10:00"), day(2, "11:00")),
  ],
  "calendar.school_events": [ev("Parents' meeting", day(0, "19:30"), day(0, "20:30"), "Video call"), ev("School canteen: fish", day(1, "12:00"), day(1, "13:00"))],
  "calendar.mealie_lunch": [
    ["Canteen · pasta", -3],
    ["Canteen · chicken", -2],
    ["Croque-monsieur", -1],
    ["Canteen · beef", 0],
    ["Canteen · fish", 1],
    ["Leftovers", 2],
    ["Roast and green beans", 3],
  ].map(([s, n]) => ({ summary: s, start: { date: day(n) }, end: { date: day(n + 1) } })),
  "calendar.mealie_dinner": [
    ["Vegetable soup", -3],
    ["Quiche", -2],
    ["Vegetable curry", -1],
    ["Squash gratin", 0],
    ["Savoury crêpes", 1],
  ].map(([s, n]) => ({ summary: s, start: { date: day(n) }, end: { date: day(n + 1) } })),
};

const item = (uid, summary, done = false, due = "") => ({ uid, summary, status: done ? "completed" : "needs_action", ...(due ? { due } : {}) });
const booksOf = (kid) => BOOKS.filter((b) => b[1] === kid).map(([title, , n], i) => item(`${kid}-book${i}`, title, false, day(n)));
/** The panel's sources with the to-do lists in place of a library integration. */
export const libraryLists = ["todo.library_alex", "todo.library_noe"];
export const todos = {
  "todo.library_alex": booksOf("alex"),
  "todo.library_noe": booksOf("noe"),
  // Shopping items carry their aisle in their description, as Mealie's labels or Bring's sections do
  "todo.shopping_list": [
    { ...item("s1", "Buckwheat flour"), description: "Grocery" },
    { ...item("s2", "Eggs (12)"), description: "Dairy" },
    { ...item("s3", "Ham"), description: "Grocery" },
    { ...item("s4", "Grated cheese"), description: "Dairy" },
    item("s5", "Butternut squash", true),
    item("s6", "Cream", true),
  ],
  "todo.chores_alex": [item("a1", "Tidy the bedroom +5", true), item("a2", "Set the table +3", true), item("a3", "Feed the cat +3", true), item("a4", "Water the plants +2", true), item("a5", "Sort the laundry +5", false, day(2))],
  "todo.chores_noe": [item("n1", "Empty the dishwasher +3", true), item("n2", "Take the bins out +3", false, day(0)), item("n3", "Tidy the bedroom +5", true), item("n4", "Vacuum the stairs +5", true), item("n5", "Walk the dog +4", false, day(-1))],
  "todo.chores_adults": [item("p1", "Change the sheets", true), item("p2", "Clean the fridge", true), item("p3", "Descale the coffee maker", false, day(3)), item("p4", "Purifier filter", false, day(9))],
};

/** The calendar events of `id` between two ISO dates, as Home Assistant's REST API answers. */
export const eventsBetween = (id, from, to) => (events[id] || []).filter((e) => (e.start.dateTime || e.start.date) < to && (e.end.dateTime || e.end.date) > from.slice(0, 10));

// Mealie's get_mealplan answer for this week (recipes with their times and servings, notes) and the services offered
const plan = (n, type, name, extra = {}) => ({ mealplan_id: `${type}${n}`, mealplan_date: day(n), entry_type: type, title: extra.recipe ? "" : name, recipe: extra.recipe ? { name, ...extra.recipe } : null });
export const mealplan = {
  mealplan: [
    plan(-3, "dinner", "Salad bowl", { recipe: { recipe_id: "r1", total_time: "20 min", recipe_yield: "4" } }),
    plan(-2, "dinner", "Lasagne", { recipe: { recipe_id: "r2", total_time: "1 h", recipe_yield: "6" } }),
    plan(-1, "dinner", "Vegetable soup"),
    plan(0, "lunch", "Canteen · beef"),
    plan(0, "dinner", "Squash gratin", { recipe: { recipe_id: "r3", total_time: "45 min", recipe_yield: "4" } }),
    plan(1, "lunch", "Canteen · fish"),
    plan(1, "dinner", "Savoury crêpes", { recipe: { recipe_id: "r4", total_time: "30 min", recipe_yield: "4" } }),
    plan(3, "dinner", "Roast and green beans", { recipe: { recipe_id: "r5", total_time: "1 h 30", recipe_yield: "6" } }),
  ],
};
export const services = {
  mealie: { get_mealplan: {}, get_recipes: {}, set_mealplan: {}, set_random_mealplan: {}, update_mealplan: {}, delete_mealplan: {} },
  family_link: { add_bonus: {}, revoke_bonus: {}, lock: {}, unlock: {}, ring: {}, refresh_location: {}, school_mode: {} },
  ent_one: { sign_word: {} },
  danish_libraries: { renew_loan: {} },
};
/** The websocket answers of the mock Home Assistant. */
export const mockWS = (msg) => {
  if (msg.type === "todo/item/list") return { items: todos[msg.entity_id] || [] };
  if (msg.type === "family_panel/update_settings") return { settings: inventory.settings };
  if (msg.type === "call_service" && msg.service === "get_mealplan") return { response: mealplan };
  if (msg.type === "call_service" && msg.service === "get_recipes") return { response: { recipes: [{ recipe_id: "r6", name: "Pumpkin soup", total_time: "35" }] } };
  return inventory;
};

// ── A Skolengo pupil (infernalK/ha-skolengo), for the tests: not part of the family above, so the README captures
// stay as they are. The sensors are shaped like the integration's: instants in UTC, homework split in `assignments` /
// `done_assignments` with an HTML text, grades in `evaluations` (`mark` / `scale`), averages per subject in
// `by_subject`, terms in `periods` with the breakdowns `evaluations_by_period` / `average_by_period`, and the school's
// news on a device of its own. Every name, teacher and text is made up.
const utc = (n, time) => new Date(day(n, time)).toISOString().replace(".000Z", "Z");
const SK = "sensor.skolengo_lou_garnier";
const skLesson = (n, start, end, subject, location, teacher, extra = {}) => ({ id: `${subject}${n}${start}`, subject, subject_color: SUBJECT_COLORS[subject] || "#4f8fd6", start: utc(n, start), end: utc(n, end), location, canceled: false, teachers: [teacher], ...extra });
const skHomework = (n, subject, title, html, done, teacher) => ({ id: `${subject}${n}`, subject, subject_color: SUBJECT_COLORS[subject] || "#d36b5e", due_date: day(n), done, title, html, teacher });
const skEval = (n, subject, title, mark, period, extra = {}) => ({ id: `${subject}${n}`, subject, title, date: `${day(n)}T08:00:00Z`, mark, scale: 20, coefficient: 1, class_average: null, skills: [], teachers: [], period_id: period, ...extra });
const skRecord = (type, from, to, reason = null, comment = null) => ({ id: `${type}${from}`, type, start: from, end: to, status: reason ? "LOCKED" : "NEW", reason, reason_code: reason ? "MAL" : null, comment });
const SK_PERIODS = [
  { id: "t1", label: "Term 1", start_date: day(-86), end_date: day(3), current: true },
  { id: "t2", label: "Term 2", start_date: day(4), end_date: day(100), current: false },
];
const skEvals = [
  skEval(-1, "Mathematics", "Fractions quiz", 16.5, "t1", { class_average: 12.4 }),
  skEval(-5, "French", "Dictation", 13, "t1", { class_average: 11.8 }),
  skEval(-8, "History-Geography", "The Middle Ages", 9.5, "t1", { class_average: 11.2, coefficient: 2 }),
  skEval(-12, "English", "Listening", 8, "t1", { class_average: 6.5, scale: 10 }),
  skEval(-15, "Life and Earth Sciences", "Lab report", null, "t1", { skills: [{ skill: "Observe", level: "Very good mastery" }] }),
];
const skSubjects = [
  { subject: "Mathematics", subject_color: "#4f8fd6", average: 15.2, class_average: 12.1 },
  { subject: "French", subject_color: "#d36b5e", average: 12.8, class_average: 11.6 },
  { subject: "History-Geography", subject_color: "#e0a64a", average: 10.4, class_average: 11.3 },
];
const skFresh = { up_to_date: true, last_update: "2026-11-26T16:00:00Z" };
const skHw = [
  skHomework(1, "Mathematics", "Linear equations", "<p>Revise chapter 4 for the test.</p><ul><li>Exercises 12&nbsp;to 15 page 86</li></ul>", false, "Mr Roussel"),
  skHomework(1, "Technology", "Bridge model", "<p>Finish the sketch of the bridge.</p>", true, "Mr Picard"),
  skHomework(4, "French", "Reading", "<p>Read chapters 3 and 4 of the novel.</p>", false, "Ms Lambert"),
];

/** The Skolengo pupil as the discovery gives it (roles from the integration's translation keys). */
export const skolengoChild = {
  id: "lou_garnier",
  name: "Lou Garnier",
  school: {
    source: "skolengo",
    entities: {
      class: `${SK}_classe`,
      lessons_today: `${SK}_emploi_du_temps_aujourd_hui`,
      lessons_next_day: `${SK}_emploi_du_temps_jour_suivant`,
      homework: `${SK}_devoirs_a_faire`,
      grades: `${SK}_notes`,
      average: `${SK}_moyenne_generale`,
      absences: `${SK}_absences`,
      delays: `${SK}_retards`,
      exemptions: `${SK}_dispenses`,
      observations: `${SK}_observations`,
      punishments: `${SK}_punitions`,
      information: "sensor.skolengo_college_des_tilleuls_news",
    },
  },
  points: null,
  family_link: null,
};
export const skolengoStates = Object.fromEntries(
  [
    st(`${SK}_classe`, "4e B", { school: "Collège des Tilleuls", ...skFresh }),
    st(`${SK}_emploi_du_temps_aujourd_hui`, 4, {
      day: day(0),
      lessons: [
        skLesson(0, "08:00", "09:00", "Mathematics", "B12", "Mr Roussel"),
        skLesson(0, "09:00", "10:00", "French", "A04", "Ms Lambert"),
        skLesson(0, "10:15", "11:15", "English", "A11", "Ms Perrin", { canceled: true }),
        skLesson(0, "13:30", "15:30", "Physical Education", "Gym", "Mr Caron"),
      ],
      ...skFresh,
    }),
    st(`${SK}_emploi_du_temps_jour_suivant`, 3, {
      day: day(1),
      lessons: [
        skLesson(1, "10:15", "11:15", "Mathematics", "B12", "Mr Roussel"),
        skLesson(1, "08:00", "09:00", "Music", "C02", "Ms Renaud", { canceled: true }),
        skLesson(1, "09:00", "10:00", "Technology", "C10", "Mr Picard"),
      ],
      ...skFresh,
    }),
    st(`${SK}_devoirs_a_faire`, 2, { assignments: skHw.filter((h) => !h.done), done_assignments: skHw.filter((h) => h.done), ...skFresh }),
    st(`${SK}_notes`, skEvals.length, {
      evaluations: [...skEvals, skEval(-200, "Mathematics", "Last year", 4, null)],
      average: 13.21,
      periods: SK_PERIODS,
      evaluations_by_period: { t1: { evaluations: skEvals, average: 13.21 } },
      ...skFresh,
    }),
    st(`${SK}_moyenne_generale`, 12.5, {
      by_subject: [...skSubjects, { subject: "Music", average: 9, class_average: 12 }],
      periods: SK_PERIODS,
      average_by_period: { t1: { average: 13.21, by_subject: skSubjects } },
      ...skFresh,
    }),
    st(`${SK}_absences`, 2, {
      absences: [skRecord("ABSENCE", utc(-3, "08:00"), utc(-3, "12:00")), skRecord("ABSENCE", utc(-16, "08:00"), utc(-15, "17:00"), "Illness", "Medical certificate given")],
      ...skFresh,
    }),
    st(`${SK}_retards`, 1, { delays: [skRecord("LATENESS", utc(-6, "08:00"), utc(-6, "08:12"), "Bus late")], ...skFresh }),
    st(`${SK}_dispenses`, 1, { exemptions: [skRecord("EXEMPTION", utc(-2, "08:00"), utc(10, "17:00"), "Sprained ankle", "No running")], ...skFresh }),
    st(`${SK}_observations`, 2, {
      positive: 1,
      negative: 1,
      observations: [
        { id: "o1", date: utc(-4, "10:00"), tone: "POSITIVE", reason: "Very good participation", issuer: "Ms Lambert", comment: null },
        { id: "o2", date: utc(-9, "14:00"), tone: "NEGATIVE", reason: "Forgotten equipment", issuer: "Mr Caron", comment: "Sports kit" },
      ],
      ...skFresh,
    }),
    st(`${SK}_punitions`, 1, { to_realize: 1, punishments: [{ id: "p1", date: utc(-7, "16:00"), category: "Detention", reason: "Repeated lateness", issuer: "Head teacher", assigned_work: "Copy the school rules" }], ...skFresh }),
    st("sensor.skolengo_college_des_tilleuls_news", "Winter concert rehearsals", {
      count: 2,
      news: [
        { id: "n1", date: utc(-1, "15:00"), title: "Winter concert rehearsals", summary: "The choir rehearses on Thursdays.", content: "The choir rehearses every Thursday.", author: "Ms Renaud", attachments: [] },
        { id: "n2", date: utc(-10, "11:00"), title: "Parent-teacher meetings", summary: "Book a slot.", content: "Book a slot.", author: "Head teacher", attachments: [] },
      ],
      ...skFresh,
    }),
  ].map((s) => [s.entity_id, s]),
);

// ── The family's vote (vote.py's answers): nothing asked, on one's own phone, on the shared tablet, its result ──
const voteOf = (extra = {}) => ({
  id: "v1",
  question: "Which film tonight?",
  choices: ["The Fox and the Moon", "Pirates of the Attic", "A Night at the Lighthouse"],
  end: "2026-11-26T20:00:00",
  ended: null,
  by: "person.alex",
  counts: [2, 1, 0],
  total: 4,
  voters: inventory.persons,
  votes: { "person.alex": 0, "person.noe": 1, "person.parent_1": 0 },
  can_end: true,
  ...extra,
});
export const votes = {
  none: { me: "person.alex", shared: false, vote: null },
  own: { me: "person.alex", shared: false, vote: voteOf() },
  tablet: { me: null, shared: true, vote: voteOf() },
  result: { me: "person.alex", shared: false, vote: voteOf({ ended: "2026-11-26T17:35:00" }) },
};
// ── The outings of Sorties France around home, as its subscription sends them: two for children, one without an age, a
// concert late in the evening, an exhibition on every day, and one after the weekend ──
const outing = (id, title, kind, date, from, to, place, km, ages = [null, null], more = {}) => ({
  id, title, kind, start: `${date}T${from}:00`, end: `${date}T${to}:00`, place, address: place, km, age_min: ages[0], age_max: ages[1],
  about: "", conditions: "", url: `https://openagenda.com/example/events/${id}`, full: false, long_run: false, ...more,
});
export const outings = {
  radius: 20,
  can_add: true,
  added: ["glass"],
  outings: [
    outing("market", "Farmers' market", "market", "2026-11-28", "09:00", "13:00", "Town hall square", 2),
    outing("maps-1", "Old maps", "exhibition", "2026-11-28", "10:00", "18:00", "Museum", 12, [0, 99], { long_run: true }),
    outing("tales", "Winter tales at the theatre", "show", "2026-11-28", "15:00", "16:00", "Village hall", 3, [4, null]),
    outing("concert", "Jazz night", "music", "2026-11-28", "20:30", "23:00", "The Hangar", 8, [18, null]),
    outing("glass", "Paper stained glass workshop", "workshop", "2026-11-29", "10:30", "12:00", "Museum", 12.4, [6, 10]),
    outing("birds", "Birds of the marsh", "nature", "2026-11-29", "14:00", "16:00", "Marsh car park", 9, [8, null]),
    outing("film", "Short films", "cinema", "2026-12-02", "18:00", "19:30", "Library", 5),
  ],
};
/** Home Assistant's connection, as far as the vote and the outings need it: `push` sends another answer of the vote. */
// Their posters, drawn: a colour, a moon and a hill
const COLOURS = { fox: ["#f0a35c", "#fff1cf", "#8c4a2f"], orbit: ["#1b2a52", "#f3e3b3", "#4a5fa8"], bakery: ["#cfe3ee", "#ffffff", "#7d9db3"] };
export const poster = (id) => {
  const [sky, moon, hill] = COLOURS[id] || ["#1c2f4a", "#d9e4f0", "#35506f"];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="200" height="300"><rect width="200" height="300" fill="${sky}"/><circle cx="135" cy="85" r="32" fill="${moon}"/><path d="M0 215Q55 165 110 210T200 205V300H0Z" fill="${hill}"/></svg>`;
};
// The films of two invented cinemas, today and on Saturday; one showing after midnight, on the evening before
const show = (date, time, version = "VF") => ({ start: `${date}T${time}:00`, version, url: `https://cinema.example/book/${date}-${time.replace(":", "")}` });
const film = (id, title, runtime, genres, shows) => ({
  id,
  title,
  poster: `https://cinema.example/${id}.svg`,
  synopsis: `${title}: an invented film for the captures, with an invented story.`,
  director: "Robin Sample",
  runtime,
  genres: genres.join(", "),
  allocine_rating: 3.9,
  // One with nearly all a sheet can show
  ...(id === "fox" ? { original_title: "Le Renard et le Phare", countries: "France", release_date: "2026-11-18", cast: "Lou Example, Max Neutral", imdb_rating: 7.4 } : {}),
  shows,
});
export const cinemas = {
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  cinemas: [
    {
      code: "P0001",
      entity_id: "sensor.lantern_movies",
      name: "The Lantern",
      city: "Sampletown",
      km: 2,
      days: {
        "2026-11-26": [
          film("fox", "The Fox and the Lighthouse", 92, ["Animation", "Family"], [show("2026-11-26", "14:00"), show("2026-11-26", "18:15"), show("2026-11-26", "20:30")]),
          film("orbit", "Orbit Nine", 131, ["Science fiction"], [show("2026-11-26", "20:45"), show("2026-11-26", "21:15", "VO")]),
          film("bakery", "A Bakery in Winter", null, ["Comedy"], [show("2026-11-26", "19:00")]),
          film("night", "Night Train", 110, ["Thriller"], [show("2026-11-27", "00:10")]),
          film("over", "The Morning Post", 95, ["Drama"], [show("2026-11-26", "11:00")]),
        ],
        "2026-11-28": [film("fox", "The Fox and the Lighthouse", 92, ["Animation", "Family"], [show("2026-11-28", "14:00"), show("2026-11-28", "16:30")])],
        "2026-12-09": [film("later", "Next Month", 100, [], [show("2026-12-09", "20:00")])],
      },
    },
    { code: "P0002", entity_id: "sensor.harbour_movies", name: "Harbour Cinema", city: "Sampletown", km: 5, days: { "2026-11-27": [film("orbit", "Orbit Nine", 131, ["Science fiction"], [show("2026-11-27", "20:00")])] } },
    { code: "P0003", entity_id: "sensor.closed_movies", name: "Closed", city: "Sampletown", km: 9, days: null },
  ],
};
export const voteConnection = (seen, out = null, films = null) => {
  const connection = {
    subscriptions: 0,
    push: () => {},
    subscribeMessage: async (callback, message) => {
      if (message.type === "sorties_france/subscribe") {
        if (!out) throw { code: "not_found" };
        connection.pushOutings = callback;
        connection.outings = (connection.outings || 0) + 1;
        callback(out);
        return () => connection.outings--;
      }
      if (message.type === "cinema_showtimes/subscribe") {
        if (!films) throw { code: "unknown_command" };
        connection.pushFilms = callback;
        connection.films = (connection.films || 0) + 1;
        callback(films);
        return () => connection.films--;
      }
      connection.subscriptions++;
      connection.push = callback;
      callback(seen);
      return () => connection.subscriptions--;
    },
  };
  return connection;
};
