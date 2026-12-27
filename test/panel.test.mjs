import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { events, inventory, mockWS, NOW, services, states } from "../scripts/mock-states.mjs";
import { defined, fp } from "./load.mjs";

const makeHass = (extra = {}) => ({
  states,
  locale: { language: "en", time_format: "24" },
  user: { is_admin: true },
  themes: { darkMode: false },
  calls: [],
  services,
  callWS: async (msg) => mockWS(msg),
  callApi: async (_m, path) => events[/^calendars\/([^?]+)/.exec(path)[1]] || [],
  async callService(...args) {
    this.calls.push(args);
  },
  ...extra,
});
const open = async (tab, hass = makeHass()) => {
  const el = new (defined.get("family-panel"))();
  el.route = { path: `/${tab}` };
  el.hass = hass;
  await new Promise((r) => setTimeout(r, 20));
  return el;
};

test("the panel is defined and its version follows the integration", () => {
  assert.ok(defined.get("family-panel"));
  const manifest = JSON.parse(readFileSync(new URL("../custom_components/family_panel/manifest.json", import.meta.url), "utf8"));
  assert.equal(fp.FAMILY_PANEL_VERSION, manifest.version);
});

test("Today: the header, the children, tonight and the meals", async () => {
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    const html = (await open("today")).shadowRoot.innerHTML;
    assert.match(html, /7 to handle/);
    assert.match(html, /School tomorrow at 08:30/);
    assert.match(html, /Recycling collected today/);
    // Who is home: a zone, a distance and the way
    assert.match(html, /Gym/);
    assert.match(html, /12\.4 km · arriving/);
    // What to handle, with its action: the overdue chore first, the word to sign
    assert.match(html, /Walk the dog · since yesterday[\s\S]*data-action="todo"/);
    assert.match(html, /data-action="sign" data-word="w1" data-kid="c-alex"/);
    assert.match(html, /Saint Catherine/);
    assert.match(html, /Alex/);
    assert.match(html, /Noé/);
    assert.match(html, /Squash gratin/);
    assert.match(html, /Judo · Alex/);
    assert.match(html, /23 days/);
    // Every tab, the active one marked
    assert.equal((html.match(/class="tab( active)?"/g) || []).length, 9);
    assert.match(html, /class="tab active"[^>]*data-tab="today"/);
  } finally {
    Date.now = realNow;
  }
});

test("each tab draws its content", async () => {
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    assert.match((await open("school")).shadowRoot.innerHTML, /Times table of 7/);
    const meals = (await open("meals")).shadowRoot.innerHTML;
    assert.match(meals, /Buckwheat flour/);
    // Mealie's servings and time, the aisles of the shopping list
    assert.match(meals, /4 servings · 45 min/);
    assert.match(meals, /Dairy[\s\S]*Eggs \(12\)[\s\S]*Grated cheese/);
    assert.match((await open("chores")).shadowRoot.innerHTML, /Overdue[\s\S]*Walk the dog/);
    const screens = (await open("screens")).shadowRoot.innerHTML;
    assert.match(screens, /45 min/);
    assert.match(screens, /YouTube Kids/);
    assert.match(screens, /bonus 15 min running/);
    assert.match((await open("settings")).shadowRoot.innerHTML, /Charlie/);
    assert.match((await open("agenda")).shadowRoot.innerHTML, /Birthday party/);
  } finally {
    Date.now = realNow;
  }
});

test("names coming from Home Assistant are escaped", async () => {
  const evil = { ...states, "sensor.saint_of_the_day": { ...states["sensor.saint_of_the_day"], state: "<img src=x onerror=alert(1)>" } };
  const html = (await open("today", makeHass({ states: evil }))).shadowRoot.innerHTML;
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x/);
});

const click = (el, dataset) => el._onClick({ composedPath: () => [Object.assign(Object.create(Element.prototype), { dataset })] });

