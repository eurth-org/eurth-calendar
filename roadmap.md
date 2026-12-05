# Roadmap

Calendar is a maker for a world's own calendar, at cal.eurth.org, and the home of `@eurth/calendar`, the date engine that Time (time.eurth.org) uses too. It is one of Eurth's free worldbuilding tools, and door 7 of the 2026 advent calendar: the site opens on 16 December at 00:00 Europe/Brussels and must not exist anywhere before then.

Three parts: what comes next, what each release added (newest first), and what's not planned.

## Where to pick up

For a new session: read `CLAUDE.md` (the brief) and `node_modules/@eurth/style/HANDBOOK.md`, then this section.

- **Done:** every step of the brief. The engine is released (`v1.1.0`), and the site is built to the handbook of `@eurth/style` 1.11.0 and passes its five checks: `npm run check && npm run build && npm test && npm run axe && npm run smoke`.
- **Waiting:** the door. The launch workflow deploys on 16 December 2026 at 00:00 in Brussels; until then nothing is deployed anywhere. See "Launch" below for what to watch on the night.
- **Keep true:** this repository's root `package.json` is the `@eurth/calendar` package that Time installs. Only `@eurth/style` and `@eurth/profile` go under `dependencies` (the shared nightly workflow updates what it finds there); Astro, Svelte and all other tooling stay in `devDependencies`, and there is no `prepare` script. `tests/engine/lib.test.ts` checks this. The site builds to `dist/` (ignored); the engine builds to `lib/` (committed).
- **The handbook moves.** It changed a great deal between 1.0.1 and 1.11.0 (the mark, titled sections, Random, the two cards, written pages with pictures, the smoke test). After any long pause, update the two packages, read the handbook's changes, and run the five checks before anything else: the "Adopted" suite turns red when the suite asks for a part this tool hasn't built.

## Next

- **The launch holds its own door (5 December 2026).** GitHub starts scheduled runs hours late, so `launch.yml` is now scheduled every half hour from noon on 14 December to noon on 16 December, and the suite's doorkeeper (`@eurth/style` 1.16.0) lets the first run that arrives hold the door and open it at 00:00 on the minute. Nothing to do by hand on the night. Still to do once: a rehearsal, `gh workflow run launch.yml -f rehearsal=+4`, which walks the whole path with a pretend door and deploys nothing.
### Launch (16 December 2026)

- **On 15 December, from 22:30 UTC:** watch the Launch workflow in the Actions tab. If it hasn't started by 22:45 UTC, start it by hand. It builds for the door's time, waits, and deploys at 00:00 in Brussels.
- **Before then, confirm with Stijn:** the organisation's `CLOUDFLARE_API_TOKEN` secret is set (without it the deploy is skipped with a warning), and that it may create the cal.eurth.org custom domain.
- **After the door:** check cal.eurth.org in both themes and on a phone; delete `.github/workflows/launch.yml`; submit the sitemap in Search Console; add Calendar to status.eurth.org.
- **17 December:** Time's door opens. That night's rebuild adds "Use in a timeline" to the "Save & share" card. Check that the link opens Time with the calendar in it.
- Lighthouse runs in CI on `main`: read its first report after the push and fix anything under the handbook's marks (100, 100, 100, and performance 95 or better).

### The site, after launch

- **Ask Foundations to let the shared nightly workflow update packages under `devDependencies` too.** Then `@eurth/style` and `@eurth/profile` can move back there and the engine lists no dependencies at all.
- **A list view of the month for phones:** one row a day, with its moons and holidays in full words, as an alternative to the grid.
- **Leap months in the maker:** a block of no days plus a leap rule already makes one; offer it as "Add a leap month".
- **The year a calendar opens on, in the link,** so a shared link opens on the page it was copied from.
- **Seasons** as a band behind the year view, from a year length and a starting point.
- **More line-md icons** where something happens: confirmations after copying and downloading.
- Check every link in the guide's sources once a year, and add `docs/feedback-log.md` entries as feedback arrives.

### The engine, later (all compatible with version 1)

- **Ask Foundations to describe `calendar.definition` in the profile schema.** The schema allows it today (extra keys are kept), but it only documents the simple fields.
- **Leap months:** a rule that adds a whole named month in some years (the Hebrew and Chinese way). Today a rule adds days to a month or an intercalary block that exists every year or only in leap years; a 30-day block with `days: 0` plus a rule is a leap month in all but name, and the maker could offer it as one.
- **Cycles that are not "every n years":** the 19-year Metonic pattern (years 3, 6, 8, 11, 14, 17 and 19) needs a list of years within a cycle.
- **Negative leap rules:** a rule that takes a day away.
- **Seasons and solstices** as a kind of holiday, from a year length and a starting point.
- **Moon-based holidays with an offset** ("the first Restday after the first full moon of spring"), which is what Easter is.
- **A pattern formatter** (`D MMMM Y`), if the four styles turn out not to be enough.
- **Time of day:** hours in a day, for worlds that turn at another speed. Time may want it before Calendar does.

## 2 December 2026: About, in Calendar's own words

- **What Calendar does, in the About window:** two paragraphs of its own in `eurth.config.mjs` (`about`), in place of the search description that stood in. The window itself, its pill, its "?" button and the ? key come with `@eurth/style` 1.15, now at 1.15.1 here (`@eurth/profile` at 1.1.1).
- **No shortcuts to list:** Calendar listens for no keys of its own, so there is no `keys` and nothing to switch off.

