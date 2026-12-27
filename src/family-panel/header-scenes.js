// ── The top bar's scenes ──
// One per tab: the house in the morning, the school's front, the library bus, the week's planner, the kitchen, the
// laundry and its star chart, the market and the cinema, the children's living room, the hall and its keys. `k` is the drawing kit (hdKit), `d` what
// the tab says (hdFacts); each gives its wall (day and night), what is behind it, its picture and the part kept on a phone.
const HD_CROWD = [{ top: "#f2a63d", bag: "#2f80ed" }, { top: "#4aa564", hair: "#d9a441", long: true, bag: "#e5574f" }, { top: "#3f8fe0", hair: "#2b2320", skin: "#a8714b", bag: "#f2b03d" }];

const hdToday = (k, d) => {
  const { night, p, R, C, F, L, G, T, I, shade, box, tag, kid, sun, moon, cloud, tree, bush, house, backdrop, stars } = k;
  const s = [night ? moon(30, 16, 7) : sun(30, 18, 9), cloud(78, 20, 0.7), tree(34, 80, 1.25), house(150, 80, 0.108), bush(222, 80, 1.1)];
  // The letter box, the bins and their next collection
  s.push(G(250, 80, 1, R(-2, -26, 4, 26, p.wood2) + box(-12, -40, 24, 15, "#3f8fe0", 6) + R(-7, -34, 14, 2, "#1d4f8f", 1) + L("M12 -34v-9h6v5h-6", "#e5383b", 2.4)));
  const bin = (x, color, lid, icon) => G(x, 80, 1.1, shade(0, 0, 13) + F("M-11 -29H11L9 -2Q9 0 7 0H-7Q-9 0 -9 -2Z", color) + F("M4 -29H11L9 -2Q9 0 7 0H3Z", "#000", 'opacity=".13"') + R(-13, -33, 26, 5, lid, 2) + I(icon, 0, -15, 13, "#fff") + C(-7, -1.5, 3, "#26303b"));
  s.push(bin(296, "#3f9a4a", "#27672f", "bottleWine"), bin(330, "#f5b321", "#b17c08", "recycle"));
  if (d.waste) s.push(tag(313, 20, "trashCanOutline", d.waste.when, d.waste.soon ? "warn" : "idle", 74));
  // The family, and the school bus stop with the time of the first lesson
  // (hats and scarves in the cold)
  const dressed = (x, size, o, color) => kid(x, 80, size, o) + (d.cold ? G(x, 80, size, F("M-6.6 -33Q-7 -41 0 -41Q7 -41 6.6 -33Z", color) + R(-7.2, -34.8, 14.4, 3, "#fff", 1.5) + C(0, -42, 2, "#fff") + R(-5, -26.6, 10, 3, color, 1.5) + R(1.5, -25, 3, 8, color, 1)) : "");
  s.push(dressed(380, 1.42, { top: "#3f6fc4", leg: "#26344f", hair: "#3a2a1e" }, "#d93838"), dressed(412, 1.36, { top: "#c2417f", leg: "#6b2d57", hair: "#8a4a24", long: true, wave: true }, "#2f6fde"));
  if (!d.closed) {
    s.push(kid(440, 80, 0.98, HD_CROWD[0]), kid(462, 80, 0.8, { ...HD_CROWD[1], bag: "" }), tree(545, 80, 1.1));
    if (d.first) s.push(G(505, 80, 1, L("M0 0V-40", night ? "#8b98a8" : "#6f7c8a", 3) + R(-24, -58, 48, 22, "#7b5bd6", 4) + R(-22, -56, 44, 18, "#fff", 2.5, 'opacity=".14"')), I("school", 490, 33, 13, "#fff"), T(512, 36.6, 10.5, "#fff", d.first, 27));
  }
  return { wall: ["#a6d8f8", "#eaf7fe", "#14233f", "#33507a"], back: stars() + backdrop({ floor: "grass", skirt: false, hills: night ? ["#1f4a3a", "#1a3f31"] : ["#c9e8b4", "#a3d684"] }), scene: s.join(""), focus: d.closed ? [476, 76] : d.first ? [431, 97] : [364, 108] };
};

