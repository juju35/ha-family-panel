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
  el.route = { path: "/outings" };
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
  assert.match(card(), /The Fox and the Lighthouse<\/b><\/button><span class="small muted">The Lantern · 1 h 32 · Animation, Family · VF/);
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
  assert.deepEqual([...el._voteDraft.choices], ["Orbit Nine · Thu 21:15 VO, The Lantern", "Night Train · Fri 00:10 VF, The Lantern", ""]);
  // The two that start within an hour and a half are left out: they would cut the vote short
  assert.equal(el._voteDraft.end, "2026-11-26T20:00");
  await act("cinema-vote", "bakery");
  assert.equal(el._voteDraft.choices[2], "A Bakery in Winter · Thu 19:00 VF, The Lantern");
  assert.equal(el._voteDraft.end, "2026-11-26T18:10");
  await act("cinema-vote", "bakery");
  assert.deepEqual([el._voteDraft.choices[2], el._voteDraft.end], ["", "2026-11-26T20:00"]);
  await act("cinema-vote", "fox");
  await act("cinema-time", "fox", { show: "2026-11-26T20:30:00|VF" });
  assert.equal(el._voteDraft.choices[2], "The Fox and the Lighthouse · Thu 20:30 VF, The Lantern");
  assert.equal(el._voteDraft.end, "2026-11-26T19:30");
  // An end set by hand is kept
  el._voteInput({ dataset: { vote: "end" }, value: "2026-11-26T18:30" });
  await act("cinema-vote", "fox");
  assert.equal(el._voteDraft.end, "2026-11-26T18:30");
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
  assert.match(card(), /class="in"/);
  Date.now = () => NOW + 16 * 60000;
  await el._fetch();
  assert.doesNotMatch(card(), /class="in"/);
  Date.now = () => NOW;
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
  const film = { id: evil, title: evil, poster: "javascript:alert(1)", genres: evil, synopsis: evil, director: evil, cast: evil, original_title: `${evil}2`, countries: evil, release_date: evil, still_path: "javascript:alert(1)", trailer_youtube_id: evil, shows: [{ start: "2026-11-26T20:00:00", version: evil, url: "javascript:alert(1)" }] };
  const one = (f) => ({ cinemas: [{ code: evil, name: evil, days: { "2026-11-26": [f] } }] });
  const { card, el, act } = await open({ films: one(film) });
  assert.match(card(), /&lt;img/);
  assert.doesNotMatch(card(), /<img|href=/);
  const sheet = fp.fpFilmSheet(el.hass, one(film), one(film).cinemas, { id: evil, day: "2026-11-26", prices: true }, new Set(), NOW);
  assert.match(sheet, /&lt;img/);
  assert.doesNotMatch(sheet, /<img|javascript:|Invalid Date/);
  assert.equal((await open({ films: { cinemas: [{ code: "a", name: "a", days: { "20-bad": [film], '"><b>': [film], "2026-11-26": null } }] } })).card(), "");
  await act("cinema-vote", evil);
  assert.doesNotMatch(el.shadowRoot.innerHTML, /<img src=x/);
  assert.match((await open({ films: one({ ...film, poster: "https://cinema.example/p.jpg" }) })).card(), /<img src="https:\/\/cinema.example\/p.jpg"/);
}));

