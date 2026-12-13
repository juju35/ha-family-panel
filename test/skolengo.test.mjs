import assert from "node:assert/strict";
import { test } from "node:test";
import { inventory, NOW, skolengoChild, skolengoStates, states } from "../scripts/mock-states.mjs";
import { defined, fp } from "./load.mjs";

// A Skolengo pupil (infernalK/ha-skolengo): the panel reads the same sensors and attributes as the Skolengo card
const hass = { states: { ...states, ...skolengoStates }, locale: { language: "en", time_format: "24" } };
const lou = fp.fpChild(hass, skolengoChild, NOW);
const at = (iso) => new Date(iso).toTimeString().slice(0, 5);

test("Skolengo lessons: subject, times, room, teachers and canceled ones", () => {
  assert.deepEqual(
    lou.lessonsToday.map((l) => [l.subject, at(l.start), at(l.end), l.room, l.teacher, l.canceled]),
    [
      ["Mathematics", "08:00", "09:00", "B12", "Mr Roussel", false],
      ["French", "09:00", "10:00", "A04", "Ms Lambert", false],
      ["English", "10:15", "11:15", "A11", "Ms Perrin", true],
      ["Physical Education", "13:30", "15:30", "Gym", "Mr Caron", false],
    ],
  );
  // The next school day sorted by time, and it is tomorrow: school tomorrow from the first lesson not canceled
  assert.deepEqual(
    lou.nextDay.map((l) => l.subject),
    ["Music", "Technology", "Mathematics"],
  );
  assert.equal(lou.lessons.length, 3);
  const tomorrow = fp.fpSchoolTomorrow(hass, [lou], null);
  assert.equal(tomorrow.school, true);
  assert.equal(at(tomorrow.first), "09:00");
});

test("Skolengo homework: to do and done, due date, title and text of its HTML, teacher", () => {
  assert.equal(lou.homeworkCount, 2);
  assert.deepEqual(
    lou.allHomework.map((h) => [h.subject, h.text, h.done]),
    [
      ["Mathematics", "Linear equations", false],
      ["Technology", "Bridge model", true],
      ["French", "Reading", false],
    ],
  );
  assert.equal(lou.allHomework[0].detail, "Revise chapter 4 for the test. Exercises 12 to 15 page 86 · Mr Roussel");
  assert.deepEqual(
    lou.homework.map((h) => h.subject),
    ["Mathematics", "French"],
  );
  assert.equal(fp.fpHtmlText("<p>A&amp;B&#233;<script>x</script></p><br>c"), "A&Bé c");
});

test("Skolengo grades: the current term's marks on their scale, coefficient, class average, averages per subject", () => {
  assert.equal(lou.average, 13.21);
  assert.equal(lou.term, "t1");
  assert.deepEqual(
    lou.terms.map((t) => t.label),
    ["Term 1", "Term 2"],
  );
  // Skill-only evaluations (no mark) and the other terms' marks are left out
  assert.deepEqual(
    lou.grades.map((g) => [g.subject, g.comment, g.value, g.outOf, g.coef, g.classAvg]),
    [
      ["Mathematics", "Fractions quiz", 16.5, 20, 1, 12.4],
      ["French", "Dictation", 13, 20, 1, 11.8],
      ["History-Geography", "The Middle Ages", 9.5, 20, 2, 11.2],
      ["English", "Listening", 8, 10, 1, 6.5],
    ],
  );
  assert.deepEqual(
    lou.averages.map((a) => [a.subject, a.value, a.classAvg]),
    [
      ["Mathematics", 15.2, 12.1],
      ["French", 12.8, 11.6],
      ["History-Geography", 10.4, 11.3],
    ],
  );
  // A term the breakdown leaves out has no grades yet; without a breakdown, the whole year
  const t2 = fp.fpTermData(hass.states[skolengoChild.school.entities.grades], hass.states[skolengoChild.school.entities.average], "t2");
  assert.deepEqual([t2.average, t2.grades.length, t2.averages.length], [null, 0, 0]);
  const plain = { ...skolengoStates[skolengoChild.school.entities.grades], attributes: { evaluations: skolengoStates[skolengoChild.school.entities.grades].attributes.evaluations } };
  const plainAvg = { ...skolengoStates[skolengoChild.school.entities.average], attributes: { by_subject: [{ subject: "Music", average: 9, class_average: 12 }] } };
  const year = fp.fpChild({ ...hass, states: { ...hass.states, [skolengoChild.school.entities.grades]: plain, [skolengoChild.school.entities.average]: plainAvg } }, skolengoChild, NOW);
  assert.deepEqual([year.average, year.grades.length, year.terms.length, year.averages[0].classAvg], [12.5, 5, 0, 12]);
});