const hdSchool = (k, d) => {
  const { night, p, R, C, F, L, G, A, T, I, shade, box, card, kid, clock, cloud, tree, backdrop, stars } = k;
  const n = night;
  const s = [cloud(40, 20, 0.75), tree(28, 80, 1.3)];
  // The school's front
  const lit = n ? "#ffd86b" : "#bfe2f7";
  const [wall, front, roof, porch, trim] = n ? ["#6b5b46", "#7a6950", "#74382c", "#80402f", "#8793a5"] : ["#f6dfb4", "#fcebc9", "#cf5a40", "#dd6a4c", "#fff"];
  s.push(shade(192, 80, 122), box(74, 30, 236, 50, wall, 0), F("M68 31L82 15H302L316 31Z", roof), R(67, 30, 250, 3, trim, 1));
  for (const q of [86, 113, 140, 221, 248, 275]) s.push(R(q - 1.5, 38.5, 19, 24, p.metal, 1), R(q, 40, 16, 21, lit), L(`M${q + 8} 40v21M${q} 50h16`, p.metal, 1.4), R(q - 2.5, 62, 21, 2, p.metal2));
  s.push(box(168, 22, 48, 58, front, 0), F("M163 24L192 3L221 24Z", porch), clock(192, 17, 6.5, d.clock, trim), R(170, 28, 44, 11, "#7b5bd6", 2), T(192, 36.4, 8, "#fff", d.label, 40), R(180, 46, 24, 34, n ? "#345f84" : "#3f7fb8", 1), L("M192 46v34", "#000", 1, 'opacity=".25"'), R(183, 50, 7, 12, lit), R(194, 50, 7, 12, lit), C(189.5, 66, 1.1, "#ffd257"), C(194.5, 66, 1.1, "#ffd257"), R(175, 77, 34, 3, p.metal2));
  // The flag, the bikes, the children
  s.push(L("M326 80V8", n ? "#8b98a8" : "#7b8896", 2.4), A("sway", R(327, 9, 9, 17, "#2f5fc4") + R(336, 9, 9, 17, "#fff") + R(345, 9, 9, 17, "#e5383b")));
  const tyre = `stroke="${n ? "#8494aa" : "#3a4553"}" stroke-width="2"`;
  const bike = (x, color) => G(x, 80, 1, C(-11, -9, 8, "none", tyre) + C(13, -9, 8, "none", tyre) + L("M-11 -9L-4 -22H9L1 -9ZM-4 -22L1 -9M9 -22L13 -9M-6 -25h5M8 -27l5 -1.5", color, 2.3));
  s.push(L("M360 80V62H424V80M376 62v18M392 62v18M408 62v18", n ? "#6d7b8e" : "#93a0ae", 2.2), bike(378, "#e2574c"), bike(410, "#2f9e8f"));
  s.push(kid(450, 80, 1.3, HD_CROWD[0]), kid(478, 80, 1.24, { ...HD_CROWD[1], wave: true }));
  // The homework left
  s.push(card(500, 14, 56, 40, 5), R(526, 54, 4, 26, p.metal2), I(d.homework ? "pencilBoxMultiple" : "checkboxMultipleMarked", 514, 34, 19, d.homework ? "#f08c00" : "#2f9e44"), T(540, 40, 17, p.ink, String(d.homework), 26));
  return { wall: ["#a6d8f8", "#eaf7fe", "#14233f", "#33507a"], back: stars() + backdrop({ floor: "concrete", skirt: false, hills: n ? ["#1f4a3a", "#1a3f31"] : ["#c9e8b4", "#a3d684"] }), scene: s.join(""), focus: [436, 122] };
};

