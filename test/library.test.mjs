import assert from "node:assert/strict";
import { test } from "node:test";
import { events, inventory, libraryLists, mockWS, NOW, services, states } from "../scripts/mock-states.mjs";
import { defined, fp } from "./load.mjs";

const kids = { children: [{ name: "Alex" }, { name: "Noé Martin" }], persons: [] };
const s = (attributes, state = "1") => ({ state, attributes });
const at = async (fn) => {
  const real = Date.now;
  Date.now = () => NOW;
  try {
    return await fn();
  } finally {
    Date.now = real;
  }
};
const open = async (inv, tab = "library", extra = {}) => {
  const calls = [];
  const el = new (defined.get("family-panel"))();
  el.route = { path: `/${tab}` };
  el.hass = {
    states,
    locale: { language: "en" },
    user: { is_admin: true },
    themes: {},
    services,
    callWS: async (msg) => (msg.type === "family_panel/inventory" ? inv : mockWS(msg)),
    callApi: async (_m, path) => events[/^calendars\/([^?]+)/.exec(path)[1]] || [],
    callService: async (...args) => calls.push(args),
    ...extra,
  };
  await new Promise((r) => setTimeout(r, 20));
  return { el, calls, html: () => el.shadowRoot.innerHTML };
};

test("the dates of every integration give the same day", () => {
  for (const v of ["2026-12-05", "05/12/2026", "5/12/2026", "20261205", "2026-12-05T10:00:00"]) assert.equal(fp.fpLoanDay(v), "2026-12-05", v);
  for (const v of [null, "", "soon"]) assert.equal(fp.fpLoanDay(v), "");
});

test("Danske Biblioteker: loans, reservations, and a renewal only where it is allowed", () => {
  const hass = { states, services };
  const { loans, reservations, owners } = fp.fpLibrary(hass, inventory, {}, NOW);
  assert.deepEqual(owners, ["Alex", "Noé"]);
  assert.equal(loans.length, 7);
  assert.deepEqual([loans[0].title, loans[0].owner, loans[0].late, loans[0].renew], ["The Squeezed Giraffe", "Noé", true, null]);
  assert.deepEqual([loans[1].soon, loans[1].days], [true, 1]);
  assert.deepEqual(loans[1].renew, ["danish_libraries", "renew_loan", { target: "sensor.alex_library_loans", loan_id: "1000" }]);
  assert.deepEqual(reservations.map((r) => [r.owner, r.ready, r.queue]), [["Alex", true, null], ["Noé", false, 2]]);
  assert.ok(fp.fpLibrary({ states, services: {} }, inventory, {}, NOW).loans.every((l) => !l.renew));
});

test("Bibliotheek.be: the account's sensor, not the library's, which repeats its loans", () => {
  const loan = { title: "Reis", author: "X", loan_till: "28/11/2026", days_remaining: 2, extend_loan_id: "77" };
  const hass = {
    states: { "sensor.user": s({ username: "Noé Martin", loandetails: { a: loan, b: { ...loan, title: "Zee", extend_loan_id: "", loan_till: "" } } }), "sensor.lib": s({ loandetails: [loan] }) },
    services: { bibliotheek_be: { extend_loan: {} } },
  };
  const { loans } = fp.fpLibrary(hass, { ...kids, library: ["sensor.user", "sensor.lib"] }, {}, NOW);
  assert.deepEqual(loans.map((l) => [l.title, l.owner, l.due]), [["Reis", "Noé Martin", "2026-11-28"], ["Zee", "Noé Martin", "2026-11-28"]]);
  assert.equal(loans[0].renew[2].extend_loan_id, "77");
  assert.equal(loans[1].renew, null);
});

test("OMNIS: the renewal names the account's config entry", () => {
  const hass = { states: { "sensor.omnis": s({ display_name: "Alex K", loans: [{ title: "Las", due_date: "20261220", renewable: true, loan_id: 5 }] }) }, services: { omnis: { renew_loan: {} } } };
  const inv = { ...kids, library: ["sensor.omnis"], library_entries: { "sensor.omnis": "e1" } };
  const [l] = fp.fpLibrary(hass, inv, {}, NOW).loans;
  assert.deepEqual([l.owner, l.due, l.renew], ["Alex", "2026-12-20", ["omnis", "renew_loan", { config_entry_id: "e1", loan_id: "5" }]]);
  assert.equal(fp.fpLibrary(hass, { ...inv, library_entries: {} }, {}, NOW).loans[0].renew, null);
});

