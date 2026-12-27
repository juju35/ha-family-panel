// Renders the sidebar panel with mock data (scripts/mock-states.mjs) and saves the README screenshots.
// Usage: npm run screenshots (CHROMIUM_PATH=/path/to/chrome to use an installed browser)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { cinemas, eventsBetween, inventory, libraryLists, mealplan, NOW, outings, poster, services, states, todos, votes } from "./mock-states.mjs";
import { writeIfChanged } from "./screenshot-write.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const frontend = `${root}custom_components/family_panel/frontend/`;
// The panel is an ES module served from a fake origin whose /family_panel/ files come from the repository.
const ORIGIN = "http://ha.test";

const THEMES = {
  light: {
    "--primary-background-color": "#f2f0f7",
    "--secondary-background-color": "#ececec",
    "--card-background-color": "#ffffff",
    "--primary-text-color": "#1f2328",
    "--secondary-text-color": "#5b6470",
    "--divider-color": "rgba(0,0,0,.12)",
  },
  dark: {
    "--primary-background-color": "#111111",
    "--secondary-background-color": "#282828",
    "--card-background-color": "#1c1c1c",
    "--primary-text-color": "#e1e1e1",
    "--secondary-text-color": "#a0a6b2",
    "--divider-color": "rgba(225,225,225,.14)",
  },
};

// Every capture (panel-library.png, panel-library-dark.png, panel-library-todo.png, panel-library-todo-dark.png…), light and dark: each tab the README shows, at a desktop width
export const shots = ["panel-today", "panel-school", "panel-library", "panel-agenda", "panel-meals", "panel-chores", "panel-screens", "panel-settings"].flatMap((file) => [
  { file, tab: file.slice(6), theme: "light", width: 1280 },
  { file: `${file}-dark`, tab: file.slice(6), theme: "dark", width: 1280 },
]).concat(
  // The Library tab fed by one to-do list per child, no library integration
  ["light", "dark"].map((theme) => ({ file: `panel-library-todo${theme === "dark" ? "-dark" : ""}`, tab: "library", theme, width: 1280, library: libraryLists })),
).concat(["phone", "phone-tall"].flatMap((file) => ["light", "dark"].map((theme) => ({ file: `${file}${theme === "dark" ? "-dark" : ""}`, tab: "today", theme, width: 390, height: 520, phone: file === "phone-tall" ? "tall" : "normal" })))).concat(
  // The top bar alone during each school closure
  Object.entries({ "header-autumn": "Autumn holidays", "header-christmas": "Christmas holidays", "header-winter": "Winter holidays", "header-spring": "Spring holidays", "header-summer": "Summer holidays", "header-public-holiday": "Armistice Day" }).flatMap(([name, closure]) =>
    ["light", "dark"].map((theme) => ({ file: `${name}${theme === "dark" ? "-dark" : ""}`, tab: "today", theme, width: 1280, height: 90, closure, public: name === "header-public-holiday" })),
  ),
);

// The family's vote, the card alone: panel-vote (one's own phone), panel-vote-tablet, panel-vote-result, panel-vote-ask
for (const [file, vote, card = {}] of [["panel-vote", "own"], ["panel-vote-tablet", "tablet"], ["panel-vote-result", "result"], ["panel-vote-ask", "none", { ask: true }]])
  for (const theme of ["light", "dark"]) shots.push({ file: `${file}${theme === "dark" ? "-dark" : ""}`, tab: "today", theme, width: 560, vote, card });

// The outings of the weekend, the card alone; then with the question they fill in, the vote's card above
for (const [file, ask] of [["panel-outings", false], ["panel-outings-vote", true]])
  for (const theme of ["light", "dark"]) shots.push({ file: `${file}${theme === "dark" ? "-dark" : ""}`, tab: "outings", theme, width: 620, card: { outings: true, vote: ask } });

// The Outings tab
for (const theme of ["light", "dark"]) shots.push({ file: `panel-outings-view${theme === "dark" ? "-dark" : ""}`, tab: "outings", theme, width: 1280 });

// The outings filtered by type
for (const theme of ["light", "dark"]) shots.push({ file: `panel-outings-types${theme === "dark" ? "-dark" : ""}`, tab: "outings", theme, width: 620, card: { outings: true, kinds: true } });

// The films of the day at the cinema, the card alone
for (const theme of ["light", "dark"]) shots.push({ file: `panel-cinema${theme === "dark" ? "-dark" : ""}`, tab: "outings", theme, width: 620, card: { cinema: true } });

// The sheet of a film, on the whole screen
for (const theme of ["light", "dark"]) shots.push({ file: `panel-film${theme === "dark" ? "-dark" : ""}`, tab: "outings", theme, width: 1280, height: 800, film: true });

// The two calendars the top bar reads, both known so that no capture asks open data
const closureStates = (s) =>
  Object.fromEntries(["calendar.vacances_scolaires", "calendar.france"].map((id) => {
    const on = !!s.closure && (id === "calendar.france") === s.public;
    return [id, { entity_id: id, state: on ? "on" : "off", attributes: on ? { message: s.closure, end_time: "2099-01-01 00:00:00" } : {} }];
  }));

const pageHtml = (theme, width) => `<!doctype html><html><head><meta charset="utf-8">
<style>
  :root { --primary-color: #03a9f4; ${Object.entries(THEMES[theme])
    .map(([k, v]) => `${k}:${v};`)
    .join("")} }
  body { margin: 0; background: var(--primary-background-color); color: var(--primary-text-color);
         font-family: Roboto, "Segoe UI", Helvetica, Arial, sans-serif; width: ${width}px; }
</style></head><body><div id="root"></div></body></html>`;