const hdLibrary = (k, d) => {
  const { night, p, BOOKS, R, C, F, L, G, TL, I, glow, shade, box, mark, tag, book, books, flat, kid, cloud, tree, backdrop, stars } = k;
  const x = 60;
  const body = night ? "#275f73" : "#2a9db5";
  const s = [tree(20, 80, 1.2), cloud(70, 16, 0.6)];
  // The library bus, open on its shelves
  s.push(shade(x + 165, 80, 170), box(x, 10, 262, 60, body, 7), R(x, 58, 262, 12, night ? "#1c4757" : "#1c7f95", 3), F(`M${x + 262} 22h34q10 0 15 12l9 20q2 4 2 8v8h-60Z`, body), F(`M${x + 270} 28h24q7 0 10 7l7 16h-41Z`, p.glass), L(`M${x + 276} 48l14 -17`, "#fff", 3, 'opacity=".5"'), R(x + 313, 58, 9, 6, "#ffe58a", 2), R(x + 262, 66, 62, 5, "#3a4553", 2));
  s.push(R(x + 14, 17, 160, 43, night ? "#3b2c20" : "#6d4c30", 2), R(x + 17, 20, 154, 37, night ? "#5a4430" : "#a97c50", 1), glow(x + 94, 30, 80, 26, "#ffe2a0", 0.55), books(x + 20, 37.5, 148, 16, 1), R(x + 17, 37.5, 154, 2.4, p.wood3), books(x + 20, 57, 104, 16, 4), flat(x + 128, 57, 28, 5, BOOKS[0]), flat(x + 131, 52, 24, 5, BOOKS[2]), flat(x + 129, 47, 26, 5, BOOKS[5]));
  s.push(F(`M${x + 8} 17h172l7 -11H${x + 1}Z`, "#fff"), [0, 1, 2, 3, 4, 5].map((i) => F(`M${x + 1 + i * 31} 6h15.5l-2 11h-14Z`, "#ff8a4c")).join(""), R(x + 182, 22, 74, 22, "#fff", 4, `opacity="${night ? 0.85 : 1}"`), I("bookOpenPageVariant", x + 193, 33, 14, "#1c7f95"), TL(x + 203, 36, 8.6, "#1c5f70", d.label, 50));
  for (const q of [x + 52, x + 236]) s.push(C(q, 72, 11, "#232c36"), C(q, 72, 5, p.metal), C(q, 72, 1.6, "#5b6673"));
  // The return box, the books on loan and the next one to return
  s.push(kid(412, 80, 1.35, { top: "#8f6bd0", hair: "#8a4a24", long: true }), `<g transform="translate(421 62) rotate(-8)">${book(-1, 2, 11, 14, "#3f8fe0")}</g>`, G(462, 80, 1, box(-19, -46, 38, 46, night ? "#33507a" : "#4f7fc4", 4) + R(-13, -39, 26, 6, "#16243a", 2) + I("arrowUp", 0, -18, 17, "#fff")));
  const pile = Math.min(d.loans, 5);
  for (let i = 0; i < pile; i++) s.push(flat(490 + [0, 4, 1, 7, 3][i], 80 - i * 8, [48, 42, 46, 36, 42][i], 8, i === pile - 1 && d.next?.late ? "#e03131" : BOOKS[(i * 3 + 1) % 8]));
  if (d.loans > 5) s.push(mark(546, 44, "ok", String(d.loans), 7.5));
  if (d.next?.when) s.push(tag(508, 12, d.next.late || d.next.soon ? "alert" : "bookClock", d.next.when, d.next.late ? "crit" : d.next.soon ? "warn" : "ok", 76));
  if (!d.loans) s.push(mark(514, 66, "ok", "", 9));
  return { wall: ["#c9e9f2", "#f3fbfd", "#14233f", "#33507a"], back: stars() + backdrop({ floor: "road", skirt: false, hills: night ? ["#1f4a3a", "#1a3f31"] : ["#c9e8b4", "#a3d684"] }), scene: s.join(""), focus: [440, 118] };
};

const hdAgenda = (k, d) => {
  const { night, p, BOOKS, R, C, F, L, G, A, TL, T, box, table, clock, backdrop } = k;
  // The clock, the week's planner: today circled, two entries a day
  const s = [clock(36, 34, 24, d.clock, "#7b5bd6")];
  s.push(R(81, 6, 330, 68, "#0b1d33", 5, 'opacity=".18"'), R(80, 4, 330, 68, p.card, 5), R(80, 4, 330, 14, "#7b5bd6", 5), R(80, 12, 330, 6, "#7b5bd6"), [100, 160, 220, 280, 340, 390].map((q) => R(q, 0, 4, 9, p.metal2, 2)).join(""));
  d.week.forEach(({ name, date, today, events }, i) => {
    const q = 84 + i * 46.5;
    s.push(R(q, 21, 43.5, 48, today ? (night ? "#4a3d80" : "#e7defc") : night ? "#233049" : "#f3f6fa", 3, today ? 'stroke="#7b5bd6" stroke-width="1.6"' : ""), TL(q + 4, 31, 7.5, today && !night ? "#5a3db5" : p.mut, name, 21), TL(q + 40, 32.5, 11.5, p.ink, String(date), 14, "end"));
    events.slice(0, 2).forEach((e, j) => {
    s.push(R(q + 2.5, 36.5 + j * 13, 38.5, 11.5, e.color, 3), T(q + 21.7, 45 + j * 13, 7.4, "#fff", e.name, 35));
  });
    if (events.length > 2) s.push(Array.from({ length: Math.min(4, events.length - 2) }, (_, j) => C(q + 7 + j * 6, 65.5, 1.8, events[j + 2].color)).join(""));
  });
  // The birthday cake and its balloons
  s.push(table(424, 62, 128), G(462, 62, 1, box(-24, -13, 48, 13, "#f7c6d9", 3) + F("M-24 -10q6 7 12 0t12 0t12 0t12 0V-13H-24Z", "#d6568f") + box(-15, -24, 30, 11, "#fff3dc", 3) + [-9, 0, 9].map((q, i) => R(q - 1.2, -33, 2.4, 9, BOOKS[i + 1]) + A("glow", F(`M${q} -40q3.5 4 0 7q-3.5 -3 0 -7Z`, "#ffb52e"))).join("")));
  for (const [color, q, y] of [["#ef5b62", 512, 24], ["#ffc531", 530, 15], ["#58b4f0", 546, 28]]) s.push(L(`M${q} ${y + 11}Q${q - 4} 48 524 62`, p.mut, 0.9), A("float", F(`M${q - 9} ${y}a9 11 0 0 1 18 0q-1 8 -9 12q-8 -4 -9 -12Z`, color) + L(`M${q - 5} ${y - 2}q0 -4 3.5 -5.5`, "#fff", 1.8, 'opacity=".7"')));
  const now = Math.max(0, d.week.findIndex((x) => x.today));
  return { wall: ["#eaf3ff", "#cfe0fa", "#1d2b47", "#141f36"], back: backdrop({ pattern: "dots" }), scene: s.join(""), focus: [Math.min(312, 82 + now * 46.5), 96] };
};

