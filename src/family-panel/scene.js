// ── Illustrations ──
// The top bar's picture (a house, the family and the garden, at night when the theme is dark or the setting says so)
// and the devices drawn as in the cards: the Family Link card's shelf (tablet, phone, timer) and the Waste card's bins.
// The device drawings are the cards' own SVGs, inlined (this repository stays independent of the cards).
import { fpPeopleSvg } from "./people.js";
import { FP_SEASONS } from "./seasons.js";

/** Snow in the sky, behind everything, at christmas and in winter. */
const fpSnowSvg = (night) =>
  `<g fill="${night ? "#fff" : "#a9b4dd"}">${[[752, 14], [806, 40], [872, 8], [932, 30], [986, 14], [1030, 38], [1066, 12], [1092, 34], [1122, 10], [1136, 28], [1168, 14], [1188, 34], [1206, 12], [1202, 52], [1080, 46], [1026, 20]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.1 : 1.7}"/>`).join("")}</g>`;

/** What the garden holds while school is closed, instead of its tree: a suitcase and the season's picture (seasons.js), or bunting on a public holiday and a bridge day (flags). */
const fpClosureSvg = (scene) => {
  const bunting = `<path d="M1124 80V36M1206 80V36" stroke="#a9855a" stroke-width="2"/><path d="M1124 38Q1165 58 1206 38" fill="none" stroke="#9aa3ae"/>${[[1134, 42, "#2f80ed"], [1149, 46.5, "#f5b400"], [1165, 48, "#e5484d"], [1181, 46.5, "#43a047"], [1196, 42, "#2f80ed"]]
    .map(([x, y, c]) => `<path d="M${x - 5} ${y}h10l-5 9z" fill="${c}"/>`).join("")}`;
  return `<g transform="translate(1093 80.5) scale(.6)"><path d="M-6 -27v-6h12v6" fill="none" stroke="#7a4a24" stroke-width="2.4"/><rect x="-18" y="-27" width="36" height="25" rx="4" fill="#d98a3d"/><path d="M-10 -27v25M10 -27v25" stroke="#a8622a" stroke-width="3"/><rect x="-4" y="-18" width="9" height="7" rx="1" fill="#2f80ed"/><circle cx="-13" cy="-1.5" r="1.8" fill="#5b3a1e"/><circle cx="13" cy="-1.5" r="1.8" fill="#5b3a1e"/></g>${FP_SEASONS[scene] || bunting}`;
};

/** The picture of the top bar, right-aligned (viewBox 690–1216 of the cards' 1216 × 90 banner), day or night; `closure`: the school closure's scene. */
export const fpSceneSvg = (night, closure) => {
  const cold = ["christmas", "winter"].includes(closure);
  const c = night
    ? { cloud: "#3b3566", sun: "#f4e7c4", line: "#6f5fb8", tree: "#508477", tree2: "#75ae91" }
    : { cloud: "#ffffff", sun: "#ffd772", line: "#b9a3ee", tree: "#a8ddb9", tree2: "#8fd0a6" };
  const sky = night
    ? `<g fill="#fff"><circle cx="774" cy="12" r="1"/><circle cx="822" cy="24" r=".8"/><circle cx="942" cy="16" r="1.1"/><circle cx="1067" cy="20" r="1.2"/><circle cx="1132" cy="30" r=".9"/><circle cx="720" cy="14" r="1.2"/><circle cx="790" cy="30" r="1"/><circle cx="905" cy="12" r="1.3"/><circle cx="1000" cy="24" r="1"/><circle cx="1180" cy="16" r="1.2"/></g><circle cx="712" cy="26" r="20" fill="#c6ccff" opacity=".08"/><circle cx="712" cy="26" r="13" fill="${c.sun}"/><circle cx="719" cy="21" r="11" fill="var(--fp-sky)"/>`
    : `<g fill="${c.cloud}" opacity=".9"><path transform="translate(762 30) scale(0.72)" d="M-34 5Q-28 4 -23 2Q-19 -2 -13 -1Q-9 -6 -4 -5C1 -14 14 -13 18 -5Q24 -6 28 0L41 5Q7 8 -34 5Z"/><path transform="translate(1150 18) scale(0.63)" d="M-34 5Q-28 4 -23 2Q-19 -2 -13 -1Q-9 -6 -4 -5C1 -14 14 -13 18 -5Q24 -6 28 0L41 5Q7 8 -34 5Z"/></g><circle cx="714" cy="26" r="22.36" fill="#ffce40" opacity=".17"/><circle cx="714" cy="26" r="13" fill="#ffbe14"/><g transform="translate(714 26) scale(1.3)"><path d="M0 -12v-4M0 12v4M-12 0h-4M12 0h4M-8.5 -8.5l-2.8 -2.8M8.5 -8.5l2.8 -2.8M-8.5 8.5l-2.8 2.8M8.5 8.5l2.8 2.8" fill="none" stroke="#ffb512" stroke-width="2.2" stroke-linecap="round"/><path d="M-7 -3Q-5 -8 1 -8" fill="none" stroke="#fff5bf" stroke-linecap="round" stroke-width="1.5"/></g>`;
  return `<svg class="fp-scene" viewBox="690 0 526 90" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${sky}${cold ? fpSnowSvg(night) : ""}
    <defs>
      ${Object.entries({
        facade: night ? ["#64749b", "#374966"] : ["#234364", "#456784"],
        tiles: night ? ["#c27067", "#793952"] : ["#ff741c", "#e63807"], teal: night ? ["#23536c", "#398d93"] : ["#01898d", "#04d8b0"], lit: ["#ffc32c", "#fff290"],
      }).map(([id, [top, bottom]]) => `<linearGradient id="fp-home-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`).join("")}
      <radialGradient id="fp-home-halo"><stop stop-color="#ffce39" stop-opacity="${night ? 0.55 : 0.85}"/><stop offset="1" stop-color="#ffb31c" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="translate(825 3)">
      <path fill="url(#fp-home-facade)" d="M1 77V37L24 17L46 36H98V77Z"/><path fill="#091e3c" opacity=".27" d="M44 37H98V77H44Z"/><path d="M1 38L24 19 46 38H98" fill="none" stroke="#041938" stroke-width="4" opacity=".45"/>
      <path d="M-2 37L24 15H75L102 37V39H46L24 19 -2 39Z" fill="#aa2d0b"/><path d="M-2 37L24 15H75L102 37H46L24 18Z" fill="url(#fp-home-tiles)" stroke="${night ? "#ffc190" : "#ff9d39"}" stroke-width=".6"/>
      <path fill="#a0a5ae" d="M28 4H39V19H34L28 14Z"/><path fill="#727982" d="M28 5H34V19L28 14Z"/><rect x="26" y="2" width="15" height="4" rx="1" fill="#c1c3c6"/>
      <g transform="translate(39 19) skewX(48)">${[0, 23].map((j) => `<g transform="translate(${j} 0)"><rect y="1" width="19" height="12" fill="#692c23"/><path d="M0 0H19V12H0Z M9.5 0V12 M0 6H19" stroke="#acdafa" stroke-width=".7" fill="#10479d"/></g>`).join('')}</g>
      <circle cx="23" cy="30" r="3.3" fill="#0c223d" stroke="#54718a" stroke-width=".6"/>
      ${[11, 72].map((left) => `<g transform="translate(${left} 45)">
        <ellipse cx="11" cy="7" rx="${night ? 18 : 23}" ry="${night ? 15 : 21}" fill="url(#fp-home-halo)"/>
        <path d="M0 0H22V15H0Z M11 0V15 M0 7.5H22" fill="url(#fp-home-lit)" stroke="#875119" stroke-width="1.3"/>
        <path d="M2 12L9 4M13 11L20 3" stroke="#fff" opacity=".65"/></g>`).join("")}
      <rect x="51" y="45" width="14" height="30" stroke="#0e3046" stroke-width="1.5" fill="url(#fp-home-teal)"/><path fill="#ffe957" d="M55 50H61V56H55Z"/><circle cx="54" cy="63" r="1" fill="#eac370"/><rect x="48" y="75" width="20" height="2" rx="1" fill="#c6ced1"/>
    </g>
    <g transform="translate(940 0)">
      <path d="M0 80V50L20 33H54L74 50V80Z" fill="url(#fp-home-facade)"/>
      <path d="M0 52H74" stroke="#041938" stroke-width="5" opacity=".45"/>
      <path d="M-4 50L17 32H57L78 50V53H-4Z" fill="#aa2d0b"/>
      <path d="M-4 50L17 32H57L78 50Z" fill="url(#fp-home-tiles)" stroke="${night ? "#ffc190" : "#ff9d39"}" stroke-width=".6"/>
      <rect x="9" y="56" width="56" height="24" rx="1" fill="url(#fp-home-teal)" stroke="#0e3046" stroke-width="1.5"/>
      <path d="M10 64H64M10 69H64M10 74H64" stroke="#0e3046" opacity=".55"/>
      ${[13, 26, 39, 52].map((x) => `<rect x="${x}" y="58" width="9" height="4" rx="1" fill="${night ? "#3f3770" : "url(#fp-home-lit)"}" stroke="#16505a"/>`).join("")}
      <path d="M34 76h6" stroke="#17334b" stroke-width="1.5" stroke-linecap="round"/>
      ${night ? `<path d="M28 52H46L54 80H20Z" fill="#ffdd93" opacity=".14"/><rect x="32" y="52" width="10" height="2" rx="1" fill="#ffe5a0"/>` : ""}
      <path d="M7 80H67" stroke="#aab8ca" stroke-width="2"/>
    </g>
    ${fpPeopleSvg(cold)}
    ${closure ? fpClosureSvg(closure) : `<circle cx="1100" cy="50" r="12" fill="${c.tree}"/><circle cx="1108" cy="56" r="8" fill="${c.tree2}"/><path d="M1100 80V48m0 9 -6 -6m6 11 8 -7" fill="none" stroke="${night ? "#b89484" : "#806047"}" stroke-width="2.5" stroke-linecap="round"/><path d="M1084 80q1 -9 8 -6 6 -10 14 0 10 -5 12 6Z" fill="${c.tree2}"/>`}<path d="M955 66h44m-44 6h44" stroke="${c.line}" opacity=".65"/>
    ${fpDevice(FP_BINS_SVG, "hdr", { x: 748, y: 28, w: 56, h: 52 })}
  </svg>`;
};

/** A device drawing with its ids made unique (several on a page), placed in a parent SVG or sized for HTML. */
export const fpDevice = (svg, uid, box) => {
  const s = svg.replace(/(id="|url\(#|href="#)([A-Za-z])/g, `$1${uid}-$2`);
  return box
    ? s.replace(/^<svg\b/, `<svg x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" preserveAspectRatio="xMidYMax meet"`)
    : s.replace(/^<svg\b/, `<svg class="fp-device" preserveAspectRatio="xMaxYMax meet"`);
};

