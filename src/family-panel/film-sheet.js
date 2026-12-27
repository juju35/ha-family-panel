// ── The sheet of a film, on the whole screen: the same as the one of the Cinema Showtimes cards ──
// Its picture, its ratings, what it is about, and its showings day by day in every cinema followed. It lives in its own
// shadow root, so its styles and the panel's never meet; while it is open, the panel under it is not drawn.
import { fpEsc, fpLang, fpT } from "./core.js";
import { FamilyPanel } from "./panel.js";

const FP_FILM_ICONS = {
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  open: "M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z",
  play: "M8,5.14V19.14L19,12.14L8,5.14Z",
  heart: "M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5C2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z",
  heart_off: "M12.1,18.55L12,18.65L11.89,18.55C7.14,14.24 4,11.39 4,8.5C4,6.5 5.5,5 7.5,5C9.04,5 10.54,6 11.07,7.36H12.93C13.46,6 14.96,5 16.5,5C18.5,5 20,6.5 20,8.5C20,11.39 16.86,14.24 12.1,18.55M16.5,3C14.76,3 13.09,3.81 12,5.08C10.91,3.81 9.24,3 7.5,3C4.42,3 2,5.41 2,8.5C2,12.27 5.4,15.36 10.55,20.03L12,21.35L13.45,20.03C18.6,15.36 22,12.27 22,8.5C22,5.41 19.58,3 16.5,3Z",
};
const FP_FILM_RATINGS = [["AlloCiné", "allocine_rating", 5], ["Letterboxd", "letterboxd_rating", 5], ["SensCritique", "senscritique_rating", 10], ["IMDb", "imdb_rating", 10]];
// The favourite cinemas, kept by Home Assistant for the user: the same as on the cards
const FP_FILM_FAVORITES = "cinema_showtimes";
const FP_FILM_MINUTE = 60000;
// The pictures that did not load
const FP_FILM_BROKEN = new Set();