const hdMeals = (k, d) => {
  const { night, p, R, C, F, L, G, A, TL, T, I, glow, shade, box, card, table, sheet, plant, backdrop } = k;
  const s = [];
  // The fridge and its menu
  s.push(shade(36, 80, 34), box(6, 4, 60, 76, night ? "#5d6b82" : "#e9eef3", 6), L("M6 32H66", p.metal2, 1.4), R(58, 14, 3, 13, p.metal2, 1.5), R(58, 38, 3, 20, p.metal2, 1.5), sheet(13, 37, 34, 36, 4), C(30, 38, 2.6, "#e5383b"), I("silverwareForkKnife", 31, 18, 15, "#ef7f4d"));
  // The hood, the stove and the pot
  s.push(F("M96 0h36v10l22 14H74l22 -14Z", p.metal2), R(74, 23, 80, 4, p.metal), box(74, 52, 80, 28, night ? "#3a475c" : "#f7f9fb", 2), R(74, 50, 80, 4, "#2b3542", 1), R(84, 60, 60, 16, "#1b2430", 2), glow(114, 69, 26, 10, "#ff9d2e", 0.7), [82, 92, 136, 146].map((q) => C(q, 57, 1.7, "#e2574c")).join(""), G(114, 50, 1, box(-22, -18, 44, 18, "#e2574c", 4) + R(-24, -20, 48, 3.4, "#b53a31", 1.5) + R(-3, -24, 6, 4, "#33302a", 1.5) + R(-28, -14, 6, 3, "#33302a", 1.5) + R(22, -14, 6, 3, "#33302a", 1.5)));
  if (d.dinner) s.push(A("float", L("M106 24q-3 -4 0 -7t0 -7M122 24q3 -4 0 -7t0 -7", night ? "#cfd8e6" : "#fff", 2.6, 'opacity=".85"')));
  // The worktop
  s.push(box(154, 54, 118, 26, night ? "#46627a" : "#7fb3c9", 1), R(152, 50, 122, 5, p.wood3, 1), L("M193 58v20M233 58v20", "#000", 1, 'opacity=".2"'), [186, 200, 240].map((q) => R(q, 64, 2.4, 7, p.metal, 1)).join(""), R(160, 14, 106, 3, p.wood2), [[168, "#f2b03d"], [184, "#e2574c"], [200, "#4aa564"], [216, "#8f6bd0"]].map(([q, c]) => box(q, 2, 11, 12, c, 2) + R(q + 1, 0, 9, 3, p.metal2, 1)).join(""), plant(248, 14, 0.42));
  s.push(F("M168 50q-1 -13 12 -13t12 13Z", p.metal), C(174, 38, 5, "#e2574c"), C(183, 36, 5, "#6bb04f"), C(190, 39.5, 4.4, "#f2b03d"), G(226, 50, 1, R(-15, -4, 30, 4, p.wood, 1.5) + F("M-11 -4q0 -8 11 -8t11 8Z", "#e0a158") + L("M-5 -10l2 4M0 -11l2 5M5 -10l2 4", "#a86a2a", 1.3)));
  // The table laid, its plates empty while nothing is planned
  s.push(table(296, 60, 172, 5), R(296, 60, 172, 9, "#fff", 1, `opacity="${night ? 0.5 : 0.95}"`), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => F(`M${296 + i * 21.5} 69h21.5l-10.7 7Z`, "#e2574c", 'opacity=".85"')).join(""));
  [330, 382, 434].forEach((q, i) => {
    s.push(`<ellipse cx="${q}" cy="60" rx="17" ry="3.4" fill="${p.paper}" stroke="#b9c5d1" stroke-width=".8"/>`, d.dinner ? `${F(`M${q - 11} 59q1 -8 11 -8t11 8Z`, ["#f2b03d", "#6bb04f", "#ef7f4d"][i])}${C(q - 3, 55, 2.4, "#e2574c")}${C(q + 4, 56, 2, "#fff3c4")}` : "", L(`M${q - 21} 60v-9M${q + 21} 60v-9`, p.metal2, 1.6));
  });
  s.push(G(356, 60, 1, F("M-5 0V-15h2v-7h6v7h2V0Z", night ? "#3f7f9a" : "#8fd0ea", 'opacity=".85"')), G(408, 60, 1, F("M-6 0L-4.5 -13h9L6 0Z", "#fff", 'opacity=".7"') + R(-5.4, -9, 10.8, 9, "#f7a53c", 1)));
  // Tonight's dish
  s.push(plant(520, 80, 0.62), card(474, 6, 82, 52, 5), R(474, 6, 82, 14, "#ef7f4d", 5), T(515, 16.2, 8.6, "#fff", d.tonight, 74), I(d.dinner ? "pasta" : "help", 486, 39, 18, d.dinner ? "#ef7f4d" : "#f08c00"), TL(498, 37, 9, p.ink, d.dinner?.name || d.toPlan, 55), d.dinner?.time ? TL(498, 48.5, 8.6, p.mut, d.dinner.time, 55) : "");
  return { wall: ["#fff3df", "#fbdcae", "#352a1e", "#241c14"], back: backdrop({ pattern: "metro", floor: "tiles", skirt: false }), scene: s.join(""), focus: [472, 88] };
};

