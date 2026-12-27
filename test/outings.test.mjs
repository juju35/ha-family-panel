// The outings of the weekend: which ones are shown, the vote they fill in, the calendar, the subscription.
import assert from "node:assert/strict";
import { test } from "node:test";
import { events, inventory, mockWS, NOW, outings, services, states, voteConnection, votes } from "../scripts/mock-states.mjs";
import { defined, fp } from "./load.mjs";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const open = async (seen = votes.none, out = outings, { fail = false, inv = {} } = {}) => {
  const el = new (defined.get("family-panel"))();
  const calls = [];
  const hass = {
    states,
    locale: { language: "en", time_format: "24" },
    user: { is_admin: true },
    themes: {},
    services,
    // Another place each time: what was received is kept from one panel to the next
    connection: voteConnection(seen, out),
    callWS: async (msg) => (msg.type.startsWith("family_panel/vote/") ? calls.push(msg) : msg.type === "family_panel/inventory" ? { ...inventory, outings: `calendar.place_${++places}`, event_calendar: null, ...inv } : mockWS(msg)),
    callApi: async (_m, path) => events[/^calendars\/([^?]+)/.exec(path)[1]] || [],
    callService: async (...args) => {
      if (fail) throw new Error("not allowed");
      calls.push(args);
    },
  };
  el.route = { path: "/outings" };
  el.hass = hass;
  await wait();
  const card = () => /<div class="card outings">[\s\S]*?(?=<div class="card |<\/main>)/.exec(el.shadowRoot.innerHTML)?.[0] || "";
  return { el, hass, calls, card, act: (action, id) => el._outingAction({ action, outing: id }), titles: () => [...card().matchAll(/data-outing="([^"]+)"/g)].map((m) => m[1]).filter((id, i, all) => all.indexOf(id) === i) };
};
let places = 0;
const at = (time, fn) => async () => {
  const real = Date.now;
  Date.now = () => time;
  try {
    await fn();
  } finally {
    Date.now = real;
  }
};
const ids = (...args) => fp.fpOutings(...args).list.map((o) => o.id);

test("the weekend: both days, then what is left of it", () => {
  const days = (iso) => fp.fpWeekend(Date.parse(iso));
  assert.deepEqual([...days("2026-11-26T12:00:00")], ["2026-11-28", "2026-11-29"]);
  assert.deepEqual([...days("2026-11-28T23:00:00")], ["2026-11-28", "2026-11-29"]);
  assert.deepEqual([...days("2026-11-29T08:00:00")], ["2026-11-29"]);
  assert.deepEqual([...days("2026-11-30T08:00:00")], ["2026-12-05", "2026-12-06"]);
});

test("those for children first in a family with some, one of each day in turn, the others last", () => {
  assert.deepEqual(ids(outings, NOW, { kids: true }), ["tales", "glass", "birds"]);
  assert.deepEqual(ids(outings, NOW, { kids: true, shown: 12 }), ["market", "maps-1", "tales", "concert", "glass", "birds"]);
  assert.deepEqual(ids(outings, NOW), ["market", "tales", "glass"]);
  assert.equal(fp.fpOutings(outings, NOW).total, 6);
  // Those in the question stay
  assert.deepEqual(ids(outings, NOW, { kids: true, keep: ["concert", "maps-1"] }), ["maps-1", "tales", "concert"]);
  // Over is out; begun is still there
  assert.deepEqual(ids(outings, Date.parse("2026-11-28T15:30:00"), { shown: 12 }), ["maps-1", "tales", "concert", "glass", "birds"]);
  assert.deepEqual(ids(null, NOW), []);
});

test("the card: day, time, place, distance and ages, the calendar's tick", at(NOW, async () => {
  const { card } = await open();
  assert.match(card(), /This weekend&#39;s outings[\s\S]*>6</);
  assert.match(card(), /Winter tales at the theatre<\/a><span class="small muted">Saturday, 15:00 · Village hall · 3 km · From 4 years/);
  assert.match(card(), /Sunday, 10:30 · Museum · 12\.4 km · 6 to 10 years/);
  assert.match(card(), /3 more/);
  assert.equal((card().match(/data-action="outing-add"/g) || []).length, 2);
  assert.match(card(), /class="in">[\s\S]*In the calendar/);
}));

test("no card without Sorties France, before its answer, or with nothing to come", at(NOW, async () => {
  for (const [out, inv] of [[outings, { outings: null }], [null, {}], [{ ...outings, outings: [] }, {}]]) {
    const { el, card } = await open(votes.none, out, { inv });
    assert.equal(card(), "");
    el._unwatchSources();
  }
}));

test("put to the vote: a question with this outing and the next ones, answered before the first starts", at(NOW, async () => {
  const { el, act, card, calls } = await open();
  await act("outing-vote", "birds");
  assert.equal(el._voteDraft.question, "What shall we do this weekend?");
  assert.deepEqual([...el._voteDraft.choices], ["Birds of the marsh · Sun 14:00", "Winter tales at the theatre · Sat 15:00", "Paper stained glass workshop · Sun 10:30"]);
  assert.equal(el._voteDraft.end, "2026-11-26T20:00");
  assert.equal((card().match(/data-action="outing-vote"[^>]*aria-pressed="true"/g) || []).length, 3);
  // Taken out, another put in its place; what is typed stays
  await act("outing-vote", "glass");
  el._voteInput({ dataset: { vote: "question" }, value: "Saturday or Sunday?" });
  await act("outing-more");
  await act("outing-vote", "market");
  assert.deepEqual([...el._voteDraft.choices], ["Birds of the marsh · Sun 14:00", "Winter tales at the theatre · Sat 15:00", "Farmers' market · Sat 09:00"]);
  assert.match(card(), /data-outing="glass" aria-pressed="false" disabled/);
  await el._voteAction({ action: "vote-send" });
  assert.equal(calls[0].type, "family_panel/vote/ask");
  assert.equal(calls[0].question, "Saturday or Sunday?");
  assert.equal(calls[0].choices.length, 3);
}));

test("the end of the question comes before the outing it is about", at(Date.parse("2026-11-28T09:10:00"), async () => {
  const { el, act } = await open();
  await act("outing-vote", "tales");
  assert.equal(el._voteDraft.end, "2026-11-28T14:00");
}));

test("no vote button while a question runs, nor for one person alone; back with its result", at(NOW, async () => {
  assert.doesNotMatch((await open(votes.own)).card(), /outing-vote/);
  assert.doesNotMatch((await open(votes.none, outings, { inv: { persons: ["person.alex"] } })).card(), /outing-vote/);
  assert.match((await open(votes.result)).card(), /outing-vote/);
}));

test("in the calendar: the action of Sorties France, the refusal said, no button without a calendar", at(NOW, async () => {
  const { act, calls } = await open();
  await act("outing-add", "tales");
  assert.deepEqual(calls[0].slice(0, 3), ["sorties_france", "add_to_calendar", { event: "tales" }]);
  assert.match(calls[0][3].entity_id, /^calendar\.place_/);
  const refused = await open(votes.none, outings, { fail: true });
  await refused.act("outing-add", "tales");
  assert.match(refused.card(), /role="alert"[\s\S]*not allowed/);
  assert.doesNotMatch((await open(votes.none, { ...outings, can_add: false })).card(), /outing-add/);
}));

test("drawn again only when something changes, left with the panel, there at once at the next visit", at(NOW, async () => {
  const inv = { outings: "calendar.kept" };
  const { el, hass } = await open(votes.none, outings, { inv });
  let drawn = 0;
  const render = el._render;
  el._render = function () {
    drawn++;
    render.call(this);
  };
  for (let i = 0; i < 50; i++) hass.connection.pushOutings(structuredClone(outings));
  assert.equal(drawn, 0);
  hass.connection.pushOutings({ ...outings, added: [] });
  assert.equal(drawn, 1);
  el.disconnectedCallback();
  assert.equal(hass.connection.outings, 0);
  // Nothing received yet by the next panel
  const again = await open(votes.none, null, { inv });
  assert.match(again.card(), /Winter tales/);
  again.el._unwatchSources();
}));

test("refused while Sorties France starts: asked again later, not at every state", at(NOW, async () => {
  const { el, hass, card } = await open(votes.none, null);
  let asked = 0;
  hass.connection.subscribeMessage = async (callback) => {
    asked++;
    callback(outings);
    return () => {};
  };
  await el._watchOutings();
  assert.equal(asked, 0);
  Date.now = () => NOW + 31000;
  await el._watchOutings();
  await el._watchOutings();
  assert.equal(asked, 1);
  assert.match(card(), /Winter tales/);
}));

test("what comes from outside is escaped, only an https page is linked", at(NOW, async () => {
  const evil = "<img src=x onerror=1>";
  const bad = { ...outings.outings[2], id: evil, title: evil, place: evil, url: "javascript:alert(1)", kind: evil };
  const { act, el, card } = await open(votes.none, { ...outings, outings: [bad] });
  assert.match(card(), /&lt;img/);
  assert.doesNotMatch(card(), /<img|href=/);
  await act("outing-vote", evil);
  assert.doesNotMatch(el.shadowRoot.innerHTML, /<img src=x/);
}));

test("ages", () => {
  const ages = (a, b) => fp.fpOutingAges({ age_min: a, age_max: b });
  assert.deepEqual([ages(null, null), ages(0, 99), ages(null, 99), ages(4, null), ages(6, 10), ages(null, 10), ages(18, null)], ["", "Everyone", "Everyone", "From 4 years", "6 to 10 years", "0 to 10 years", "Adults"]);
});

test("the filters, those of the cards of Sorties France: this weekend, children, types, distance", at(NOW, async () => {
  assert.deepEqual([[...fp.fpDistances(20)], [...fp.fpDistances(30)], [...fp.fpDistances(2)]], [[20, 10, 5, 2], [30, 20, 10, 5], [2]]);
  assert.deepEqual(ids(outings, NOW, { shown: 12, children: true }), ["maps-1", "tales", "glass", "birds"]);
  assert.deepEqual(ids(outings, NOW, { shown: 12, km: 5 }), ["market", "tales"]);
  assert.deepEqual(ids(outings, NOW, { shown: 12, weekend: false, kinds: ["cinema", "music"] }), ["concert", "film"]);
  const { el, act, card, titles } = await open();
  const pick = (action, arg) => el._outingAction({ action, arg });
  assert.match(card(), /class="chip sel" data-action="outing-filter" data-arg="weekend" aria-pressed="true"[\s\S]*Children[\s\S]*Types[\s\S]*20 km/);
  assert.doesNotMatch(card(), /outing-kind"/);
  // Past the weekend: another title, the filters stay, the top bar still tells the weekend
  await pick("outing-filter", "weekend");
  await act("outing-more");
  assert.match(card(), /<b>Outings<\/b><span class="small muted">7/);
  assert.match(card(), /Short films/);
  assert.match(el.shadowRoot.innerHTML, /class="pill ok"[^>]*><span>Outings: 6/);
  // The types: the ones without an outing under the other filters are dashed
  await pick("outing-kinds");
  await pick("outing-km");
  await pick("outing-km");
  assert.match(card(), /<span>5 km<\/span>/);
  assert.match(card(), /class="chip hollow" data-action="outing-kind" data-arg="music"/);
  await pick("outing-kind", "cinema");
  assert.deepEqual(titles(), ["film"]);
  assert.match(card(), /title="Types · Cinema"><span class="count">1</);
  await act("outing-vote", "film");
  assert.equal(el._voteDraft.question, "What shall we do?");
  await pick("outing-filter", "weekend");
  assert.match(card(), /class="empty">Nothing this weekend with these filters/);
  // Round the distances, back to all of them
  for (let i = 0; i < 2; i++) await pick("outing-km");
  assert.equal(el._outFilters().km, null);
}));

test("past a week, an outing tells its date", at(NOW, async () => {
  const far = { ...outings.outings.at(-1), id: "far", start: "2026-12-12T18:00:00", end: "2026-12-12T19:00:00" };
  const { el, card, act } = await open(votes.none, { ...outings, outings: [far] });
  await el._outingAction({ action: "outing-filter", arg: "weekend" });
  assert.match(card(), /Sat, Dec 12, 18:00/);
  await act("outing-vote", "far");
  assert.equal(el._voteDraft.choices[0], "Short films · Sat, Dec 12 18:00");
}));

test("every outing can be reached, a dozen more at a tap", at(NOW, async () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ ...outings.outings[2], id: `x${i}` }));
  const { el, card, act, titles } = await open(votes.none, { ...outings, outings: many });
  const seen = [titles().length];
  while (/outing-more/.test(card())) {
    await act("outing-more");
    seen.push(titles().length);
  }
  assert.deepEqual(seen, [3, 12, 24, 30]);
  // Another filter: from the start again
  await el._outingAction({ action: "outing-filter", arg: "weekend" });
  assert.equal(titles().length, 3);
}));

test("a distance picked is dropped once Sorties France looks less far", at(NOW, async () => {
  const { el, hass, card } = await open();
  await el._outingAction({ action: "outing-km" });
  assert.match(card(), /class="chip sel" data-action="outing-km"[^>]*>[\s\S]*?10 km/);
  hass.connection.pushOutings({ ...outings, radius: 5 });
  assert.match(card(), /class="chip" data-action="outing-km"[^>]*>[\s\S]*?5 km/);
}));
