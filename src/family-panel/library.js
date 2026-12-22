// ── Library loans: a bookcase per child, what goes back first, reservations ──
// Read from the library integrations (Danske Biblioteker, Bibliotheek.be, OMNIS), whose sensors list the loans in their
// attributes, and from one to-do list per child anywhere else: an item is a book, its due date the return date, ticking
// it returns the book. The model (fpLibrary) is a pure function; the tab is added to the panel's class.
import { fpAddDays, fpDate, fpDayKey, fpEsc, fpInitial, fpKeyOf, fpT, fpValid } from "./core.js";
import { FamilyPanel } from "./panel.js";
import { fpAvatar } from "./tabs.js";

// A book is due soon from this many days before its date
const FP_BOOK_SOON = 3;
// The loan length a new book starts from
const FP_BOOK_DAYS = 21;
const FP_BOOK_COLORS = ["#1971c2", "#3b4fc4", "#2b8a3e", "#0b7285", "#d9480f", "#8f2fb0", "#a61e4d", "#5c4a1f", "#495057"];
const fpBookColor = (title) => FP_BOOK_COLORS[[...String(title)].reduce((n, c) => (n * 45 + c.charCodeAt(0)) % 9973, 7) % FP_BOOK_COLORS.length];
// "Library Alex" is Alex's list: the word is dropped from the name of a list no child matches
const FP_LIBRARY_WORDS = /\b(?:library|books?|loans?)\b|biblioth?[eè]\p{L}*|bibliot\p{L}*|m[eé]diath[eè]que|b[uü]cherei|livres?|emprunts?/giu;

const fpFoldName = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/** The day of a loan's date in the shapes the integrations use: ISO, `31/12/2026` or `20261231`. */
export const fpLoanDay = (v) => {
  const s = String(v ?? "").trim();
  const fr = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (fr) return `${fr[3]}-${fr[2].padStart(2, "0")}-${fr[1].padStart(2, "0")}`;
  const flat = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  return flat ? `${flat[1]}-${flat[2]}-${flat[3]}` : fpKeyOf(s);
};