const hdChores = (k, d) => {
  const { night, p, R, C, F, L, A, TL, T, I, shade, box, card, backdrop, stars } = k;
  const s = [];
  // The washing line and the basket
  s.push(L("M4 10Q80 20 168 8", p.metal2, 1.6), A("sway", F("M18 13l10 -3q5 5 10 0l10 3l5 11l-8 3v22H21V27l-8 -3Z", "#3f8fe0")), A("sway", F("M70 16h24l3 32h-10l-3 -20l-3 20H71Z", "#33486b") + F("M70 16h24v5H70Z", "#22334d")), A("sway", F("M112 15h15v18q0 3 -3 3h-13q-4 0 -4 -4t5 -4Z", "#f2b03d") + F("M136 13h15v18q0 3 -3 3h-13q-4 0 -4 -4t5 -4Z", "#f2b03d")), [24, 46, 74, 90, 118, 142].map((q) => R(q, 9, 2.6, 7, "#e2574c", 1)).join(""));
  s.push(shade(82, 80, 30), F("M54 58h56l-6 20q-.5 2 -3 2H63q-2.5 0 -3 -2Z", p.wood3), L("M57 65h50M59 72h46M68 59l3 20M82 59v20M96 59l-3 20", p.wood2, 1.2), C(68, 57, 7, "#d6568f"), C(81, 55, 8, "#fff"), C(95, 57, 7, "#1fa3a3"), R(53, 57, 58, 4, p.wood2, 2));
  // The washing machine, the broom and the bucket
  s.push(shade(210, 80, 34), box(180, 14, 60, 66, night ? "#7d8aa0" : "#fafcfe", 5, 'stroke="#aab6c4"'), R(180, 14, 60, 13, night ? "#5d6b82" : "#dfe6ee", 5), R(186, 18, 16, 5, "#22303f", 1), C(228, 20.5, 3.6, p.metal2), C(210, 52, 21, p.metal2), C(210, 52, 17, "#17304f"), A("float", C(203, 48, 6, "#e2574c") + C(216, 48, 6, "#f2b03d") + C(211, 60, 6, "#58b4f0")), F("M193 55q8 -5 17 0t17 0a17 17 0 0 1 -34 0Z", "#8fd0ff", 'opacity=".55"'), L("M199 44a14 14 0 0 1 9 -6", "#fff", 2.4, 'opacity=".7"'));
  s.push(L("M262 78L276 8", p.wood, 3), F("M255 66h14l3 14h-20Z", "#f2b03d"), L("M258 72v8M263 72v8M268 72v8", "#c4841b", 1.2), shade(306, 80, 18), F("M290 56h32l-4 22q-.5 2 -2.5 2h-19q-2 0 -2.5 -2Z", "#3f8fe0"), R(288, 54, 36, 4, "#2a6bb0", 2), L("M290 54q16 -24 32 0", p.metal2, 2), C(298, 51, 4, "#fff"), C(306, 49, 5, "#fff"), C(315, 51, 4, "#fff"));
  // The star chart: a row per person, a star per chore done
  s.push(card(346, 4, 208, 70, 6), R(346, 4, 208, 13, "#2f9e7a", 6), R(346, 11, 208, 6, "#2f9e7a"), T(450, 14, 9, "#fff", d.label, 190));
  d.owners.slice(0, 3).forEach(({ name, color, done, total, late }, i) => {
    const y = 29 + i * 17.5;
    const stars = Math.min(total, 5);
    const lit = total > 5 ? Math.floor((done / total) * 5) : done;
    s.push(C(359, y, 6.4, color), I("account", 359, y, 9, "#fff"), TL(370, y + 3.6, 10, p.ink, name, 54));
    for (let j = 0; j < stars; j++) s.push(I(j < lit ? "star" : "starOutline", 434 + j * 18, y, 17, j < lit ? "#ffb520" : p.mut));
    s.push(I(done === total ? "checkCircle" : late ? "alert" : "clockOutline", 538, y, 15, done === total ? "#2f9e44" : late ? "#e03131" : "#f08c00"));
  });
  if (!d.owners.length) s.push(I("broom", 450, 45, 32, p.mut));
  return { wall: ["#e4f6ee", "#c3e8d6", "#1b3530", "#122622"], back: backdrop({ pattern: "tile", floor: "tiles" }), scene: s.join(""), focus: [176, 68] };
};

