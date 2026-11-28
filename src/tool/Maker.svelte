<script lang="ts">
  /*
   * The calendar maker: one Svelte component, hydrated on the start page.
   *
   *   - The calendar is a definition (plain data); the engine in src/engine/ turns it into dates.
   *   - It lives in the link (?d=…), read safely on arrival and kept in step after. Nothing is
   *     stored: "save" is the link, a file, or the nation's profile.
   *   - Three views: one page at a time, like a desk calendar; the whole year; and the converter.
   *   - Every mark has its words, and the whole calendar has a written description.
   *   - It leaves in two cards, as in Governmint: "Save & share" (the share row and the profile
   *     file) and "Export" (the calendar as text, Markdown first).
   *   - Only tokens and eu- classes: no colour, font or spacing of its own.
   */
  import { faMarkdown } from '@fortawesome/free-brands-svg-icons';
  import {
    faAlignLeft,
    faCalendarDay,
    faCalendarDays,
    faCalendarCheck,
    faChevronLeft,
    faChevronRight,
    faFileCode,
    faFileExport,
    faFilePdf,
    faRepeat,
    faShareNodes,
    faTimeline,
  } from '@fortawesome/free-solid-svg-icons';
  import { createProfile, getSection, setNation, setSection, type EurthProfile } from '@eurth/profile';
  import ProfileButtons from '@eurth/profile/ProfileButtons.svelte';
  import { download, fileSlug, niceWatcher, PICTURE_SIZES, pictureFilename, playTones, svgToPicture, toast } from '@eurth/style';
  import ExportPanel, { type ExportFormat } from '@eurth/style/components/ExportPanel.svelte';
  import Icon from '@eurth/style/components/Icon.svelte';
  import Line from '@eurth/style/components/Line.svelte';
  import ShareButtons from '@eurth/style/components/ShareButtons.svelte';
  import { lineDownloadOutline } from '@eurth/style/line';
  import { onMount } from 'svelte';
  import {
    calendarFromLink,
    calendarLink,
    createCalendar,
    describeCalendar,
    encodeCalendar,
    formatYear,
    fromProfileSection,
    gregorianFromJsDate,
    holidaysToICal,
    presetDefinition,
    SELUNNAN,
    summarizeCalendar,
    toProfileSection,
    type CalendarDefinition,
    type GregorianDate,
  } from '../engine/index';
  import { tidyNote } from '../maker/edit';
  import { pageOf, partGrid, settlePage, turnPage, yearGrids, type Page } from '../maker/grid';
  import { canEncode, writePdf, type Paper, type PdfPage } from '../maker/pdf';
  import { randomCalendar } from '../maker/random';
  import { pageTexts, printYear } from '../maker/print';
  import { measureText, pageToJpeg } from './canvas';
  import Converter from './Converter.svelte';
  import Editor from './Editor.svelte';
  import { calendarMarkdown } from './markdown';
  import MonthPage from './MonthPage.svelte';
  import MoonIcon from './MoonIcon.svelte';
  import { pageSvg, type Palette } from './picture';

  // Passed in by the page: browser code never imports eurth.config.mjs (see the note there).
  let {
    siteName,
    siteUrl,
    palette,
    timeUrl = null,
  }: {
    siteName: string;
    siteUrl: string;
    /** The colours pictures are drawn in, as plain values from the suite's tokens. */
    palette: Palette;
    /** Where Time lives, once its door has opened; null before then, and the button stays away. */
    timeUrl?: string | null;
  } = $props();

  const copyOf = (definition: CalendarDefinition): CalendarDefinition => JSON.parse(JSON.stringify(definition)) as CalendarDefinition;
  /** The calendar a first visit opens on, and what its link looks like. */
  const START = encodeCalendar(SELUNNAN);
  /** The page the first visit opens on before the clock is read: the mock-up's Harvestmoon 1022. */
  const START_PAGE: Page = { year: 1022, position: 9 };

  let def = $state<CalendarDefinition>(copyOf(SELUNNAN));
  let page = $state<Page>({ ...START_PAGE });
  let view = $state<'month' | 'year' | 'convert'>('month');
  let picked = $state(372088);
  let direction = $state<'forward' | 'back'>('forward');
  let ready = $state(false);
  let now = $state<GregorianDate | null>(null);
  let profile = $state<EurthProfile | null>(null);
  let nation = $state('');
  let paper = $state<Paper>('a4');
  let pictureSize = $state('preview');
  let busy = $state(false);
  let yearField: HTMLInputElement | undefined = $state();

  // The engine cleans whatever the fields hold, so the calendar is always one that works.
  const calendar = $derived(createCalendar($state.snapshot(def)));
  const name = $derived(calendar.definition.name || 'Calendar');
  const shown = $derived(settlePage(calendar, page));
  const grid = $derived(partGrid(calendar, shown.year, shown.position));
  const grids = $derived(view === 'year' ? yearGrids(calendar, shown.year) : []);
  const yearHolidays = $derived(view === 'year' ? calendar.holidays(shown.year) : []);
  const description = $derived(describeCalendar(calendar));
  const summary = $derived(summarizeCalendar(calendar));
  const encoded = $derived(encodeCalendar(calendar.definition));
  // Before the page has loaded there is no address to read: the site's own, then.
  const link = $derived(calendarLink(ready ? location.href : `${siteUrl}/`, calendar.definition, 'd'));

  /** Today as a day count, when the calendar has a link to Earth and the clock has been read. */
  const today = $derived.by(() => {
    if (now === null || !calendar.linked) return null;
    try {
      return calendar.fromGregorian(now);
    } catch {
      return null;
    }
  });

  /** Opens the calendar where a visitor would look first: today, or the first page of year 1. */
  function home() {
    const start = today ?? 0;
    page = pageOf(calendar, start);
    picked = start;
  }

  onMount(() => {
    // A link is someone else's input: the reader never throws, and cleans whatever it finds.
    const arrived = calendarFromLink(location.search, 'd') ?? calendarFromLink(location.search);
    if (arrived) def = arrived.calendar;
    now = gregorianFromJsDate(new Date());
    if (/^(en-US|en-CA|fr-CA|es-US|es-MX|en-PH)$/.test(navigator.language)) paper = 'letter';
    home();
    ready = true;
  });

  // The address bar follows the calendar, so the link can be copied from there too. The
  // calendar a first visit opens on needs no link at all.
  $effect(() => {
    const address = encoded === START ? location.pathname : `${location.pathname}?d=${encoded}`;
    if (ready && `${location.pathname}${location.search}` !== address) history.replaceState(history.state, '', address);
  });

  // The suite's wink: "Nice." when a number settles on 69.
  const watch = niceWatcher();
  $effect(() => watch(shown.year, () => yearField));

  // This tool's own easter egg: a calendar of thirteen months of twenty-eight days is told so, on Midyear Day.
  let tidied = '';
  $effect(() => {
    const key = `${shown.year}/${shown.position}`;
    const tidy = view === 'month' && grid.rows.flat().some((cell) => cell !== null && tidyNote(calendar.definition, 'month' in cell.date ? cell.date : { intercalary: cell.date.intercalary, day: cell.date.day }) !== null);
    if (ready && tidy && tidied !== key) toast('Very tidy.');
    tidied = tidy ? key : '';
  });

  // The signature touch: a page turns like a desk calendar's, with the flick of paper (silent until sound is switched on).
  const flick = () => playTones([[520, 0, 0.018], [310, 0.035, 0.022]]);

  function turn(step: 1 | -1) {
    const next = turnPage(calendar, shown, step);
    if (next === null) {
      toast(step === 1 ? 'That is the last page this calendar has.' : 'That is the first page this calendar has.');
      return;
    }
    direction = step === 1 ? 'forward' : 'back';
    page = next;
    flick();
  }

  function turnYear(step: 1 | -1) {
    const year = shown.year + step;
    if (year < calendar.minYear || year > calendar.maxYear) return;
    direction = step === 1 ? 'forward' : 'back';
    page = { year, position: shown.position };
    flick();
  }

  function show(days: number) {
    direction = days >= grid.part.start ? 'forward' : 'back';
    page = pageOf(calendar, days);
    view = 'month';
    flick();
  }

  function usePreset(id: string) {
    const definition = presetDefinition(id);
    if (definition === undefined) return;
    def = definition;
    home();
    toast(`${definition.name}: yours to take apart.`);
  }

  // Random only asks before it rolls when there is something to lose.
  const changed = $derived(encoded !== START);

  function roll() {
    def = randomCalendar();
    home();
  }

  function startAgain() {
    def = copyOf(SELUNNAN);
    home();
    toast('A fresh year.');
  }

  // ---- Taking it away ----

  const slug = $derived(fileSlug(calendar.definition.name, 'calendar'));
  const svg = $derived(pageSvg(calendar, shown.year, shown.position, palette));
  const sizeOf = (id: string) => PICTURE_SIZES.find((size) => size.id === id) ?? { id: 'preview', name: 'Link preview', width: 1200, height: 630 };

  async function printPdf() {
    busy = true;
    try {
      let pages: PdfPage[] = printYear(calendar, shown.year, paper);
      // Helvetica, the one typeface a PDF always has, knows Western European letters only.
      // For any other name the pages are drawn with this device's own fonts instead.
      if (!canEncode(pageTexts(printYear(calendar, shown.year, paper)).join(' '))) {
        const drawn = printYear(calendar, shown.year, paper, { measure: measureText });
        pages = [];
        for (const sheet of drawn) pages.push({ width: sheet.width, height: sheet.height, ...(await pageToJpeg(sheet)) });
      }
      const bytes = writePdf(pages, { title: `${name}, ${formatYear(calendar.definition, shown.year)}`, subject: summary });
      download(new Blob([bytes.slice().buffer], { type: 'application/pdf' }), `${slug}-${shown.year}.pdf`);
      toast('A year, ready for the wall.');
    } catch {
      toast("The PDF couldn't be made in this browser. The picture and the link still work.");
    }
    busy = false;
  }

  async function savePicture(type: 'image/png' | 'image/webp' | 'image/svg+xml') {
    const size = sizeOf(pictureSize);
    const drawing = pageSvg(calendar, shown.year, shown.position, palette, size);
    const name = `${slug}-${fileSlug(grid.part.name, 'page')}-${size.id}`;
    if (type === 'image/svg+xml') {
      download(drawing, `${name}.svg`, type);
      return;
    }
    // A browser that can't make WebP hands back a PNG: the file is named for what it is.
    const picture = await svgToPicture(drawing, { width: size.width, height: size.height, type });
    const file = pictureFilename(name, picture, type);
    download(picture, file.filename);
    if (file.note) toast(file.note);
  }

  /** Five years of holidays from the year on show, for the calendar on a phone. */
  function ical(): string {
    const last = Math.min(calendar.maxYear, shown.year + 4);
    return holidaysToICal(calendar, calendar.yearStart(shown.year), calendar.yearStart(last) + calendar.yearLength(last) - 1) ?? '';
  }

  // The calendar as text, for the Export panel: Markdown first (the forum takes it).
  const formats = $derived<ExportFormat[]>([
    { id: 'markdown', label: 'Markdown', icon: faMarkdown, extension: 'md', type: 'text/markdown', help: `For a post on the Eurth forum or a wiki: the year as a table, the holidays of ${formatYear(calendar.definition, shown.year)}, and the calendar in words.`, make: () => calendarMarkdown(calendar, shown.year, link) },
    { id: 'text', label: 'Description', icon: faAlignLeft, extension: 'txt', type: 'text/plain', help: 'The calendar in plain sentences, for anywhere that takes text.', make: () => `${description}\n\n${link}\n` },
    { id: 'json', label: 'JSON', icon: faFileCode, extension: 'json', type: 'application/json', help: 'The definition itself, as data: for the @eurth/calendar engine, other tools, or safe keeping.', make: () => `${JSON.stringify(calendar.definition, null, 2)}\n` },
    ...(calendar.linked
      ? [{ id: 'ical', label: 'iCal', icon: faCalendarCheck, extension: 'ics', type: 'text/calendar', help: `Five years of holidays from ${formatYear(calendar.definition, shown.year)} on their Earth dates, for the calendar on your phone or computer.`, make: ical }]
      : []),
  ]);

  // ---- The nation's profile ----

  function loaded(next: EurthProfile) {
    profile = next;
    nation = next.meta.nation;
    const who = next.meta.nation || 'Your nation';
    // Read our own section; never change anyone else's.
    const found = fromProfileSection(getSection(next, 'calendar'));
    if (found === null) {
      toast(`${who} is loaded. It has no calendar yet: save, and this one goes in.`);
      return;
    }
    def = found.calendar;
    home();
    toast(`${who} is loaded, calendar and all.`);
  }

  // What "Save profile" writes: the calendar section, and every other section exactly as it was.
  const saved = $derived.by(() => {
    const named = nation.trim();
    const base = profile !== null ? (named !== '' && named !== profile.meta.nation ? setNation(profile, named) : profile) : named !== '' ? createProfile(named) : null;
    if (base === null) return null;
    const section = { ...getSection(base, 'calendar'), ...toProfileSection(calendar.definition, { link }) };
    return setSection(base, 'calendar', section);
  });
