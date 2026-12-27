// The page does not move when the panel is drawn again (needs `npm run build`; skipped without Chromium): scrolled down
// on Today, it stays there when a vote comes in or a state changes, and a question being typed keeps its field. Without
// the browser's scroll anchoring, which hides a jump in Chromium.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { cinemas, inventory, NOW, outings, poster, services, states, votes } from "../scripts/mock-states.mjs";

let browser = null;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
} catch {}
after(() => browser?.close());

test("a redraw keeps the scroll position and the field being typed", { skip: !browser && "no Chromium" }, async () => {
  const page = await browser.newPage({ viewport: { width: 420, height: 500 } });
  await page.clock.setFixedTime(NOW);
  const js = readFileSync(new URL("../custom_components/family_panel/frontend/family-panel.js", import.meta.url), "utf8");
  await page.route("http://ha.test/**", (r) =>
    r.request().url().endsWith(".js") ? r.fulfill({ contentType: "text/javascript", body: js }) : r.fulfill({ contentType: "text/html", body: "<!doctype html><body style='margin:0;overflow-anchor:none'></body>" }),
  );
  await page.route("https://cinema.example/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: poster("fox") }));
  await page.goto("http://ha.test/");
  await page.addScriptTag({ url: "/family-panel.js", type: "module" });
  const out = await page.evaluate(
    async ({ cinemas, inventory, outings, services, states, votes }) => {
      const frames = async (n) => {
        while (n--) await new Promise(requestAnimationFrame);
      };
      let push;
      let pushOutings;
      let pushFilms;
      const hass = {
        states,
        services,
        locale: { language: "en" },
        user: {},
        themes: {},
        callWS: async (m) => (m.type === "family_panel/inventory" ? inventory : { items: [] }),
        callApi: async () => [],
        callService: async () => {},
        connection: {
          subscribeMessage: async (cb, message) => {
            if (message.type === "sorties_france/subscribe") {
              pushOutings = cb;
              cb(outings);
              return () => {};
            }
            if (message.type === "cinema_showtimes/subscribe") {
              pushFilms = cb;
              cb(cinemas);
              return () => {};
            }
            push = cb;
            cb(votes.tablet);
            return () => {};
          },
        },
      };
      const el = document.createElement("family-panel");
      el.route = { path: "/outings" };
      document.body.appendChild(el);
      el.hass = hass;
      await frames(20);
      const inside = (s) => el.shadowRoot.querySelector(s);
      const out = [];
      // The page is written in place: a node carries a mark that no markup has, gone once it is written again.
      const mark = (node) => {
        node.setAttribute("data-was", "");
        return node;
      };
      const marked = (node) => node.hasAttribute("data-was");
      const at = async (name, change) => {
        await frames(3);
        const before = window.scrollY;
        const main = mark(inside("main"));
        await change();
        await frames(4);
        out.push({ name, redrawn: inside("main") === main && !marked(main), before, after: window.scrollY });
      };
      window.scrollTo(0, 420);
      // The same heights before and after: another count, another state
      await at("a vote", () => push({ ...votes.tablet, vote: { ...votes.tablet.vote, counts: [1, 2, 0], votes: { "person.alex": 1, "person.noe": 1, "person.parent_1": 0 } } }));
      await at("a state", () => (el.hass = { ...hass, states: { ...states, "person.alex": { ...states["person.alex"], last_updated: "2026-11-26T16:01:00Z" } } }));
      await at("a face", () => inside('[data-person="person.noe"]').click());
      // An outing added from another screen: its button becomes a tick
      await at("an outing added", () => pushOutings({ ...outings, added: ["glass", "tales"] }));
      // Another time picked for a film, a film added to the calendar, one whose length changed
      await at("a showing", () => inside('[data-film="fox"][aria-pressed="false"][data-action="cinema-time"]').click());
      await at("a film added", () => inside('[data-action="cinema-add"]').click());
      await at("the films", () => pushFilms(JSON.parse(JSON.stringify(cinemas).replace('"runtime":92', '"runtime":95'))));
      // The sheet of a film: the page under it stays, is drawn once it is closed, and the focus comes back
      const under = mark(inside("main"));
      const place = window.scrollY;
      inside('.ftitle[data-film="fox"]').click();
      await frames(4);
      const sheet = () => [...el.shadowRoot.children].at(-1).shadowRoot?.querySelector("dialog");
      const film = { open: sheet().open, wide: sheet().getBoundingClientRect().width === window.innerWidth };
      sheet().scrollTop = 200;
      const kept = sheet().scrollTop;
      const days = () => sheet().querySelectorAll('[data-action="sheet-day"]');
      days()[2].focus({ preventScroll: true });
      days()[2].click();
      film.day = days()[2].className;
      film.kept = kept > 0 && sheet().scrollTop === kept;
      film.focus = el.shadowRoot.activeElement.shadowRoot.activeElement === days()[2];
      pushOutings({ ...outings, added: [] });
      await frames(4);
      film.still = inside("main") === under && marked(under);
      sheet().dispatchEvent(new Event("cancel", { cancelable: true }));
      await frames(4);
      Object.assign(film, { closed: !sheet(), drawn: !marked(under), back: el.shadowRoot.activeElement?.dataset.film, moved: window.scrollY - place });
      // The list of the cinemas, open: what comes waits for it
      const list = mark(inside("select[data-cinema]"));
      list.focus({ preventScroll: true });
      pushFilms(cinemas);
      await frames(4);
      const opened = inside("select[data-cinema]") === list && marked(list);
      list.blur();
      await new Promise((r) => setTimeout(r, 400));
      const drawnAfter = !marked(list);
      window.scrollTo(0, 1e6);
      await at("the end of the page", () => push(votes.tablet));
      push(votes.none);
      await frames(4);
      // Chosen for the vote, one after the other: once the form is open, nothing moves
      inside('[data-action="outing-vote"][data-outing="tales"]').click();
      await frames(4);
      window.scrollTo(0, Math.max(200, window.scrollY));
      const width = () => Math.round(inside('[data-outing="tales"][data-action="outing-vote"]').getBoundingClientRect().width);
      const widths = [width()];
      await at("an outing taken out of the question", () => inside('[data-outing="tales"][data-action="outing-vote"]').click());
      widths.push(width());
      inside('[data-action="vote-cancel"]').click();
      await frames(4);
      window.scrollTo(0, 60);
      await frames(4);
      await at("the form", () => inside('[data-action="vote-new"]').click());
      const field = mark(inside('[data-vote="question"]'));
      field.value = "Film";
      field.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      el.hass = { ...hass, states: { ...states, "person.alex": { ...states["person.alex"], last_updated: "2026-11-26T16:02:00Z" } } };
      const typing = { focused: el.shadowRoot.activeElement === field, same: inside('[data-vote="question"]') === field };
      field.blur();
      await new Promise((r) => setTimeout(r, 400));
      return { out, film, opened, drawnAfter, widths, typing, kept: inside('[data-vote="question"]').value, redrawn: !marked(field) };
    },
    { cinemas, inventory, outings, services, states, votes },
  );
  // The same on a wide page, where the panel lays things out in columns
  await page.setViewportSize({ width: 1000, height: 700 });
  const wide = await page.evaluate(() => Math.round(document.querySelector("family-panel").shadowRoot.querySelector('[data-action="outing-vote"]').getBoundingClientRect().width));
  assert.ok(wide > 60 && wide < 150, `${wide} px`);
  for (const step of out.out) {
    // A state only read again shows nothing new: the page is left as it is
    assert.equal(step.redrawn, step.name !== "a state", step.name);
    assert.ok(step.before > 0, `${step.name}: on a scrolled page`);
    assert.equal(step.after, step.before, step.name);
  }
  assert.deepEqual(out.film, { open: true, wide: true, day: "day on", kept: true, focus: true, still: true, closed: true, drawn: true, back: "fox", moved: 0 });
  assert.deepEqual([out.opened, out.drawnAfter], [true, true]);
  // One label over the other: the button keeps its width, the one of its longest label
  assert.equal(out.widths[0], out.widths[1]);
  assert.ok(out.widths[0] < 150, `${out.widths[0]} px`);
  assert.deepEqual(out.typing, { focused: true, same: true });
  assert.equal(out.kept, "Film");
  assert.ok(out.redrawn, "what came while typing is drawn once the field is left");
});