const hdScreens = (k, d) => {
  const { night, p, BOOKS, num, R, C, F, L, G, A, T, I, glow, shade, box, mark, kid, table, sofa, backdrop } = k;
  const s = [];
  const off = d.over;
  // The children on the sofa, the television
  s.push(sofa(4, 80, 1.25, night ? ["#6a59a8", "#4c3f80", "#3a2f66"] : ["#9f86e6", "#7a5fcf", "#5e45b0"]), kid(36, 66, 0.95, { ...HD_CROWD[0], bag: "", sit: true }), kid(64, 66, 1.02, { ...HD_CROWD[1], bag: "", sit: true }));
  s.push(glow(190, 34, 90, 44, "#58b4f0", off ? 0.12 : 0.45), box(122, 64, 140, 16, p.wood, 2), L("M168 66v12M216 66v12", p.wood2, 1.2), R(133, 8, 118, 52, "#141b26", 4), R(136, 11, 112, 45, off ? "#2a3240" : "#3f8be8", 2), R(180, 60, 24, 4, "#141b26"));
  s.push(off ? I("lock", 192, 33, 28, "#aab6c6") : F("M136 50q20 -22 40 -8t34 -10t38 6V56H136Z", "#57c27d") + C(226, 23, 7, "#ffd257") + F("M160 27l9 -4l9 4l-9 4Z", "#fff") + kid(196, 52, 0.55, { top: "#e5383b" }) + R(142, 15, 22, 7, "#fff", 3, 'opacity=".85"'));
  s.push(G(280, 80, 1, F("M-10 0V-46Q-10 -50 -6 -50H4Q8 -50 8 -46V0Z", p.paper) + F("M-4 0V-47H2V0Z", "#1b2430") + R(-5, -48, 8, 1.6, "#3f8fe0")));
  // The tablet, the phone with the time left
  s.push(table(304, 62, 140), R(312, 20, 64, 42, "#161d28", 5), R(315.5, 23.5, 57, 35, off ? "#3a4353" : "#fff", 2), off ? I("pauseCircle", 344, 41, 22, "#f08c00") : [[322, 29], [336, 29], [350, 29], [322, 43], [336, 43], [350, 43]].map(([q, y], i) => R(q, y, 11, 11, BOOKS[[0, 3, 2, 1, 4, 5][i]], 3)).join(""));
  s.push(R(386, 12, 31, 50, "#161d28", 5), R(388.5, 16, 26, 42, off ? "#3a4353" : "#7b5bd6", 2), I(off ? "lock" : "timerOutline", 401.5, 31, 15, "#fff"), T(401.5, 50, 7.2, "#fff", d.left, 24), G(430, 62, 1, F("M-10 0q-3 -9 2 -11h16q5 2 2 11q-2 1 -4 -4h-12q-2 5 -4 4Z", "#2b3542") + C(-4, -7, 1.6, "#e2574c") + C(5, -7, 1.6, "#58b4f0")));
  // The hourglass, as full as the time left
  const sand = off ? "#e5383b" : "#ffb520";
  const h = 14 * Math.max(0, Math.min(1, d.share));
  s.push(shade(498, 80, 26), R(474, 6, 48, 6, p.wood, 2), R(474, 74, 48, 6, p.wood, 2), L("M479 12v62M517 12v62", p.wood2, 3), F("M483 12h30q0 20 -11 29v4q11 9 11 29h-30q0 -20 11 -29v-4q-11 -9 -11 -29Z", night ? "#9fc4e0" : "#d9effb", 'opacity=".75" stroke="#8fb4cc"'));
  s.push(off ? F("M484 74q1 -16 14 -20q13 4 14 20Z", sand) : F(`M${num(497 - h * 0.7)} ${num(41 - h * 1.2)}h${num(2 + h * 1.4)}q-1 ${num(h * 0.7)} ${num(-h * 0.7)} ${num(h * 1.2)}h-2q${num(-h * 0.6)} ${num(-h * 0.5)} ${num(-h * 0.7)} ${num(-h * 1.2)}Z`, sand) + F(`M485 74q1 -${num(4 + (14 - h) * 0.6)} 13 -${num(8 + (14 - h) * 0.8)}q12 ${num(4 + (14 - h) * 0.2)} 13 ${num(8 + (14 - h) * 0.8)}Z`, sand) + A("blink", L("M498 42v18", sand, 1.6)), L("M487 17q0 10 5 17", "#fff", 2, 'opacity=".8"'), mark(538, 20, off ? "crit" : "ok"));
  return { wall: ["#efe9fd", "#d8cbf6", "#2a2348", "#1a1531"], back: backdrop({ pattern: "stripe" }), scene: s.join(""), focus: [468, 84] };
};