## 28 November 2026: the site, ready for its door, and @eurth/calendar 1.1.0

The site at cal.eurth.org, built and waiting for 16 December.

- **The maker:** the calendar's settings in eight cards (name and eras, months, days outside the months, the week, leap years, Earth dates, moons, holidays), with Random, Start again and the five ready-made calendars above them. Whatever is typed, the calendar on show is one that works.
- **Three views:** one page at a time, with every moon's phases and every holiday in words as well as signs, and today marked; the whole year, with its holidays listed; and the converter between Earth dates and the calendar, which tells any day in a sentence.
- **The signature touch:** a page turns in from its top edge, like a desk calendar's, with the flick of paper once sound is switched on. **The easter egg:** a calendar of thirteen months of twenty-eight days is told "Very tidy." on Midyear Day.
- **Save & share:** the link (the whole calendar is in it), Copy picture, Copy description, Copy Markdown, the suite's share window, and the nation's profile file, which carries the calendar to Time. **Export:** Markdown, plain text, the definition as JSON, and five years of holidays as iCal.
- **Pictures and print:** any page as SVG, PNG or WebP in six sizes; the year as a PDF on A4 or Letter, made in the browser, with names in any script.
- **Random calendars:** even years, uneven ones and years that follow a moon, with made-up names, weeks, leap rules, moons and holidays.
- **Written pages:** a guide to how real calendars keep the year (about 2,200 words, ten sources, nine pictures), a glossary of 43 terms with pictures, and the five examples written up; each picture is a page of a ready-made calendar and opens it in the maker.
- **Calendar's mark:** a desk calendar carrying the Eurth yurt, in the header, the favicon, the home-screen icons and the sharing image.
- **The shell and the checks,** from `@eurth/style` 1.11.0: the blue bars, the Deluminator, offline use, install, security headers; the standard suites, axe on every page in both themes (no findings), and the smoke test in real Chrome.
- **Launch:** `LAUNCH_AT`, the launch workflow for 15 December at 22:30 UTC, CI and the nightly run. "Use in a timeline" is built in and appears on the night Time's door opens.
- **@eurth/calendar 1.1.0** (compatible): `fromProfileSection` also reads a calendar from the section's share link when the section has no `definition`; the section type allows keys it does not know; the package now lists `@eurth/style` and `@eurth/profile` as dependencies (see "Keep true" above) and no longer declares itself free of side effects, which the site's own stylesheets needed.

## 14 November 2026: @eurth/calendar 1.0.0

The engine's first release, so that Time can be built on it.

- **A calendar as data:** months, intercalary days inside or outside the week, weekdays, leap rules with chains of exceptions that add days to a month or to an intercalary block, two era labels, an optional Gregorian epoch, moons, holidays. Version 1 of the definition format.
- **Day counts, dates and the Gregorian calendar:** `toDays`, `fromDays`, `toGregorian`, `fromGregorian`, weekdays (including days that stand outside the week), year layouts, for ten million years either side of year 1. Whole-number arithmetic with no `Date` object, and no loop over years.
- **Moons:** any number, each with a period and a starting phase; the phase of any day and the list of new moons, quarters and full moons in a span, in exact arithmetic.
- **Holidays:** fixed dates (in months or on intercalary days), the nth or last weekday of a month, and moon-based (the nth, last or every phase in a month or the year).
- **Words:** dates in four styles, years with eras ("3 Before the Founding"), a compact text form for dates, a written description of a whole calendar and of a single day, a one-line summary.
- **Cleaning:** `normalizeCalendar` turns anything into a valid definition and says what it changed; the engine never trusts its input and never throws on a definition.
- **Links:** `encodeCalendar` and `decodeCalendar` (compact, versioned, base64url), and `calendarLink` with the shared `cal` parameter for handing a calendar to Time.
- **Profile:** `toProfileSection` and `fromProfileSection` for the Eurth profile's `calendar` section: the schema's simple fields plus the full definition under `definition`.
- **iCalendar:** holidays as an `.ics` file for calendars linked to Earth.
- **Five presets:** the Gregorian calendar; the Selunnan Reckoning (13 months of 28 days, a Midyear Day outside the week); the Tidewatch Count (lunar); the Meridian Republican Calendar (decimal, with festival days); the Kharan Long Year (another world, three moons).
- **Tests:** 113 of them at the time. A million random day counts there and back through every preset on each run; every preset and 150 random calendars compared with a second implementation that counts day by day; the Gregorian preset against separate Gregorian arithmetic and JavaScript's `Date`; rubbish and hostile input for the cleaner and the link reader.
- **Packaging:** installed straight from GitHub with no build step and no dependencies; `lib/` is committed and a test keeps it in step with the source.

## Not planned

- **Publishing to npm.** Like `@eurth/style`, the package is installed from GitHub; one place to release from is enough.
- **Storing calendars on a server, or in the browser.** A calendar lives in its link or in the profile file. Nothing is kept anywhere else.
- **Real astronomy.** Moons keep mean time: steady cycles, no orbital wobble, no eclipses. It is right for an invented world and within about half a day for Earth's Moon; an ephemeris is a different tool.
- **Historical calendar switches** (the Julian to Gregorian change, country by country). The Gregorian preset runs the modern rules backwards for ever, which is what a link to Earth needs.
- **Time zones and clocks.** The engine counts days.