// --disable-partial-raster: a repaint redraws whole tiles. With partial raster, only the changed area of a tile is
// redrawn over its previous content, so anti-aliased edges depended on the frames drawn before (CI timing).
const browser = await chromium.launch({ args: ["--disable-partial-raster"], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });

async function open(s) {
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: s.width, height: s.film ? s.height : s.card?.cinema ? 1700 : s.card?.vote ? 1300 : s.tab === "today" && !s.card && !s.height ? 1240 : s.tab === "library" ? 1040 : 900 } });
  await page.clock.setFixedTime(NOW);
  page.on("pageerror", (err) => console.error(`${s.file}: ${err.message}`));
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/family_panel/") && path.endsWith(".js"))
      return route.fulfill({ contentType: "text/javascript", body: readFileSync(`${frontend}${path.slice(14)}`, "utf8") });
    if (path.startsWith("/family_panel/i18n/")) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: "text/html", body: pageHtml(s.theme, s.width) });
  });
  await page.route("https://cinema.example/*.svg", (route) => route.fulfill({ contentType: "image/svg+xml", body: poster(new URL(route.request().url()).pathname.slice(1, -4)) }));
  await page.goto(`${ORIGIN}/`);
  await page.addScriptTag({ url: "/family_panel/family-panel.js", type: "module" });
  await page.evaluate(
    async ({ s, states, inventory, todos, events, mealplan, services, seen, outings, cinemas }) => {
      if (s.library) inventory.library = s.library;
      if (s.phone) inventory.settings.phone_header = s.phone;
      const hass = {
        states,
        language: "en",
        locale: { language: "en", time_format: "12" },
        user: { is_admin: true },
        themes: { darkMode: s.theme === "dark" },
        services,
        callWS: async (msg) =>
          msg.type === "todo/item/list"
            ? { items: todos[msg.entity_id] || [] }
            : msg.type === "family_panel/update_settings"
              ? { settings: inventory.settings }
              : msg.type === "call_service"
                ? { response: mealplan }
                : inventory,
        callApi: async (_m, path) => {
          const [, id, query] = /^calendars\/([^?]+)\?(.*)$/.exec(path);
          const q = new URLSearchParams(query);
          return (events[id] || []).filter((e) => (e.start.dateTime || e.start.date) < q.get("end") && (e.end.dateTime || e.end.date) > q.get("start").slice(0, 10));
        },
        callService: async () => {},
        connection: {
          subscribeMessage: async (callback, message) => {
            callback({ "sorties_france/subscribe": outings, "cinema_showtimes/subscribe": cinemas }[message.type] || seen);
            return () => {};
          },
        },
      };
      await customElements.whenDefined("family-panel");
      const el = document.createElement("family-panel");
      el.panel = { url_path: "family", config: { version: "test" } };
      el.route = { path: `/${s.tab}` };
      // The School capture shows the Pronote child, whose integration feeds every card
      if (s.tab === "school") el._child = "noe";
      el.hass = hass;
      document.getElementById("root").appendChild(el);
      if (s.film) {
        await new Promise((r) => setTimeout(r, 300));
        el.shadowRoot.querySelector('.ftitle[data-film="fox"]').click();
      }
      if (s.card?.kinds) {
        await new Promise((r) => setTimeout(r, 300));
        for (const pick of ['[data-action="outing-kinds"]', '[data-arg="music"]', '[data-arg="show"]']) {
          el.shadowRoot.querySelector(pick).click();
          await new Promise((r) => setTimeout(r, 50));
        }
      }
      if (s.card?.vote) {
        await new Promise((r) => setTimeout(r, 300));
        el.shadowRoot.querySelector('[data-action="outing-vote"][data-outing="tales"]').click();
      }
      if (s.card?.ask) {
        // The form, filled in, no field focused (its caret blinks)
        await new Promise((r) => setTimeout(r, 300));
        el._voteDraft = { question: "What shall we do on Saturday?", choices: ["Swimming pool", "Forest", "Museum"], end: "2026-11-27T20:00" };
        el._render();
      }
    },
    { s, states: { ...states, ...closureStates(s) }, inventory, todos, mealplan, services, outings, cinemas, seen: votes[s.vote || "none"], events: Object.fromEntries([...new Set(inventory.calendars.concat(inventory.meals))].map((id) => [id, eventsBetween(id, "0000", "9999")])) },
  );
  await page.waitForTimeout(800);
  return page;
}

for (const s of shots) {
  const page = await open(s);
  let box = await page.locator(s.card?.cinema ? ".card.cinema" : s.card?.outings ? ".card.outings" : s.card ? ".card.vote" : "#root").boundingBox();
  if (s.card?.vote) {
    // Both cards, the question above the outings
    const top = await page.locator(".card.vote").boundingBox();
    box = { ...box, y: top.y, height: box.y + box.height - top.y };
  }
  // A card alone, with the room its shadow needs
  const clip = s.card
    ? { x: Math.floor(box.x) - 14, y: Math.floor(box.y) - 6, width: Math.ceil(box.width) + 28, height: Math.ceil(box.height) + 24 }
    : { x: 0, y: 0, width: s.width, height: s.height || Math.ceil(box.height) };
  const png = await page.screenshot({ clip, animations: "disabled" });
  // Rewritten only when the pixels change: an identical picture never shows up as a modified file.
  const written = writeIfChanged(`${root}screenshots/${s.file}.png`, png);
  console.log(`screenshots/${s.file}.png${written ? "" : " (unchanged)"}`);
  await page.close();
}

await browser.close();