/** The loans and reservations of the library's sensors and to-do lists, the first to return first. */
export const fpLibrary = (hass, inv, todos = {}, now = Date.now()) => {
  const today = fpDayKey(now);
  const loans = [];
  const reservations = [];
  const lists = [];
  const kids = (inv?.children || []).map((c) => c.name);
  /** The child (else the family member) a sensor or a list is named after. */
  const ownerOf = (id, s, own) => {
    const label = s.attributes?.friendly_name || id.split(".")[1];
    const words = (v) => ` ${fpFoldName(v).split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;
    const text = words([own, label, id.split(".")[1]].join(" "));
    const people = [...kids, ...(inv.persons || []).map((p) => hass.states[p]?.attributes?.friendly_name).filter(Boolean)];
    // A first name in one or several words, the longest first: "Jean-Paul" before "Paul"
    const named = people.map((n) => [n, words(String(n).trim().split(/\s+/)[0])]).filter(([, first]) => first.trim() && text.includes(first));
    named.sort((x, y) => y[1].length - x[1].length);
    return named[0]?.[0] || own || label.replace(FP_LIBRARY_WORDS, "").replace(/^[\s\-–·:]+|[\s\-–·:]+$/g, "") || label;
  };
  const loan = (x) => {
    const days = x.due ? Math.round((Date.parse(x.due) - Date.parse(today)) / 864e5) : null;
    loans.push({ author: "", renew: null, todo: "", uid: "", ...x, days, late: days !== null && days < 0, soon: days !== null && days >= 0 && days <= FP_BOOK_SOON });
  };
  for (const id of inv?.library || []) {
    const s = hass.states[id];
    if (!s) continue;
    const a = s.attributes || {};
    if (id.startsWith("todo.")) {
      const owner = ownerOf(id, s, "");
      // 16: the list takes a due date (HA's TodoListEntityFeature)
      lists.push({ id, owner, dates: !!(a.supported_features & 16) });
      for (const x of todos[id] || []) if (x.status !== "completed") loan({ title: x.summary, owner, due: fpKeyOf(x.due), todo: id, uid: x.uid });
      continue;
    }
    if (!fpValid(s)) continue;
    const rows = (v) => Object.values(v && typeof v === "object" ? v : {}).filter((x) => x && typeof x === "object" && x.title);
    const has = (domain, service) => !!hass.services?.[domain]?.[service];
    if (a.type === "library_loan") {
      // Danske Biblioteker
      for (const x of rows(a.data))
        loan({
          title: x.title,
          author: x.author,
          owner: ownerOf(id, s, ""),
          due: fpLoanDay(x.due_date),
          renew: x.is_renewable && has("danish_libraries", "renew_loan") ? ["danish_libraries", "renew_loan", { target: id, loan_id: String(x.loan_id) }] : null,
        });
    } else if (a.type === "library_reservation") {
      for (const x of rows(a.data)) reservations.push({ title: x.title, author: x.author || "", owner: ownerOf(id, s, ""), until: fpLoanDay(x.pickup_deadline), ready: !!x.pickup_deadline, queue: x.number_in_queue || null });
    } else if (a.loandetails && a.username) {
      // Bibliotheek.be: the sensor of each account (those of a library repeat the same loans)
      for (const x of rows(a.loandetails))
        loan({
          title: x.title,
          author: x.author,
          owner: ownerOf(id, s, a.username),
          due: fpLoanDay(x.loan_till) || (Number.isFinite(x.days_remaining) ? fpDayKey(fpAddDays(now, x.days_remaining)) : ""),
          renew: x.extend_loan_id && has("bibliotheek_be", "extend_loan") ? ["bibliotheek_be", "extend_loan", { extend_loan_id: x.extend_loan_id, max_days_remaining: 365 }] : null,
        });
    } else if (Array.isArray(a.loans)) {
      // OMNIS: its renewal takes the account's config entry
      const entry = inv.library_entries?.[id];
      for (const x of rows(a.loans))
        loan({
          title: x.title,
          author: x.author,
          owner: ownerOf(id, s, a.display_name),
          due: fpLoanDay(x.due_date),
          renew: x.renewable && entry && has("omnis", "renew_loan") ? ["omnis", "renew_loan", { config_entry_id: entry, loan_id: String(x.loan_id) }] : null,
        });
    }
  }
  loans.sort((x, y) => (x.due || "9999").localeCompare(y.due || "9999") || String(x.title).localeCompare(String(y.title)));
  reservations.sort((x, y) => y.ready - x.ready || (x.queue || 0) - (y.queue || 0));
  // The children first, in the family's order, then whoever else borrows
  const found = [...new Set([...lists, ...loans, ...reservations].map((x) => x.owner))];
  const owners = [...kids.filter((k) => found.includes(k)), ...found.filter((o) => !kids.includes(o))];
  return { loans, reservations, lists, owners };
};

// ── Drawings ──

/** The town library beside the houses of the top bar, on the day and night grounds. */
export const fpLibrarySvg = (night) => `<svg class="fp-library" viewBox="0 0 130 90" aria-hidden="true"><g${night ? ' style="filter:brightness(.72) saturate(.9)"' : ""}>
  <path d="M4 80h112v-4H4zM9 76h102v-4H9z" fill="#c9bfae"/><rect x="15" y="38" width="90" height="34" fill="#efe4cf"/><path d="M10 38h100L60 14z" fill="#f7efe0" stroke="#cdbf9f"/><path d="M22 36h76L60 18z" fill="#b8643c"/>
  <path d="M50 25q5-2 10 1q5-3 10-1v8q-5-2-10 1q-5-3-10-1z" fill="#fff"/><path d="M60 26v8" stroke="#b8643c"/><rect x="50" y="48" width="20" height="24" rx="1" fill="#6b4226"/><path d="M60 48v24" stroke="#4a2c18"/>
  <g fill="#fffaf0" stroke="#d3c5a6"><rect x="18" y="41" width="6" height="31"/><rect x="43" y="41" width="6" height="31"/><rect x="71" y="41" width="6" height="31"/><rect x="96" y="41" width="6" height="31"/></g><path d="M14 38h92v3H14z" fill="#d8c9a8"/>
  <g transform="translate(114 66)"><rect y="10" width="13" height="4" rx="1" fill="#1971c2"/><rect x="1" y="6" width="12" height="4" rx="1" fill="#e8590c"/><rect x="-1" y="2" width="12" height="4" rx="1" fill="#2b8a3e"/></g></g>
  <g fill="${night ? "#ffe08a" : "#ffd97a"}" stroke="#a98d5a"><rect x="27" y="47" width="13" height="15"/><rect x="80" y="47" width="13" height="15"/></g><path d="M33.5 47v15M27 54h13M86.500 47v15M80 54h13" stroke="#a98d5a"/><g fill="#ffd166"><circle cx="57.500" cy="61" r="1"/><circle cx="62.500" cy="61" r="1"/></g></svg>`;

/** A book seen from the front, in its colour. */
const fpCover = (title) => {
  const c = fpBookColor(title);
  return `<svg class="cover" width="32" height="43" viewBox="0 0 34 46" aria-hidden="true"><path d="M5 3h26q2 0 2 2v38q0 2-2 2H5z" fill="#fff" stroke="#c3c9cf"/><rect x="1" y="1" width="29" height="42" rx="2.500" fill="${c}"/><rect x="1" y="1" width="5" height="42" rx="2" opacity=".25"/><g fill="#fff"><rect x="10" y="7" width="16" height="3" rx="1"/><rect x="10" y="12" width="11" height="2" rx="1" opacity=".7"/><circle cx="18" cy="28" r="7" opacity=".28"/><path d="M12 33l6-8 6 8z" opacity=".55"/></g></svg>`;
};

const FP_SHELF = 176; // the board's height in the drawing
const FP_SPINES = [50, 46, 50, 48];
const FP_HEIGHTS = [146, 142, 148, 140, 144, 148, 144];
const FP_DECOR = [
  [76, '<path d="M-26 0h52v-6h-52z" fill="#495057"/><path d="M0-6v-22" stroke="#868e96" stroke-width="4"/><circle cy="-58" r="32" fill="#4dabf7"/><path d="M-20-78q12-8 18 2t-6 12-6 12-12-6 6-20zM8-70q12-6 18 4t-4 16-14-2-6-12 6-6zM-4-42q8-2 10 4t-6 10-6-14z" fill="#51cf66"/><path d="M-30-36a38 38 0 0 0 56 4" stroke="#adb5bd" stroke-width="3" fill="none"/>'],
  [82, '<g transform="translate(-34 0)"><ellipse cx="34" cy="-20" rx="28" ry="20" fill="#c98a55"/><g fill="#c98a55"><circle cx="34" cy="-52" r="20"/><circle cx="18" cy="-68" r="8"/><circle cx="50" cy="-68" r="8"/></g><g fill="#efc9a0"><circle cx="18" cy="-68" r="4"/><circle cx="50" cy="-68" r="4"/><ellipse cx="34" cy="-46" rx="9" ry="7"/><ellipse cx="34" cy="-18" rx="15" ry="13"/></g><g fill="#3b2412"><circle cx="27" cy="-56" r="2.200"/><circle cx="41" cy="-56" r="2.200"/><ellipse cx="34" cy="-49" rx="3" ry="2"/></g><g fill="#b87842"><ellipse cx="12" cy="-6" rx="10" ry="7"/><ellipse cx="56" cy="-6" rx="10" ry="7"/></g></g>'],
  [70, '<g transform="translate(-6 0)"><path d="M-14 0h40l-6-34h-28z" fill="#e8a06a"/><path d="M-10-34h32v-6h-32z" fill="#d4874e"/><path d="M6-40V-70" stroke="#2f7d4f" stroke-width="3"/><g fill="#5bbf82"><ellipse cx="-8" cy="-64" rx="16" ry="7" transform="rotate(28 -8 -64)"/><ellipse cx="20" cy="-70" rx="16" ry="7" transform="rotate(-28 20 -70)"/></g><ellipse cx="6" cy="-84" rx="7" ry="15" fill="#7fd6a0"/></g>'],
];
const fpCut = (text, n) => {
  const s = [...String(text)];
  return s.length > n ? `${s.slice(0, n - 1).join("").trimEnd()}…` : s.join("");
};

/** One compartment of the bookcase: the name card, the spines with their return date, and what fills the room left. */
export const fpShelf = (hass, name, color, books, index = 0, width = 554) => {
  const H = FP_SHELF;
  const text = (x, y, size, fill, label, weight = 700) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${fill}">${fpEsc(label)}</text>`;
  let o = `<rect width="${width}" height="214" fill="#8a5f38"/><rect x="8" y="10" width="${width - 16}" height="${H - 10}" fill="#6f4a2a"/><path d="M8 10h${width - 16}v12H8z" opacity=".22"/>`;
  for (let x = 60; x < width - 20; x += 92) o += `<path d="M${x} 10V${H}" stroke="#5f3e22"/>`;
  o += `<rect y="${H}" width="${width}" height="26" fill="#b98350"/><rect y="${H}" width="${width}" height="3" fill="#d6a26d"/><rect y="${H + 26}" width="${width}" height="12" fill="#7b5230"/>`;
  o += `<g transform="translate(20 ${H})"><path d="M0 0V-62q0-12 12-12h70q12 0 12 12V0z" fill="#f3e6cc"/><circle cx="47" cy="-50" r="16" fill="${color}"/>${text(47, -45, 14, "#fff", fpInitial(name))}${text(47, -20, 13, "#3b2a18", fpCut(name, 12))}${text(47, -6, 11, "#5c4630", fpT("books_n", { n: books.length }), 400)}</g>`;
  let x = 126;
  const room = Math.floor((width - x - 20) / 55);
  const shown = books.length > room ? books.slice(0, room - 1) : books;
  shown.forEach((b, i) => {
    const w = FP_SPINES[i % 4];
    const h = FP_HEIGHTS[(i + index * 3) % 7];
    const kind = b.late ? 0 : b.soon ? 1 : 2;
    const band = ['<rect y="5" width="W" height="2" fill="#ffe8a3"/><rect y="9" width="W" height="1" fill="#ffe8a3"/>', '<rect y="4" width="W" height="6" opacity=".25"/>', '<rect y="6" width="W" height="3" fill="#fff" opacity=".7"/>'][String(b.title).length % 3].replaceAll("W", w);
    const label = fpCut(b.title, 19);
    o += `<g transform="translate(${x} ${H - h})"><title>${fpEsc(b.title)}</title><rect width="${w}" height="${h}" rx="3" fill="${fpBookColor(b.title)}"/><rect width="5" height="${h}" rx="2" fill="#fff" opacity=".22"/><rect x="${w - 6}" width="6" height="${h}" rx="2" opacity=".2"/>${band}<rect y="${h - 13}" width="${w}" height="2.500" fill="#ffe8a3"/>
      <text transform="translate(${w / 2 + 4} ${h - 19}) rotate(-90)" font-size="${label.length < 16 ? 11.5 : 10}" font-weight="700" fill="#fff">${fpEsc(label)}</text>${kind < 2 ? `<path d="M${w - 17} -7h11v30l-5.500-5-5.500 5z" fill="${["#e03131", "#ffd43b"][kind]}" stroke="#fff"/>` : ""}</g>`;
    if (b.due) o += `<rect x="${x - 1}" y="${H + 4}" width="${w + 2}" height="17" rx="2" fill="${["#ffe3e3", "#fff0c2", "#fffdf5"][kind]}"/>${text(x + w / 2, H + 16, 10, ["#b02020", "#7a4a00", "#4a3a22"][kind], fpDate(hass, `${b.due}T12:00:00`, { day: "numeric", month: "short" }))}`;
    x += w + 5;
  });
  if (shown.length < books.length) o += `<rect x="${x}" y="${H - 30}" width="44" height="26" rx="13" fill="#f3e6cc"/>${text(x + 22, H - 12, 13, "#3b2a18", `+${books.length - shown.length}`)}`;
  else
    for (let i = 0, d = index; i < FP_DECOR.length - 1; i++, d++) {
      const [w, art] = FP_DECOR[d % FP_DECOR.length];
      if (x + w > width - 14) break;
      o += `<g transform="translate(${x + w / 2 + 4} ${H})">${art}</g>`;
      x += w + 10;
    }
  const said = `${name} · ${books.map((b) => [b.title, b.due ? fpDate(hass, `${b.due}T12:00:00`) : ""].filter(Boolean).join(", ")).join(" · ") || fpT("no_books")}`;
  return `<svg role="img" aria-label="${fpEsc(said)}" viewBox="0 0 ${width} 214">${o}</svg>`;
};

FamilyPanel.STYLE += `
  .fp-library { position:absolute; right:604px; bottom:0; height:90px; width:130px; }
  @container fp-bar (max-width: 1180px) { .fp-library { display:none; } }
  .shelf { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); border-radius:10px; overflow:hidden; background:#8a5f38; }
  .shelf.one { grid-template-columns:minmax(0,1fr); }
  .shelf svg { display:block; width:100%; height:auto; font-family:inherit; }
  .night-ui .shelf { filter:brightness(.88); }
  .legend { text-align:right; }
  .book { flex-wrap:wrap; }
  .book .grow { flex:1 1 130px; }
  .book .grow b, .book .grow .small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .book .cover { flex:none; }
  .book.bad { background:color-mix(in srgb, var(--fp-bad) 11%, var(--fp-card)); }
  .book.warn { background:color-mix(in srgb, var(--fp-warn) 13%, var(--fp-card)); }
  .bookform { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px; margin-bottom:12px; }
  .bookform input, .bookform select { font:inherit; font-size:13px; min-width:0; padding:8px 12px; border-radius:999px; border:1px solid var(--fp-line); background:var(--fp-card); color:inherit; }
  .bookform .btns { grid-column:1 / -1; margin:0; justify-content:flex-end; }
  @container fp-main (max-width: 640px) { .shelf { grid-template-columns:minmax(0,1fr); } .shelf.one, .shelf { overflow-x:auto; } .shelf svg { min-width:460px; } .shelf.one svg { min-width:760px; } .bookform { grid-template-columns:minmax(0,1fr); } }
`;

Object.assign(FamilyPanel.prototype, {
  _library(now = Date.now()) {
    return fpLibrary(this._hass, this._inv, this._todos, now);
  },
  /** A book's action: returned (a to-do list) or renewed (an integration that can). */
  _bookAction(b, i) {
    if (b.todo) return this._btn(fpT("returned"), `data-action="todo" data-todo="${fpEsc(b.todo)}" data-uid="${fpEsc(b.uid)}" data-done="1"`);
    return b.renew ? this._btn(fpT("renew"), `data-action="renew" data-book="${i}"`) : "";
  },
  _bookWhen(b, now) {
    if (b.days === null) return fpT("no_due_date");
    if (b.late) return `${fpT("overdue_title")} · ${this._since(b.due, now)}`;
    return b.days === 0 ? fpT("today") : b.days === 1 ? fpT("tomorrow") : fpT("in_days", { n: b.days });
  },
  _libraryTab(now) {
    const { loans, reservations, lists, owners } = this._library(now);
    const filter = owners.includes(this._reader) ? this._reader : "";
    const of = (xs) => xs.filter((x) => !filter || x.owner === filter);
    const day = (key, opts = { weekday: "short", day: "numeric", month: "short" }) => fpDate(this._hass, `${key}T12:00:00`, opts);
    const avatar = (name, size = 28) => fpAvatar(name, this._colorOf(name), "", size);
    const tag = (cls, label) => `<span class="tag${cls ? "" : " n"}"${cls ? ` style="--c:var(--fp-${cls})"` : ""}>${fpEsc(label)}</span>`;
    const row = (b) => {
      const cls = b.late ? "bad" : b.soon ? "warn" : "";
      return `<div class="item book ${cls}">${fpCover(b.title)}<span class="grow"><b title="${fpEsc(b.title)}">${fpEsc(b.title)}</b><span class="small muted">${fpEsc([b.due ? day(b.due) : "", b.author].filter(Boolean).join(" · "))}</span></span>${tag(cls, this._bookWhen(b, now))}${avatar(b.owner)}${this._bookAction(b, loans.indexOf(b))}</div>`;
    };
    const chips =
      owners.length > 1
        ? `<div class="picker">${["", ...owners].map((o) => `<button class="chip${filter === o ? " sel" : ""}" data-action="reader" data-owner="${fpEsc(o)}">${fpEsc(o || fpT("all"))}</button>`).join("")}</div>`
        : "";
    const shelves = filter ? [filter] : owners;
    const shelf = shelves.length
      ? `<div class="card"><div class="h"><b>${fpEsc(fpT("the_shelf"))}</b><span class="small muted legend">${fpEsc(fpT("shelf_legend"))}</span></div><div class="shelf${shelves.length === 1 ? " one" : ""}">${shelves
          .map((o, i) => fpShelf(this._hass, o, this._colorOf(o), loans.filter((b) => b.owner === o), owners.indexOf(o), shelves.length === 1 || (shelves.length % 2 && i === shelves.length - 1) ? 1108 : 554))
          .join("")}</div></div>`
      : "";
    const mine = of(loans);
    const first = mine.filter((b) => b.late || b.soon);
    const later = mine.filter((b) => !b.late && !b.soon);
    const card = (title, side, body, none) => `<div class="card"><div class="h"><b>${fpEsc(title)}</b>${side}</div>${body || `<div class="empty">${fpEsc(none)}</div>`}</div>`;
    const count = (n) => `<span class="small muted">${fpEsc(fpT("books_n", { n }))}</span>`;
    const soonCard = card(fpT("return_soon"), count(first.length), first.map(row).join(""), fpT("nothing_to_return"));
    const days = [...new Set(later.map((b) => b.due))];
    const editable = lists.filter((l) => this._hass.states[l.id]?.state !== "unavailable");
    const add = editable.length && !this._bookDraft ? this._btn(fpT("add_book"), 'data-action="book-add"') : "";
    const laterCard = card(
      fpT("later"),
      add || count(later.length),
      this._bookForm(editable, filter) + days.map((d) => `<div class="sect">${fpEsc(d ? day(d, { weekday: "long", day: "numeric", month: "long" }) : fpT("no_due_date"))}</div>${later.filter((b) => b.due === d).map(row).join("")}`).join(""),
      fpT("no_books"),
    );
    const kept = of(reservations);
    const ready = kept.filter((r) => r.ready).length;
    const reserved = kept.length
      ? card(
          fpT("reservations"),
          ready ? `<span class="small muted">${fpEsc(fpT("ready_n", { n: ready }))}</span>` : "",
          kept
            .map((r) => {
              const note = r.until ? fpT("pick_up_by", { day: day(r.until) }) : r.queue ? fpT("queue_n", { n: r.queue }) : r.author;
              return `<div class="item book">${fpCover(r.title)}<span class="grow"><b title="${fpEsc(r.title)}">${fpEsc(r.title)}</b><span class="small muted">${fpEsc(note)}</span></span>${tag(r.ready ? "good" : "", fpT(r.ready ? "ready" : "waiting"))}${avatar(r.owner)}</div>`;
            })
            .join(""),
        )
      : "";
    const perChild =
      lists.length && !filter
        ? card(
            fpT("per_child"),
            "",
            owners
              .map((o) => {
                const xs = loans.filter((b) => b.owner === o);
                const late = xs.filter((b) => b.late).length;
                const soon = xs.filter((b) => b.soon).length;
                return `<div class="item">${avatar(o, 34)}<span class="grow"><b>${fpEsc(o)}</b><span class="small muted">${fpEsc(fpT("books_n", { n: xs.length }))}</span></span>${late ? tag("bad", fpT("overdue_n", { n: late })) : soon ? tag("warn", fpT("soon_n", { n: soon })) : tag("good", fpT("all_good"))}</div>`;
              })
              .join(""),
          )
        : "";
    const failed = this._bookError ? `<div class="card note badc" role="alert">${fpEsc(this._bookError)}</div>` : "";
    return `${chips}<div class="col">${failed}${shelf}<div class="two"><div class="col">${soonCard}${reserved}${perChild}</div>${laterCard}</div></div>`;
  },
  /** A book added to a child's list, with the day it goes back. */
  _bookForm(lists, filter) {
    const d = this._bookDraft;
    if (!d || !lists.length) return "";
    const list = lists.find((l) => l.id === d.list) || lists.find((l) => l.owner === filter) || lists[0];
    const select = `<select data-draft="list" aria-label="${fpEsc(fpT("child"))}">${lists.map((l) => `<option value="${fpEsc(l.id)}"${l === list ? " selected" : ""}>${fpEsc(l.owner)}</option>`).join("")}</select>`;
    return `<div class="bookform"><input data-draft="title" value="${fpEsc(d.title)}" placeholder="${fpEsc(fpT("book_title"))}" aria-label="${fpEsc(fpT("book_title"))}">${select}
      ${list.dates ? `<input type="date" data-draft="due" value="${fpEsc(d.due)}" aria-label="${fpEsc(fpT("return_date"))}">` : ""}<div class="btns">${this._btn(fpT("cancel"), 'data-action="book-cancel"')}${this._btn(fpT("add_book"), `data-action="book-save" data-todo="${fpEsc(list.id)}"${list.dates ? ' data-dates="1"' : ""}`, "acc")}</div></div>`;
  },
  /** The tab's own actions; false when `d` is another tab's. */
  async _libraryAction(d) {
    const a = d.action;
    if (a === "reader") this._reader = d.owner || "";
    else if (a === "book-add") this._bookDraft = { title: "", list: "", due: fpDayKey(fpAddDays(Date.now(), FP_BOOK_DAYS)) };
    else if (a === "book-cancel") this._bookDraft = null;
    else if (a === "book-save") {
      const { title, due } = this._bookDraft || {};
      if (!title?.trim()) return true;
      await this._libraryCall(["todo", "add_item", { item: title.trim(), ...(d.dates && due ? { due_date: due } : {}) }, { entity_id: d.todo }]);
      if (!this._bookError) this._bookDraft = null;
      await this._fetch();
      return true;
    } else if (a === "renew") {
      const renew = this._library().loans[Number(d.book)]?.renew;
      if (renew) await this._libraryCall(renew);
    } else return false;
    this._render();
    return true;
  },
  /** Calls a service, its refusal (a book someone else reserved) shown in the tab. */
  async _libraryCall(call) {
    this._bookError = "";
    try {
      await this._hass.callService(...call);
    } catch (err) {
      this._bookError = err?.message || fpT("failed");
    }
  },
});
