// ── What is on at the cinema, on the Today tab: a showing to put to the family's vote or in the calendar ──
// Read from Cinema Showtimes over its own subscription (what its cards show); nothing is asked of the cinemas from here.
// The model (fpCinema) is a pure function.
import { fpAddDays, fpDayKey, fpEsc, fpMinutes, fpT, fpTime, fpWeekday } from "./core.js";
import { FP_OUTINGS_ICONS, fpOutingIcon } from "./outings.js";
import { FamilyPanel } from "./panel.js";

const FP_CINEMA_SHOWN = 3;
const FP_CINEMA_MOST = 12;
// A week: beyond, the day's name alone would not say which one
const FP_CINEMA_DAYS = 7;
// A film without its length given
const FP_CINEMA_MINUTES = 120;
const FP_CINEMA_OPEN = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

/**
 * One cinema on one day: its films with a showing left, by the next one. `cinema` and `day` are what was picked, kept
 * while they still have something to show; the first with a showing otherwise. A showing after midnight is on the evening before.
 */
export const fpCinema = (seen, now, { cinema = null, day = null } = {}) => {
  const last = fpDayKey(fpAddDays(now, FP_CINEMA_DAYS - 1));
  const cinemas = (seen?.cinemas || [])
    .map((c) => {
      const days = Object.entries(c.days || {})
        .filter(([key]) => key <= last)
        .map(([key, films]) => ({
          key,
          films: films
            .map((f) => ({ ...f, shows: f.shows.filter((s) => Date.parse(s.start) > now) }))
            .filter((f) => f.shows.length)
            .sort((a, b) => Date.parse(a.shows[0].start) - Date.parse(b.shows[0].start) || a.title.localeCompare(b.title)),
        }))
        .filter((d) => d.films.length)
        .sort((a, b) => a.key.localeCompare(b.key));
      return { code: String(c.code), name: c.name, city: c.city, days };
    })
    .filter((c) => c.days.length);
  const at = cinemas.find((c) => c.code === cinema) || cinemas[0] || null;
  return { cinemas, cinema: at, day: at?.days.find((d) => d.key === day) || at?.days[0] || null };
};

FamilyPanel.STYLE += `
  .outview { display:grid; gap:14px; align-items:start; grid-template-columns:repeat(auto-fit, minmax(min(100%, 460px), 1fr)); }
  button.outline { border:var(--ha-card-border-width, 0) solid var(--fp-line); font:inherit; color:inherit; text-align:left; width:100%; cursor:pointer; display:flex; align-items:center; gap:12px; }
  .outline .t { flex:1; min-width:0; } .outline .t > * { display:block; } .outline .t b { font-size:15px; } .outline > svg { flex:none; color:var(--fp-muted); }
  .outline:hover .t b { text-decoration:underline; } .outline:focus-visible { outline:2px solid var(--fp-accent); outline-offset:2px; }
  .cinema .seg { gap:6px; margin-bottom:10px; } .cinema button.chip { min-height:32px; }
  .cinema select { max-width:min(60%, 280px); margin-left:auto; }
  .cinema .out { align-items:flex-start; } .cinema .out .btns { align-self:center; }
  .cinema .out .t > .seg { display:flex; margin:8px 0 0; } .cinema .chip small { font-weight:500; opacity:.8; }
  .poster { position:relative; flex:none; width:40px; height:58px; border-radius:6px; overflow:hidden; display:grid; place-items:center; color:var(--c); background:color-mix(in srgb, var(--c) 14%, transparent); }
  .poster img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }`;

