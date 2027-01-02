# ha-family-panel

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-family-panel/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-family-panel/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-family-panel/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-family-panel/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-family-panel/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-family-panel/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-family-panel)](https://github.com/juju35/ha-family-panel/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-family-panel/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/custom_components/family_panel/brand/icon.png" alt="Family Panel" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-family-panel">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center"><a href="https://www.index-education.com/fr/logiciel-gestion-vie-scolaire.php"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-pronote.png" alt="Pronote" height="40"></a> <a href="https://github.com/juju35/ha-ent-one"><img src="https://raw.githubusercontent.com/juju35/ha-ent-one/main/custom_components/ent_one/brand/icon.png" alt="ENT ONE" height="40"></a> <a href="https://github.com/juju35/ha-ent-educartable"><img src="https://raw.githubusercontent.com/juju35/ha-ent-educartable/main/custom_components/educartable/brand/icon.png" alt="Educartable" height="40"></a> <a href="https://github.com/juju35/ha-ent-skolengo"><img src="https://raw.githubusercontent.com/juju35/ha-ent-skolengo/main/brand/icon.png" alt="Skolengo" height="40"></a> <a href="https://github.com/hacf-fr/hass-ecoledirecte"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-ecole-directe.png" alt="EcoleDirecte" height="40"></a> <a href="https://families.google/familylink/"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-family-link.png" alt="Family Link" height="40"></a> <a href="https://mealie.io/"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-mealie.png" alt="Mealie" height="40"></a> <a href="https://www.getbring.com/"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-bring.png" alt="Bring!" height="40"></a> <a href="https://donetick.com/"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-donetick.png" alt="Donetick" height="40"></a> <a href="https://github.com/mampfes/hacs_waste_collection_schedule"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-waste-collection.png" alt="Waste Collection Schedule" height="40"></a> <a href="https://github.com/juju35/ha-saint-of-the-day"><img src="https://raw.githubusercontent.com/juju35/ha-saint-of-the-day/main/custom_components/saint_of_the_day/brand/icon.png" alt="Saint of the day" height="40"></a></p>

Home Assistant integration that adds a **Family** panel to the sidebar: the children's school day, the family calendars, the week's meals and shopping list, the chores and the screen time, on one page — read from the integrations you already have (Pronote, ENT ONE, Educartable, Skolengo, EcoleDirecte, Family Link, Mealie, Bring!, Donetick, Waste Collection Schedule…).

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-today.png" alt="Today tab" width="600"></p>

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-family-panel&category=integration)

## Features