const hdOutings = (k, d) => {
  const { night, p, R, C, F, L, G, A, T, I, glow, shade, box, mark, tag, kid, sun, moon, cloud, tree, bush, backdrop, stars } = k;
  const n = night;
  const s = [n ? moon(22, 16, 6.5) : sun(22, 18, 8), cloud(128, 18, 0.6), tree(30, 80, 1.2)];
  // The market stall and its crates
  s.push(shade(100, 80, 44), R(62, 30, 3, 50, p.wood2), R(136, 30, 3, 50, p.wood2), box(60, 56, 81, 24, p.wood, 2), L("M60 64H141M60 72H141", p.wood2, 1));
  for (const [x, color] of [[66, "#e2574c"], [84, "#f2b03d"], [102, "#4aa564"], [120, "#8f6bd0"]]) s.push(R(x - 1, 51, 17, 6, p.wood3, 1), [0, 1, 2, 3].map((i) => C(x + 1.8 + i * 3.9, 50.4, 2.6, color)).join(""), [0, 1, 2].map((i) => C(x + 3.7 + i * 3.9, 46.6, 2.5, color)).join(""));
  for (let i = 0; i < 6; i++) s.push(F(`M${56 + i * 15} 34L${60 + i * 13.6} 17h13.6L${71 + i * 15} 34q-7.5 6 -15 0Z`, i % 2 ? "#fff" : "#e5574f"));
  // The cinema: its marquee tells the next film
  const [wall, side, trim] = n ? ["#4b3f73", "#3d335f", "#8f7fd0"] : ["#7b5bd6", "#6847c4", "#cfc2f7"];
  const lit = "#ffe08a";
  s.push(shade(262, 80, 104), box(172, 22, 180, 58, wall, 3), R(172, 22, 180, 4, trim, 2), R(226, 4, 72, 22, side, 4), T(262, 19.4, 11, "#fff", d.cinema, 64));
  if (n) s.push(glow(262, 62, 74, 26, lit, 0.5));
  s.push(R(164, 28, 196, 25, "#33294f", 3), R(168, 32, 188, 17, "#fff8e4", 1.5));
  s.push(A("blink", [0, 2, 4, 6, 8, 10, 12].map((i) => C(171 + i * 15.2, 30, 1.2, lit)).join("")), [1, 3, 5, 7, 9, 11].map((i) => C(171 + i * 15.2, 30, 1.2, lit)).join(""));
  if (d.film) {
    const w = d.film.wide ? 62 : 40;
    s.push(T(262 - w / 2 - 2, 44.6, 11, "#33294f", d.film.name, 174 - w), R(353 - w, 34, w, 13, "#e5574f", 3), T(353 - w / 2, 44.2, 9.6, "#fff", d.film.time, w - 4));
  } else s.push(I("movieOpen", 262, 40.5, 13, "#8f80b8"));
  s.push(R(236, 56, 52, 24, "#26304a", 1), R(239, 58, 22, 22, n ? lit : p.glass), R(263, 58, 22, 22, n ? lit : p.glass), C(259, 70, 1.1, "#26304a"), C(265, 70, 1.1, "#26304a"));
  for (const [x, sky, hill] of [[184, "#f0a35c", "#8c4a2f"], [206, "#1b2a52", "#4a5fa8"], [302, "#cfe3ee", "#7d9db3"], [324, "#4aa564", "#235e3b"]]) s.push(R(x - 1.5, 55.5, 19, 23, trim, 1.5), R(x, 57, 16, 20, sky), C(x + 11, 63, 2.6, "#fff4cf"), F(`M${x} 72q5 -5 9 -1t7 -1v7h-16Z`, hill));
  // The family on its way
  s.push(bush(372, 80, 1), kid(396, 80, 1.42, { top: "#c2417f", leg: "#6b2d57", hair: "#8a4a24", long: true }), kid(424, 80, 1, { top: "#f2a63d" }), kid(447, 80, 0.86, { top: "#4aa564", hair: "#d9a441", long: true, wave: true }), G(462, 47, 1, L("M-5 -2L0 -14", n ? "#c8d2e0" : "#7b8794", 0.9) + A("float", F("M0 -14l-2 3h4Z", "#d93838") + C(0, -23, 8.5, "#e5574f") + C(-3, -26, 2.2, "#fff", 'opacity=".5"'))));
  // The signpost: how many outings this weekend
  s.push(R(507, 14, 4, 66, p.wood2, 1.5), F("M484 20H534L543 29L534 38H484Z", p.wood), F("M484 20H534L536 22H484Z", "#fff", 'opacity=".35"'), I("star", 497, 29, 13, "#fff"), T(518, 33.6, 13, "#fff", String(d.outings), 24), F("M534 44H490L481 51.5L490 59H534Z", p.wood3), I("ticket", 511, 51.5, 13, p.wood2), tree(549, 80, 0.72));
  return { wall: ["#a6d8f8", "#eaf7fe", "#14233f", "#33507a"], back: stars() + backdrop({ floor: "concrete", skirt: false, hills: n ? ["#1f4a3a", "#1a3f31"] : ["#c9e8b4", "#a3d684"] }), scene: s.join(""), focus: [434, 110] };
};