test("a tab of its own, with its top bar; Today keeps one line that opens it, no sub-tabs", at(NOW, async () => {
  const { el } = await open({ out: outings, vote: votes.tablet });
  const html = () => el.shadowRoot.innerHTML;
  for (const part of [/banner at-outings/, /The Fox and the/, />18:15</, /1 vote in progress/, /card vote[\s\S]*card outings[\s\S]*card cinema/]) assert.match(html().replace(/<style>[\s\S]*?<\/style>/, ""), part);
  assert.deepEqual([...html().matchAll(/class="tab[^"]*" role="tab"[^>]*data-tab="(\w+)"/g)].map((m) => m[1]), ["today", "agenda", "school", "meals", "chores", "outings", "library", "screens", "settings"]);
  el._openTab("today");
  assert.match(html(), /card vote[\s\S]*data-action="open-outings"><span class="vic">[\s\S]*This weekend and at the cinema<\/b><span class="small muted">Outings: 6 · Films: 4 \(today, The Lantern\)/);
  assert.doesNotMatch(html(), /card outings|card cinema|class="fp-tools"/);
  await el._outingAction({ action: "open-outings" });
  assert.equal(el._tab, "outings");
  const films = (await open({ inv: { outings: null } })).el;
  assert.match(films.shadowRoot.innerHTML, /class="pill ok"[^>]*><span>Films: 4</);
  films._openTab("today");
  assert.match(films.shadowRoot.innerHTML, /<b>At the cinema<\/b><span class="small muted">Films: 4/);
  // Nothing to come: said so; neither set up: no tab
  assert.match((await open({ films: { cinemas: [] } })).el.shadowRoot.innerHTML, /pill idle[\s\S]*card empty">Nothing to suggest/);
  assert.doesNotMatch((await open({ films: null, inv: { outings: null, cinema: null } })).el.shadowRoot.innerHTML, /data-tab="outings"|open-outings/);
}));

test("a vote ends before a film about to start; two versions at the same time are told apart", at(NOW, async () => {
  const day = (shows) => ({ zone: cinemas.zone, cinemas: [{ code: "a", name: "The Lantern", days: { "2026-11-26": [{ id: "f", title: "Film", shows }] } }] });
  const soon = await open({ films: day([{ start: "2026-11-26T17:55:00", version: "VF" }]) });
  await soon.act("cinema-vote", "f");
  assert.equal(soon.el._voteDraft.end, "2026-11-26T17:55");
  const both = await open({
    films: day([{ start: "2026-11-26T20:00:00", version: "VF" }, { start: "2026-11-26T20:00:00", version: "VO" }]),
    planned: [{ summary: "Film", start: { dateTime: "2026-11-26T20:00:00" }, description: "VO\nhttps://cinema.example" }],
  });
  assert.doesNotMatch(both.card(), /class="in"/);
  await both.act("cinema-time", "f", { show: "2026-11-26T20:00:00|VO" });
  assert.match(both.card(), /class="in"/);
  await both.act("cinema-vote", "f");
  assert.equal(both.el._voteDraft.choices[0], "Film · Thu 20:00 VO, The Lantern");
  // A calendar that cannot be read any more: what was known stays
  both.hass.callApi = async () => {
    throw new Error("503");
  };
  await both.el._fetch();
  assert.match(both.card(), /class="in"/);
}));

test("the sheet of a film: the same as on the cinema's own cards", () => {
  const hass = { locale: { language: "en", time_format: "24" } };
  const sheet = (at, liked = new Set()) => fp.fpFilmSheet(hass, cinemas, cinemas.cinemas, { id: "fox", day: "2026-11-26", prices: true, ...at }, liked, NOW);
  const html = sheet();
  for (const part of [/<h2 id="sheet-title">The Fox and the Lighthouse</, /Le Renard et le Phare/, /Directed by Robin Sample/, /France · Nov 18, 2026 · 1 h 32<i>Animation, Family</, /<b>3\.9<\/b><span>\/5</, /<b>7\.4<\/b><span>\/10</, /Synopsis/, /Cast<\/h3><p>Lou Example/, /Showings \(4\)/])
    assert.match(html, part);
  assert.match(html, /class="slot hot" href="https:\/\/cinema\.example\/book\/2026-11-26-1815"[^>]*><b>18:15<\/b><span>VF</);
  // The other cinemas say so too
  assert.match(html, /Harbour Cinema[\s\S]*5 km · Sampletown[\s\S]*No showing that day/);
  assert.match(sheet({ day: "2026-11-28" }), /<b>14:00<\/b>/);
  assert.match(sheet({}, new Set(["P0002"])), /class="like on" data-action="like" data-arg="P0002" aria-pressed="true" title="Remove Harbour Cinema/);
  // No longer listed
  assert.equal(sheet({ id: "over" }), null);
});

test("a question begun empty follows the film put in it; its end set by hand stays", at(NOW, async () => {
  const { el, act } = await open();
  await el._voteAction({ action: "vote-new" });
  assert.equal(el._voteDraft.end, "2026-11-26T20:00");
  await act("cinema-vote", "fox");
  assert.equal(el._voteDraft.end, "2026-11-26T18:10");
  await act("cinema-vote", "fox");
  assert.equal(el._voteDraft.end, "2026-11-26T20:00");
  el._voteInput({ dataset: { vote: "end" }, value: "2026-11-26T19:00" });
  await act("cinema-vote", "fox");
  assert.equal(el._voteDraft.end, "2026-11-26T19:00");
}));

test("the same film at the same time in two cinemas: only the one in the calendar is ticked", at(NOW, async () => {
  const day = { "2026-11-26": [{ id: "f", title: "Film", shows: [{ start: "2026-11-26T20:00:00", version: "VF" }] }] };
  const films = { zone: cinemas.zone, cinemas: [{ code: "a", name: "The", days: day }, { code: "b", name: "The Lantern", days: day }] };
  const { el, card } = await open({ films, planned: [{ summary: "Film", start: { dateTime: "2026-11-26T20:00:00" }, location: "The Lantern, Sampletown" }] });
  assert.doesNotMatch(card(), /class="in"/);
  el._cineAt = { cinema: "b" };
  el._render();
  assert.match(card(), /class="in"/);
}));

test("the times are those of the cinema, wherever the browser is", at(Date.parse("2026-11-26T16:40:00Z"), async () => {
  const films = { zone: "Pacific/Auckland", cinemas: [{ code: "a", name: "Far", days: { "2026-11-27": [{ id: "f", title: "Film", shows: [{ start: "2026-11-27T20:30:00+13:00", version: "VF" }] }], "2026-11-28": [{ id: "f", title: "Film", shows: [{ start: "2026-11-28T09:00:00+13:00", version: "VF" }] }] } }] };
  const { el, act, card } = await open({ films });
  assert.match(card(), /data-day="2026-11-27">Today<[\s\S]*data-day="2026-11-28">Tomorrow<[\s\S]*>20:30</);
  await act("cinema-vote", "f");
  assert.equal(el._voteDraft.choices[0], "Film · Fri 20:30 VF, Far");
  const sheet = fp.fpFilmSheet(el.hass, films, films.cinemas, { id: "f", day: "2026-11-27", prices: true }, new Set(), Date.now());
  assert.match(sheet, /class="day on"[^>]*>Fri<br>Nov 27<[\s\S]*<b>20:30<\/b>/);
}));

test("the favourites: saved over the list just read, never over one that cannot be", at(NOW, async () => {
  const { el, hass } = await open();
  let saved = { favorites: ["P0002", "elsewhere"], other: 1 };
  let down = false;
  hass.callWS = async (msg) => {
    if (down) throw new Error("lost");
    if (msg.type === "frontend/set_user_data") saved = msg.value;
    return { value: saved };
  };
  // Two hearts at once, over a list the panel did not know
  el._toggleLiked("P0001");
  await el._toggleLiked("P0003");
  assert.deepEqual(saved, { favorites: ["P0002", "elsewhere", "P0001", "P0003"], other: 1 });
  assert.deepEqual([...el._liked], saved.favorites);
  down = true;
  await el._toggleLiked("P0001");
  assert.ok(el._liked.has("P0001"), "shown as saved");
  assert.equal(saved.favorites.length, 4);
  // Two at once, both refused: neither stays
  el._toggleLiked("new1");
  await el._toggleLiked("new2");
  assert.deepEqual([...el._liked], saved.favorites);
}));

test("while the sources have yet to answer: said so, then what they have, or nothing", at(NOW, async () => {
  const { el, hass } = await open({ inv: { cinema: null } });
  const waits = () => /pill idle"[^>]*><span>Loading<[\s\S]*card empty">Loading</.test(el.shadowRoot.innerHTML);
  // One that never answers, then one that refuses
  let refuse;
  hass.connection.subscribeMessage = () => new Promise((_, no) => (refuse = no));
  el._unwatchSources();
  el._inv = { ...el._inv, cinema: "sensor.silent", outings: null };
  el._watchSources();
  el._render();
  assert.ok(waits());
  refuse({ code: "unknown_command" });
  await wait();
  const none = () => assert.match(el.shadowRoot.innerHTML, /card empty">Nothing to suggest/);
  none();
  // Asked again: still said so meanwhile
  Date.now = () => NOW + 31000;
  el._watchSources();
  el._render();
  none();
}));

test("the marquee tells the day of a film that is not today; every film can be reached", at(NOW, async () => {
  const film = (i) => ({ id: `${i}`, title: `Film ${i}`, shows: [{ start: "2026-11-28T14:00:00", version: "VF" }] });
  const { el, act, card } = await open({ films: { zone: cinemas.zone, cinemas: [{ code: "a", name: "The Lantern", days: { "2026-11-28": Array.from({ length: 20 }, (_, i) => film(i)) } }] } });
  assert.match(el.shadowRoot.innerHTML, /<text[^>]*>Sat 14:00<\/text>/);
  await act("cinema-more");
  await act("cinema-more");
  assert.equal((card().match(/class="ftitle"/g) || []).length, 20);
  assert.doesNotMatch(card(), /cinema-more/);
}));