</script>

<div class="maker">
  <Editor bind:def {calendar} {changed} onpreset={usePreset} onrandom={roll} onreset={startAgain} />

  <section class="stage" aria-labelledby="stage-title">
    <h2 id="stage-title" class="eu-visually-hidden">{name}</h2>

    <div class="eu-row" role="group" aria-label="View">
      <button type="button" class="eu-btn" aria-pressed={view === 'month'} onclick={() => (view = 'month')}><Icon icon={faCalendarDay} /> Month</button>
      <button type="button" class="eu-btn" aria-pressed={view === 'year'} onclick={() => (view = 'year')}><Icon icon={faCalendarDays} /> Year</button>
      <button type="button" class="eu-btn" aria-pressed={view === 'convert'} onclick={() => (view = 'convert')}><Icon icon={faRepeat} /> Convert</button>
    </div>

    {#if view === 'convert'}
      <Converter {calendar} bind:picked {today} onshow={show} />
    {:else}
      <section class="eu-card desk" aria-labelledby="desk-title">
        <h3 class="eu-card-title title" id="desk-title" aria-live="polite">
          <Icon icon={view === 'year' ? faCalendarDays : faCalendarDay} />
          {view === 'year' ? formatYear(calendar.definition, shown.year) : grid.title}
        </h3>
        <div class="bar">
          <button type="button" class="eu-btn eu-btn--icon" data-click="swing-left" onclick={() => (view === 'year' ? turnYear(-1) : turn(-1))} aria-label={view === 'year' ? 'The year before' : 'The page before'}>
            <Icon icon={faChevronLeft} />
          </button>
          <button type="button" class="eu-btn eu-btn--icon" data-click="swing-right" onclick={() => (view === 'year' ? turnYear(1) : turn(1))} aria-label={view === 'year' ? 'The year after' : 'The next page'}>
            <Icon icon={faChevronRight} />
          </button>
          <label class="inline">
            <span class="eu-label">Year</span>
            <input
              bind:this={yearField}
              class="eu-input eu-input--data year"
              type="number"
              min={calendar.minYear}
              max={calendar.maxYear}
              value={shown.year}
              onchange={(event) => {
                const year = Number(event.currentTarget.value);
                if (Number.isFinite(year)) page = { year, position: shown.position };
              }}
            />
          </label>
          {#if today !== null}
            <button type="button" class="eu-btn" data-click="bounce" onclick={() => show(today)}><Icon icon={faCalendarCheck} /> Today</button>
          {/if}
        </div>

        {#if view === 'month'}
          <!-- The key makes each page a new one, so it turns in as a desk calendar's does. -->
          {#key `${shown.year}/${shown.position}`}
            <!-- A wide week scrolls sideways, and a region that scrolls must be reachable by keyboard. -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div class="leaf eu-scroll {direction}" tabindex="0" role="region" aria-label={`The days of ${grid.title}`}>
              <MonthPage {calendar} {grid} {today} />
            </div>
          {/key}
        {:else}
          <div class="minis">
            {#each grids as mini (mini.position)}
              <div class="mini">
                <button type="button" class="eu-btn eu-btn--quiet" onclick={() => ((page = { year: mini.year, position: mini.position }), (view = 'month'))}>{mini.part.name}</button>
                <MonthPage {calendar} grid={mini} {today} small />
              </div>
            {/each}
          </div>
          {#if yearHolidays.length > 0}
            <h4 class="eu-label">Holidays of {formatYear(calendar.definition, shown.year)}</h4>
            <ul class="feasts">
              {#each yearHolidays as holiday (holiday.holiday + '/' + holiday.days)}
                <li><span class="eu-data">{calendar.format(holiday.days, 'long')}</span> {holiday.name}</li>
              {/each}
            </ul>
          {/if}
        {/if}

        <ul class="key" aria-label="What the signs mean">
          <li><span class="box eu-data">1</span> Holiday</li>
          {#if calendar.definition.moons.length > 0}
            <li><MoonIcon phase="new" /> New moon</li>
            <li><MoonIcon phase="first-quarter" /> First quarter</li>
            <li><MoonIcon phase="full" /> Full moon</li>
            <li><MoonIcon phase="last-quarter" /> Last quarter</li>
          {/if}
        </ul>
        <p class="eu-muted">{summary}</p>

        <!-- The pictures themselves, to keep: beside what they show. -->
        <div class="eu-row">
          <span class="eu-help">Download this page as</span>
          <button type="button" class="eu-btn" data-click="bounce" onclick={() => savePicture('image/svg+xml')}><Line icon={lineDownloadOutline} /> SVG</button>
          <button type="button" class="eu-btn" data-click="bounce" onclick={() => savePicture('image/png')}><Line icon={lineDownloadOutline} /> PNG</button>
          <button type="button" class="eu-btn" data-click="bounce" onclick={() => savePicture('image/webp')}><Line icon={lineDownloadOutline} /> WebP</button>
          <label class="inline">
            <span class="eu-label">Size</span>
            <select class="eu-select" bind:value={pictureSize}>
              {#each PICTURE_SIZES as size (size.id)}
                <option value={size.id}>{size.name}, {size.width} × {size.height}</option>
              {/each}
            </select>
          </label>
        </div>
        <div class="eu-row">
          <span class="eu-help">Print {formatYear(calendar.definition, shown.year)} on</span>
          <label class="inline">
            <span class="eu-visually-hidden">Paper</span>
            <select class="eu-select" bind:value={paper}>
              <option value="a4">A4</option>
              <option value="letter">Letter</option>
            </select>
          </label>
          <button type="button" class="eu-btn" data-click="bounce" disabled={busy} onclick={printPdf}><Icon icon={faFilePdf} /> PDF</button>
        </div>
      </section>
    {/if}

    <!-- Two cards, as in Governmint: "Save & share" keeps the calendar or passes it on; "Export"
         hands it over as text, in the formats other places take. -->
    <section class="eu-card" aria-labelledby="share-title">
      <h3 class="eu-card-title" id="share-title"><Icon icon={faShareNodes} /> Save &amp; share</h3>
      <ShareButtons
        url={link}
        title={name}
        text={`${summary} Made with ${siteName}.`}
        description={() => description}
        markdown={() => calendarMarkdown(calendar, shown.year, link)}
        picture={() => svgToPicture(svg, { width: 1200, height: 630 })}
        heading={`Share ${name}`}
        said={{ link: 'Link copied: the whole calendar is in it.', description: 'Description copied: the calendar in plain sentences.' }}
        oncopy={flick}
      >
        <ProfileButtons profile={saved} onload={loaded} onerror={(errors) => toast(errors[0]?.message ?? "That file isn't a nation profile. Pick one that ends in .eurth.json.")} />
      </ShareButtons>
      <label class="eu-field nation">
        <span class="eu-label">Nation, for the profile file</span>
        <input class="eu-input" bind:value={nation} maxlength="80" autocomplete="off" placeholder="Your nation" aria-describedby="profile-help" />
      </label>
      <p class="eu-help" id="profile-help">
        The link holds the whole calendar, so it brings this calendar back exactly. The profile file carries your nation from one Eurth tool to the next, and wants the nation's name before it can be saved. Nothing is kept in this browser.
      </p>
      {#if timeUrl}
        <div class="eu-row">
          <a class="eu-btn" href={calendarLink(timeUrl, calendar.definition)} data-same-tab><Icon icon={faTimeline} /> Use in a timeline</a>
          <span class="eu-help">Opens Time with this calendar, so your history is dated in it.</span>
        </div>
      {/if}
    </section>

    <section class="eu-card" aria-labelledby="export-title">
      <h3 class="eu-card-title" id="export-title"><Icon icon={faFileExport} /> Export</h3>
      <ExportPanel name={slug} {formats} oncopy={flick} />
    </section>
  </section>
</div>

<style>
  .maker {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    gap: var(--space-6);
    align-items: start;
  }

  .stage {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }

  .title {
    overflow-wrap: anywhere;
  }

  .inline {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .year {
    width: 7.5em;
  }

  .nation {
    max-width: 24em;
  }

  /* The signature touch: a page falls into place from its top edge, as on a desk calendar. */
  .leaf {
    transform-origin: top center;
    animation: turn 0.4s ease-out;
  }

  .leaf.back {
    animation-name: turn-back;
  }

  @keyframes turn {
    from {
      opacity: 0;
      transform: perspective(60em) rotateX(-75deg);
    }
  }

  @keyframes turn-back {
    from {
      opacity: 0;
      transform: perspective(60em) rotateX(75deg);
    }
  }

  .minis {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15em, 1fr));
    gap: var(--space-4) var(--space-6);
  }

  .mini {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .mini .eu-btn {
    align-self: flex-start;
  }

  .feasts,
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .feasts {
    flex-direction: column;
  }

  .key {
    color: var(--ink-muted);
    font: var(--type-note);
  }

  .key li {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }

  .box {
    padding: 0 var(--space-1);
    border: 2px solid var(--ink);
    border-radius: var(--radius-sm);
    color: var(--ink);
  }

  @media (max-width: 900px) {
    .maker {
      grid-template-columns: minmax(0, 1fr);
    }

    /* On a phone the calendar comes first: it is what the visitor came for. */
    .stage {
      order: -1;
    }
  }
</style>
