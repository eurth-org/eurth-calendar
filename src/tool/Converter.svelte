<script lang="ts">
  /*
   * The converter: a day, as Earth writes it and as the calendar writes it. Change either side
   * and the other follows; under them the day is told in a sentence, with its weekday, its
   * moons and its holidays.
   */
  import { faCalendarDay, faEye, faRepeat } from '@fortawesome/free-solid-svg-icons';
  import Icon from '@eurth/style/components/Icon.svelte';
  import { describeDay, formatIsoDate, formatYear, parseIsoDate, type Calendar, type CalendarDate } from '../engine/index';

  let {
    calendar,
    picked = $bindable(),
    today = null,
    onshow,
  }: {
    calendar: Calendar;
    /** The day being looked at, as a day count. */
    picked: number;
    /** Today's day count, when the calendar has a link to Earth. */
    today?: number | null;
    /** Called when the visitor asks to see the day on its page. */
    onshow: (days: number) => void;
  } = $props();

  const days = $derived(Math.min(calendar.maxDays, Math.max(calendar.minDays, Math.round(picked) || 0)));
  const info = $derived(calendar.day(days));
  const earth = $derived(info.gregorian);
  const layout = $derived(calendar.year(info.date.year));
  const place = $derived('month' in info.date ? `m${info.date.month}` : `i${info.date.intercalary}`);

  // What could not be found, said plainly. Never a joke in an error.
  let problem = $state('');

  function fromEarth(text: string) {
    const date = parseIsoDate(text);
    problem = '';
    if (date === null) {
      problem = "That isn't a date the Gregorian calendar has. Write it as year-month-day, for example 2026-11-12.";
      return;
    }
    try {
      const found = calendar.fromGregorian(date);
      if (found !== null) picked = found;
    } catch {
      problem = 'That date is further off than this calendar reaches.';
    }
  }

  function fromCalendar(change: { year?: number; place?: string; day?: number }) {
    const year = Math.round(change.year ?? info.date.year);
    const where = change.place ?? place;
    const index = Number(where.slice(1));
    const date: CalendarDate = where.startsWith('i') ? { year, intercalary: index, day: Math.round(change.day ?? info.date.day) } : { year, month: index, day: Math.round(change.day ?? info.date.day) };
    problem = '';
    if (calendar.isValidDate(date)) {
      picked = calendar.toDays(date);
      return;
    }
    // Keep as much of the request as exists: the same month in that year, on its last day at most.
    if (year < calendar.minYear || year > calendar.maxYear || !Number.isFinite(year)) {
      problem = `Years run from ${calendar.minYear} to ${calendar.maxYear}.`;
      return;
    }
    const part = calendar.year(year).parts.find((candidate) => candidate.kind === (where.startsWith('i') ? 'intercalary' : 'month') && candidate.index === index);
    if (part === undefined || part.days === 0) {
      problem = `${part?.name ?? 'That day'} does not occur in ${formatYear(calendar.definition, year)}.`;
      return;
    }
    const day = Math.min(part.days, Math.max(1, date.day || 1));
    picked = part.start + day - 1;
    if (day !== date.day) problem = `${part.name} has ${part.days} ${part.days === 1 ? 'day' : 'days'} in ${formatYear(calendar.definition, year)}, so this is day ${day}.`;
  }
</script>

<section class="eu-card converter" aria-labelledby="convert-title">
  <h3 class="eu-card-title" id="convert-title"><Icon icon={faRepeat} /> Convert a date</h3>
  <div class="sides">
    {#if earth !== null}
      <label class="eu-field">
        <span class="eu-label">On Earth</span>
        {#if earth.year >= 1 && earth.year <= 9999}
          <input class="eu-input eu-input--data" type="date" min="0001-01-01" max="9999-12-31" value={formatIsoDate(earth)} onchange={(event) => fromEarth(event.currentTarget.value)} />
        {:else}
          <input class="eu-input eu-input--data" value={formatIsoDate(earth)} onchange={(event) => fromEarth(event.currentTarget.value)} autocomplete="off" />
        {/if}
      </label>
    {/if}
    <fieldset class="there">
      <legend class="eu-label">In {calendar.definition.name || 'this calendar'}</legend>
      <div class="eu-row">
        <input
          class="eu-input eu-input--data num"
          type="number"
          min="1"
          max={layout.parts.find((part) => part.kind === ('month' in info.date ? 'month' : 'intercalary') && part.index === Number(place.slice(1)))?.days ?? 1}
          value={info.date.day}
          onchange={(event) => fromCalendar({ day: Number(event.currentTarget.value) })}
          aria-label="Day"
        />
        <select class="eu-select" value={place} onchange={(event) => fromCalendar({ place: event.currentTarget.value })} aria-label="Month">
          {#each layout.parts as part (part.kind + part.index)}
            <option value={`${part.kind === 'month' ? 'm' : 'i'}${part.index}`} disabled={part.days === 0}>{part.name}</option>
          {/each}
        </select>
        <input
          class="eu-input eu-input--data year"
          type="number"
          min={calendar.minYear}
          max={calendar.maxYear}
          value={info.date.year}
          onchange={(event) => fromCalendar({ year: Number(event.currentTarget.value) })}
          aria-label="Year (1 is the first year, 0 the year before it)"
        />
      </div>
    </fieldset>
  </div>
  {#if problem}<p class="eu-error" role="alert">{problem}</p>{/if}
  <p class="said" aria-live="polite">{describeDay(calendar, days)}</p>
  {#if earth === null}
    <p class="eu-help">This calendar has no link to Earth, so there is no Earth date to show. Give it one under "Earth dates".</p>
  {/if}
  <div class="eu-row">
    <button type="button" class="eu-btn" data-click="bounce" onclick={() => onshow(days)}><Icon icon={faEye} /> Show this day</button>
    {#if today !== null}
      <button type="button" class="eu-btn" data-click="bounce" onclick={() => ((picked = today), (problem = ''))}><Icon icon={faCalendarDay} /> Today</button>
    {/if}
    <span class="eu-help">Day count <span class="eu-data">{days}</span>: day 1 of year 1 is 0.</span>
  </div>
</section>

<style>
  .sides {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--space-4);
  }

  .there {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .num {
    width: 5.5em;
  }

  .year {
    width: 8em;
  }

  .said {
    font: var(--type-lead);
  }
</style>