test("ticking an item calls the to-do service", async () => {
  const hass = makeHass();
  const el = await open("meals", hass);
  await click(el, { action: "todo", todo: "todo.shopping_list", uid: "s1", done: "1" });
  assert.deepEqual(hass.calls[0], ["todo", "update_item", { item: "s1", status: "completed" }, { entity_id: "todo.shopping_list" }]);
});

test("the actions call the integrations' services, asking in the panel first", async () => {
  const hass = makeHass();
  const el = await open("screens", hass);
  await click(el, { action: "bonus", kid: "Alex", minutes: "30" });
  await click(el, { action: "schoolmode", kid: "Alex", on: "1" });
  // Locking asks first: nothing happens until confirmed, nothing when canceled
  await click(el, { action: "fl", service: "lock", kid: "Noé", ask: "1" });
  assert.match(el._askHtml(), /Lock Noé&#39;s devices\?/);
  assert.equal(hass.calls.length, 2);
  await click(el, { action: "ask-cancel" });
  assert.equal(el._ask, null);
  await click(el, { action: "fl", service: "lock", kid: "Noé", ask: "1" });
  await click(el, { action: "ask-ok" });
  await click(el, { action: "sign", word: "w1", kid: "c-alex", name: "Trip" });
  assert.match(el._askHtml(), /Sign “Trip” in the liaison book\?/);
  await click(el, { action: "ask-ok" });
  assert.deepEqual(hass.calls, [
    ["family_link", "add_bonus", { child: "Alex", minutes: 30 }],
    ["family_link", "school_mode", { child: "Alex", enable: true }],
    ["family_link", "lock", { child: "Noé" }],
    ["ent_one", "sign_word", { word_id: "w1", child_id: "c-alex" }],
  ]);
  // A click inside the dialog does not cancel it
  await click(el, { action: "sign", word: "w1", kid: "c-alex", name: "Trip" });
  await el._onClick({ composedPath: () => [Object.assign(Object.create(Element.prototype), { dataset: { stop: "1" } }), Object.assign(Object.create(Element.prototype), { dataset: { action: "ask-cancel" } })] });
  assert.ok(el._ask);
});

test("a day is planned in Mealie: a free slot gets a meal, a planned one is changed in place", async () => {
  const hass = makeHass();
  const el = await open("meals", hass);
  await new Promise((r) => setTimeout(r, 20));
  // Saturday has no dinner: a note is a new meal
  await click(el, { action: "meal", day: "2026-11-28", type: "dinner" });
  assert.match(el.shadowRoot.innerHTML, /Plan Saturday · dinner/);
  el._mealEdit.q = "Pancakes";
  await click(el, { action: "meal-note" });
  assert.deepEqual(hass.calls[0], ["mealie", "set_mealplan", { config_entry_id: "mealie_entry", date: "2026-11-28", entry_type: "dinner", note_title: "Pancakes" }]);
  // Tonight's dinner (a recipe) replaced by another recipe: updated, not added
  await click(el, { action: "meal", day: "2026-11-26", type: "dinner" });
  await click(el, { action: "meal-recipe", id: "r6" });
  assert.deepEqual(hass.calls[1], ["mealie", "update_mealplan", { config_entry_id: "mealie_entry", date: "2026-11-26", entry_type: "dinner", mealplan_id: "dinner0", recipe_id: "r6" }]);
  // A recipe replaced by a note, or by a random recipe: deleted, then planned again
  await click(el, { action: "meal", day: "2026-11-26", type: "dinner" });
  el._mealEdit.q = "Leftovers";
  await click(el, { action: "meal-note" });
  assert.deepEqual(hass.calls.slice(2, 4).map((c) => c[1]), ["delete_mealplan", "set_mealplan"]);
  await click(el, { action: "meal", day: "2026-11-26", type: "dinner" });
  await click(el, { action: "meal-random" });
  assert.deepEqual(hass.calls.slice(4, 6).map((c) => c[1]), ["delete_mealplan", "set_random_mealplan"]);
  // Clear: the meal deleted
  await click(el, { action: "meal", day: "2026-11-26", type: "dinner" });
  await click(el, { action: "meal-clear" });
  assert.deepEqual(hass.calls[6], ["mealie", "delete_mealplan", { config_entry_id: "mealie_entry", mealplan_id: "dinner0" }]);
});

test("without Mealie's update and delete actions, a planned meal is not offered for change", async () => {
  // The mock week: Saturday 28 Nov. is in the days drawn only around the mock's now
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    const hass = makeHass({ services: { mealie: { get_mealplan: {}, set_mealplan: {}, set_random_mealplan: {} } } });
    const el = await open("meals", hass);
    await new Promise((r) => setTimeout(r, 20));
    const html = el.shadowRoot.innerHTML;
    // Tonight (planned) has no Change button; Saturday (free) can be planned
    assert.doesNotMatch(html, /data-action="meal" data-day="2026-11-26"/);
    assert.match(html, /data-action="meal" data-day="2026-11-28" data-type="dinner"/);
  } finally {
    Date.now = realNow;
  }
});

