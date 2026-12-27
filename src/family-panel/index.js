import "./in-place-redraw.js";
import "./school.js";
// Entry point: the modules in their order. scripts/build-frontend.mjs (scripts/bundle.mjs) concatenates them in this
// order into the single module the integration serves.
import "./core.js";
import "./seasons.js";
import "./scene.js";
import "./model.js";
import "./fold.js";
import "./phone.js";
import "./header-icons.js";
import "./header-kit.js";
import "./header-scenes.js";
import "./header.js";
import "./details.js";
import "./panel.js";
import "./tabs.js";
import "./library.js";
import "./vote.js";
import "./outings.js";
import "./film-sheet.js";
import "./cinema.js";
// The assembled module's own exports (the other `export`s only join the modules)
export { FAMILY_PANEL_VERSION, FP_EN, fpEsc, fpNum, fpMinutes, fpSubjectColor } from "./core.js";
export { fpChild, fpSchoolTomorrow, fpWaste, fpCountdowns, fpMealWeek, fpProgress, fpPresence, fpChores, fpPoints, fpGrade, fpMenu, fpTermData, fpHtmlText } from "./model.js";
export { fpPhone, fpPhoneWatch } from "./phone.js";
export { fpLibrary, fpLoanDay } from "./library.js";
export { fpCinema } from "./cinema.js";
export { fpFilmSheet } from "./film-sheet.js";
export { fpDistances, fpOutingAges, fpOutings, fpWeekend } from "./outings.js";
export { fpVote, fpVoteEnd, fpVoteReady } from "./vote.js";
export { FamilyPanel } from "./panel.js";
