import { fpEsc, fpT, fpDate, fpDayKey, fpTime, fpAddDays, fpMinutes } from "./core.js";
import { fpWaste, fpCountdowns, fpHtmlText } from "./model.js";

export function fpViews(p, kids, now, overview) {
  const h = p._hass,
    inv = p._inv;
  const views = [["home", fpT("overview"), overview]];
  const add = (id, name, render) => views.push([id, name, render]);
  const box = (title, body) =>
    `<div class="card"><div class="h"><b>${fpEsc(title)}</b></div>${body || fpEsc(fpT("nothing_to_report"))}</div>`;
  const row = (title, note, badge = "") =>
    `<div class="item"><span class="grow"><b>${fpEsc(title)}</b><span class="small muted">${fpEsc(note)}</span></span><b class="acc">${fpEsc(badge)}</b></div>`;
  const date = (d) => fpDate(h, d, { weekday: "long", day: "numeric", month: "long" });
  const weekMenus = () => {
    const menus = Object.values(h.states).filter(
      (s) => Array.isArray(s.attributes?.week) && (s.attributes.course_labels || s.attributes.week.some((d) => d?.main)),
    );
    if (menus.length)
      add("canteen", fpT("canteen"), () =>
        menus
          .map(({ attributes: a }) =>
            box(
              a.friendly_name || fpT("canteen"),
              a.week
                .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d?.date) && Number.isFinite(Date.parse(d.date)))
                .map((d) =>
                  row(
                    date(d.date + "T12:00:00"),
                    [d.starter, d.main, d.side, d.dairy, d.dessert, d.snack].filter(Boolean).join(" · ") || "—",
                    Array.isArray(d.labels) ? d.labels.join(" · ") : "",
                  ),
                )
                .join(""),
            ),
          )
          .join(""),
      );
  };
  if (p._tab === "today") {
    // What to do together, away from the overview: it only keeps a line that opens this view
    if (p._hasOutings(now)) add("outings", fpT("outings_view"), () => p._outingsView(now));
    const waste = fpWaste(h, inv.waste, now);
    const dates = fpCountdowns(h, inv.countdowns, now);
    if (waste.length || dates.length)
      add(
        "dates",
        fpT("dates_collections"),
        () =>
          `<div class="two">${box(fpT("coming_up"), dates.map((x) => row(x.name, date(x.day + "T12:00:00"), x.days ? fpT("in_days", { n: x.days }) : fpT("today"))).join(""))}${box(fpT("waste"), waste.map((x) => row(x.type, date(fpAddDays(now, x.days)), x.days ? fpT("in_days", { n: x.days }) : fpT("today"))).join(""))}</div>`,
      );
  }
  if (p._tab === "school") {
    const k = kids.find((x) => x.id === p._child && x.source) || kids.find((x) => x.source);
    if (k) {
      const school = (fn) => () => p._school(kids, fn);
      if (k.entities.lessons_today || k.lessons.length || k.nextDay?.length)
        add(
          "schedule",
          fpT("timetable"),
          school(() => p._timetable(k, now, true)),
        );
      add(
        "work",
        fpT("homework_list"),
        school(() => p._homeworkCard(k, now)),
      );
      if (k.entities.grades || k.averages.length)
        add(
          "marks",
          fpT("grades"),
          school((grades, averages) => p._gradesCard(k, grades, averages)),
        );
      if (k.entities.absences || k.entities.punishments || k.entities.delays)
        add(
          "life",
          fpT("school_life"),
          school(() => p._lifeCard(k)),
        );
      if (k.infos.length || k.menu || k.messages !== null || k.words.length)
        add(
          "news",
          fpT("school_news"),
          school(
            () =>
              box(
                k.name,
                k.infos
                  .map((i) => row(i.title, [i.author, i.day, i.body].filter(Boolean).join(" · "), i.unread ? fpT("unread_one") : ""))
                  .join("") + (k.menu ? row(k.menu.day, k.menu.foods.join(" · ")) : ""),
              ) + (k.words.length ? p._homeworkCard(k, now) : ""),
          ),
        );
    }
    weekMenus();
  }
  if (p._tab === "agenda") {
    add("list", fpT("detailed_list"), () => {
      const items = p._events
        .filter(([, e]) => Number.isFinite(Date.parse(e.start?.dateTime || e.start?.date)))
        .map(([id, e]) => ({ id, e, start: e.start.dateTime || e.start.date, end: e.end?.dateTime }))
        .sort((a, b) => a.start.localeCompare(b.start));
      const groups = new Map();
      for (const { id, e, start, end } of items) {
        const day = start.slice(0, 10);
        const delta = Math.ceil((Date.parse(start) - now) / 60000);
        const badge =
          end && Date.parse(end) > now && delta <= 0 ? fpT("lesson_now") : end && delta > 0 && delta < 1440 ? "− " + fpMinutes(delta) : "";
        const text = [h.states[id]?.attributes?.friendly_name || id, e.location, fpHtmlText(e.description)].filter(Boolean).join(" · ");
        groups.set(
          day,
          (groups.get(day) || "") + row((end ? fpTime(h, start) + " – " + fpTime(h, end) + " · " : "") + e.summary, text, badge),
        );
      }
      return `<div class="native-grid">${[...groups].map(([day, body]) => box(date(day + "T12:00:00"), body)).join("") || fpEsc(fpT("no_events"))}</div>`;
    });
  }
  if (p._tab === "meals") {
    add("menu", fpT("lunch_dinner"), () => {
      const plan = p._plan();
      return `<div class="native-grid">${Array.from({ length: 7 }, (_, i) => {
        const d = fpAddDays(now, i),
          day = fpDayKey(d);
        return box(
          i ? date(d) : fpT("today"),
          ["lunch", "dinner"]
            .map((slot) => {
              const m = plan[day]?.[slot];
              const line = row(
                m?.name || fpT("to_plan"),
                [fpT(slot), m?.minutes ? fpMinutes(m.minutes) : "", m?.servings ? fpT("servings", { n: m.servings }) : ""]
                  .filter(Boolean)
                  .join(" · "),
              );
              const editable = inv.mealie?.length && p._has("mealie", "set_mealplan") && (!m || (m.id && p._canChangeMeal()));
              return editable ? `<button class="slot" data-action="meal" data-day="${day}" data-type="${slot}">${line}</button>` : line;
            })
            .join("") + (p._mealEdit?.day === day ? p._mealEditor(plan) : ""),
        );
      }).join("")}</div>`;
    });
    weekMenus();
    if (inv.shopping.length) add("shopping", fpT("shopping"), () => inv.shopping.map((id) => p._shoppingCard(id)).join(""));
  }
  if (p._tab === "chores") {
    const lists = inv.chores.filter((id) => id.startsWith("todo."));
    if (lists.length)
      add(
        "lists",
        fpT("by_list"),
        () =>
          `<div class="native-grid">${lists.map((id) => box(h.states[id]?.attributes?.friendly_name || id, (p._todos[id] || []).map((x) => `<div class="item"><button class="btn" data-action="todo" data-todo="${fpEsc(id)}" data-uid="${fpEsc(x.uid)}" data-done="${x.status === "completed" ? 0 : 1}">${x.status === "completed" ? "✓" : "○"}</button><span class="grow">${fpEsc(x.summary)}<span class="small muted">${fpEsc([x.due, x.description].filter(Boolean).join(" · "))}</span></span></div>`).join("") + `<div class="add"><input data-add="${fpEsc(id)}" placeholder="${fpEsc(fpT("add_item"))}"><button class="btn" data-action="add" data-entity="${fpEsc(id)}">+</button></div>`)).join("")}</div>`,
      );
    add("points", fpT("points"), () => p._pointsCard(p._choreItems(now)) || box(fpT("points"), ""));
  }
  if (p._tab === "screens") {
    for (const k of kids.filter((x) => x.screen)) {
      add(
        "kid-" + k.id,
        k.name,
        () =>
          `<div class="two">${p._screenKid(k)}${h.user?.is_admin && h.services?.family_link?.set_daily_limit ? box(fpT("rules_for", { name: k.name }), `<div class="native-rules" data-person="${fpEsc(k.screen.name)}"></div>`) : ""}</div>`,
      );
    }
  }
  if (views.length === 1) return overview();
  const selected = views.find((x) => x[0] === p._view) || views[0];
  return `<div class="fp-tools">${views.map(([key, label]) => `<button data-action="view" aria-pressed="${selected[0] === key}" data-view="${fpEsc(key)}">${fpEsc(label)}</button>`).join("")}</div>${selected[2]()}`;
}

