# Changelog

## 2.9.3 - 2027-01-02

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 2.9.2 - 2026-12-29

### Performance
- The panel opens faster the first time after an update, away from home above all: Home Assistant now sends the files of the integration compressed, 130 KB instead of 430 KB

## 2.9.1 - 2026-12-27

### Fixes
- When a value changes, the page is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 2.9.0 - 2026-12-27

### Features
- **Outings** is now a tab of its own, beside Today, with its illustrated top bar: the market, the cinema and its next film, and how many outings there are this weekend. The line of Today opens it.
- The outings have the **filters** of the Sorties France cards: this weekend, children, types and distance.
- Today has no sub-tabs any more: **Dates & collections** is in Agenda.
- The tabs are in a new order: Today, Agenda, School, Meals, Chores, Outings, Library, Screens, Settings.

## 2.8.0 - 2026-12-27

### Features
- Today has an **Outings** view, for this weekend's outings and the cinema; the overview keeps one line that opens it, so it stays short.
- Add **what is on at the cinema** to that view, from [Cinema Showtimes](https://github.com/juju35/ha-cinema-showtimes): the films of the day with their times; pick a showing, then put it to the family's vote or add it to the calendar. A tap on a film opens its sheet on the whole screen, the same as on the cinema's own cards.
- New setting, **Calendar for outings and films** (Settings tab): where the **Calendar** button adds them. Outings can now go straight to the calendar without one chosen in Sorties France; the panel's own calendar comes first when both are set.

## 2.7.1 - 2026-12-27

### Performance
- The page is no longer drawn again when an update changes nothing it shows, such as a sensor's last decimals.

## 2.7.0 - 2026-12-26

### Features
- Add **this weekend's outings** to Today, from [Sorties France](https://github.com/juju35/ha-sorties-france): three events around home, those for children first, and the others behind one tap.
- **Put to a vote**: the family's question filled in with the outings chosen, to end before the first one starts.
- **Calendar**: add an outing to the calendar chosen in Sorties France, a tick showing those already in it.

## 2.6.0 - 2026-12-26

### Features
- Add the **family vote** to Today: a question with two or three choices and an end time, each choice a bar with the faces of who picked it, then the winner for a day.
- On their own phone everyone votes for themselves; on a shared tablet, whose account is linked to nobody, tap your face first. Whoever asked, or an administrator, can end the vote early.
- The top bar says when a vote is waiting for you.

## 2.5.1 - 2026-12-24

### Fixes
- The panel's data follow its settings and the user's rights: refused to the other users with **Administrators only**, and without the entities a user may not read.

## 2.5.0 - 2026-12-22

### Features
- Each tab has its own illustrated top bar, drawn from your data by day and by night: the house, the family, the bins with their next collection and the time of the first lesson; the school's front with the homework left; the library bus with the pile of books on loan and the next one to return; the week's planner; the kitchen and tonight's dish; the laundry and its star chart, a row per person; the children's living room and the hourglass of the time left; the hall with a key per member.
- The title of every tab but Today is the tab's name, with its own result beside it (to sign, overdue, left to do, time left…) and what comes next under it; Today keeps what is to handle, the date and school tomorrow.
- On a phone, the most telling part of the picture stays beside the text, and the tall header shows all of it.
- During the school holidays, the suitcase and the picture of the season stay on Today, the parents in hats and scarves in the cold.

## 2.4.0 - 2026-12-22

### Features
- Add a **Library** tab with the books on loan: a bookcase with one compartment per child, each spine with its return date and a red (overdue) or yellow (due within three days) bookmark, then what goes back first, the later returns by date and the reservations.
- Read the loans from Danske Biblioteker, Bibliotheek.be and OMNIS, with **Renew** where the library allows it, or from one to-do list per child for any other library: add a book with its return date, tick **Returned** when it is back.
- List the books overdue or due within three days in **To handle**, and draw a library in the top bar.

## 2.3.0 - 2026-12-22

### Features
- Add **Header on phones** to Settings: Tall gives phones a 118 px header, with the scene under the title and the buttons.
- Draw the header, the tabs and the folded bar up to the edges of the screen on phones with a status bar, a camera or a status capsule, their content staying clear of it.

## 2.2.1 - 2026-12-22

### Fixes
- School breaks, public holidays and bridge days show in the illustrated top bar, as in the ENT panels: their name beside the date and a picture of the season, instead of a grey band over the tabs' content.
- Redraw the family of the top bar as real people, with hats and scarves at Christmas and in winter.

## 2.2.0 - 2026-12-22

### Features
- Redraw the house and garage with solar panels, illuminated windows and a dedicated night palette.

## 2.1.1 - 2026-12-21

### Fixes
- During a long school break, show **School break** with the full date and time of the first lesson back instead of a bare weekday; the timetable of that day unfolds on click.

## 2.1.0 - 2026-12-21

### Features
- Show active school breaks, French public holidays and school bridge days in a status banner.

## 2.0.1 - 2026-12-20

### Fixes
- Improve contrast across dark themes and keep agenda navigation readable over bright wallpapers.

## 2.0.0 - 2026-12-20

### Features
- Add inline subviews for dates, school, events, meal planning, shopping, chores and screen time.
- Render weekly canteen menus from sensors and add confirmed Family Link rule changes for administrators.
- Show lunch and dinner together.
- Translate navigation and parental settings into all 22 supported languages.

## 1.4.1 - 2026-12-19

### Fixes
- **EcoleDirecte**: a homework or timetable list too big for its sensor's state (the integration's `stored_in_store` placeholder) no longer shows an empty line; the full homework list then comes from the today, tomorrow and next school day homework sensors. Non-significant grades read at coefficient 0. The `ED -` prefix is dropped on EcoleDirecte devices only, so a hyphenated first name such as *Ed-Louis* stays whole elsewhere (#20).

## 1.4.0 - 2026-12-19

### Features
- **EcoleDirecte** as a school source ([hass-ecoledirecte](https://github.com/hacf-fr/hass-ecoledirecte)): each pupil is found from its device, with today's, tomorrow's and the next school day's timetable (rooms, teachers, changed and canceled lessons), homework (its text without HTML, done ones ticked, tests flagged), grades, the overall average and the averages per subject, absences, late arrivals and punishments (#20).

## 1.3.1 - 2026-12-17

### Fixes
- **ENT ONE multi-child & news support**: expand ENT ONE accounts into each child listed in `last_update` (`children` attribute) instead of showing one member named after the school, filter liaison words per `child_id`, deduplicate shared account items in the *Today* list, and map ENT ONE's `news` sensor to `information` so school news appears alongside messages in *Canteen and news*.

## 1.3.0 - 2026-12-13

### Features
- New icon, in the shared style of the ha-* integrations: a rounded tile in the colour of its family, a white pictogram that says what it does and a round badge for the detail (mdi:human-male-female-child + mdi:calendar-heart). The sidebar entry now shows `mdi:human-male-female-child` (was `mdi:account-group`), the same pictogram as the icon.

## 1.2.0 - 2026-12-13

### Features
- **School section in the style of the Pronote and Skolengo cards** (#16): each lesson and homework carries its subject's colour (the one Pronote or Skolengo gives, else a stable colour picked from the subject's name for ENT ONE, Educartable and the others) — a colour bar on the timetable's lessons, a dot on the homework. A canceled lesson gets a red badge (*Canceled* or Pronote's reason) with its subject struck through, a changed one an orange badge with the reason, the lesson going on a green **Now** badge on a tinted row (instead of the pulsing dot). The panel's layout and navigation are unchanged.

## 1.1.4 - 2026-12-10

### Fixes
- School with Skolengo: the panel now reads the Skolengo integration's own sensors and attributes, as the Skolengo card does. Timetable (subject, times, room, teachers, canceled lessons, the next school day), homework (to do and done, due date, title and text, teacher), grades on their scale with the coefficient and class average, averages per subject and the terms to pick from, absences, late arrivals, punishments, exemptions, observations and the school's news were missing or empty (#14).
- Timetable: the teacher of each lesson is shown when the integration gives it.
- ha-* charter: text tabs under the top bar with the active one underlined, folding on scroll into one bar with the tabs as icon pills (as in the other ha-* panels); the header status pill is amber when something is to handle, green otherwise; outlined buttons as in the other ha-* cards (1 px outline, accent tint on hover, accent outline and text for the main action); rows and tiles with a 10 px radius; calm rows on a neutral background, their state in a coloured badge (justified / not justified, positive / negative observations) or their dot instead of a tinted row; chips used as buttons (child, term, meal) outlined, the selected one in the accent; the confirmation dialog opens at the top of the panel.
- Folded top bar: the tab pills and the round buttons look as in the other ha-* panels — a thin grey outline at rest, the selected tab and the active button outlined in the accent (1.5 px) with the icon in the accent, without a tinted fill.

## 1.1.3 - 2026-12-09

### Fixes
- The page background a theme sets behind every page (`ha-panel-background`, e.g. the ha-christmas scenery) now really shows behind the panel: Home Assistant paints the custom panel's wrapper with the page color, which hid it; the panel makes that wrapper transparent.

## 1.1.2 - 2026-12-09

### Fixes
- The panel page is transparent, so the background a theme sets behind every page (`ha-panel-background`, Home Assistant 2026.12+, e.g. the ha-christmas scenery) shows behind the panel instead of being hidden by a flat color. Unchanged with themes that set no such background.

## 1.1.1 - 2026-11-29

### Fixes
- Contrast: the panel's cards stand out from the page with a deeper soft shadow (raised cards with a thin edge in a dark theme) and their rows from the cards, as in the other ha-* panels.

## 1.1.0 - 2026-11-28

### Features
- Tabs at the level of the cards (Pronote, ENT ONE, Family Link, meal, chores, presence and countdown cards).
- Today: tomorrow per child (first and last lesson, canceled lessons), **To handle** with its action (tick a chore or homework, sign a word of the liaison book, read the school's messages, +15 min of screen time), who's home (zone, distance and direction, phone battery), tonight's dinner with its servings, birthdays and the next countdowns.
- School: today's and the next timetable (lesson going on, canceled and changed lessons), homework by day ticked through ENT ONE, words to sign, latest grades with the class average, min and max, averages with the class marker, past periods, absences, late arrivals, punishments, the canteen's menu and the school's news.
- Meals: tonight with its time and servings, the week as plates, planning or changing a day in Mealie (recipe, note, random, clear), the shopping list by aisle.
- Chores: a filter per person, overdue first, avatars and points, each child's points.
- Screens: status, the week, top apps and their rules, devices with place and battery, bedtime and school time, school mode, +15 / +30 min / +1 h, revoke bonus, lock, ring and locate.
- Signing a word and locking a phone are confirmed in the panel's own dialog; a planned meal is changed in place in Mealie (update, or delete then plan again), never given a second meal in its slot.

## 1.0.0 - 2026-11-27

### Features
- **Family panel** in the sidebar, at `/family`, with an illustrated 90 px top bar (a house, day or night with the theme) and seven tabs: Today, School, Agenda, Meals, Chores, Screens and Settings.
- **Today**: one card per child (homework, things to sign, unread messages, average, chores done), what needs handling, tomorrow's school day and first lesson, tonight's bin, tonight's and tomorrow's meals, the day's events, screen time and countdowns.
- **School**: each child's lessons of tomorrow, homework to do, averages and school life, from Pronote, ENT ONE, Educartable or Skolengo.
- **Agenda**: the family calendars over a week, one colour per calendar.
- **Meals**: the week's meal plan (Mealie, Cookidoo or any calendar) and the shopping list, with items to tick off or add.
- **Chores**: the chore lists (Donetick, Grocy or any to-do list), done, due or overdue.
- **Screens**: each child's Family Link screen time, limit, bedtime and blocked apps, with +15 min, lock and ring buttons.
- **Settings**: the sources found, the header picture (auto, day, night) and an administrators-only switch.
- Sources found by integration, or chosen in the integration's options; children merged by first name across the school integrations and Family Link.
- 22 languages.