Object.assign(FamilyPanel.prototype, {
  _watchCinema() {
    return this._watchSource("cinema", { type: "cinema_showtimes/subscribe" });
  },
  _cineNow(now) {
    return fpCinema(this._seenOf("cinema"), now, this._cineAt);
  },
  /** The showing picked for a film, the next one until then. */
  _cineShow(film) {
    const picked = this._cinePicked?.[film.id];
    return film.shows.find((s) => this._cineKey(s) === picked) || film.shows[0];
  },
  _cineKey(show) {
    return `${show.start}|${show.version || ""}`;
  },
  /** « The Lantern · Sat 20:45 », with the cinema when there are several. */
  _cineChoice(film, show, model) {
    return this._choiceOf(film.title, show.start, model.cinemas.length > 1 ? model.cinema.name : "");
  },
  /** Whether a showing is in the calendar: an event of the same name at the same time. */
  _cineAdded(film, show) {
    const at = Date.parse(show.start);
    return !!this._planned?.some(([, ev]) => ev.summary === film.title && Date.parse(ev.start?.dateTime ?? "") === at);
  },

  /** Today's view of the outings and the films: the family's question first, which both fill in. */
  _outingsView(now) {
    const cinema = this._cinemaCard(now);
    return `<div class="outview"><div class="col">${this._voteCard(now)}${this._outingsCard(now)}</div>${cinema ? `<div class="col">${cinema}</div>` : ""}</div>`;
  },
  _hasOutings(now) {
    return this._outShown(now).total > 0 || !!this._cineNow(now).day;
  },
  /** The line of the overview that opens it: how many outings this weekend, how many films on the next day with some. */
  _outingsLine(now) {
    const outings = this._outShown(now).total;
    const day = fpCinema(this._seenOf("cinema"), now).day;
    if (!outings && !day) return "";
    const title = outings && day ? "outings_home" : day ? "cinema_title" : "outings_title";
    const counts = [
      outings ? fpT("outings_count", { n: outings }) : "",
      day ? `${fpT("cinema_count", { n: day.films.length })} (${this._cineDay(day.key, now, "long").toLocaleLowerCase()})` : "",
    ].filter(Boolean).join(" · ");
    return `<button class="card outline" data-action="view" data-view="outings"><span class="vic">${fpOutingIcon(FP_OUTINGS_ICONS[outings ? "other" : "cinema"], 22)}</span><span class="t"><b>${fpEsc(fpT(title))}</b><span class="small muted">${fpEsc(counts)}</span></span>${fpOutingIcon(FP_CINEMA_OPEN, 22)}</button>`;
  },
  _cineDay(key, now, style) {
    return key === fpDayKey(now) ? fpT("today") : key === fpDayKey(fpAddDays(now, 1)) ? fpT("tomorrow") : fpWeekday(this._hass, `${key}T12:00:00`, style);
  },

  _cinemaCard(now) {
    const model = this._cineNow(now);
    const { cinemas, cinema, day } = model;
    if (!day) return "";
    const target = this._eventCalendar();
    const chip = (on, data, text) => `<button class="chip${on ? " sel" : ""}" aria-pressed="${on}" ${data}>${text}</button>`;
    const list = day.films.slice(0, this._cineAll ? FP_CINEMA_MOST : FP_CINEMA_SHOWN);
    const rows = list.map((f) => {
      const show = this._cineShow(f);
      const versions = new Set(f.shows.map((s) => s.version).filter(Boolean));
      const line = [f.runtime ? fpMinutes(f.runtime) : "", ...(f.genres || []).slice(0, 2), versions.size === 1 ? show.version : ""].filter(Boolean).join(" · ");
      const data = `data-film="${fpEsc(f.id)}"`;
      const times = f.shows
        .map((s) => chip(s === show, `data-action="cinema-time" ${data} data-show="${fpEsc(this._cineKey(s))}"`, `${fpEsc(fpTime(this._hass, s.start))}${versions.size > 1 && s.version ? ` <small>${fpEsc(s.version)}</small>` : ""}`))
        .join("");
      const vote = this._voteButton(`data-action="cinema-vote" ${data}`, this._cineChoice(f, show, model));
      const calendar = this._calendarButton(this._cineAdded(f, show), target, `data-action="cinema-add" ${data}`, this._cineAdding === f.id);
      const title = /^https:\/\//.test(show.url || "") ? `<a href="${fpEsc(show.url)}" target="_blank" rel="noopener noreferrer">${fpEsc(f.title)}</a>` : `<b>${fpEsc(f.title)}</b>`;
      const poster = /^https:\/\//.test(f.poster || "") ? `<img src="${fpEsc(f.poster)}" alt="" decoding="sync" referrerpolicy="no-referrer">` : "";
      return `<div class="out" style="--c:var(--fp-accent)"><span class="poster">${fpOutingIcon(FP_OUTINGS_ICONS.cinema, 22)}${poster}</span><span class="t">${title}<span class="small muted">${fpEsc(line)}</span><span class="seg">${times}</span></span>${vote || calendar ? `<span class="btns">${vote}${calendar}</span>` : ""}</div>`;
    });
    const where = cinemas.length > 1
      ? `<select data-cinema aria-label="${fpEsc(fpT("cinema_title"))}">${cinemas.map((c) => `<option value="${fpEsc(c.code)}"${c === cinema ? " selected" : ""}>${fpEsc(c.name)}</option>`).join("")}</select>`
      : `<span class="small muted">${fpEsc(cinema.name)}</span>`;
    const days = cinema.days.length > 1 ? `<div class="seg">${cinema.days.map((d) => chip(d === day, `data-action="cinema-day" data-day="${d.key}"`, fpEsc(this._cineDay(d.key, now, "short")))).join("")}</div>` : "";
    const more = Math.min(day.films.length, FP_CINEMA_MOST) - list.length;
    const failed = this._cineError ? `<p class="note" role="alert" style="color:var(--fp-bad);margin:10px 0 0">${fpEsc(this._cineError)}</p>` : "";
    return `<div class="card cinema"><div class="h"><b>${fpEsc(fpT("cinema_title"))}</b>${where}</div>${days}${rows.join("")}${failed}${more > 0 ? `<button class="omore" data-action="cinema-more">${fpEsc(fpT("outings_more", { n: more }))}</button>` : ""}</div>`;
  },

  async _cinemaAction(d) {
    if (!d.action?.startsWith("cinema-")) return false;
    const now = Date.now();
    const model = this._cineNow(now);
    const film = model.day?.films.find((f) => String(f.id) === d.film);
    if (d.action === "cinema-more") {
      this._cineAll = true;
      this._render();
    } else if (d.action === "cinema-day") {
      this._cineAt = { cinema: model.cinema?.code, day: d.day };
      this._render();
    } else if (d.action === "cinema-time" && film) {
      const before = this._cineChoice(film, this._cineShow(film), model);
      this._cinePicked = { ...this._cinePicked, [film.id]: d.show };
      // Already in the question being written: its new time there too
      const at = this._voteDraft?.choices.indexOf(before) ?? -1;
      if (at >= 0) this._voteDraft.choices[at] = this._cineChoice(film, this._cineShow(film), model);
      this._render();
    } else if (d.action === "cinema-vote" && film && this._outMayVote()) {
      const option = (f) => {
        const show = this._cineShow(f);
        return { text: this._cineChoice(f, show, model), at: Date.parse(show.start) };
      };
      if (this._voteDraft) this._voteToggle(option(film).text);
      else this._voteWith(fpT("cinema_question"), [film, ...model.day.films.filter((f) => f !== film)].map(option), now);
      this._showVote();
    } else if (d.action === "cinema-add" && film && !this._cineAdding && this._eventCalendar()) {
      await this._cineAdd(film, this._cineShow(film), model.cinema);
    }
    return true;
  },
  async _cineAdd(film, show, cinema) {
    const target = this._eventCalendar();
    const end = new Date(Date.parse(show.start) + (film.runtime || FP_CINEMA_MINUTES) * 6e4).toISOString();
    const event = {
      summary: film.title,
      start_date_time: new Date(show.start).toISOString(),
      end_date_time: end,
      location: [cinema.name, cinema.city].filter(Boolean).join(", "),
      description: [show.version, show.url].filter(Boolean).join("\n"),
    };
    this._cineAdding = film.id;
    this._cineError = null;
    this._render();
    try {
      await this._hass.callService("calendar", "create_event", event, { entity_id: target });
      // Known at once: some calendars take a while to give back what was just added
      const added = [target, { summary: film.title, start: { dateTime: show.start } }];
      this._planned = [...(this._planned || []), added];
      this._justAdded = [...(this._justAdded || []), added];
    } catch (err) {
      this._cineError = fpT("outings_failed", { msg: err?.message || "" });
    }
    this._cineAdding = null;
    this._render();
  },
  /** The events of the chosen calendar over the days of the cinema card, for its « In the calendar ». */
  async _fetchPlanned() {
    const target = this._inv?.cinema && this._eventCalendar();
    if (!target) return [];
    const from = fpAddDays(Date.now(), -1);
    const events = await this._fetchEvents([target], from, fpAddDays(Date.now(), FP_CINEMA_DAYS + 1));
    // What was added less than five minutes ago may not be there yet; after that the calendar alone tells
    const late = (this._justAdded || []).filter(([id]) => id === target);
    this._justAdded = [];
    return [...events, ...late];
  },
});