test("Today deduplicates shared ENT ONE messages and homework across siblings", async () => {
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    const sharedStates = {
      ...states,
      "sensor.ent_shared_msgs": {
        entity_id: "sensor.ent_shared_msgs",
        state: "1",
        attributes: { messages: [{ id: "m1", subject: "Info", sender: "School", date: "2026-11-26T10:00:00", unread: true }] },
      },
      "sensor.ent_shared_words": {
        entity_id: "sensor.ent_shared_words",
        state: "2",
        attributes: {
          words: [
            { id: "w1", child_id: "c1", title: "Word Mia", date: "2026-11-26T09:00:00", signed: false },
            { id: "w2", child_id: "c2", title: "Word Léo", date: "2026-11-26T09:00:00", signed: false },
          ],
        },
      },
    };
    const inv = {
      ...inventory,
      chores: [],
      children: [
        { id: "mia", name: "Mia", school: { source: "ent_one", child_id: "c1", entities: { to_sign: "sensor.ent_shared_words", messages: "sensor.ent_shared_msgs" } } },
        { id: "leo", name: "Léo", school: { source: "ent_one", child_id: "c2", entities: { to_sign: "sensor.ent_shared_words", messages: "sensor.ent_shared_msgs" } } },
      ],
    };
    const hass = makeHass({
      states: sharedStates,
      callWS: async (msg) => (msg.type === "family_panel/inventory" ? inv : mockWS(msg)),
    });
    const html = (await open("today", hass)).shadowRoot.innerHTML;
    assert.equal((html.match(/1 unread from the school/g) || []).length, 1);
    assert.match(html, /Word Mia/);
    assert.match(html, /Word Léo/);
  } finally {
    Date.now = realNow;
  }
});

test("Native subviews render inside their section without a card or dialog", async () => {
  for (const [tab,view] of [["agenda","list"],["school","work"],["meals","menu"],["chores","lists"],["agenda","dates"]]) {
    const panel = await open(tab);
    panel._view = view;
    panel._render();
    const html = panel.shadowRoot.innerHTML;
    assert.ok(html.includes(`aria-pressed="true" data-view="${view}"`), tab);
    assert.doesNotMatch(html, /<dialog|<pronote-card|<meal-card|<todo-card|<calendar-agenda-card/);
  }
});

test("Parental settings only appear inside the selected child's view for an administrator", async () => {
  for (const admin of [true,false]) {
    const panel = await open("screens",makeHass({user:{is_admin:admin},services:{family_link:{set_daily_limit:{}}}}));
    panel._view = "kid-noe";
    panel._render();
    assert.equal(panel.shadowRoot.innerHTML.includes('data-person="Noé"'),admin);
  }
});

