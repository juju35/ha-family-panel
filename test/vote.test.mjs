// The family's vote: what is shown of the integration's answer, the card in its states, the actions, a question typed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { events, mockWS, NOW, services, states, voteConnection, votes } from "../scripts/mock-states.mjs";
import { defined, fp } from "./load.mjs";

const open = async (seen) => {
  const el = new (defined.get("family-panel"))();
  const calls = [];
  const hass = {
    states,
    locale: { language: "en", time_format: "24" },
    user: { is_admin: true },
    themes: {},
    services,
    connection: voteConnection(seen),
    callWS: async (msg) => (msg.type.startsWith("family_panel/vote/") ? calls.push(msg) : mockWS(msg)),
    callApi: async (_m, path) => events[/^calendars\/([^?]+)/.exec(path)[1]] || [],
    callService: async () => {},
  };
  el.route = { path: "/today" };
  el.hass = hass;
  await new Promise((r) => setTimeout(r, 20));
  return { el, hass, calls, html: () => el.shadowRoot.innerHTML, card: () => /<div class="card vote[\s\S]*?(?=<div class="card">)/.exec(el.shadowRoot.innerHTML)?.[0] || "" };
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

test("the shares, the winner, a tie and who is missing", () => {
  const v = fp.fpVote(votes.own, NOW);
  assert.deepEqual(v.options.map((o) => o.pct), [67, 33, 0]);
  assert.deepEqual(v.winners, [0]);
  assert.deepEqual(v.missing, ["person.parent_2"]);
  assert.equal(v.waits, false);
  assert.equal(fp.fpVote(votes.tablet, NOW).waits, true);
  assert.equal(fp.fpVote({ ...votes.own, me: "person.parent_2" }, NOW).waits, true);
  const tie = { ...votes.own, vote: { ...votes.own.vote, counts: [1, 1, 0] } };
  assert.deepEqual(fp.fpVote(tie, NOW).winners, [0, 1]);
  // A result stays a day
  assert.ok(fp.fpVote(votes.result, NOW));
  assert.equal(fp.fpVote(votes.result, NOW + 25 * 36e5), null);
  assert.equal(fp.fpVote(votes.none, NOW), null);
});

test("a new question: its end by default, and when it can be asked", () => {
  assert.equal(new Date(fp.fpVoteEnd(new Date("2026-11-26T10:00:00").getTime())).getDate(), 26);
  assert.equal(new Date(fp.fpVoteEnd(new Date("2026-11-26T19:30:00").getTime())).getDate(), 27);
  const draft = { question: "Film?", choices: ["A", "B", ""], end: "2026-11-26T20:00" };
  assert.ok(fp.fpVoteReady(draft, NOW));
  for (const bad of [{ question: " " }, { choices: ["A", "", ""] }, { choices: ["A", " a ", ""] }, { end: "2026-11-26T12:00" }, { end: "" }])
    assert.ok(!fp.fpVoteReady({ ...draft, ...bad }, NOW), JSON.stringify(bad));
});

test("on one's own phone: one's choice, who is missing, no row of faces to pick", at(NOW, async () => {
  const { card, html } = await open(votes.own);
  assert.match(card(), /Which film tonight\?[\s\S]*Asked by Alex, until 20:00[\s\S]*3 of 4 voted/);
  assert.match(card(), /class="vopt mine"[^>]*data-choice="0"/);
  assert.doesNotMatch(card(), /Who is voting/);
  assert.match(card(), /hasn&#39;t voted yet/);
  // This user has voted: the header goes back to what is to handle
  assert.match(html(), /to handle/);
}));

test("on the shared tablet: the first who has not voted, then their choice", at(NOW, async () => {
  const { el, calls, card, html } = await open(votes.tablet);
  assert.match(card(), /Who is voting\?/);
  assert.match(card(), /class="vface sel" data-action="vote-who" data-person="person.parent_2"/);
  assert.match(html(), /class="pill vote"[\s\S]*1 vote in progress/);
  await el._voteAction({ action: "vote-cast", choice: "2" });
  await el._voteAction({ action: "vote-who", person: "person.noe" });
  await el._voteAction({ action: "vote-cast", choice: "0" });
  assert.deepEqual(calls.map((c) => [c.person, c.choice]), [["person.parent_2", 2], ["person.noe", 0]]);
}));

test("the result, no question, and nothing without the integration's answer or a second person", at(NOW, async () => {
  assert.match((await open(votes.result)).card(), /Which film tonight\?[\s\S]*The Fox and the Moon[\s\S]*3 of 4 voted/);
  const { el, card } = await open(votes.none);
  assert.match(card(), /A question for the family\?[\s\S]*data-action="vote-new"/);
  el._inv = { ...el._inv, persons: ["person.alex"] };
  el._render();
  assert.equal(card(), "");
  assert.equal((await open(null)).card(), "");
}));

test("text typed by the family is escaped", at(NOW, async () => {
  const vote = { ...votes.own.vote, question: "<img src=x onerror=1>", choices: ["<b>", "B", "C"] };
  const { html } = await open({ ...votes.own, vote });
  assert.doesNotMatch(html(), /<img src=x|<b><\/span>/);
}));

test("ending asks first; asking sends the trimmed choices", at(NOW, async () => {
  const running = await open(votes.own);
  await running.el._voteAction({ action: "vote-end" });
  assert.equal(running.calls.length, 0);
  assert.match(running.html(), /End the vote now\?/);
  await running.el._voteAction({ action: "vote-end", confirmed: "1" });
  assert.deepEqual(running.calls, [{ type: "family_panel/vote/end", vote: "v1" }]);
  const { el, calls } = await open(votes.none);
  await el._voteAction({ action: "vote-new" });
  el._voteInput({ dataset: { vote: "question" }, value: " Film? " });
  el._voteInput({ dataset: { vote: "0" }, value: "A " });
  el._voteInput({ dataset: { vote: "2" }, value: "B" });
  await el._voteAction({ action: "vote-send" });
  assert.deepEqual([calls[0].question, calls[0].choices], ["Film?", ["A", "B"]]);
  assert.equal(el._voteDraft, null);
}));

test("drawn again only when the answer changes, never under someone typing; unsubscribed when the panel leaves", at(NOW, async () => {
  const { el, hass } = await open(votes.own);
  let draws = 0;
  const render = el._render;
  el._render = function () {
    draws++;
    return render.call(this);
  };
  for (let i = 0; i < 50; i++) hass.connection.push(structuredClone(votes.own));
  assert.equal(draws, 0);
  hass.connection.push(votes.tablet);
  assert.equal(draws, 1);
  el.shadowRoot.activeElement = { dataset: { vote: "question" } };
  hass.connection.push(votes.own);
  assert.equal(draws, 1);
  assert.ok(el._late);
  el.shadowRoot.activeElement = null;
  el._refresh();
  assert.equal(draws, 2);
  assert.equal(hass.connection.subscriptions, 1);
  el._unwatchVote();
  assert.equal(hass.connection.subscriptions, 0);
}));