export function fpRules(panel, body, child) {
  const form = document.createElement("form");
  body.replaceChildren(form);
  const options = (arr) => arr.map(([id, label]) => `<option value="${id}">${fpEsc(label)}</option>`).join("");
  const names = [
    ["daily", fpT("mode_limit")],
    ["bedtime", fpT("bedtime")],
    ["school_time", fpT("school_time")],
    ["app", fpT("rule_app")],
  ];
  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((id, i) => [
    id,
    fpDate(panel._hass, new Date(2026, 0, 5 + i), { weekday: "long" }),
  ]);
  form.innerHTML = `<select aria-label="${fpEsc(fpT("rule_kind"))}" name="kind">${options(names)}</select><select aria-label="${fpEsc(fpT("rule_days"))}" name="day">${options([["today", fpT("today")], ...days])}</select>
    <input required name="app" placeholder="${fpEsc(fpT("rule_app"))}" aria-label="${fpEsc(fpT("rule_app"))}"><select aria-label="${fpEsc(fpT("rule_mode"))}" name="mode">${options(
      [
        ["limit", fpT("mode_limit")],
        ["block", fpT("mode_block")],
        ["always_allow", fpT("mode_always_allow")],
        ["default", fpT("mode_default")],
      ],
    )}</select>
    <label>${fpEsc(fpT("rule_minutes"))} <input required type="number" min="1" max="1440" name="minutes"></label>
    <label>${fpEsc(fpT("rule_start"))} <input required type="time" name="start"></label><label>${fpEsc(fpT("rule_end"))} <input required type="time" name="end"></label>
    <button class="btn">${fpEsc(fpT("apply_rules"))}</button><output></output>`;
  const f = form.elements;
  form.onchange = () => {
    form.querySelector("output").textContent = "";
    const app = f.kind.value === "app";
    for (const [input, show] of [
      [f.day, !app],
      [f.app, app],
      [f.mode, app],
      [f.minutes, app ? f.mode.value === "limit" : f.kind.value === "daily"],
      [f.start, !app && f.kind.value !== "daily"],
      [f.end, !app && f.kind.value !== "daily"],
    ]) {
      input.disabled = !show;
      (input.closest("label") || input).hidden = !show;
    }
  };
  form.onchange();
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    if (!panel._hass.user?.is_admin) return;
    const { day, kind, ...data } = Object.fromEntries(new FormData(form));
    const service = kind === "app" ? "set_app" : kind === "daily" ? "set_daily_limit" : day === "today" ? "schedule_today" : "set_schedule";
    if (day && day !== "today") data.days = [day];
    if (data.minutes) data.minutes = Number(data.minutes);
    if (data.start) Object.assign(data, { kind, enable: true });
    const out = form.querySelector("output");
    if (!panel._has("family_link", service)) {
      out.textContent = fpT("failed") + " · " + service;
      return;
    }
    const details = [
      child,
      f.kind.selectedOptions[0].text,
      day ? f.day.selectedOptions[0].text : data.app,
      data.mode ? f.mode.selectedOptions[0].text : "",
      data.minutes ? fpMinutes(data.minutes) : "",
      data.start ? data.start + " – " + data.end : "",
    ];
    if (!window.confirm(details.filter(Boolean).join(" · ") + " ?")) return;
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      await panel._hass.callService("family_link", service, { child, ...data });
      out.textContent = "✓";
    } catch (e) {
      out.textContent = e.message;
    } finally {
      button.disabled = false;
    }
  };
}