- **Illustrated top bar**, one picture per tab drawn from your data, by day with a light theme and by night with a dark one: the house, the family, the bins with their next collection and the time of the first lesson; the school's front with the homework left; the library bus with the pile of books on loan and the next one to return; the week's planner; the kitchen and tonight's dish; the laundry and its star chart, a row per person; the market, the cinema with its next film and the signpost of the weekend's outings; the children's living room and the hourglass of the time left; the hall with a key per member. Today shows what needs handling (green when all is good), the date and whether there is school tomorrow; the other tabs their name with their own result (to sign, overdue, left to do, time left…) and what comes next, and a round **Refresh** button; text tabs under it, the active one underlined. Scrolling down folds the bar and the tabs into one sticky bar with the tabs as icon pills
- **Today**: tomorrow in big (school and the first lesson, or no school), one line per child with their first and last lesson and the canceled ones, tonight's bins, the name day and the birthdays; **To handle**, one list with its action — an overdue chore or homework due tomorrow to tick off, a word of the liaison book to **Sign**, unread school messages to **Read**, a screen time limit reached to extend by **+15 min**; **Who's home** (zone, since when, distance and direction from Proximity, phone battery); tonight's dinner with its servings; the day's events and the next countdowns
- **Family vote**, on Today: ask the family a question with two or three choices and an end time; each choice is a bar with the faces of who picked it, then the winner stays for a day. On their own phone, everyone votes for themselves; on a tablet shared by the house, tap your face first. One question at a time, kept across restarts; whoever asked it, or an administrator, can end it early
- **This weekend's outings**, in the **Outings** tab, with [Sorties France](https://github.com/juju35/ha-sorties-france): three events around home, those for children first, one of each day in turn. **Put to a vote** fills in the family's question with them; **Calendar** adds one to your calendar.
- **At the cinema**, in the same tab, with [Cinema Showtimes](https://github.com/juju35/ha-cinema-showtimes): the films of the day at your cinemas, by next showing. Pick a day and a time, then **Put to a vote** or **Calendar**, as for the outings. Tap a film for its sheet on the whole screen, the same as on the cinema's own cards.
- **School**, per child: average with the class's, homework, new grades, absences (not justified), late arrivals and unread news; today's and the next school day's **timetable**, styled like the Pronote and Skolengo cards — each lesson with its subject's colour (Pronote's and Skolengo's own, else one colour per subject name for the other integrations), a red badge on a canceled lesson, an orange one with the reason on a changed one, a green **Now** on the lesson going on, tests and outings; **homework** by due day, each with its subject's colour dot, ticked off through ENT ONE's notebooks, and the liaison book's words to sign; the latest **grades** with the class average, min and max, averages per subject with the class marker, and the past **periods** (terms, semesters); absences, late arrivals and punishments; the canteen's next lunch and the school's news. Only the cards the child's integration feeds are shown
- **Library** (shown once a library is found): a bookcase with one compartment per child, each book's spine with its return date and a red bookmark when overdue, yellow when due within three days; what goes back first, the later returns by date, the reservations with their pick-up date or place in the queue. **Renew** where the library integration allows it; with a to-do list per child instead, **Add a book** with its return date and **Returned** to tick it off. The books overdue or due soon also show in **To handle**
- **Agenda**: the family calendars over a week, one colour per calendar, with previous / today / next, and a **Dates & collections** view with every countdown and waste collection
- **Meals**: tonight's dinner in big with its time and servings (Mealie), the week as plates — tap a day to plan or change it in Mealie: a recipe searched, a note, a random recipe or nothing; a planned meal is changed in place, never doubled (with an older Mealie integration without its update and delete actions, only free days can be planned) —, and the shopping list by aisle, to tick off or add to
- **Chores**: a filter per person, the overdue chores first, each chore with its person's avatar and its points (`Make bed +5`), ticked off from the panel, and each child's points (their points sensor, else the points of the chores they did)
- **Screens**, per child (Family Link): status, time used against the limit and time left, the running bonus, the week as bars, the top apps with their rule, each device with its place and battery (**Locate**), bedtime and school time windows with the next restriction, **school mode**, **+15 min / +30 min / +1 h**, **Revoke bonus**, **Lock / Unlock** (asked first in the panel) and **Ring**
- **Settings**: the sources the panel found, the header picture (follows the theme, always day, always night), the header on phones (normal, or tall with the scene under the title) and **Administrators only**
- Children are merged by first name across the school integrations and Family Link: one card per child
- Clean empty states when a source is missing, light and dark themes, phones and desktops, 22 languages
- No account of its own: the panel reads the entities of the other integrations and calls their services, with the permissions they have

## School closures in France

While school is closed, the top bar names the break, public holiday or bridge day beside the date, and its garden follows the season: a suitcase with a decorated fir tree and its presents, a snowman, a cherry tree in blossom, a beach parasol or an autumn tree and pumpkins, bunting on a public holiday. The parents wear hats and scarves in the cold.

It reads `calendar.vacances_scolaires` and `calendar.france` independently. An available calendar with no event takes precedence over open data. Use dedicated all-day calendars for closures only. School bridges are read from the school calendar.
Family Panel checks both calendars for tomorrow before trusting a timetable or workday estimate.

Override the entity IDs with `school_calendar` and `holiday_calendar`. For panels, set the corresponding HA text helpers `input_text.school_calendar` and `input_text.holiday_calendar`. Card configuration takes precedence over helpers.

If a source is missing or unavailable, the browser can contact [the public holiday API](https://calendrier.api.gouv.fr/jours-feries/) and [the school calendar](https://data.education.gouv.fr/explore/dataset/fr-en-calendrier-scolaire/). Set `school_academy` or `input_text.school_academy` to the official academy name (for example `Rennes`) to enable the school fallback. The holiday fallback uses `metropole` by default on French installations. Override it with `holiday_zone` or `input_text.holiday_zone`. Dates use Paris time. Official data cannot predict local closures missing from both calendars.

Only the academy or holiday region and year are requested. Successful responses are cached in memory for 24 hours. Set `school_api: false` on a card or turn off `input_boolean.school_api` globally to disable external requests.

## Supported integrations

| | Integration | What it is used for |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-pronote.png" alt="" height="32"> | [Pronote](https://github.com/delphiki/hass-pronote) | School: timetable, homework, averages, school life, messages and things to sign |
| <img src="https://raw.githubusercontent.com/juju35/ha-ent-one/main/custom_components/ent_one/brand/icon.png" alt="" height="32"> | [ENT ONE](https://github.com/juju35/ha-ent-one) | School: homework and messages of the ONE school workspace |
| <img src="https://raw.githubusercontent.com/juju35/ha-ent-educartable/main/custom_components/educartable/brand/icon.png" alt="" height="32"> | [Educartable](https://github.com/juju35/ha-ent-educartable) | School: homework, liaison book and surveys |
| <img src="https://raw.githubusercontent.com/juju35/ha-ent-skolengo/main/brand/icon.png" alt="" height="32"> | [Skolengo](https://github.com/juju35/ha-ent-skolengo) | School: timetable (rooms, teachers, canceled lessons), homework with its text, grades and averages per term, absences, late arrivals, exemptions, observations, punishments and school news, read from the sensors of the [Skolengo integration](https://github.com/infernalK/ha-skolengo) |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-ecole-directe.png" alt="" height="32"> | [EcoleDirecte](https://github.com/hacf-fr/hass-ecoledirecte) | School: timetable (rooms, teachers, changed lessons), homework with its text, grades, overall average and averages per subject, absences, late arrivals and punishments |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-link/main/custom_components/family_link/brand/icon.png" alt="" height="32"> | [Family Link](https://github.com/juju35/ha-family-link) | Screens: screen time, daily limit, bedtime, blocked apps, lock, bonus and ring |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-mealie.png" alt="" height="32"> | [Mealie](https://www.home-assistant.io/integrations/mealie/) (built in) | Meals: its meal plan calendars and its shopping lists |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-bring.png" alt="" height="32"> | [Bring!](https://www.home-assistant.io/integrations/bring/) (built in) | Meals: the shopping list |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-donetick.png" alt="" height="32"> | [Donetick](https://github.com/donetick/donetick-hass-integration) | Chores: the chore lists, done, due or overdue |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/.github/assets/logo-waste-collection.png" alt="" height="32"> | [Waste Collection Schedule](https://github.com/mampfes/hacs_waste_collection_schedule) | Today: the bin to put out tonight |
| <img src="https://raw.githubusercontent.com/juju35/ha-saint-of-the-day/main/custom_components/saint_of_the_day/brand/icon.png" alt="" height="32"> | [Saint of the day](https://github.com/juju35/ha-saint-of-the-day) | Today: the name day |
| | [Sorties France](https://github.com/juju35/ha-sorties-france) | Today: the public events of the weekend around home (France) |
| | [Cinema Showtimes](https://github.com/juju35/ha-cinema-showtimes) | Today: the films and their showings at the cinemas followed |
| | [Danske Biblioteker](https://github.com/PTST/DanskeBiblioteker-HomeAssistant) | Library: loans, reservations and renewal (Denmark) |
| | [Bibliotheek.be](https://github.com/myTselection/bibliotheek_be) | Library: loans and renewal (Flanders) |
| | [OMNIS](https://github.com/TheUndefined/omnis-ha) | Library: loans and renewal (Poland) |
| | [Calendar](https://www.home-assistant.io/integrations/calendar/) (built in) | Agenda: any calendar — local, Google, CalDAV… |
| | [To-do list](https://www.home-assistant.io/integrations/todo/) (built in) | Meals, Chores and Library: any to-do list, including the built-in [Shopping list](https://www.home-assistant.io/integrations/shopping_list/) |
| | [Workday](https://www.home-assistant.io/integrations/workday/) (built in) | Today: whether tomorrow is a school day |
| | [Person](https://www.home-assistant.io/integrations/person/) (built in) | Settings: the family members |

## Prerequisites

Home Assistant 2026.11 or later, and at least one of the integrations above: the panel shows what it finds and leaves the rest out.

## Installation

<!-- ha-marketplace:exclude-start -->
### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-family-panel&category=integration)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-family-panel` — Type: **Integration**
3. Open **Family Panel** and click **Install**, then restart Home Assistant
<!-- ha-marketplace:exclude-end -->

Then **Settings → Devices & services → Add integration → Family Panel**: the **Family** entry appears in the sidebar. The integration serves the panel itself; nothing to add under `/local/community/` or in the dashboard resources.

<!-- ha-marketplace:exclude-start -->
### Manual

1. Download `family_panel.zip` from the [latest release](https://github.com/juju35/ha-family-panel/releases/latest)
2. Extract it to `/config/custom_components/family_panel/`
3. Restart Home Assistant and add the **Family Panel** integration
<!-- ha-marketplace:exclude-end -->

## Configuration

The sources are found by integration: the children from the school integrations and Family Link, the calendars (up to six, school, meal, waste and outings calendars left out), the meal plans, the shopping and chore lists, the waste collections, the name day and the workday sensor. To choose them yourself, open **Settings → Devices & services → Family Panel → Configure**:

| Option | Entities | Left empty |
|---|---|---|
| Family members | `person` | Every person |
| Calendars | `calendar` | The calendars found |
| Meal plans | `calendar`, `todo`, `sensor` | Mealie and Cookidoo |
| Shopping lists | `todo` | Shopping list, Bring!, Mealie, OurGroceries, AnyList |
| Chores | `todo`, `sensor` | Donetick, Grocy, or to-do lists named after chores |
| Library loans | `sensor`, `todo` | The library integrations above, and the to-do lists named after the library (`Library Alex`, `Bibliothèque Noé`…): a child's first name in the list's name makes it theirs |
| Waste collections | `sensor`, `calendar` | Waste Collection Schedule |
| Countdowns | `sensor`, `calendar`, `input_datetime` | None |

The panel's own settings (header picture, header on phones, calendar for outings and films, administrators only) are in its **Settings** tab, for administrators.

## Panel

The **Family** entry of the sidebar, at `/family`. Every user sees it, unless **Administrators only** is on.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-today.png" alt="Today tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-today-dark.png" alt="Today tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote.png" alt="Family vote on one's own phone" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-dark.png" alt="Family vote on one's own phone dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-tablet.png" alt="Family vote on a shared tablet" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-tablet-dark.png" alt="Family vote on a shared tablet dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-result.png" alt="Result of the vote" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-result-dark.png" alt="Result of the vote dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-ask.png" alt="Asking the family a question" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-vote-ask-dark.png" alt="Asking the family a question dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-view.png" alt="Outings tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-view-dark.png" alt="Outings tab, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings.png" alt="This weekend's outings" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-dark.png" alt="This weekend's outings, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-types.png" alt="Outings filtered by type" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-types-dark.png" alt="Outings filtered by type, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-vote.png" alt="Outings put to the vote" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-outings-vote-dark.png" alt="Outings put to the vote, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-cinema.png" alt="What is on at the cinema" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-cinema-dark.png" alt="What is on at the cinema, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-film.png" alt="Sheet of a film" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-film-dark.png" alt="Sheet of a film, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-school.png" alt="School tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-school-dark.png" alt="School tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-library.png" alt="Library tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-library-dark.png" alt="Library tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-library-todo.png" alt="Library tab with to-do lists" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-library-todo-dark.png" alt="Library tab with to-do lists dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-agenda.png" alt="Agenda tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-agenda-dark.png" alt="Agenda tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-meals.png" alt="Meals tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-meals-dark.png" alt="Meals tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-chores.png" alt="Chores tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-chores-dark.png" alt="Chores tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-screens.png" alt="Screens tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-screens-dark.png" alt="Screens tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-settings.png" alt="Settings tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/panel-settings-dark.png" alt="Settings tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/phone.png" alt="On a phone" width="260"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/phone-dark.png" alt="On a phone, dark" width="260"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/phone-tall.png" alt="On a phone, tall header" width="260"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/phone-tall-dark.png" alt="On a phone, tall header, dark" width="260"> |

The top bar while school is closed:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-autumn.png" alt="Autumn break" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-autumn-dark.png" alt="Autumn break dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-christmas.png" alt="Christmas break" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-christmas-dark.png" alt="Christmas break dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-winter.png" alt="Winter break" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-winter-dark.png" alt="Winter break dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-spring.png" alt="Spring break" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-spring-dark.png" alt="Spring break dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-summer.png" alt="Summer break" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-summer-dark.png" alt="Summer break dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-public-holiday.png" alt="Public holiday" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-family-panel/main/screenshots/header-public-holiday-dark.png" alt="Public holiday dark" width="400"> |

## How it works

The integration reads the device and entity registries, groups each school or Family Link device under its child (by first name), recognises each entity's role from its translation key (or its entity ID for older integrations) and hands the panel this inventory over a WebSocket command; the inventory is rebuilt when a device or an entity changes. The panel then reads the states it needs, fetches calendar events and to-do items through Home Assistant's own APIs, and calls the integrations' services (`todo.update_item`, `todo.add_item`, `button.press`, `switch.toggle`) for its buttons.

### Family vote

The question is kept by the integration itself, no helper to create. The voters are the family members (`person` entities) of the options. A Home Assistant user linked to a person (**Settings → People**) votes for that person only; a user linked to nobody, such as the account of a wall tablet, picks who is voting. The vote needs at least two people.

### This weekend's outings

In the **Outings** tab, with the cinema; Today keeps one line that opens it. The family's question is on both: it is written in this tab and shows on Today once asked. The tab is there once Sorties France or Cinema Showtimes is set up.

Shown when [Sorties France](https://github.com/juju35/ha-sorties-france) is set up; the types, the interests and the distance are chosen in **its** options.

- The filters are those of the cards of Sorties France: **This weekend** (on at first), **Children**, **Types** (unfolds them) and the distance, a tap at a time. They are kept until the panel is left; the top bar and the line of Today always tell the weekend.
- **Put to a vote** opens the question with this outing and the next ones; tap the others to add or remove them, change the texts, then ask. The question ends at 20:00, or an hour before the first of these outings. The button is hidden while a question is running, and with fewer than two family members.
- **Calendar** adds the outing at once, no vote needed, to the **Calendar for outings and films** of the panel's Settings tab, else to the one chosen in Sorties France, with the rights of the user who taps. With neither, the button opens the setting for an administrator and is hidden for the others.
- The calendar of the outings is left out of the Agenda tab, which it would fill; pick it in the panel's options to have it there too.

### At the cinema

Shown when [Cinema Showtimes](https://github.com/juju35/ha-cinema-showtimes) is set up; the cinemas are chosen in **its** options. The panel reads what the integration already holds: it asks the cinemas nothing.

- One cinema and one day at a time, over the coming week; showings already begun are left out.
- A tap on a film opens its sheet: picture, ratings, synopsis, and its showings day by day in every cinema, each opening the booking. The favourite cinemas (the heart) are shared with the cinema's own cards and come first.
- **Put to a vote** opens the question with this showing and those of the next films. Only showings that leave an hour and a half to vote are filled in; each choice names its cinema and its version. Picking another time for a film in the question changes it there too, and the end follows.
- **Calendar** creates an event with the film's length (two hours when it is not known), the cinema, the version and the booking link in the calendar chosen in the Settings tab. **In the calendar** shows for an event of the same name at the same time.

## Development

```sh
npm ci
npm run build          # assembles src/family-panel/ into custom_components/family_panel/frontend/family-panel.js
npm test               # node --test test/*.test.mjs
npm run screenshots    # renders screenshots/ with the mock data of scripts/mock-states.mjs
pip install -r requirements_test.txt && pytest
```

### Releasing

A release is started by hand only (`gh workflow run release.yml`) and publishes the version of `main` when it has no tag yet; the workflow builds `family_panel.zip` with the assembled panel.

## Translations

| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Regional variants fall back to the base language (`it-IT` → `it`, `nl-BE` → `nl`); Brazilian Portuguese (`pt-BR`) uses the European Portuguese translation.

Contributions for additional languages are welcome!

## Trademark

Pronote, Family Link, Mealie, Bring!, Donetick and the other names and logos above belong to their owners. This project is not affiliated with or endorsed by them; the logos are used only to identify the integrations it works with.

## License

[MIT](https://github.com/juju35/ha-family-panel/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>

## 2.0.0 · Integrated views

Use the second navigation row to switch views within a tab. No Lovelace card bundle or custom card registration is needed. The panel renders the inventory, states, events and lists itself. School views follow the selected child and available data. The canteen uses the weekly lunch sensor. Select a lunch or dinner to edit it if Mealie supports that action.

Family Link rules appear inside each child's screen for administrators with the daily limit service. Choose today for an exception or a weekday for a recurring change. Changes require confirmation. This form does not read back the current schedule.