const hdSettings = (k, d) => {
  const { night, p, R, C, L, A, TL, T, I, box, card, toggle, backdrop } = k;
  const s = [];
  // The front door, a key for each member
  s.push(R(8, 4, 58, 76, p.metal, 2), box(12, 8, 50, 72, night ? "#1f6f63" : "#2fae9a", 1), R(20, 16, 14, 24, "#000", 1, 'opacity=".1"'), R(40, 16, 14, 24, "#000", 1, 'opacity=".1"'), R(20, 48, 34, 24, "#000", 1, 'opacity=".1"'), C(55, 46, 2.4, "#ffd257"), R(4, 78, 66, 3, p.wood2, 1), box(84, 10, 176, 9, p.wood, 3));
  for (let i = 0; i < 4; i++) {
    const x = 104 + i * 38;
    const m = d.members[i];
    s.push(L(`M${x} 19v5q0 4 4 4`, p.metal2, 2.4), m ? A("sway", I("keyVariant", x + 3, 40, 22, night ? "#c8d2e0" : "#7b8794") + R(x + 8, 42, 16, 18, m.color, 4) + T(x + 16, 54.6, 10.5, "#fff", m.initial)) : "");
  }
  s.push(box(86, 66, 172, 5, p.wood3, 1.5), R(94, 71, 4, 9, p.wood2), R(246, 71, 4, 9, p.wood2));
  // The sources found
  s.push(card(282, 5, 178, 69, 7));
  d.sources.slice(0, 3).forEach(({ icon, label, count, color }, i) => {
    const y = 18 + i * 21;
    s.push(R(291, y - 8, 16, 16, color, 5), I(icon, 299, y, 11, "#fff"), TL(314, y + 3.8, 10.5, p.ink, label, 86), T(414, y + 4.2, 11, p.mut, String(count), 18), toggle(426, y, count > 0, 25));
  });
  for (const [x, y, r, color] of [[500, 46, 24, "#7b5bd6"], [537, 24, 15, "#f2b03d"], [541, 63, 11, "#2fae9a"]]) s.push(I("cog", x, y, r * 2.3, color), C(x, y, r * 0.34, p.card));
  return { wall: ["#f0f1f6", "#d8dce8", "#262b3a", "#181c28"], back: backdrop({ pattern: "plank" }), scene: s.join(""), focus: [470, 88] };
};

export const HD_SCENES = { today: hdToday, school: hdSchool, library: hdLibrary, agenda: hdAgenda, meals: hdMeals, chores: hdChores, outings: hdOutings, screens: hdScreens, settings: hdSettings };