test("Skolengo school life and news", () => {
  assert.deepEqual(
    lou.absenceList.map((a) => [a.justified, a.hours, a.reason]),
    [
      [false, `${at(lou.absenceList[0].from)} – ${at(lou.absenceList[0].to)}`, ""],
      [true, lou.absenceList[1].hours, "Illness · Medical certificate given"],
    ],
  );
  assert.match(lou.absenceList[1].hours, /^→ /);
  assert.deepEqual([lou.delayList[0].minutes, lou.delayList[0].reason, lou.delayList[0].justified], [12, "Bus late", true]);
  assert.deepEqual([lou.punishments[0].nature, lou.punishments[0].reason], ["Detention", "Repeated lateness · Head teacher · Copy the school rules"]);
  assert.equal(lou.exemptions[0].reason, "Sprained ankle · No running");
  assert.deepEqual(
    lou.observations.map((o) => [o.reason, o.tone]),
    [
      ["Very good participation", "good"],
      ["Forgotten equipment", "bad"],
    ],
  );
  assert.deepEqual(
    lou.infos.map((i) => [i.title, i.author, i.unread]),
    [
      ["Winter concert rehearsals", "Ms Renaud", false],
      ["Parent-teacher meetings", "Head teacher", false],
    ],
  );
  // No read state in Skolengo's news: no unread counter
  assert.equal(lou.messages, null);
});

test("School tab with a Skolengo pupil: every card, the term chips", async () => {
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    const inv = { ...inventory, children: [skolengoChild] };
    const el = new (defined.get("family-panel"))();
    el.route = { path: "/school" };
    el.hass = { ...hass, user: { is_admin: true }, themes: { darkMode: false }, services: {}, callWS: async (msg) => (msg.type === "todo/item/list" ? { items: [] } : inv), callApi: async () => [], callService: async () => {} };
    await new Promise((r) => setTimeout(r, 20));
    const html = el.shadowRoot.innerHTML;
    assert.match(html, /Mathematics<\/b> <span class="small muted">B12 · Mr Roussel/);
    // As on the Skolengo card (#16): the subject's colour, the canceled lesson's badge.
    assert.match(html, /class="les cx"><span class="tm">[^<]*<\/span><span class="sbar" style="--sc:#8a7bd8"><\/span><span class="grow"><b>English<\/b> <span class="small muted">A11 · Ms Perrin<\/span><\/span><span class="tag" style="--c:var\(--fp-bad\)">Canceled<\/span>/);
    assert.match(html, /class="sdot" style="--sc:#[0-9a-f]{6}"><\/span><span class="grow"><b>Mathematics/);
    assert.match(html, /Linear equations<span class="small muted">Revise chapter 4/);
    assert.match(html, /16\.5<small> \/ 20/);
    assert.match(html, /8<small> \/ 10/);
    assert.match(html, /chip sel" data-action="period" data-period="t1">Term 1/);
    assert.match(html, /Exemption/);
    assert.match(html, /Forgotten equipment/);
    assert.match(html, /Winter concert rehearsals/);
    // Term 2 picked: no grades yet
    el._period = "t2";
    el._render();
    assert.match(el.shadowRoot.innerHTML, /chip sel" data-action="period" data-period="t2">Term 2/);
    assert.match(el.shadowRoot.innerHTML, /No grades yet/);
  } finally {
    Date.now = realNow;
  }
});

test("subject colours (#16): the integration's, else one stable colour per subject name", () => {
  const { fpSubjectColor } = fp;
  assert.equal(fpSubjectColor("Maths", "#4f8fd6"), "#4f8fd6");
  assert.equal(fpSubjectColor("Maths", "rgb(10, 20, 30)"), "rgb(10, 20, 30)");
  assert.equal(fpSubjectColor("Maths", "red;background:url(x)"), fpSubjectColor("Maths"), "anything but a colour is ignored");
  assert.match(fpSubjectColor("History"), /^#[0-9a-f]{6}$/);
  assert.equal(fpSubjectColor("History"), fpSubjectColor(" history "), "the same subject, the same colour");
  assert.equal(fpSubjectColor(""), "var(--fp-muted)");
});
