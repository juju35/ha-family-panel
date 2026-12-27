// ── The family's vote, on the Today tab: one question, its choices as bars with the faces of who chose them ──
// Kept by the integration (vote.py) and followed over a subscription. A user votes for the person their account is linked
// to; an account linked to nobody (a tablet on the wall) picks who is voting first. The model (fpVote) is a pure function.
import { fpAddDays, fpDayKey, fpEsc, fpT, fpTime, fpWeekday } from "./core.js";
import { FamilyPanel } from "./panel.js";
import { fpAvatar } from "./tabs.js";

export const FP_VOTE_CHOICES = 3;
// A result stays a day on the panel, then makes room for the next question
const FP_VOTE_RESULT = 864e5;
const FP_VOTE_ICONS = {
  bars: "M22,21H2V3H4V19H6V10H10V19H12V6H16V19H18V14H22V21Z",
  trophy: "M18 2C17.1 2 16 3 16 4H8C8 3 6.9 2 6 2H2V11C2 12 3 13 4 13H6.2C6.6 15 7.9 16.7 11 17V19.08C8 19.54 8 22 8 22H16C16 22 16 19.54 13 19.08V17C16.1 16.7 17.4 15 17.8 13H20C21 13 22 12 22 11V2H18M6 11H4V4H6V11M20 11H18V4H20V11Z",
  clock: "M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z",
};
export const fpVoteIcon = (name, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${FP_VOTE_ICONS[name]}"/></svg>`;
export const fpLocalInput = (t) => `${fpDayKey(t)}T${String(new Date(t).getHours()).padStart(2, "0")}:${String(new Date(t).getMinutes()).padStart(2, "0")}`;

/** What the panel shows of the integration's answer: the running question, its result for a day, else nothing. */
export const fpVote = (seen, now = Date.now()) => {
  const v = seen?.vote;
  if (!v) return null;
  const ended = v.ended ? Date.parse(v.ended) : null;
  if (ended !== null && now - ended > FP_VOTE_RESULT) return null;
  const cast = v.counts.reduce((a, b) => a + b, 0);
  const best = Math.max(0, ...v.counts);
  return {
    ...v,
    over: ended !== null,
    cast,
    options: v.choices.map((name, i) => ({ name, count: v.counts[i], pct: cast ? Math.round((v.counts[i] / cast) * 100) : 0, who: v.voters.filter((p) => v.votes[p] === i) })),
    winners: best ? v.choices.map((_, i) => i).filter((i) => v.counts[i] === best) : [],
    missing: v.voters.filter((p) => v.votes[p] === undefined),
    // Does this user still have something to do: their own vote, or anyone's on a shared tablet
    waits: ended === null && (seen.shared ? cast < v.total : v.voters.includes(seen.me) && v.votes[seen.me] === undefined),
  };
};
/** The end a new question starts from: tonight at 20:00, tomorrow once that is too close. */
export const fpVoteEnd = (now) => {
  const d = new Date(now);
  const at = new Date(d.getHours() < 19 ? now : fpAddDays(now, 1));
  at.setHours(20, 0, 0, 0);
  return at.getTime();
};
/** Can this draft be asked: a question, two different choices at least, an end to come? */
export const fpVoteReady = (draft, now) => {
  const choices = draft.choices.map((c) => c.trim()).filter(Boolean);
  return !!draft.question.trim() && choices.length >= 2 && new Set(choices.map((c) => c.toLowerCase())).size === choices.length && Date.parse(draft.end) > now;
};

FamilyPanel.STYLE += `
  .vhead { display:flex; align-items:center; gap:12px; }
  .vhead .t { flex:1; min-width:0; } .vhead .t > * { display:block; overflow-wrap:anywhere; }
  .vhead .q { font-size:16px; font-weight:700; line-height:1.3; } .vhead .tag, .vhead .btn { flex:none; }
  .vic { width:40px; height:40px; border-radius:50%; flex:none; display:grid; place-items:center; color:var(--c, var(--fp-accent)); background:color-mix(in srgb, var(--c, var(--fp-accent)) 14%, transparent); }
  .vwho { display:flex; align-items:center; justify-content:space-between; gap:10px; background:var(--fp-tile); border-radius:10px; padding:8px 12px; margin-top:12px; }
  .vwho > span:last-child { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:4px; }
  .vface { all:unset; cursor:pointer; padding:3px; border-radius:50%; display:grid; }
  .vface.has .av { opacity:.45; } .vface.sel { box-shadow:0 0 0 2.5px var(--fp-accent); } .vface.sel .av { opacity:1; }
  .vface:focus-visible, .vopt:focus-visible { outline:2px solid var(--fp-accent); outline-offset:2px; }
  .vopt { position:relative; display:flex; align-items:center; gap:10px; width:100%; min-height:50px; margin-top:8px; padding:8px 12px; overflow:hidden; font:inherit; font-size:14px; font-weight:600;
          text-align:left; color:inherit; background:var(--fp-tile); border:1px solid var(--fp-line); border-radius:10px; cursor:pointer; }
  .vopt[disabled] { cursor:default; } .vopt.mine { border-color:var(--fp-accent); box-shadow:inset 0 0 0 1px var(--fp-accent); }
  .vopt:not([disabled]):hover { border-color:color-mix(in srgb, var(--fp-accent) 50%, transparent); }
  .vopt > i { position:absolute; inset:0 auto 0 0; background:color-mix(in srgb, var(--fp-accent) 20%, transparent); }
  .vopt > span { position:relative; } .vopt .nm { flex:1; min-width:0; overflow-wrap:anywhere; } .vopt .nb { min-width:12px; text-align:right; }
  .faces { display:flex; flex:none; } .faces .av { box-shadow:0 0 0 2px var(--fp-card); } .faces .av + .av { margin-left:-7px; }
  .vfoot { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:12px; min-height:34px; }
  .vfoot .small { display:flex; align-items:center; gap:8px; min-width:0; }
  .vform label { display:block; font-size:12px; color:var(--fp-muted); min-width:0; }
  .vform input { display:block; width:100%; min-width:0; margin-top:4px; font:inherit; font-size:14px; padding:9px 12px; border-radius:10px; border:1px solid var(--fp-line); background:transparent; color:var(--primary-text-color); color-scheme:inherit; }
  .night-ui .vform input { color-scheme:dark; }
  .vform input:focus-visible { outline:2px solid var(--fp-accent); outline-offset:0; }
  .vchoices { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; margin-top:12px; }
  .vchoices.stacked { grid-template-columns:minmax(0,1fr); }
  .vform .vfoot { flex-wrap:wrap; } .vend { display:flex !important; align-items:center; gap:8px; } .vend input { margin:0; width:auto; font-size:13px; padding:7px 10px; }
  .vform .btns { margin:0 0 0 auto; }
  @container fp-main (max-width: 520px) { .vchoices { grid-template-columns:minmax(0,1fr); } }
`;

Object.assign(FamilyPanel.prototype, {
  /** Follows the family's question; nothing without it (an older integration, a Home Assistant that cannot subscribe). */
  async _watchVote() {
    const connection = this._hass?.connection;
    if (this._voteOff || !this._inv || !connection?.subscribeMessage) return;
    const token = (this._voteOff = {});
    try {
      const off = await connection.subscribeMessage((seen) => {
        // Drawn again only when what is shown changes: the same answer comes back at every reconnection
        const next = JSON.stringify(seen);
        if (this._voteOff !== token || next === this._voteSeen) return;
        this._voteSeen = next;
        this._voteData = seen;
        this._refresh();
      }, { type: "family_panel/vote/subscribe" });
      if (this._voteOff === token) token.off = off;
      else off();
    } catch (_e) {
      if (this._voteOff === token) this._voteOff = null;
    }
  },
  _unwatchVote() {
    this._voteOff?.off?.();
    this._voteOff = null;
  },
  _personName(id) {
    return this._hass.states[id]?.attributes?.friendly_name || id.slice(7);
  },
  _face(id, size) {
    const name = this._personName(id);
    return fpAvatar(name, this._colorOf(name), this._hass.states[id]?.attributes?.entity_picture, size);
  },
  _faces(ids, size = 28) {
    return ids.length ? `<span class="faces" title="${fpEsc(ids.map((id) => this._personName(id)).join(", "))}">${ids.map((id) => this._face(id, size)).join("")}</span>` : "";
  },
  /** Who votes on this panel: the user, or on a shared tablet the face picked, else the first who has not voted. */
  _voterNow(v) {
    if (!this._voteData.shared) return v.voters.includes(this._voteData.me) ? this._voteData.me : null;
    return v.voters.includes(this._voter) ? this._voter : v.missing[0] || null;
  },

  _voteCard(now) {
    // Followed, and at least two people to answer
    if (!this._voteData || this._inv.persons.length < 2) return "";
    const v = fpVote(this._voteData, now);
    const card = (cls, body) => `<div class="card vote ${cls}">${body}</div>`;
    if (this._voteDraft && (!v || v.over)) return card("vform", this._voteForm(now));
    if (!v)
      return card("", `<div class="vhead"><span class="vic">${fpVoteIcon("bars", 22)}</span><span class="t"><span class="q">${fpEsc(fpT("vote_invite"))}</span><span class="small muted">${fpEsc(fpT("vote_invite_hint"))}</span></span>${this._btn(fpT("vote_ask"), 'data-action="vote-new"', "acc")}</div>`);
    const count = fpT("vote_count", { n: v.cast, total: v.total });
    if (v.over) {
      const title = v.winners.length === 1 ? v.choices[v.winners[0]] : v.winners.length ? `${fpT("vote_tie")} · ${v.winners.map((i) => v.choices[i]).join(", ")}` : fpT("vote_none");
      return card("", `<div class="vhead" style="${v.winners.length ? "--c:var(--fp-good)" : ""}"><span class="vic">${fpVoteIcon(v.winners.length ? "trophy" : "bars", 22)}</span><span class="t"><span class="small muted">${fpEsc(v.question)}</span><span class="q" style="font-size:19px">${fpEsc(title)}</span><span class="small muted">${fpEsc(count)}</span></span>${v.winners.length === 1 ? this._faces(v.options[v.winners[0]].who) : ""}${this._btn(fpT("vote_new"), 'data-action="vote-new"')}</div>`);
    }
    const end = Date.parse(v.end);
    const time = `${fpDayKey(end) === fpDayKey(now) ? "" : `${fpWeekday(this._hass, end)} `}${fpTime(this._hass, end)}`;
    const voter = this._voterNow(v);
    const shared = this._voteData.shared;
    const who = shared
      ? `<div class="vwho"><span class="small muted">${fpEsc(fpT("vote_who"))}</span><span>${v.voters.map((p) => `<button class="vface${v.votes[p] === undefined ? "" : " has"}${p === voter ? " sel" : ""}" data-action="vote-who" data-person="${fpEsc(p)}" aria-pressed="${p === voter}" aria-label="${fpEsc(this._personName(p))}" title="${fpEsc(this._personName(p))}">${this._face(p, 36)}</button>`).join("")}</span></div>`
      : "";
    const options = v.options
      .map((o, i) => {
        const mine = !!voter && v.votes[voter] === i;
        return `<button class="vopt${mine ? " mine" : ""}" data-action="vote-cast" data-choice="${i}" aria-pressed="${mine}"${voter ? "" : " disabled"}><i style="width:${o.pct}%"></i><span class="nm">${fpEsc(o.name)}</span>${this._faces(o.who)}<span class="nb">${o.count}</span></button>`;
      })
      .join("");
    const others = v.missing.filter((p) => shared || p !== voter);
    const names = others.map((p) => this._personName(p));
    const foot =
      voter && v.votes[voter] === undefined
        ? shared ? fpT("vote_touch", { name: this._personName(voter) }) : fpT("vote_touch_own")
        : names.length === 1 ? fpT("vote_missing_one", { name: names[0] }) : names.length ? fpT("vote_missing", { names: names.join(", ") }) : "";
    const face = foot && names.length === 1 && !(voter && v.votes[voter] === undefined) ? this._face(others[0], 22) : "";
    return card("", `<div class="vhead"><span class="vic">${fpVoteIcon("bars", 22)}</span><span class="t"><span class="q">${fpEsc(v.question)}</span><span class="small muted">${fpEsc(v.by ? fpT("vote_asked_by", { name: this._personName(v.by), time }) : fpT("vote_until", { time }))}</span></span><span class="tag">${fpEsc(count)}</span></div>
      ${who}<div style="margin-top:12px">${options}</div>
      <div class="vfoot"><span class="small muted">${face}<span>${fpEsc(foot)}</span></span>${v.can_end ? this._btn(fpT("vote_end"), 'data-action="vote-end"', "acc") : ""}</div>`);
  },
  _voteForm(now) {
    const d = this._voteDraft;
    const input = (field, label, value) => `<label>${fpEsc(label)}<input data-vote="${field}" maxlength="120" autocomplete="off" value="${fpEsc(value)}"></label>`;
    return `<div class="h"><b>${fpEsc(fpT("vote_new"))}</b></div>${input("question", fpT("vote_question"), d.question)}
      <div class="vchoices${d.stacked ? " stacked" : ""}">${d.choices.map((c, i) => input(i, fpT("vote_choice", { n: i + 1 }), c)).join("")}</div>
      ${d.error ? `<p class="note" role="alert" style="color:var(--fp-bad);margin:10px 0 0">${fpEsc(d.error)}</p>` : ""}
      <div class="vfoot"><label class="vend">${fpVoteIcon("clock", 18)}<span>${fpEsc(fpT("vote_ends"))}</span><input type="datetime-local" data-vote="end" min="${fpLocalInput(now)}" value="${fpEsc(d.end)}"></label>
      <div class="btns">${this._btn(fpT("cancel"), 'data-action="vote-cancel"')}${this._btn(fpT("vote_send"), `data-action="vote-send"${fpVoteReady(d, now) ? "" : " disabled"}`, "acc")}</div></div>`;
  },
  /** A field of the new question, kept while it is typed; only the send button follows, nothing is drawn again. */
  _voteInput(el) {
    const field = el?.dataset?.vote;
    const d = this._voteDraft;
    if (!d || field === undefined) return false;
    if (field === "question" || field === "end") d[field] = el.value;
    else d.choices[Number(field)] = el.value;
    const send = this.shadowRoot.querySelector('[data-action="vote-send"]');
    if (send) send.disabled = !fpVoteReady(d, Date.now());
    return true;
  },
  async _voteAction(d) {
    if (!d.action?.startsWith("vote-")) return false;
    const call = (command, data) => this._hass.callWS({ type: `family_panel/vote/${command}`, ...data });
    const v = fpVote(this._voteData);
    if (d.action === "vote-new") {
      const end = fpLocalInput(fpVoteEnd(Date.now()));
      // `auto`: the end as long as it was not set by hand; it follows the outings and the films put in the question
      this._voteDraft = { question: "", choices: Array(FP_VOTE_CHOICES).fill(""), starts: {}, end, auto: end };
      this._render();
      this.shadowRoot.querySelector('[data-vote="question"]')?.focus?.({ preventScroll: true });
    } else if (d.action === "vote-cancel") {
      this._voteDraft = null;
      this._render();
    } else if (d.action === "vote-who") {
      this._voter = d.person;
      this._render();
    } else if (d.action === "vote-cast" && v) {
      const person = this._voterNow(v);
      if (!person) return true;
      // A shared tablet goes on to the next one who has not voted
      this._voter = null;
      await call("cast", { vote: v.id, choice: Number(d.choice), ...(this._voteData.shared ? { person } : {}) }).catch(() => {});
    } else if (d.action === "vote-end" && v) {
      if (!d.confirmed) return this._askFirst(fpT("vote_confirm_end"), fpT("vote_end"), d);
      await call("end", { vote: v.id }).catch(() => {});
    } else if (d.action === "vote-send" && this._voteDraft) {
      const { question, choices, end } = this._voteDraft;
      try {
        await call("ask", { question: question.trim(), choices: choices.map((c) => c.trim()).filter(Boolean), end: new Date(end).toISOString() });
        this._voteDraft = null;
      } catch (_e) {
        this._voteDraft.error = fpT("vote_refused");
      }
      this._render();
    }
    return true;
  },
});
