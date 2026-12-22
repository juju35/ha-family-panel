import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../src/family-panel/school.js", import.meta.url), "utf8");
function fixture() {
  const calls = [];
  const fetch = async (url) => {
    calls.push(url);
    const results = [{ description: "Pont de l'Ascension", population: "-", start_date: "2027-05-06T22:00:00Z", end_date: "2027-05-06T22:00:00Z" }];
    return { ok: true, json: () => url.includes("education") ? { results } : { "2027-05-06": "Ascension" } };
  };
  const resolve = runInNewContext(source.replace("export function", "function") + "\nschoolNotice", { fetch, AbortSignal });
  const states = { "calendar.france": { state: "off" }, "calendar.school": { state: "off" } };
  const view = { _config: { school_calendar: "calendar.school", school_academy: "Rennes" },
    _hass: { states }, _render() {} };
  const run = async (date, family = false) => {
    resolve(view, family, new Date(date + "T12:00Z"));
    await view._schoolResult.ready;
    return view._closure?.full;
  };
  return { view, states, calls, run };
}

test("active and inactive HA calendars override the API, including when both overlap", async () => {
  const { view, states, calls, run } = fixture();
  states["calendar.school"] = { state: "on", attributes: { message: "Vacances de Noël" } };
  states["calendar.france"] = { state: "on", attributes: { message: "Noël" } };
  assert.equal(await run("2026-12-25"), "Jour férié · Noël · Vacances de Noël");
  assert.equal(view._closure.text, "Vacances de Noël");
  assert.equal(view._closure.scene, "christmas");
  states["calendar.school"].state = states["calendar.france"].state = "off";
  assert.equal(await run("2027-05-07"), undefined);
  assert.equal(calls.length, 0);
});

test("independent cached fallbacks, inclusive local dates and reopening", async () => {
  const { states, calls, run, view } = fixture();
  delete states["calendar.school"];
  states["calendar.france"].state = "unavailable";
  assert.equal(await run("2027-05-06", true), "Jour férié · Ascension");
  assert.equal(view._schoolClosedTomorrow, true);
  assert.equal(await run("2027-05-07"), "Pont de l'Ascension");
  assert.equal(view._closure.scene, "flags");
  assert.equal(await run("2027-05-08"), undefined);
  assert.equal(calls.length, 2);
});

test("HA all-day event ends exclusively and overrides tomorrow's timetable", async () => {
  const { view, run, calls } = fixture();
  view._hass.callApi = async (_, url) => url.includes("calendar.school") ?
    [{ start: { date: "2027-05-07" }, end: { date: "2027-05-08" } }] : [];
  await run("2027-05-06", true);
  assert.equal(view._schoolClosedTomorrow, true);
  await run("2027-05-07", true);
  assert.equal(view._schoolClosedTomorrow, false);
  assert.equal(calls.length, 0);
});

test("every break has the picture of its season", async () => {
  const { view, states, run } = fixture();
  for (const [message, scene, date] of [
    ["Vacances de la Toussaint", "autumn", "2026-10-20"], ["Vacances de Noël", "christmas", "2026-12-22"],
    ["Vacances d'Hiver", "winter", "2027-02-15"], ["Vacances de Printemps", "spring", "2027-04-15"],
    ["Vacances d'Été", "summer", "2027-07-20"], ["Pont de l'Ascension", "flags", "2027-05-07"],
    ["", "autumn", "2026-10-21"], ["", "summer", "2027-08-03"],
  ]) {
    states["calendar.school"] = { state: "on", attributes: { message } };
    await run(date);
    assert.equal(view._closure.scene, scene, message || date);
  }
});