// The Family Link card's illustrated shelf (tablet, phone, timer), viewBox 200 × 80
export const FP_FAMILY_LINK_SVG = "<svg aria-hidden=\"true\"  viewBox=\"0 0 200 80\" preserveAspectRatio=\"xMaxYMax meet\" focusable=\"false\" style=\"fill:rgb(0, 0, 0);display:block;color:rgb(255, 255, 255)\"><defs style=\"fill:rgb(0, 0, 0);color:rgb(255, 255, 255)\"><clipPath id=\"fl-fl-clip-1\" style=\"fill:rgb(0, 0, 0);color:rgb(255, 255, 255)\"><rect x=\"-10\" y=\"-36\" width=\"20\" height=\"31\" rx=\"1.5\" style=\"fill:rgb(0, 0, 0);color:rgb(255, 255, 255)\"></rect></clipPath></defs><rect x=\"96\" y=\"60\" width=\"104\" height=\"3\" style=\"fill:rgb(60, 69, 88);color:rgb(255, 255, 255)\"></rect><g style=\"fill:rgb(0, 0, 0);color:rgb(255, 255, 255)\"><rect x=\"102\" y=\"46\" width=\"16\" height=\"14\" rx=\"2\" style=\"fill:rgb(58, 111, 196);color:rgb(255, 255, 255)\"></rect><rect x=\"104\" y=\"48\" width=\"12\" height=\"3\" style=\"fill:rgb(58, 111, 196);opacity:0.35;color:rgb(255, 255, 255)\"></rect></g><g transform=\"translate(142 60)\" style=\"fill:rgb(0, 0, 0);transform:matrix(1, 0, 0, 1, 142, 60);color:rgb(255, 255, 255)\"><rect x=\"-12.5\" y=\"-39.5\" width=\"25\" height=\"39.5\" rx=\"4.5\" style=\"fill:rgb(21, 23, 28);stroke:rgb(74, 82, 102);stroke-width:0.6px;color:rgb(255, 255, 255)\"></rect><rect x=\"-3\" y=\"-38.2\" width=\"6\" height=\"1.1\" rx=\".55\" style=\"fill:rgb(58, 63, 71);color:rgb(255, 255, 255)\"></rect><rect x=\"-10\" y=\"-36\" width=\"20\" height=\"31\" rx=\"1.5\" style=\"fill:rgb(61, 90, 138);color:rgb(255, 255, 255)\"></rect><g clip-path=\"url(#fl-fl-clip-1)\" style=\"fill:rgb(0, 0, 0);color:rgb(255, 255, 255);clip-path:url(#fl-fl-clip-1)\"><rect x=\"-7\" y=\"-32\" width=\"6\" height=\"6\" rx=\"1.5\" style=\"fill:rgb(232, 69, 60);opacity:0.95;transform:matrix(1, 0, 0, 1, 0, -0.000874634);color:rgb(255, 255, 255)\"></rect><rect x=\"1\" y=\"-32\" width=\"6\" height=\"6\" rx=\"1.5\" style=\"fill:rgb(76, 175, 80);opacity:0.95;color:rgb(255, 255, 255)\"></rect><rect x=\"-7\" y=\"-24\" width=\"6\" height=\"6\" rx=\"1.5\" style=\"fill:rgb(66, 133, 244);opacity:0.95;color:rgb(255, 255, 255)\"></rect><rect x=\"1\" y=\"-24\" width=\"6\" height=\"6\" rx=\"1.5\" style=\"fill:rgb(249, 171, 0);opacity:0.95;color:rgb(255, 255, 255)\"></rect><rect x=\"-7\" y=\"-9.5\" width=\"14\" height=\"2\" rx=\"1\" style=\"fill:rgba(255, 255, 255, 0.45);color:rgb(255, 255, 255)\"></rect><rect x=\"-7\" y=\"-9.5\" width=\"2.1\" height=\"2\" rx=\"1\" style=\"fill:rgb(255, 255, 255);color:rgb(255, 255, 255)\"></rect><rect x=\"-10\" y=\"-44\" width=\"20\" height=\"8\" style=\"fill:rgba(255, 255, 255, 0.22);transform:matrix(1, 0, 0, 1, 0, 0.250155);color:rgb(255, 255, 255)\"></rect></g></g><g transform=\"translate(176 47.5)\" style=\"fill:rgb(0, 0, 0);transform:matrix(1, 0, 0, 1, 176, 47.5);color:rgb(255, 255, 255)\"><path d=\"M-6 -12h12M-6 12h12M-5 -12q0 8 5 12q-5 4-5 12M5 -12q0 8-5 12q5 4 5 12\" style=\"fill:none;stroke:rgb(154, 163, 174);stroke-width:1.2px;color:rgb(255, 255, 255)\"></path><path d=\"M-0.6 -2.35h1.20l-0.6 1.3z\" style=\"fill:rgb(245, 180, 0);color:rgb(255, 255, 255)\"></path><path d=\"M-4.57 10.5h9.13l-4.57 -8.3z\" style=\"fill:rgb(245, 180, 0);color:rgb(255, 255, 255)\"></path><path d=\"M0 0v10\" style=\"fill:rgb(0, 0, 0);stroke:rgb(245, 180, 0);stroke-width:0.9px;stroke-dasharray:1.2px, 1.6px;stroke-dashoffset:-0.077826px;color:rgb(255, 255, 255)\"></path></g></svg>";
// The Waste card's two wheelie bins (glass and recycling), viewBox 120 × 112
export const FP_BINS_SVG = "<svg aria-hidden=\"true\"  viewBox=\"0 0 120 112\" style=\"fill:rgb(0, 0, 0)\"><ellipse cx=\"60\" cy=\"104\" rx=\"42\" ry=\"4\" fill=\"#000\" opacity=\".18\" style=\"fill:rgb(0, 0, 0);opacity:0.18\"></ellipse><g style=\"fill:rgb(0, 0, 0)\"><g transform=\"translate(0.0 0.0) scale(1)\" style=\"fill:rgb(0, 0, 0);transform:matrix(1, 0, 0, 1, 0, 0)\"><g transform=\"translate(15 38)\" style=\"fill:rgb(0, 0, 0);transform:matrix(1, 0, 0, 1, 15, 38)\"><path d=\"M5 14h34l-3.6 46a3 3 0 0 1-3 2.8H11.6a3 3 0 0 1-3-2.8z\" style=\"fill:rgb(46, 125, 50)\"></path><path d=\"M5 14h34l-.5 6H5.5z\" fill=\"#000\" opacity=\".16\" style=\"fill:rgb(0, 0, 0);opacity:0.16\"></path><path d=\"M10 22h3l-1.6 36h-2z\" fill=\"#fff\" opacity=\".18\" style=\"fill:rgb(255, 255, 255);opacity:0.18\"></path><path transform=\"translate(14 28) scale(.67)\" d=\"M10,22A1,1 0 0,1 9,21V11C9,9 10,7.25 11,7V2.5A0.5,0.5 0 0,1 11.5,2H12.5A0.5,0.5 0 0,1 13,2.5V7C14,7.25 15,9 15,11V21A1,1 0 0,1 14,22H10Z\" fill=\"#fff\" opacity=\".92\" style=\"fill:rgb(255, 255, 255);opacity:0.92;transform:matrix(0.67, 0, 0, 0.67, 14, 28)\"></path><g style=\"fill:rgb(0, 0, 0)\"><path d=\"M2 8.5h40a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H2A1.5 1.5 0 0 1 .5 13v-3A1.5 1.5 0 0 1 2 8.5z\" style=\"fill:color(srgb 0.122667 0.333333 0.133333)\"></path><rect x=\"34\" y=\"5\" width=\"9\" height=\"4.5\" rx=\"1.5\" style=\"fill:color(srgb 0.122667 0.333333 0.133333)\"></rect></g><g style=\"fill:rgb(0, 0, 0)\"><circle cx=\"12\" cy=\"61\" r=\"5.5\" fill=\"#2b2b2b\" style=\"fill:rgb(43, 43, 43)\"></circle><circle cx=\"12\" cy=\"61\" r=\"2\" fill=\"#9e9e9e\" style=\"fill:rgb(158, 158, 158)\"></circle><rect x=\"11.4\" y=\"56\" width=\"1.2\" height=\"10\" fill=\"#9e9e9e\" style=\"fill:rgb(158, 158, 158)\"></rect></g></g><g transform=\"translate(61 38)\" style=\"fill:rgb(0, 0, 0);transform:matrix(1, 0, 0, 1, 61, 38)\"><path d=\"M5 14h34l-3.6 46a3 3 0 0 1-3 2.8H11.6a3 3 0 0 1-3-2.8z\" style=\"fill:rgb(249, 168, 37)\"></path><path d=\"M5 14h34l-.5 6H5.5z\" fill=\"#000\" opacity=\".16\" style=\"fill:rgb(0, 0, 0);opacity:0.16\"></path><path d=\"M10 22h3l-1.6 36h-2z\" fill=\"#fff\" opacity=\".18\" style=\"fill:rgb(255, 255, 255);opacity:0.18\"></path><path transform=\"translate(14 28) scale(.67)\" d=\"M21.82,15.42L19.32,19.75C18.83,20.61 17.92,21.06 17,21H15V23L12.5,18.5L15,14V16H17.82L15.6,12.15L19.93,9.65L21.73,12.77C22.25,13.54 22.32,14.57 21.82,15.42M9.21,3.06H14.21C15.19,3.06 16.04,3.63 16.45,4.45L17.45,6.19L19.18,5.19L16.54,9.6L11.39,9.69L13.12,8.69L11.71,6.24L9.5,10.09L5.16,7.59L6.96,4.47C7.37,3.64 8.22,3.06 9.21,3.06M5.05,19.76L2.55,15.43C2.06,14.58 2.13,13.56 2.64,12.79L3.64,11.06L1.91,10.06L7.05,10.14L9.7,14.56L7.97,13.56L6.56,16H11V21H7.4C6.47,21.07 5.55,20.61 5.05,19.76Z\" fill=\"#fff\" opacity=\".92\" style=\"fill:rgb(255, 255, 255);opacity:0.92;transform:matrix(0.67, 0, 0, 0.67, 14, 28)\"></path><g style=\"fill:rgb(0, 0, 0)\"><path d=\"M2 8.5h40a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H2A1.5 1.5 0 0 1 .5 13v-3A1.5 1.5 0 0 1 2 8.5z\" style=\"fill:color(srgb 0.664 0.448 0.0986667)\"></path><rect x=\"34\" y=\"5\" width=\"9\" height=\"4.5\" rx=\"1.5\" style=\"fill:color(srgb 0.664 0.448 0.0986667)\"></rect></g><g style=\"fill:rgb(0, 0, 0)\"><circle cx=\"12\" cy=\"61\" r=\"5.5\" fill=\"#2b2b2b\" style=\"fill:rgb(43, 43, 43)\"></circle><circle cx=\"12\" cy=\"61\" r=\"2\" fill=\"#9e9e9e\" style=\"fill:rgb(158, 158, 158)\"></circle><rect x=\"11.4\" y=\"56\" width=\"1.2\" height=\"10\" fill=\"#9e9e9e\" style=\"fill:rgb(158, 158, 158)\"></rect></g></g></g></g></svg>";