// ── The listings, in the time of the cinemas ──
const fpZoned = new Map();
export const fpDayIn = (ms, zone) => {
  if (!fpZoned.has(zone)) fpZoned.set(zone, new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" }));
  return fpZoned.get(zone).format(new Date(ms));
};
const fpNoon = (day) => Date.parse(`${day}T12:00:00Z`);
const fpIsDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(fpNoon(day));
export const fpZone = (seen) => seen?.zone || "Europe/Paris";

/**
 * The films of a cinema on a day, those with the nearest showing first, showings already begun left out. The day of a
 * cinema ends after midnight: past midnight, what is left of the evening before is part of today.
 */
export const fpFilmsOn = (cinema, day, now, zone) => {
  const today = fpDayIn(now, zone);
  const films = new Map();
  for (const [listed, list] of Object.entries(cinema?.days || {})) {
    const late = day === today && listed < today;
    if (!fpIsDay(listed) || (listed !== day && !late)) continue;
    for (const film of list || []) {
      const shows = (film.shows || []).map((s) => ({ ...s, at: Date.parse(s.start) })).filter((s) => s.at + FP_FILM_MINUTE > now && (!late || fpDayIn(s.at, zone) === today));
      if (!shows.length) continue;
      films.set(film.id, { ...film, title: String(film.title ?? ""), shows: [...(films.get(film.id)?.shows || []), ...shows].sort((a, b) => a.at - b.at) });
    }
  }
  return [...films.values()].sort((a, b) => a.shows[0].at - b.shows[0].at || a.title.localeCompare(b.title));
};
/** The day `n` days after an instant. */
export const fpDayAfter = (ms, n, zone) => new Date(fpNoon(fpDayIn(ms, zone)) + n * 864e5).toISOString().slice(0, 10);
/** The days a cinema lists, from today on. */
export const fpFilmDays = (cinema, now, zone) => {
  const today = fpDayIn(now, zone);
  return Object.keys(cinema?.days || {}).filter((d) => fpIsDay(d) && d >= today).sort();
};

const fpFilmIcon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${FP_FILM_ICONS[name]}"/></svg>`;
export const fpFilmPicture = (url) => (/^https:\/\//i.test(String(url ?? "")) && !FP_FILM_BROKEN.has(url) ? String(url) : "");
const fpFilmImg = (url, cls) => `<img class="${cls}" src="${fpEsc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
export const fpFilmLength = (minutes) => {
  if (!(minutes > 0)) return "";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
};

/** The sheet: `at` = { id, day, prices }, `cinemas` in their order, `liked` their codes. Null once the film is no longer listed. */
export const fpFilmSheet = (hass, seen, cinemas, at, liked, now) => {
  const zone = fpZone(seen);
  const date = (ms, options) => new Intl.DateTimeFormat(fpLang(hass), { ...options, timeZone: zone }).format(new Date(ms));
  // A day, not an instant: the same everywhere
  const dayName = (day, options) => new Intl.DateTimeFormat(fpLang(hass), { ...options, timeZone: "UTC" }).format(fpNoon(day));
  const clock = { 12: { hour12: true }, 24: { hourCycle: "h23" } }[hass.locale?.time_format] || {};
  const num = (n, options) => new Intl.NumberFormat(fpLang(hass), options).format(n);
  const find = (cinema, day) => fpFilmsOn(cinema, day, now, zone).find((f) => f.id === at.id);
  const days = [...new Set(cinemas.flatMap((c) => fpFilmDays(c, now, zone)))].sort().map((day) => ({ day, count: cinemas.reduce((n, c) => n + (find(c, day)?.shows.length || 0), 0) }));
  const film = [at.day, ...days.map((d) => d.day)].flatMap((day) => cinemas.map((c) => find(c, day))).find(Boolean);
  if (!film) return null;

  const back = fpFilmPicture(film.still_path) || fpFilmPicture(film.poster);
  const poster = fpFilmPicture(film.poster);
  const close = fpEsc(fpT("film_close"));
  const released = Number.isFinite(fpNoon(film.release_date)) ? dayName(film.release_date, { day: "numeric", month: "short", year: "numeric" }) : "";
  const facts = [film.countries, released, fpFilmLength(film.runtime)].filter(Boolean).join(" · ");
  const hero = `<div class="hero">
      <button class="close" data-action="close" title="${close}" aria-label="${close}">${fpFilmIcon("close")}</button>
      ${back ? fpFilmImg(back, "back") : ""}<div class="shade"></div>
      <div class="htop">${poster ? fpFilmImg(poster, "hposter") : ""}
        <div class="htitles"><h2 id="sheet-title">${fpEsc(film.title)}</h2>
          ${film.original_title && film.original_title !== film.title ? `<div class="orig">${fpEsc(film.original_title)}</div>` : ""}
          ${film.director ? `<div>${fpEsc(fpT("film_directed_by", { name: film.director }))}</div>` : ""}
        </div>
      </div>
      <div class="hfacts">${fpEsc(facts)}${film.genres ? `<i>${fpEsc(film.genres)}</i>` : ""}</div>
    </div>`;

  const ratings = FP_FILM_RATINGS.filter(([, key]) => Number(film[key]) > 0)
    .map(([name, key, max]) => `<div class="rate"><b>${fpEsc(num(Number(film[key]), { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}</b><span>/${max}</span><div>${name}</div></div>`)
    .join("");
  const video = /^[\w-]{11}$/.test(film.trailer_youtube_id ?? "") ? film.trailer_youtube_id : null;
  const thumb = video && fpFilmPicture(`https://i.ytimg.com/vi/${video}/hqdefault.jpg`);
  const page = /^\d+$/.test(film.id) ? `https://www.allocine.fr/film/fichefilm_gen_cfilm=${film.id}.html` : "";
  const about = `<section class="film">
      ${ratings ? `<div class="rates">${ratings}</div>` : ""}
      ${film.synopsis ? `<div><h3>${fpEsc(fpT("film_synopsis"))}</h3><p>${fpEsc(film.synopsis)}</p></div>` : ""}
      ${film.cast ? `<div><h3>${fpEsc(fpT("film_cast"))}</h3><p>${fpEsc(film.cast)}</p></div>` : ""}
      ${video ? `<div><h3>${fpEsc(fpT("film_trailer"))}</h3><a class="trailer" href="https://www.youtube.com/watch?v=${video}" target="_blank" rel="noopener noreferrer" aria-label="${fpEsc(fpT("film_trailer"))}">${thumb ? fpFilmImg(thumb, "thumb") : ""}<span>${fpFilmIcon("play")}</span></a></div>` : ""}
      ${page ? `<a class="btn" href="${page}" target="_blank" rel="noopener noreferrer">${fpFilmIcon("open")}<span>${fpEsc(fpT("film_page"))}</span></a>` : ""}
    </section>`;

  const places = cinemas.map((cinema) => ({ cinema, shows: find(cinema, at.day)?.shows || [] }));
  // Only one is the next one, whatever the cinema
  const next = places.flatMap((p) => p.shows).sort((a, b) => a.at - b.at)[0];
  const priced = places.some((p) => p.shows.some((s) => Number(s.price) > 0));
  const toggle = priced ? `<button class="switch" role="switch" aria-checked="${at.prices}" data-action="prices">${fpEsc(fpT("film_prices"))}<i></i></button>` : "";
  const tab = (d) => `<button class="day${d.day === at.day ? " on" : ""}" data-action="sheet-day" data-arg="${fpEsc(d.day)}" aria-pressed="${d.day === at.day}"${d.count ? "" : " disabled"}>${fpEsc(dayName(d.day, { weekday: "short" }))}<br>${fpEsc(dayName(d.day, { day: "numeric", month: "short" }))}</button>`;
  const slot = (cinema, s) => {
    const price = at.prices && Number(s.price) > 0 ? `<span>${fpEsc(num(Number(s.price), { style: "currency", currency: "EUR" }))}</span>` : "";
    const url = /^https:\/\//i.test(s.url || "") ? s.url : `https://www.allocine.fr/seance/salle_gen_csalle=${encodeURIComponent(cinema.code)}.html`;
    return `<a class="slot${s === next ? " hot" : ""}" href="${fpEsc(url)}" target="_blank" rel="noopener noreferrer"><b>${fpEsc(date(s.at, { hour: "numeric", minute: "2-digit", ...clock }))}</b><span>${fpEsc(s.version)}</span>${price}</a>`;
  };
  // Measured to the centre of the town: no more precise than a kilometre
  const distance = ({ km }) => ((km ?? null) === null ? "" : km < 1 ? `< ${num(1)} km` : `${num(Math.round(km))} km`);
  const place = ({ cinema, shows }) => {
    const on = liked.has(cinema.code);
    const label = fpEsc(fpT(on ? "film_unlike" : "film_like", { name: cinema.name }));
    return `<div class="place">
        <div class="phead"><b>${fpEsc(cinema.name)}</b><button class="like${on ? " on" : ""}" data-action="like" data-arg="${fpEsc(cinema.code)}" aria-pressed="${on}" title="${label}" aria-label="${label}">${fpFilmIcon(on ? "heart" : "heart_off")}</button><span>${fpEsc([distance(cinema), cinema.city].filter(Boolean).join(" · "))}</span></div>
        ${shows.length ? `<div class="slots">${shows.map((s) => slot(cinema, s)).join("")}</div>` : `<div class="muted">${fpEsc(fpT("film_not_that_day"))}</div>`}
      </div>`;
  };
  return `${hero}
    <div class="sbody">${about}<section class="shows">
      <div class="shead"><h2>${fpEsc(fpT("film_showings"))} (${num(days.reduce((n, d) => n + d.count, 0))})</h2>${toggle}</div>
      <div class="daytabs">${days.map(tab).join("")}</div>
      ${places.map(place).join("")}
    </section></div>`;
};

const FP_FILM_CSS = `
  :host { --cc-warn: var(--warning-color, #ffa600); --cc-alert: var(--error-color, #db4437); --cc-info: var(--primary-color, #03a9f4);
          --cc-tile: var(--secondary-background-color, #f1f1f1); --cc-edge: color-mix(in srgb, var(--primary-text-color, #212121) 30%, transparent); }
  .icon { width: 20px; height: 20px; fill: currentColor; flex: none; display: block; }
  button { all: unset; box-sizing: border-box; cursor: pointer; }
  a { color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }
  button:focus-visible, a:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .day.on { --ct: color-mix(in srgb, var(--cc-info) 55%, var(--primary-text-color, #212121)); color: var(--ct); }
  .hot { --hot: color-mix(in srgb, var(--cc-warn) 45%, var(--primary-text-color, #212121)); color: var(--hot); }
  .slot:hover { background: color-mix(in srgb, var(--primary-text-color, #212121) 7%, transparent); }
  .slot.hot { background: color-mix(in srgb, var(--cc-warn) 18%, transparent); color: var(--hot); }
  .sheet { box-sizing: border-box; width: 100vw; height: 100vh; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; outline: none; overflow: hidden auto; overscroll-behavior: contain; container-type: inline-size;
           background: var(--card-background-color, #fff); color: var(--primary-text-color); font-size: 14px; line-height: 21px; }
  .sheet h2, .sheet h3, .sheet p { margin: 0; }
  .sheet h3 { margin-bottom: 6px; font-size: 15px; font-weight: 500; }
  .sheet p { overflow-wrap: anywhere; }
  .hero { position: relative; box-sizing: border-box; min-height: 300px; padding: 28px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; overflow: hidden; color: #ffffff; background: #14263f; }
  .hero .back { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(6,14,26,.86), rgba(6,14,26,.66) 34%, rgba(6,14,26,.15) 70%), linear-gradient(0deg, rgba(6,14,26,.72), rgba(6,14,26,0) 55%); }
  .sheet .close { position: fixed; z-index: 2; top: calc(12px + env(safe-area-inset-top, 0px)); right: 12px; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; color: #ffffff; background: rgba(8,18,38,.62); border: 1px solid rgba(255,255,255,.35); }
  .sheet .close:hover { background: rgba(8,18,38,.85); }
  .htop { position: relative; display: flex; gap: 18px; padding-right: 44px; }
  .hposter { flex: none; box-sizing: border-box; width: 128px; aspect-ratio: 2 / 3; border-radius: 8px; object-fit: cover; border: 1px solid rgba(255,255,255,.35); }
  .htitles { min-width: 0; display: flex; flex-direction: column; gap: 5px; overflow-wrap: anywhere; }
  .htitles h2 { font-size: 34px; font-weight: 700; line-height: 1.15; } .orig { font-size: 15px; font-style: italic; color: #dbe4ee; }
  .hfacts { position: relative; line-height: 20px; } .hfacts i { display: block; }
  .sbody { display: flex; flex-wrap: wrap; gap: 28px 48px; padding: 28px 28px calc(28px + env(safe-area-inset-bottom, 0px)); }
  .film, .shows { flex: 1 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
  .rates { display: flex; flex-wrap: wrap; gap: 8px; }
  .rate { flex: 1 1 88px; padding: 8px 4px; border-radius: 10px; text-align: center; font-size: 12px; line-height: 18px; color: var(--secondary-text-color); background: var(--cc-tile); }
  .rate b { font-size: 16px; color: var(--primary-text-color); }
  .trailer { position: relative; display: block; max-width: 420px; aspect-ratio: 16 / 9; border-radius: 10px; overflow: hidden; background: #14263f; }
  .thumb { width: 100%; height: 100%; object-fit: cover; }
  .trailer > span { position: absolute; inset: 0; width: 56px; height: 56px; margin: auto; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center; color: #ffffff; background: rgba(8,18,38,.62); border: 1px solid rgba(255,255,255,.5); }
  .trailer .icon { width: 28px; height: 28px; }
  .btn { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px; border-radius: 18px; font-size: 13px; font-weight: 500; line-height: 16px; border: 1px solid var(--cc-edge); }
  .btn .icon { width: 16px; height: 16px; }
  .shead { display: flex; align-items: center; gap: 12px; } .shead h2 { flex: 1 1 0; min-width: 0; font-size: 20px; font-weight: 500; line-height: 26px; }
  .switch { min-height: 44px; display: flex; align-items: center; gap: 8px; }
  .switch i { box-sizing: border-box; width: 40px; height: 22px; border-radius: 11px; padding: 3px; border: 1px solid var(--secondary-text-color); }
  .switch i::before { content: ""; display: block; width: 14px; height: 14px; border-radius: 50%; background: var(--secondary-text-color); }
  .switch[aria-checked="true"] i { border-color: var(--cc-info); } .switch[aria-checked="true"] i::before { margin-left: auto; background: var(--cc-info); }
  .daytabs { display: flex; gap: 4px; border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.2)); }
  .day { flex: 1 1 0; min-width: 0; padding: 8px 0; text-align: center; font-size: 13px; line-height: 18px; }
  .day.on { font-weight: 700; box-shadow: inset 0 -2px 0 var(--cc-info); } .day[disabled] { cursor: default; opacity: .5; }
  .place { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 10px; background: var(--cc-tile); }
  .phead { display: flex; align-items: center; gap: 4px; } .phead b { font-size: 15px; font-weight: 500; overflow-wrap: anywhere; }
  .phead > span { flex: 1 1 0; min-width: 0; text-align: right; font-size: 12px; line-height: 16px; }
  .phead > span, .muted { color: var(--secondary-text-color); } .muted { font-size: 13px; }
  .like { flex: none; width: 44px; height: 44px; margin: -12px 0; display: grid; place-items: center; color: var(--secondary-text-color); } .like.on { color: var(--cc-alert); }
  .slots { display: flex; flex-wrap: wrap; gap: 8px; }
  .slot { box-sizing: border-box; min-width: 76px; min-height: 48px; padding: 7px 8px; border-radius: 10px; text-align: center; font-size: 12px; line-height: 15px; border: 1px solid var(--cc-edge); }
  .slot b { display: block; font-size: 15px; line-height: 18px; font-variant-numeric: tabular-nums; } .slot span { display: block; }
  /* On a phone the showings come first. */
  @container (max-width: 759px) {
    .hero { min-height: 250px; padding: 16px; } .hposter { width: 92px; } .htitles h2 { font-size: 22px; } .sbody { padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px)); } .film { order: 2; }
    .shade { background: linear-gradient(180deg, rgba(6,14,26,.9), rgba(6,14,26,.72) 38%, rgba(6,14,26,.4) 62%, rgba(6,14,26,.85)); }
  }
  .slot.hot { border-color: var(--hot); }`;

Object.assign(FamilyPanel.prototype, {
  /** The favourite cinemas of the user, read once: they come first, here as on the cards. */
  async _readLiked() {
    if (this._liked || !this._inv?.cinema) return;
    this._liked = new Set();
    try {
      const { value } = await this._hass.callWS({ type: "frontend/get_user_data", key: FP_FILM_FAVORITES });
      if (!Array.isArray(value?.favorites) || !value.favorites.length) return;
      this._liked = new Set(value.favorites);
      this._refresh();
    } catch (_e) {
      /* none known */
    }
  },
  /**
   * One cinema added to the favourites, or taken out: shown at once, saved over the list read again just before, one
   * change after the other. A list that cannot be read is never written over.
   */
  _toggleLiked(code) {
    const on = !this._liked?.has(code);
    const change = (codes) => [...codes.filter((c) => c !== code), ...(on ? [code] : [])];
    const show = (codes) => {
      this._liked = new Set(codes);
      this._refresh();
    };
    const shown = [...(this._liked || [])];
    // What Home Assistant holds, as last known: shown again once every change is answered
    if (!this._likings) this._likedKept = shown;
    this._likings = (this._likings || 0) + 1;
    show(change(shown));
    this._liking = Promise.resolve(this._liking).then(async () => {
      try {
        const { value } = await this._hass.callWS({ type: "frontend/get_user_data", key: FP_FILM_FAVORITES });
        const favorites = change(Array.isArray(value?.favorites) ? value.favorites : []);
        await this._hass.callWS({ type: "frontend/set_user_data", key: FP_FILM_FAVORITES, value: { ...value, favorites } });
        this._likedKept = favorites;
      } catch (_e) {
        /* refused: what is kept stays */
      }
      if (!--this._likings) show(this._likedKept);
    });
    return this._liking;
  },

  _openFilm(id, day) {
    this._closeFilm();
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${FP_FILM_CSS}</style><dialog class="sheet" tabindex="-1" aria-labelledby="sheet-title"></dialog>`;
    const dialog = root.querySelector("dialog");
    root.addEventListener("click", (ev) => {
      // Its buttons are not the panel's
      ev.stopPropagation();
      const { action, arg } = ev.target.closest?.("[data-action]")?.dataset || {};
      if (action === "close") this._closeFilm(true);
      else if (action === "like") this._toggleLiked(arg);
      else if (action === "sheet-day") this._film.day = arg;
      else if (action === "prices") this._film.prices = !this._film.prices;
      if (action === "sheet-day" || action === "prices") this._drawFilm();
    });
    // Escape, or the back button of a phone
    dialog.addEventListener("cancel", (ev) => {
      ev.preventDefault();
      this._closeFilm(true);
    });
    dialog.addEventListener("keydown", (ev) => ev.stopPropagation());
    root.addEventListener(
      "error",
      (ev) => {
        const src = ev.target.localName === "img" && ev.target.getAttribute("src");
        if (!src || FP_FILM_BROKEN.has(src)) return;
        FP_FILM_BROKEN.add(src);
        this._drawFilm();
      },
      true,
    );
    this._film = { id, day, prices: true, host, dialog };
    this._drawFilm();
    if (!this._film) return;
    this.shadowRoot.append(host);
    dialog.showModal();
    // Not its first button, which would show as chosen after a tap
    dialog.focus({ preventScroll: true });
  },
  /** Written again only when something changes, at the same place, the focus kept. */
  _drawFilm() {
    const f = this._film;
    if (!f) return;
    const seen = this._seenOf("cinema");
    const html = fpFilmSheet(this._hass, seen, this._cineOrder(seen), f, this._liked || new Set(), Date.now());
    if (!html) return this._closeFilm();
    if (html === f.html) return;
    f.html = html;
    const top = f.dialog.scrollTop;
    const { action, arg } = f.host.shadowRoot.activeElement?.dataset || {};
    f.dialog.innerHTML = html;
    f.dialog.scrollTop = top;
    if (action) [...f.dialog.querySelectorAll(`[data-action="${action}"]`)].find((b) => b.dataset.arg === arg)?.focus({ preventScroll: true });
  },
  /** Closed: the panel is drawn with what came meanwhile, and the focus goes back to the film. */
  _closeFilm(refocus) {
    const f = this._film;
    if (!f) return;
    this._film = null;
    f.host.remove();
    if (this._late) this._refresh();
    if (refocus) this.shadowRoot.querySelector(`[data-action="cinema-film"][data-film="${CSS.escape(String(f.id))}"]`)?.focus({ preventScroll: true });
  },
});
