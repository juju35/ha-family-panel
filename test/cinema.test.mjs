// What is on at the cinema: the films shown, the vote they fill in, the calendar they and the outings go to.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cinemas, inventory, mockWS, NOW, outings, services, states, voteConnection, votes } from "../scripts/mock-states.mjs";
import { defined, fp } from "./load.mjs";

let places = 0;
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const open = async ({ films = cinemas, inv = {}, vote = votes.none, admin = true, fail = false, planned = [], out = null } = {}) => {
  const el = new (defined.get("family-panel"))();
  const calls = [];
  const read = [];
  const hass = {
    states,
    locale: { language: "en", time_format: "24" },
    user: { is_admin: admin },
    themes: {},
    services,
    connection: voteConnection(vote, out, films),
    callWS: async (msg) => {
      if (msg.type === "family_panel/update_settings") return calls.push(msg), { settings: { ...inventory.settings, ...msg, type: undefined } };
      // Another sensor each time: what was received is kept from one panel to the next
      return msg.type === "family_panel/inventory" ? { ...inventory, cinema: `sensor.cinema_${++places}`, outings: `calendar.out_${places}`, ...inv } : mockWS(msg);
    },
    callApi: async (_m, path) => {
      const id = /^calendars\/([^?]+)/.exec(path)[1];
      read.push(id);
      return id === "calendar.family" ? planned : [];
    },
    callService: async (...args) => {
      if (fail) throw new Error("not allowed");
      calls.push(args);
    },
  };
  el.route = { path: "/today" };
  el._view = "outings";
  el.hass = hass;
  await wait();
  const card = () => /<div class="card cinema">[\s\S]*?(?=<div class="card |<\/main>)/.exec(el.shadowRoot.innerHTML)?.[0] || "";
  return { el, hass, calls, read, card, act: (action, film, more = {}) => el._cinemaAction({ action, film, ...more }) };
};
const at = (time, fn) => async () => {
  const real = Date.now;
  Date.now = () => time;
  try {
    await fn();
  } finally {
    Date.now = real;
  }
};
const titles = (model) => model.day.films.map((f) => f.id);

test("the films of the day by their next showing, those begun left out, a week at most", () => {
  const model = fp.fpCinema(cinemas, NOW);
  assert.deepEqual([...titles(model)], ["fox", "bakery", "orbit", "night"]);
  assert.deepEqual([...model.cinema.days.map((d) => d.key)], ["2026-11-26", "2026-11-28"]);
  assert.deepEqual([...model.cinemas.map((c) => c.code)], ["P0001", "P0002"]);
  assert.equal(model.day.films[0].shows[0].start, "2026-11-26T18:15:00");
  // After midnight the evening goes on
  assert.deepEqual([...titles(fp.fpCinema(cinemas, Date.parse("2026-11-27T00:05:00")))], ["night"]);
  // What was picked is over: the next one with something to show
  assert.equal(fp.fpCinema(cinemas, NOW, { cinema: "P0002", day: "2026-11-26" }).day.key, "2026-11-27");
  assert.equal(fp.fpCinema(cinemas, NOW, { cinema: "gone" }).cinema.code, "P0001");
  for (const nothing of [null, {}, { cinemas: [] }, { cinemas: [{ code: "a", days: null }] }]) assert.equal(fp.fpCinema(nothing, NOW).day, null);
});

test("the card: the cinemas, the days, the times, no card without an answer", at(NOW, async () => {
  const { el, card, act } = await open();
  assert.match(card(), /At the cinema[\s\S]*<option value="P0001" selected>The Lantern[\s\S]*Harbour Cinema/);
  assert.match(card(), /The Fox and the Lighthouse<\/a><span class="small muted">1 h 32 · Animation · Family · VF/);
  assert.match(card(), /aria-pressed="true" data-action="cinema-time" data-film="fox" data-show="2026-11-26T18:15:00\|VF">18:15</);
  assert.match(card(), /21:15 <small>VO<\/small>/);
  assert.match(card(), /1 more/);
  await act("cinema-more");
  assert.match(card(), /Night Train[\s\S]*00:10/);
  await act("cinema-day", undefined, { day: "2026-11-28" });
  assert.match(card(), /16:30/);
  assert.doesNotMatch(card(), /Orbit/);
  await el._onChange({ target: { dataset: { cinema: "" }, value: "P0002" } });
  assert.match(card(), /Orbit Nine/);
  assert.equal((await open({ films: null })).card(), "");
  assert.equal((await open({ inv: { cinema: null } })).card(), "");
}));

test("put to the vote: this showing and those of the next films; another time changes it in the question", at(NOW, async () => {
  const { el, act, card } = await open();
  await act("cinema-time", "orbit", { show: "2026-11-26T21:15:00|VO" });
  await act("cinema-vote", "orbit");
  assert.equal(el._voteDraft.question, "Which film shall we see?");
  assert.deepEqual([...el._voteDraft.choices], ["Orbit Nine · Thu 21:15, The Lantern", "The Fox and the Lighthouse · Thu 18:15, The Lantern", "A Bakery in Winter · Thu 19:00, The Lantern"]);
  // An hour before the first showing would be over already: half an hour to answer
  assert.equal(el._voteDraft.end, "2026-11-26T18:10");
  await act("cinema-time", "fox", { show: "2026-11-26T20:30:00|VF" });
  assert.equal(el._voteDraft.choices[1], "The Fox and the Lighthouse · Thu 20:30, The Lantern");
  await act("cinema-vote", "bakery");
  assert.equal(el._voteDraft.choices[2], "");
  assert.match(card(), /data-action="cinema-vote" data-film="bakery" aria-pressed="false"/);
  assert.doesNotMatch((await open({ vote: votes.own })).card(), /cinema-vote/);
}));

test("in the calendar: an event with the film's length, its tick at once and from the calendar's own events", at(NOW, async () => {
  const { act, calls, card, el } = await open();
  await act("cinema-add", "fox");
  assert.deepEqual(calls[0].slice(0, 2), ["calendar", "create_event"]);
  assert.deepEqual({ ...calls[0][2] }, {
    summary: "The Fox and the Lighthouse",
    start_date_time: new Date("2026-11-26T18:15:00").toISOString(),
    end_date_time: new Date("2026-11-26T19:47:00").toISOString(),
    location: "The Lantern, Sampletown",
    description: "VF\nhttps://cinema.example/book/2026-11-26-1815",
  });
  assert.equal(calls[0][3].entity_id, "calendar.family");
  assert.equal((card().match(/class="in"/g) || []).length, 1);
  // Read again before the calendar gives it back, then once it is gone from it
  await el._fetch();
  assert.equal((card().match(/class="in"/g) || []).length, 1);
  await el._fetch();
  assert.doesNotMatch(card(), /class="in"/);
  // Without its length: two hours
  await act("cinema-add", "bakery");
  assert.equal(calls[1][2].end_date_time, new Date("2026-11-26T21:00:00").toISOString());
  const known = await open({ planned: [{ summary: "Orbit Nine", start: { dateTime: "2026-11-26T20:45:00" }, end: { dateTime: "2026-11-26T22:56:00" } }] });
  assert.equal((known.card().match(/class="in"/g) || []).length, 1);
  const refused = await open({ fail: true });
  await refused.act("cinema-add", "fox");
  assert.match(refused.card(), /role="alert"[\s\S]*not allowed/);
  assert.doesNotMatch(refused.card(), /class="in"/);
}));

test("the calendar's setting: the outings go to it too; without one, an administrator is led to it", at(NOW, async () => {
  const seen = { ...outings, can_add: false };
  const chosen = await open({ out: seen });
  await chosen.el._outingAction({ action: "outing-add", outing: "tales" });
  assert.deepEqual({ ...chosen.calls[0][2] }, { event: "tales", calendar: "calendar.family" });

  const none = { event_calendar: null, settings: { ...inventory.settings, event_calendar: "" } };
  const user = await open({ out: seen, inv: none, admin: false });
  assert.doesNotMatch(user.el.shadowRoot.innerHTML, /outing-add|cinema-add|event-settings/);
  const admin = await open({ out: seen, inv: none });
  assert.match(admin.card(), /event-settings/);
  const before = admin.read.length;
  globalThis.history ??= { replaceState() {} };
  await admin.el._outingAction({ action: "event-settings" });
  const html = admin.el.shadowRoot.innerHTML;
  assert.match(html, /data-setting="event_calendar"[^>]*><option value="" selected>Not chosen<\/option><option value="calendar.activities">Activities/);
  // A calendar nothing can be written in is not offered
  assert.doesNotMatch(html, /<option value="calendar.school_events"/);
  await admin.el._onChange({ target: { type: "select-one", dataset: { setting: "event_calendar" }, value: "calendar.family" } });
  assert.equal(admin.calls[0].event_calendar, "calendar.family");
  assert.equal(admin.el._eventCalendar(), "calendar.family");
  assert.ok(admin.read.length > before, "the calendar just chosen is read");
}));

test("drawn again only for a change, left with the panel", at(NOW, async () => {
  const { el, hass } = await open();
  let drawn = 0;
  const render = el._render;
  el._render = function (...args) {
    drawn++;
    render.apply(this, args);
  };
  for (let i = 0; i < 20; i++) hass.connection.pushFilms(structuredClone(cinemas));
  assert.equal(drawn, 0);
  hass.connection.pushFilms({ ...cinemas, cinemas: cinemas.cinemas.slice(1) });
  assert.equal(drawn, 1);
  el.disconnectedCallback();
  assert.equal(hass.connection.films, 0);
}));

test("what comes from outside is escaped, only https is linked or shown", at(NOW, async () => {
  const evil = '"><img src=x onerror=1>';
  const film = { id: evil, title: evil, poster: "javascript:alert(1)", genres: [evil], shows: [{ start: "2026-11-26T20:00:00", version: evil, url: "javascript:alert(1)" }] };
  const one = (f) => ({ cinemas: [{ code: evil, name: evil, days: { "2026-11-26": [f] } }] });
  const { card, el, act } = await open({ films: one(film) });
  assert.match(card(), /&lt;img/);
  assert.doesNotMatch(card(), /<img|href=/);
  await act("cinema-vote", evil);
  assert.doesNotMatch(el.shadowRoot.innerHTML, /<img src=x/);
  assert.match((await open({ films: one({ ...film, poster: "https://cinema.example/p.jpg" }) })).card(), /<img src="https:\/\/cinema.example\/p.jpg"/);
}));

test("the overview keeps one line, which opens the view; the question is on both", at(NOW, async () => {
  const { el } = await open({ out: outings, vote: votes.own });
  const html = () => el.shadowRoot.innerHTML;
  assert.match(html(), /data-view="outings">Outings<[\s\S]*card vote[\s\S]*card outings[\s\S]*card cinema/);
  el._view = "home";
  el._render();
  assert.match(html(), /card vote[\s\S]*data-view="outings"><span class="vic">[\s\S]*This weekend and at the cinema<\/b><span class="small muted">Outings: 6 · Films: 4 \(today\)/);
  assert.doesNotMatch(html(), /card outings|card cinema/);
  const films = (await open({ inv: { outings: null } })).el;
  films._view = "home";
  films._render();
  assert.match(films.shadowRoot.innerHTML, /<b>At the cinema<\/b><span class="small muted">Films: 4/);
  // Neither: no view, no line
  assert.doesNotMatch((await open({ films: null, inv: { outings: null, cinema: null } })).el.shadowRoot.innerHTML, /data-view="outings"/);
}));
