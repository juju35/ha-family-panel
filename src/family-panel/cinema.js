// ── The Outings tab, and what is on at the cinema: a showing to put to the family's vote or in the calendar ──
// Read from Cinema Showtimes over its own subscription (what its cards show); nothing is asked of the cinemas from here.
// The model (fpCinema) is a pure function.
import { fpAddDays, fpEsc, fpT, fpTime, fpWeekday } from "./core.js";
import { fpDayAfter, fpDayIn, fpFilmDays, fpFilmLength, fpFilmPicture, fpFilmsOn, fpZone } from "./film-sheet.js";
import { FP_OUTINGS_ICONS, fpOutingIcon } from "./outings.js";
import { FamilyPanel } from "./panel.js";

const FP_CINEMA_SHOWN = 3;
const FP_CINEMA_MOST = 12;
// A week: beyond, the day's name alone would not say which one
const FP_CINEMA_DAYS = 7;
// A film without its length given
const FP_CINEMA_MINUTES = 120;
// How long what was just added is shown as such before the calendar alone tells
const FP_CINEMA_LATE = 9e5;
const FP_CINEMA_OPEN = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

/**
 * One cinema on one day: its films with a showing left, by the next one. `cinema` and `day` are what was picked, kept
 * while they still have something to show; the first with a showing otherwise.
 */