test("a school closure is named in the top bar, with its season's picture, and leaves with it", async () => {
  const closed = (message) => ({ ...states, "calendar.france": { entity_id: "calendar.france", state: "off", attributes: {} },
    "calendar.vacances_scolaires": { entity_id: "calendar.vacances_scolaires", state: message ? "on" : "off", attributes: { message, end_time: "2099-01-04 00:00:00" } } });
  const hass = (message) => makeHass({ states: closed(message), language: "fr", callApi: async () => [] });
  const el = await open("today", hass("Vacances de <Noël>"));
  const bar = () => el.shadowRoot.innerHTML.split('<nav class="tabs"')[0];
  assert.match(bar(), /class="s closed"[\s\S]*Vacances de &lt;Noël&gt;<\/span>/);
  assert.match(bar(), /id="fp-s-under"/); // the fir and its presents
  el.hass = hass("");
  await new Promise((r) => setTimeout(r, 20));
  assert.doesNotMatch(bar(), /class="s closed"|id="fp-s-under"/);
});

test("phones: the header is drawn up to the screen's edges, taller when chosen", () => {
  const set = {};
  const host = (width) => ({ clientWidth: width, parentElement: {}, style: { setProperty: (k, v) => { set[k] = v; } }, toggleAttribute: (k, v) => { set[k] = v; } });
  const before = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ paddingTop: "47px", paddingRight: "84px", paddingLeft: "0px" });
  try {
    fp.fpPhone(host(382), "tall");
    assert.deepEqual(set, { "--ph-t": "47px", "--ph-r": "84px", "--ph-l": "0px", "ph-tall": true });
    fp.fpPhone(host(382), "normal");
    assert.equal(set["ph-tall"], false);
    fp.fpPhone(host(1200), "tall");
    assert.equal(set["ph-tall"], false);
  } finally {
    globalThis.getComputedStyle = before;
  }
});

test("each tab has its own top bar: its name, its result and its picture", async () => {
  const names = { today: "Family", school: "School", library: "Library", agenda: "Agenda", meals: "Meals", chores: "Chores", screens: "Screens", settings: "Settings" };
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    for (const [tab, name] of Object.entries(names)) {
      const bar = async (hass) => (await open(tab, hass)).shadowRoot.innerHTML.split('<nav class="tabs"')[0].split("</style>")[1];
      const html = await bar();
      assert.match(html, new RegExp(`class="banner at-${tab}"`));
      assert.match(html, new RegExp(`<span class="n">${name}</span>\\s*<span class="pill (ok|warn|bad|idle)"`));
      assert.match(html, new RegExp(`class="hd-scene ${tab}"`));
      assert.equal(html, await bar(), "the same picture for the same data");
      assert.match(await bar(makeHass({ themes: { darkMode: true } })), /class="banner at-\w+ night"/);
      // Nothing set up, or nothing readable: no missing value drawn
      const bare = makeHass({ callApi: async () => [], states: Object.fromEntries(Object.entries(states).map(([id, s]) => [id, { ...s, state: "unavailable", attributes: {} }])) });
      for (const out of [html, await bar(bare)]) assert.doesNotMatch(out, /undefined|NaN|\[object|\bnull\b/, tab);
    }
  } finally {
    Date.now = realNow;
  }
});

test("the texts of the top bar's pictures are escaped", async () => {
  const evil = '<img src=x onerror="1">';
  const swap = (v, key) => (typeof v === "string" ? (/name|summary|title|subject|description|message/.test(key) ? evil : v) : Array.isArray(v) ? v.map((x) => swap(x, key)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x, k)])) : v);
  const hass = makeHass({ states: swap(states, ""), callApi: async (...a) => swap(await makeHass().callApi(...a), "") });
  for (const tab of ["today", "school", "library", "agenda", "meals", "chores", "outings", "screens", "settings"])
    assert.doesNotMatch((await open(tab, hass)).shadowRoot.innerHTML.split('<nav class="tabs"')[0], /<img/, tab);
});