test("a to-do list: its books not returned yet, its owner by name, the word library dropped otherwise", () => {
  const hass = { states: { "todo.bibliotheque_noe": s({ friendly_name: "Bibliothèque Noé", supported_features: 16 }), "todo.library_lou": s({ friendly_name: "Library Lou" }) }, services: {} };
  const todos = { "todo.bibliotheque_noe": [{ uid: "1", summary: "A", status: "needs_action" }, { uid: "2", summary: "B", status: "completed" }], "todo.library_lou": [{ uid: "3", summary: "C", status: "needs_action", due: "2026-11-26" }] };
  const { loans, lists, owners } = fp.fpLibrary(hass, { ...kids, library: Object.keys(todos) }, todos, NOW);
  assert.deepEqual(loans.map((l) => [l.title, l.owner, l.days]), [["C", "Lou", 0], ["A", "Noé Martin", null]]);
  assert.deepEqual(lists.map((l) => l.dates), [true, false]);
  assert.deepEqual(owners, ["Noé Martin", "Lou"]);
});

test("a compound first name is not taken for its last part", () => {
  const list = (id, friendly_name) => fp.fpLibrary({ states: { [id]: s({ friendly_name }) }, services: {} }, { children: [{ name: "Paul" }, { name: "Jean-Paul Martin" }], persons: [], library: [id] }, {}, NOW).owners;
  assert.deepEqual(list("todo.bibliotheque_jean_paul", "Bibliothèque Jean-Paul"), ["Jean-Paul Martin"]);
  assert.deepEqual(list("todo.bibliotheque_paul", "Bibliothèque Paul"), ["Paul"]);
  assert.deepEqual(list("todo.library_pauline", "Library Pauline"), ["Pauline"]);
});

test("the tab with an integration: shelf, what goes back first, reservations, renewal", () =>
  at(async () => {
    const { el, calls, html } = await open(inventory);
    assert.match(html(), /The shelf/);
    assert.match(html(), /item book bad[\s\S]*The Squeezed Giraffe[\s\S]*for 3 days/);
    assert.match(html(), /Volcanoes and Dinosaurs/);
    assert.match(html(), /place in the queue: 2/);
    assert.doesNotMatch(html(), /Add a book|>Returned</);
    await el._richAction({ action: "renew", book: "1" });
    assert.deepEqual(calls.at(-1), ["danish_libraries", "renew_loan", { target: "sensor.alex_library_loans", loan_id: "1000" }]);
    await el._richAction({ action: "reader", owner: "Noé" });
    assert.doesNotMatch(html(), /Winter Tales/);
    el._hass.callService = async () => {
      throw new Error("Reserved by <someone>");
    };
    await el._richAction({ action: "renew", book: "1" });
    assert.match(html(), /Reserved by &lt;someone&gt;/);
  }));

test("the tab with to-do lists: a book returned, a book added with its date", () =>
  at(async () => {
    const { el, calls, html } = await open({ ...inventory, library: libraryLists });
    assert.match(html(), /Per child/);
    assert.doesNotMatch(html(), />Renew</);
    assert.match(html(), /data-action="todo" data-todo="todo.library_noe" data-uid="noe-book0" data-done="1">Returned/);
    await el._richAction({ action: "book-add" });
    assert.match(html(), /type="date" data-draft="due" value="2026-12-17"/);
    await el._onChange({ target: { dataset: { draft: "title" }, value: ' A "new" one ' } });
    el._render();
    assert.match(html(), /value=" A &quot;new&quot; one "/);
    await el._richAction({ action: "book-save", todo: "todo.library_alex", dates: "1" });
    assert.deepEqual(calls.at(-1), ["todo", "add_item", { item: 'A "new" one', due_date: "2026-12-17" }, { entity_id: "todo.library_alex" }]);
    assert.doesNotMatch(html(), /data-draft/);
  }));

test("books to return are in the list to handle; no library, no tab", () =>
  at(async () => {
    const today = await open(inventory, "today");
    assert.match(today.html(), /Return “The Squeezed Giraffe” · overdue · for 3 days/);
    assert.match(today.html(), /data-tab="library"/);
    const none = await open({ ...inventory, library: [] });
    assert.doesNotMatch(none.html(), /data-tab="library"|fp-library"/);
    assert.match(none.html(), /class="tab active"[^>]*data-tab="today"/);
  }));

test("titles and names are escaped, a crowded shelf says how many are left out", () =>
  at(async () => {
    const list = Array.from({ length: 30 }, (_, i) => ({ uid: `u${i}`, summary: `<b>${i}`, status: "needs_action", due: "2026-12-20" }));
    const { html } = await open({ ...inventory, library: ["todo.library_alex"] }, "library", { callWS: async (m) => (m.type === "todo/item/list" && m.entity_id === "todo.library_alex" ? { items: list } : m.type === "family_panel/inventory" ? { ...inventory, library: ["todo.library_alex"] } : mockWS(m)) });
    assert.doesNotMatch(html(), /<b>\d/);
    assert.match(html(), />\+\d+<\/text>/);
  }));