export const fpCinema = (seen, now, { cinema = null, day = null } = {}, order = seen?.cinemas || []) => {
  const zone = fpZone(seen);
  const today = fpDayIn(now, zone);
  const last = fpDayAfter(now, FP_CINEMA_DAYS - 1, zone);
  const cinemas = order
    .map((c) => {
      const late = fpFilmsOn(c, today, now, zone).length ? [today] : [];
      const days = [...new Set([...late, ...fpFilmDays(c, now, zone)])]
        .filter((key) => key <= last)
        .map((key) => ({ key, films: fpFilmsOn(c, key, now, zone) }))
        .filter((d) => d.films.length);
      return { code: String(c.code), name: c.name, city: c.city, days };
    })
    .filter((c) => c.days.length);
  const at = cinemas.find((c) => c.code === cinema) || cinemas[0] || null;
  return { zone, cinemas, cinema: at, day: at?.days.find((d) => d.key === day) || at?.days[0] || null };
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
  .ftitle { all:unset; cursor:pointer; border-radius:4px; } .out .ftitle:hover b { text-decoration:underline; }
  .ftitle:focus-visible, .poster:focus-visible { outline:2px solid var(--fp-accent); outline-offset:2px; }
  .poster { border:0; padding:0; cursor:pointer; position:relative; flex:none; width:40px; height:58px; border-radius:6px; overflow:hidden; display:grid; place-items:center; color:var(--c); background:color-mix(in srgb, var(--c) 14%, transparent); }
  .poster img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }`;

Object.assign(FamilyPanel.prototype, {
  _watchCinema() {
    this._readLiked();
    return this._watchSource("cinema", { type: "cinema_showtimes/subscribe" });
  },
  _cineNow(now) {
    const seen = this._seenOf("cinema");
    return fpCinema(seen, now, this._cineAt, this._cineOrder(seen));
  },
  /** The cinemas, the favourites first. */
  _cineOrder(seen) {
    const all = seen?.cinemas || [];
    return this._liked?.size ? [...all.filter((c) => this._liked.has(c.code)), ...all.filter((c) => !this._liked.has(c.code))] : all;
  },
  /** The showing picked for a film, the next one until then. */
  _cineShow(film) {
    const picked = this._cinePicked?.[film.id];
    return film.shows.find((s) => this._cineKey(s) === picked) || film.shows[0];
  },
  _cineKey(show) {
    return `${show.start}|${show.version || ""}`;
  },
  /** A showing as a choice of the vote: its film, its time, its version and its cinema. */
  _cineOption(film, show, model) {
    return { text: this._choiceOf(film.title, show.start, { version: show.version || "", place: model.cinema.name, zone: model.zone }), at: Date.parse(show.start) };
  },
  /** Whether a showing is in the calendar: an event of the same name at the same time, in this cinema when it says where, its version told by its first line. */
  _cineAdded(film, show, cinema) {
    const at = Date.parse(show.start);
    // Its whole name: « Rex » is not « Rex Studio »
    const here = ({ location: where }) => !where || where === cinema.name || where.startsWith(`${cinema.name},`);
    const twin = film.shows.some((s) => s !== show && Date.parse(s.start) === at);
    return !!this._planned?.some(
      ([, ev]) => ev.summary === film.title && Date.parse(ev.start?.dateTime ?? "") === at && here(ev) && (!twin || String(ev.description || "").split("\n")[0] === show.version),
    );
  },

  /** The outings and the films: the family's question first, which both fill in. */
  _outingsTab(now) {
    const outings = this._outingsCard(now);
    const cinema = this._cinemaCard(now);
    const none = outings || cinema ? "" : `<div class="card empty">${fpEsc(fpT("outings_none"))}</div>`;
    return `<div class="outview"><div class="col">${this._voteCard(now)}${outings}${none}</div>${cinema ? `<div class="col">${cinema}</div>` : ""}</div>`;
  },
  /** The line of Today that opens the Outings tab: how many outings this weekend, how many films, which day and at which cinema. */
  _outingsLine(now) {
    const outings = this._outWeekend(now).total;
    const { cinema, day } = this._cineNow(now);
    if (!outings && !day) return "";
    const title = outings && day ? "outings_home" : day ? "cinema_title" : "outings_title";
    const counts = [
      outings ? fpT("outings_count", { n: outings }) : "",
      day ? `${fpT("cinema_count", { n: day.films.length })} (${this._cineDay(day.key, now, "long").toLocaleLowerCase()}, ${cinema.name})` : "",
    ].filter(Boolean).join(" · ");
    return `<button class="card outline" data-action="open-outings"><span class="vic">${fpOutingIcon(FP_OUTINGS_ICONS[outings ? "other" : "cinema"], 22)}</span><span class="t"><b>${fpEsc(fpT(title))}</b><span class="small muted">${fpEsc(counts)}</span></span>${fpOutingIcon(FP_CINEMA_OPEN, 22)}</button>`;
  },
  _cineDay(key, now, style) {
    const zone = fpZone(this._seenOf("cinema"));
    return key === fpDayIn(now, zone) ? fpT("today") : key === fpDayAfter(now, 1, zone) ? fpT("tomorrow") : fpWeekday(this._hass, `${key}T12:00:00`, style);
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
      const line = [cinema.name, fpFilmLength(f.runtime), f.genres, versions.size === 1 ? show.version : ""].filter(Boolean).join(" · ");
      const data = `data-film="${fpEsc(f.id)}"`;
      const times = f.shows
        .map((s) => chip(s === show, `data-action="cinema-time" ${data} data-show="${fpEsc(this._cineKey(s))}"`, `${fpEsc(fpTime(this._hass, s.start, model.zone))}${versions.size > 1 && s.version ? ` <small>${fpEsc(s.version)}</small>` : ""}`))
        .join("");
      const vote = this._voteButton(`data-action="cinema-vote" ${data}`, this._cineOption(f, show, model).text);
      const calendar = this._calendarButton(this._cineAdded(f, show, cinema), target, `data-action="cinema-add" ${data}`, this._cineAdding === f.id);
      const open = `data-action="cinema-film" ${data}`;
      const title = `<button class="ftitle" ${open}><b>${fpEsc(f.title)}</b></button>`;
      const poster = fpFilmPicture(f.poster) ? `<img src="${fpEsc(f.poster)}" alt="" decoding="sync" referrerpolicy="no-referrer">` : "";
      return `<div class="out" style="--c:var(--fp-accent)"><button class="poster" ${open} aria-label="${fpEsc(f.title)}">${fpOutingIcon(FP_OUTINGS_ICONS.cinema, 22)}${poster}</button><span class="t">${title}<span class="small muted">${fpEsc(line)}</span><span class="seg">${times}</span></span>${vote || calendar ? `<span class="btns">${vote}${calendar}</span>` : ""}</div>`;
    });
    const where = cinemas.length > 1
      ? `<select data-cinema aria-label="${fpEsc(fpT("cinema_title"))}">${cinemas.map((c) => `<option value="${fpEsc(c.code)}"${c === cinema ? " selected" : ""}>${fpEsc(c.name)}</option>`).join("")}</select>`
      : `<span class="small muted">${fpEsc(cinema.name)}</span>`;
    const days = cinema.days.length > 1 ? `<div class="seg">${cinema.days.map((d) => chip(d === day, `data-action="cinema-day" data-day="${fpEsc(d.key)}"`, fpEsc(this._cineDay(d.key, now, "short")))).join("")}</div>` : "";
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
    } else if (d.action === "cinema-film" && film) {
      this._openFilm(film.id, model.day.key);
    } else if (d.action === "cinema-time" && film) {
      const before = this._cineOption(film, this._cineShow(film), model).text;
      this._cinePicked = { ...this._cinePicked, [film.id]: d.show };
      // Already in the question being written: its new time there too
      const at = this._voteDraft?.choices.indexOf(before) ?? -1;
      if (at >= 0) this._voteChoice(at, this._cineOption(film, this._cineShow(film), model));
      this._render();
    } else if (d.action === "cinema-vote" && film && this._outMayVote()) {
      const option = (f) => this._cineOption(f, this._cineShow(f), model);
      const opened = !this._voteDraft;
      if (!opened) this._voteToggle(option(film));
      else this._voteWith(fpT("cinema_question"), [film, ...model.day.films.filter((f) => f !== film)].map(option), now);
      this._showVote(opened);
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
      const added = [target, { summary: film.title, start: { dateTime: show.start }, location: event.location, description: event.description }, Date.now()];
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
    let events;
    try {
      const [from, to] = [-1, FP_CINEMA_DAYS + 1].map((n) => encodeURIComponent(fpAddDays(Date.now(), n).toISOString()));
      events = ((await this._hass.callApi("GET", `calendars/${target}?start=${from}&end=${to}`)) || []).map((ev) => [target, ev]);
    } catch (_e) {
      // Not read this time: what was known stays
      events = (this._planned || []).filter(([id]) => id === target);
    }
    this._justAdded = (this._justAdded || []).filter(([id, , at]) => id === target && Date.now() - at < FP_CINEMA_LATE);
    return [...events, ...this._justAdded];
  },
});
