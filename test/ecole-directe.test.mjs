import assert from "node:assert/strict";
import { test } from "node:test";
import { NOW } from "../scripts/mock-states.mjs";
import { fp } from "./load.mjs";

// An EcoleDirecte pupil (hacf-fr/hass-ecoledirecte, #20): French attribute names, local times with a space, decimal
// commas, homework text in HTML, lower-case subject names in the averages
const day = (n) => {
  const d = new Date(NOW + n * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const lesson = (n, from, to, lesson, extra = {}) => ({ start_at: `${day(n)} ${from}`, end_at: `${day(n)} ${to}`, start_time: from, end_time: to, lesson, salle: "B12", prof: "M. ROUSSEL", is_annule: false, is_modifie: false, background_color: "#5b8def", ...extra });
const P = "sensor.ed_lou_garnier_";
const child = {
  id: "lou_garnier",
  name: "Lou Garnier",
  school: {
    source: "ecole_directe",
    entities: {
      homework: `${P}devoirs`,
      lessons_today: `${P}emploi_du_temps_aujourd_hui`,
      lessons_tomorrow: `${P}emploi_du_temps_demain`,
      grades: `${P}notes`,
      average: `${P}moyenne_generale`,
      absences: `${P}absences`,
      delays: `${P}retards`,
      punishments: `${P}sanctions`,
    },
  },
  family_link: null,
};
const st = (id, state, attributes) => [id, { entity_id: id, state, attributes }];
const hass = {
  locale: { language: "en", time_format: "24" },
  states: Object.fromEntries([
    st(`${P}devoirs`, "3", {
      Devoirs: [
        { devoir_id: 11, date: `${day(1)}T00:00:00`, matiere: "MATHEMATIQUES", short_description: "<p>Exercices 12 &agrave; 15</p>", effectue: false, interrogation: true },
        { devoir_id: 12, date: `${day(1)}T00:00:00`, matiere: "FRANCAIS", short_description: "Lire le chapitre 3", effectue: true, interrogation: false },
        { devoir_id: 13, date: `${day(2)}T00:00:00`, matiere: "ANGLAIS", short_description: "Vocabulary", effectue: false, interrogation: false },
      ],
      "A faire": 2,
    }),
    st(`${P}emploi_du_temps_aujourd_hui`, "2", { "Emploi du temps": [lesson(0, "10:00", "11:00", "FRANCAIS", { is_modifie: true }), lesson(0, "08:00", "09:00", "MATHEMATIQUES")] }),
    st(`${P}emploi_du_temps_demain`, "1", { "Emploi du temps": [lesson(1, "09:00", "10:00", "ANGLAIS")] }),
    st(`${P}notes`, "2", {
      notes: [
        { date: day(-2), matiere: "MATHEMATIQUES", commentaire: "Contrôle", note: "15,5", sur: "20", coefficient: "2", moyenne_classe: "12,3", min: "6", max: "19" },
        { date: day(-5), matiere: "ANGLAIS", commentaire: "Oral", note: "Abs", sur: "10", moyenne_classe: "" },
        { date: day(-6), matiere: "ANGLAIS", commentaire: "Quiz", note: "8", sur: "10", coefficient: "1", non_significatif: true },
      ],
    }),
    st(`${P}moyenne_generale`, "14,25", {
      "Moyenne classe": "12,1",
      Disciplines: [
        { code: "math", nom: "mathématiques", moyenne: "15.5", moyenneClasse: "12.3", moyenneMin: "6", moyenneMax: "19" },
        { code: "ang", nom: "anglais", moyenne: "", moyenneClasse: "11" },
      ],
    }),
    st(`${P}absences`, "1", { Absences: [{ date: day(-3), display_date: "le lundi", justifie: true, motif: "Maladie", libelle: "1 demi-journée", commentaire: "" }] }),
    st(`${P}retards`, "1", { Retards: [{ date: day(-1), justifie: false, motif: "", libelle: "5 minutes" }] }),
    st(`${P}sanctions`, "1", { Sanctions: [{ date: day(-4), libelle: "Retenue", motif: "Oubli de travail", commentaire: "" }] }),
  ]),
};
const lou = fp.fpChild(hass, child, NOW);

test("EcoleDirecte lessons: local times read in every browser, room, teacher, changed ones", () => {
  assert.deepEqual(
    lou.lessonsToday.map((l) => [l.subject, l.start, l.room, l.teacher, l.status, l.canceled]),
    [
      ["MATHEMATIQUES", `${day(0)}T08:00`, "B12", "M. ROUSSEL", "", false],
      ["FRANCAIS", `${day(0)}T10:00`, "B12", "M. ROUSSEL", "Changed", false],
    ],
  );
  assert.ok(lou.lessonsToday.every((l) => !Number.isNaN(Date.parse(l.start))));
  assert.deepEqual(
    lou.lessons.map((l) => [l.subject, l.canceled]),
    [["ANGLAIS", false]],
  );
});

test("EcoleDirecte homework: the text of its HTML, done ones ticked, a test said, the count of those left", () => {
  assert.equal(lou.homeworkCount, 2);
  assert.deepEqual(
    lou.allHomework.map((h) => [h.subject, h.text, h.done, h.detail, h.id]),
    [
      ["FRANCAIS", "Lire le chapitre 3", true, "", "12"],
      ["MATHEMATIQUES", "Exercices 12 à 15", false, "test", "11"],
      ["ANGLAIS", "Vocabulary", false, "", "13"],
    ],
  );
  assert.deepEqual(
    lou.homework.map((h) => h.subject),
    ["MATHEMATIQUES", "ANGLAIS"],
  );
});

test("EcoleDirecte grades and averages: decimal commas, scale, class average, subjects capitalized", () => {
  assert.equal(lou.average, 14.25);
  assert.deepEqual(
    lou.grades.map((g) => [g.subject, g.comment, g.value, g.raw, g.outOf, g.classAvg, g.coef]),
    [
      ["MATHEMATIQUES", "Contrôle", 15.5, "15,5", 20, 12.3, 2],
      ["ANGLAIS", "Oral", null, "Abs", 10, null, null],
      ["ANGLAIS", "Quiz", 8, "8", 10, null, 0],
    ],
  );
  assert.deepEqual(
    lou.averages.map((a) => [a.subject, a.value, a.classAvg, a.min, a.max]),
    [["Mathématiques", 15.5, 12.3, 6, 19]],
  );
});

test("EcoleDirecte school life: absences, late arrivals and punishments", () => {
  assert.equal(lou.absences, 1);
  assert.deepEqual(
    lou.absenceList.map((a) => [a.from, a.justified, a.reason]),
    [[day(-3), true, "Maladie"]],
  );
  assert.equal(lou.delays, 1);
  assert.deepEqual(
    lou.delayList.map((d) => [d.day, d.justified]),
    [[day(-1), false]],
  );
  assert.deepEqual(
    lou.punishments.map((p) => [p.day, p.nature, p.reason]),
    [[day(-4), "Retenue", "Oubli de travail"]],
  );
});

test("EcoleDirecte homework too big for its sensor: its placeholder left out, the daily sensors read instead", () => {
  const big = {
    ...hass,
    states: {
      ...hass.states,
      [`${P}devoirs`]: { entity_id: `${P}devoirs`, state: "40", attributes: { Devoirs: [{ stored_in_store: true, store_key: "lou_garnier_homeworks" }], "A faire": 31 } },
      [`${P}devoirs_demain`]: { entity_id: `${P}devoirs_demain`, state: "1", attributes: { Devoirs: [{ devoir_id: 11, date: `${day(1)}T00:00:00`, matiere: "MATHEMATIQUES", short_description: "Exercices", effectue: false }] } },
      [`${P}devoirs_jour_suivant`]: { entity_id: `${P}devoirs_jour_suivant`, state: "1", attributes: { Devoirs: [{ devoir_id: 11, date: `${day(1)}T00:00:00`, matiere: "MATHEMATIQUES", short_description: "Exercices", effectue: false }] } },
    },
  };
  const entities = { ...child.school.entities, homework_tomorrow: `${P}devoirs_demain`, homework_next_day: `${P}devoirs_jour_suivant` };
  const k = fp.fpChild(big, { ...child, school: { ...child.school, entities } }, NOW);
  assert.equal(k.homeworkCount, 31);
  assert.deepEqual(
    k.allHomework.map((h) => [h.subject, h.text]),
    [["MATHEMATIQUES", "Exercices"]],
  );
  // A timetable kept out of its state shows no empty lesson either
  const tt = { ...big, states: { ...big.states, [`${P}emploi_du_temps_aujourd_hui`]: { entity_id: `${P}emploi_du_temps_aujourd_hui`, state: "9", attributes: { "Emploi du temps": [{ stored_in_store: true }] } } } };
  assert.equal(fp.fpChild(tt, child, NOW).lessonsToday.length, 0);
});
