<script lang="ts">
  /*
   * The calendar's settings: every part of a definition, a card each under its own heading, and
   * above them the toolbar (Random, Start again, the ready-made calendars).
   *
   * The fields write straight into the definition. Whatever is typed, the engine cleans before
   * it uses it; when a field is left (the form's change event) the definition itself is
   * snapped to its clean form, so the fields always show what the calendar really is.
   * Adding, removing and moving go through src/maker/edit.ts, which keeps leap rules and
   * holidays pointing at the right month.
   */
  import {
    faArrowDown,
    faArrowUp,
    faCalendarDays,
    faCalendarPlus,
    faCalendarWeek,
    faChampagneGlasses,
    faCheck,
    faEarthEurope,
    faForwardStep,
    faMoon,
    faPlus,
    faRotateLeft,
    faSignature,
    faTrash,
  } from '@fortawesome/free-solid-svg-icons';
  import Icon from '@eurth/style/components/Icon.svelte';
  import RandomButton from '@eurth/style/components/RandomButton.svelte';
  import { LIMITS, normalizeCalendar, ordinal, PRESETS, type Calendar, type CalendarDefinition, type Holiday, type PrincipalPhase } from '../engine/index';
  import { addMonth, moveMonth, removeIntercalary, removeMonth, removeMoon, removeWeekday, setYearLength } from '../maker/edit';

  let {
    def = $bindable(),
    calendar,
    changed,
    onpreset,
    onrandom,
    onreset,
  }: {
    /** The definition being edited. */
    def: CalendarDefinition;
    /** The same definition as the engine sees it: cleaned. */
    calendar: Calendar;
    /** Whether the visitor has made something a roll or a fresh start would replace. */
    changed: boolean;
    /** Called with a preset's id when the visitor picks one to start from. */
    onpreset: (id: string) => void;
    /** Called to roll a random calendar. */
    onrandom: () => void;
    /** Called to start again from the calendar a first visit opens on. */
    onreset: () => void;
  } = $props();

  const clean = (): CalendarDefinition => normalizeCalendar($state.snapshot(def)).calendar;
  /** Leaves a field: the definition takes its clean form. */
  const settle = () => (def = clean());
  /** A change that reshapes the calendar: made on the clean definition, by a function that returns a new one. */
  const apply = (change: (definition: CalendarDefinition) => CalendarDefinition) => (def = normalizeCalendar(change(clean())).calendar);

  const PHASES: { value: number; name: string }[] = [
    { value: 0, name: 'New' },
    { value: 0.125, name: 'Waxing crescent' },
    { value: 0.25, name: 'First quarter' },
    { value: 0.375, name: 'Waxing gibbous' },
    { value: 0.5, name: 'Full' },
    { value: 0.625, name: 'Waning gibbous' },
    { value: 0.75, name: 'Last quarter' },
    { value: 0.875, name: 'Waning crescent' },
  ];
  const PRINCIPAL: { value: PrincipalPhase; name: string }[] = [
    { value: 'new', name: 'new moon' },
    { value: 'first-quarter', name: 'first quarter' },
    { value: 'full', name: 'full moon' },
    { value: 'last-quarter', name: 'last quarter' },
  ];

  /** Where a leap rule's days or a holiday can go: a month ("m3") or an intercalary block ("i1"). */
  const places = $derived([
    ...def.months.map((month, i) => ({ value: `m${i + 1}`, name: month.name || `Month ${i + 1}` })),
    ...def.intercalary.map((block, i) => ({ value: `i${i + 1}`, name: block.name || `Intercalary day ${i + 1}` })),
  ]);
  const placeOf = (to: { month?: number; intercalary?: number }): string => (to.month !== undefined ? `m${to.month}` : `i${to.intercalary ?? 1}`);
  const toPlace = (value: string): { month: number } | { intercalary: number } =>
    value.startsWith('i') ? { intercalary: Number(value.slice(1)) } : { month: Number(value.slice(1)) };

  let preset = $state('');
  function start() {
    if (preset !== '') onpreset(preset);
    preset = '';
  }

  // ---- The week ----
  function setWeekLength(length: number) {
    const target = Math.min(LIMITS.weekdays, Math.max(1, Math.round(length) || 1));
    apply((d) => {
      let next = d;
      while (next.weekdays.length > target) next = removeWeekday(next, next.weekdays.length);
      if (next.weekdays.length < target) {
        next = { ...next, weekdays: [...next.weekdays] };
        while (next.weekdays.length < target) next.weekdays.push(`Day ${next.weekdays.length + 1}`);
      }
      return next;
    });
  }

  // ---- Adding ----
  const addIntercalary = () =>
    apply((d) => ({ ...d, intercalary: [...d.intercalary, { name: `Intercalary day ${d.intercalary.length + 1}`, after: d.months.length, days: 1, inWeek: false }] }));
  const addLeap = () => apply((d) => ({ ...d, leap: [...d.leap, { every: 4, except: [], days: 1, to: { month: d.months.length } }] }));
  /** "An extra day": a day outside the months that exists only in leap years. */
  const addLeapDay = () =>
    apply((d) => ({
      ...d,
      intercalary: [...d.intercalary, { name: 'Leap Day', after: d.months.length, days: 0, inWeek: false }],
      leap: [...d.leap, { every: 4, except: [], days: 1, to: { intercalary: d.intercalary.length + 1 } }],
    }));
  const addMoon = () => apply((d) => ({ ...d, moons: [...d.moons, { name: `Moon ${d.moons.length + 1}`, period: 29.5, phase: 0 }] }));
  const addHoliday = () => apply((d) => ({ ...d, holidays: [...d.holidays, { type: 'date', name: `Holiday ${d.holidays.length + 1}`, month: 1, day: 1 }] }));
  const remove = <K extends 'leap' | 'holidays'>(list: K, index: number) => apply((d) => ({ ...d, [list]: d[list].filter((_, i) => i !== index) }));

  /** A holiday of another kind, keeping its name. */
  function retype(index: number, type: string) {
    apply((d) => {
      const name = d.holidays[index]?.name ?? 'Holiday';
      const next: Holiday =
        type === 'weekday'
          ? { type: 'weekday', name, month: 1, weekday: 1, nth: 1 }
          : type === 'moon' && d.moons.length > 0
            ? { type: 'moon', name, moon: 1, phase: 'full', nth: 1, month: 0 }
            : { type: 'date', name, month: 1, day: 1 };
      return { ...d, holidays: d.holidays.map((holiday, i) => (i === index ? next : holiday)) };
    });
  }

  const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
</script>

<form class="editor eu-stack" onsubmit={(event) => event.preventDefault()} onchange={settle}>
  <div class="eu-row">
    <RandomButton {onrandom} guard={changed} what="calendar" />
    <button type="button" class={['eu-btn', changed && 'eu-btn--risky']} data-click="spin" data-tip={changed ? 'Replaces your calendar with the Selunnan Reckoning' : undefined} onclick={onreset}>
      <Icon icon={faRotateLeft} /> Start again
    </button>
    <label class="inline">
      <span class="eu-label">Start from</span>
      <select
        class="eu-select"
        bind:value={preset}
        onchange={(event) => {
          event.stopPropagation();
          start();
        }}
        aria-describedby="preset-help"
      >
        <option value="">A ready-made calendar…</option>
        {#each PRESETS as item (item.id)}
          <option value={item.id}>{item.definition.name}</option>
        {/each}
      </select>
    </label>
  </div>
  <p class="eu-help" id="preset-help">Random and the ready-made calendars replace the one below. The <a href="/examples/">examples</a> say what each ready-made one shows.</p>

  <section class="eu-card" aria-labelledby="names-title">
    <h2 class="eu-card-title" id="names-title"><Icon icon={faSignature} /> Name and eras</h2>
    <label class="eu-field">
      <span class="eu-label">Calendar name</span>
      <input class="eu-input" bind:value={def.name} maxlength={LIMITS.name} autocomplete="off" />
    </label>
    <div class="pair">
      <label class="eu-field">
        <span class="eu-label">Era</span>
        <input class="eu-input" bind:value={def.era} maxlength={LIMITS.era} autocomplete="off" aria-describedby="era-help" />
      </label>
      <label class="eu-field">
        <span class="eu-label">Before year 1</span>
        <input class="eu-input" bind:value={def.eraBefore} maxlength={LIMITS.eraBefore} autocomplete="off" aria-describedby="era-help" />
      </label>
    </div>
    <p class="eu-help" id="era-help">
      The era is written after a year: "1022 {def.era || 'FS'}". Earlier years count back with no year zero: "3 {def.eraBefore || 'Before the Founding'}". Leave the second
      empty and they run 0, −1, −2 instead.
    </p>
  </section>

  <section class="eu-card" aria-labelledby="months-title">
    <h2 class="eu-card-title" id="months-title"><Icon icon={faCalendarDays} /> Months <span class="eu-count">{count(def.months.length, 'month')}, {count(calendar.daysPerYear, 'day')} a year</span></h2>
    <label class="eu-field">
      <span class="eu-label">Days a year</span>
      <input
        class="eu-input eu-input--data num"
        type="number"
        min={def.months.length}
        max={LIMITS.months * LIMITS.monthDays}
        value={calendar.daysPerYear}
        onchange={(event) => {
          event.stopPropagation();
          const total = Number(event.currentTarget.value);
          if (Number.isFinite(total) && total > 0) apply((d) => setYearLength(d, total));
        }}
        aria-describedby="year-help"
      />
      <span class="eu-help" id="year-help">Changing this spreads the days evenly over the months. Set single months below.</span>
    </label>
    <ol class="rows">
      {#each def.months as month, i (i)}
        <li>
          <span class="eu-data place">{i + 1}</span>
          <input class="eu-input grow" bind:value={month.name} maxlength={LIMITS.name} autocomplete="off" aria-label={`Name of month ${i + 1}`} />
          <input class="eu-input eu-input--data num" type="number" min="1" max={LIMITS.monthDays} bind:value={month.days} aria-label={`Days in ${month.name || `month ${i + 1}`}`} />
          <button type="button" class="eu-btn eu-btn--icon eu-btn--quiet" disabled={i === 0} onclick={() => apply((d) => moveMonth(d, i + 1, i))} aria-label={`Move ${month.name} up`} data-tip="Move up">
            <Icon icon={faArrowUp} />
          </button>
          <button
            type="button"
            class="eu-btn eu-btn--icon eu-btn--quiet"
            disabled={i === def.months.length - 1}
            onclick={() => apply((d) => moveMonth(d, i + 1, i + 2))}
            aria-label={`Move ${month.name} down`}
            data-tip="Move down"
          >
            <Icon icon={faArrowDown} />
          </button>
          <button
            type="button"
            class="eu-btn eu-btn--icon eu-btn--quiet"
            disabled={def.months.length === 1}
            onclick={() => apply((d) => removeMonth(d, i + 1))}
            aria-label={`Remove ${month.name}`}
            data-tip="Remove"
          >
            <Icon icon={faTrash} />
          </button>
        </li>
      {/each}
    </ol>
    <div class="eu-row">
      <button type="button" class="eu-btn" data-click="bounce" disabled={def.months.length >= LIMITS.months} onclick={() => apply(addMonth)}><Icon icon={faPlus} /> Add a month</button>
    </div>
  </section>

  <section class="eu-card" aria-labelledby="outside-title">
    <h2 class="eu-card-title" id="outside-title"><Icon icon={faCalendarPlus} /> Days outside the months <span class="eu-count">{def.intercalary.length === 0 ? 'none' : count(def.intercalary.length, 'block')}</span></h2>
    <p class="eu-help">Days that belong to no month: a midyear day, festival days at the year's end. They can stand outside the week too, so the week picks up afterwards where it left off.</p>
    <ul class="rows">
      {#each def.intercalary as block, i (i)}
        <li class="block">
          <input class="eu-input grow" bind:value={block.name} maxlength={LIMITS.name} autocomplete="off" aria-label={`Name of intercalary block ${i + 1}`} />
          <label class="inline">
            <span class="eu-label">Days</span>
            <input class="eu-input eu-input--data num" type="number" min="0" max={LIMITS.intercalaryDays} bind:value={block.days} />
          </label>
          <label class="inline">
            <span class="eu-label">Comes</span>
            <select class="eu-select" bind:value={block.after}>
              <option value={0}>before {def.months[0]?.name}</option>
              {#each def.months as month, m (m)}
                <option value={m + 1}>after {month.name}</option>
              {/each}
            </select>
          </label>
          <label class="eu-pill">
            <input type="checkbox" bind:checked={block.inWeek} />
            <span class="eu-check"><Icon icon={faCheck} /></span>
            Counts in the week
          </label>
          <button type="button" class="eu-btn eu-btn--icon eu-btn--quiet" onclick={() => apply((d) => removeIntercalary(d, i + 1))} aria-label={`Remove ${block.name}`} data-tip="Remove">
            <Icon icon={faTrash} />
          </button>
        </li>
      {/each}
    </ul>
    <p class="eu-help">A block of 0 days exists only in the years a leap rule adds to it.</p>
    <div class="eu-row">
      <button type="button" class="eu-btn" data-click="bounce" disabled={def.intercalary.length >= LIMITS.intercalary} onclick={addIntercalary}><Icon icon={faPlus} /> Add a day outside the months</button>
    </div>
  </section>

  <section class="eu-card" aria-labelledby="week-title">
    <h2 class="eu-card-title" id="week-title"><Icon icon={faCalendarWeek} /> Week <span class="eu-count">{count(def.weekdays.length, 'day')}</span></h2>
    <label class="eu-field">
      <span class="eu-label">Days in a week</span>
      <input
        class="eu-input eu-input--data num"
        type="number"
        min="1"
        max={LIMITS.weekdays}
        value={def.weekdays.length}
        onchange={(event) => {
          event.stopPropagation();
          setWeekLength(Number(event.currentTarget.value));
        }}
      />
    </label>
    <ol class="rows">
      {#each def.weekdays as _, i (i)}
        <li>
          <span class="eu-data place">{i + 1}</span>
          <input class="eu-input grow" bind:value={def.weekdays[i]} maxlength={LIMITS.name} autocomplete="off" aria-label={`Name of weekday ${i + 1}`} />
          <button
            type="button"
            class="eu-btn eu-btn--icon eu-btn--quiet"
            disabled={def.weekdays.length === 1}
            onclick={() => apply((d) => removeWeekday(d, i + 1))}
            aria-label={`Remove ${def.weekdays[i]}`}
            data-tip="Remove"
          >
            <Icon icon={faTrash} />
          </button>
        </li>
      {/each}
    </ol>
    <label class="eu-field">
      <span class="eu-label">Day 1 of year 1 is a</span>
      <select class="eu-select" bind:value={def.firstWeekday}>
        {#each def.weekdays as name, i (i)}
          <option value={i + 1}>{name}</option>
        {/each}
      </select>
    </label>
  </section>

  <section class="eu-card" aria-labelledby="leap-title">
    <h2 class="eu-card-title" id="leap-title"><Icon icon={faForwardStep} /> Leap years <span class="eu-count">{def.leap.length === 0 ? 'none' : count(def.leap.length, 'rule')}</span></h2>
    <ul class="rows">
      {#each def.leap as rule, i (i)}
        <li class="block">
          <label class="inline">
            <span class="eu-label">Every</span>
            <input class="eu-input eu-input--data num" type="number" min="1" max={LIMITS.leapEvery} bind:value={rule.every} aria-label={`Rule ${i + 1}: every how many years`} />
            <span class="eu-label">years, add</span>
          </label>
          <label class="inline">
            <input class="eu-input eu-input--data num" type="number" min="1" max={LIMITS.leapDays} bind:value={rule.days} aria-label={`Rule ${i + 1}: days added`} />
            <span class="eu-label">{rule.days === 1 ? 'day' : 'days'} to</span>
          </label>
          <select class="eu-select" value={placeOf(rule.to)} onchange={(event) => (rule.to = toPlace(event.currentTarget.value))} aria-label={`Rule ${i + 1}: where the days go`}>
            {#each places as place (place.value)}
              <option value={place.value}>{place.name}</option>
            {/each}
          </select>
          {#each rule.except as _, e (e)}
            <label class="inline">
              <span class="eu-label">{e % 2 === 0 ? 'except every' : 'unless also every'}</span>
              <input class="eu-input eu-input--data num" type="number" min="2" bind:value={rule.except[e]} aria-label={`Rule ${i + 1}: exception ${e + 1}, in years`} />
            </label>
          {/each}
          <span class="eu-row">
            {#if rule.except.length < LIMITS.leapExceptions}
              <button type="button" class="eu-btn" onclick={() => apply((d) => ({ ...d, leap: d.leap.map((r, n) => (n === i ? { ...r, except: [...r.except, (r.except.at(-1) ?? r.every) * (r.except.length === 0 ? 25 : 4)] } : r)) }))}>
                <Icon icon={faPlus} /> Exception
              </button>
            {/if}
            {#if rule.except.length > 0}
              <button type="button" class="eu-btn" onclick={() => apply((d) => ({ ...d, leap: d.leap.map((r, n) => (n === i ? { ...r, except: r.except.slice(0, -1) } : r)) }))}>Drop the last exception</button>
            {/if}
            <button type="button" class="eu-btn eu-btn--icon eu-btn--quiet" onclick={() => remove('leap', i)} aria-label={`Remove leap rule ${i + 1}`} data-tip="Remove"><Icon icon={faTrash} /></button>
          </span>
        </li>
      {/each}
    </ul>
    <p class="eu-help">An average year is <span class="eu-data">{Math.round(calendar.meanYear * 10000) / 10000}</span> days long. The Gregorian rule is every 4 years, except every 100, unless also every 400.</p>
    <div class="eu-row">
      <button type="button" class="eu-btn" data-click="bounce" disabled={def.leap.length >= LIMITS.leapRules} onclick={addLeap}><Icon icon={faPlus} /> Add a day to a month</button>
      <button type="button" class="eu-btn" data-click="bounce" disabled={def.leap.length >= LIMITS.leapRules || def.intercalary.length >= LIMITS.intercalary} onclick={addLeapDay}>
        <Icon icon={faPlus} /> Add an extra day
      </button>
    </div>
  </section>

  <section class="eu-card" aria-labelledby="earth-title">
    <h2 class="eu-card-title" id="earth-title"><Icon icon={faEarthEurope} /> Earth dates <span class="eu-count">{def.epoch === null ? 'no link' : 'linked'}</span></h2>
    <label class="eu-pill start">
      <input type="checkbox" checked={def.epoch !== null} onchange={(event) => (def.epoch = event.currentTarget.checked ? '2000-01-01' : null)} />
      <span class="eu-check"><Icon icon={faCheck} /></span>
      Link this calendar to Earth's
    </label>
    {#if def.epoch !== null}
      <label class="eu-field">
        <span class="eu-label">Day 1 of year 1 on Earth</span>
        <input class="eu-input eu-input--data" bind:value={def.epoch} autocomplete="off" inputmode="numeric" placeholder="2000-01-01" aria-describedby="epoch-help" />
        <span class="eu-help" id="epoch-help">A Gregorian date as year-month-day, for example 1008-02-15. For a year before 1 CE put a minus in front: -0043-03-15 is 44 BCE.</span>
      </label>
      {#if calendar.definition.epoch === null}
        <p class="eu-error">That isn't a date the Gregorian calendar has. Until it is, the calendar has no link to Earth.</p>
      {/if}
    {:else}
      <p class="eu-help">With no link the calendar stands on its own: there is nothing to convert, and no calendar file of holidays.</p>
    {/if}
  </section>

  <section class="eu-card" aria-labelledby="moons-title">
    <h2 class="eu-card-title" id="moons-title"><Icon icon={faMoon} /> Moons <span class="eu-count">{def.moons.length === 0 ? 'none' : count(def.moons.length, 'moon')}</span></h2>
    <ul class="rows">
      {#each def.moons as moon, i (i)}
        <li class="block">
          <input class="eu-input grow" bind:value={moon.name} maxlength={LIMITS.name} autocomplete="off" aria-label={`Name of moon ${i + 1}`} />
          <label class="inline">
            <span class="eu-label">Cycle</span>
            <input class="eu-input eu-input--data num" type="number" min={LIMITS.moonPeriodMin} max={LIMITS.moonPeriodMax} step="any" bind:value={moon.period} aria-label={`Days in a cycle of ${moon.name}`} />
            <span class="eu-label">days</span>
          </label>
          <label class="inline">
            <span class="eu-label">On day 1 of year 1</span>
            <select class="eu-select" bind:value={moon.phase}>
              {#each PHASES as phase (phase.value)}
                <option value={phase.value}>{phase.name}</option>
              {/each}
              {#if !PHASES.some((phase) => phase.value === moon.phase)}
                <option value={moon.phase}>{Math.round(moon.phase * 100)}% through its cycle</option>
              {/if}
            </select>
          </label>
          <button type="button" class="eu-btn eu-btn--icon eu-btn--quiet" onclick={() => apply((d) => removeMoon(d, i + 1))} aria-label={`Remove ${moon.name}`} data-tip="Remove">
            <Icon icon={faTrash} />
          </button>
        </li>
      {/each}
    </ul>
    <p class="eu-help">The month pages draw every moon's new moon, quarters and full moon. Earth's Moon takes 29.530588 days.</p>
    <div class="eu-row">
      <button type="button" class="eu-btn" data-click="bounce" disabled={def.moons.length >= LIMITS.moons} onclick={addMoon}><Icon icon={faPlus} /> Add a moon</button>
    </div>
  </section>

  <section class="eu-card" aria-labelledby="holidays-title">
    <h2 class="eu-card-title" id="holidays-title"><Icon icon={faChampagneGlasses} /> Holidays <span class="eu-count">{def.holidays.length === 0 ? 'none' : count(def.holidays.length, 'holiday')}</span></h2>
    <ul class="rows">
      {#each def.holidays as holiday, i (i)}
        <li class="block">
          <input class="eu-input grow" bind:value={holiday.name} maxlength={LIMITS.name} autocomplete="off" aria-label={`Name of holiday ${i + 1}`} />
          <select
            class="eu-select"
            value={holiday.type}
            onchange={(event) => {
              event.stopPropagation();
              retype(i, event.currentTarget.value);
            }}
            aria-label={`How ${holiday.name} is set`}
          >
            <option value="date">On a date</option>
            <option value="weekday">On a weekday</option>
            <option value="moon" disabled={def.moons.length === 0}>By a moon</option>
          </select>
          {#if holiday.type === 'date'}
            <label class="inline">
              <span class="eu-label">Day</span>
              <input class="eu-input eu-input--data num" type="number" min="1" bind:value={holiday.day} aria-label={`Day of ${holiday.name}`} />
              <span class="eu-label">of</span>
            </label>
            <select
              class="eu-select"
              value={placeOf(holiday)}
              onchange={(event) => {
                const place = toPlace(event.currentTarget.value);
                def.holidays[i] = { type: 'date', name: holiday.name, day: holiday.day, ...place };
              }}
              aria-label={`Month of ${holiday.name}`}
            >
              {#each places as place (place.value)}
                <option value={place.value}>{place.name}</option>
              {/each}
            </select>
          {:else if holiday.type === 'weekday'}
            <select class="eu-select" bind:value={holiday.nth} aria-label={`Which weekday of the month ${holiday.name} is`}>
              {#each [1, 2, 3, 4, 5] as n (n)}
                <option value={n}>The {ordinal(n)}</option>
              {/each}
              <option value={-1}>The last</option>
            </select>
            <select class="eu-select" bind:value={holiday.weekday} aria-label={`Weekday of ${holiday.name}`}>
              {#each def.weekdays as name, w (w)}
                <option value={w + 1}>{name}</option>
              {/each}
            </select>
            <label class="inline">
              <span class="eu-label">of</span>
              <select class="eu-select" bind:value={holiday.month} aria-label={`Month of ${holiday.name}`}>
                {#each def.months as month, m (m)}
                  <option value={m + 1}>{month.name}</option>
                {/each}
              </select>
            </label>
          {:else}
            <select class="eu-select" bind:value={holiday.nth} aria-label={`Which time in the span ${holiday.name} is`}>
              <option value={0}>Every</option>
              {#each [1, 2, 3] as n (n)}
                <option value={n}>The {ordinal(n)}</option>
              {/each}
              <option value={-1}>The last</option>
            </select>
            <select class="eu-select" bind:value={holiday.phase} aria-label={`Phase for ${holiday.name}`}>
              {#each PRINCIPAL as phase (phase.value)}
                <option value={phase.value}>{phase.name}</option>
              {/each}
            </select>
            <label class="inline">
              <span class="eu-label">of</span>
              <select class="eu-select" bind:value={holiday.moon} aria-label={`Moon for ${holiday.name}`}>
                {#each def.moons as moon, m (m)}
                  <option value={m + 1}>{moon.name}</option>
                {/each}
              </select>
            </label>
            <label class="inline">
              <span class="eu-label">in</span>
              <select class="eu-select" bind:value={holiday.month} aria-label={`Where to look for ${holiday.name}`}>
                <option value={0}>the year</option>
                {#each def.months as month, m (m)}
                  <option value={m + 1}>{month.name}</option>
                {/each}
              </select>
            </label>
          {/if}
          <button type="button" class="eu-btn eu-btn--icon eu-btn--quiet" onclick={() => remove('holidays', i)} aria-label={`Remove ${holiday.name}`} data-tip="Remove">
            <Icon icon={faTrash} />
          </button>
        </li>
      {/each}
    </ul>
    <div class="eu-row">
      <button type="button" class="eu-btn" data-click="bounce" disabled={def.holidays.length >= LIMITS.holidays} onclick={addHoliday}><Icon icon={faPlus} /> Add a holiday</button>
    </div>
  </section>
</form>

<style>
  .editor {
    min-width: 0;
  }

  .pair {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: var(--space-3);
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rows li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  /* A row with several parts gets a line under it, so one rule or holiday reads as one thing. */
  .rows li.block {
    padding-bottom: var(--space-3);
    border-bottom: 1px solid var(--line);
  }

  .place {
    min-width: 2ch;
    color: var(--ink-muted);
    text-align: end;
  }

  .grow {
    flex: 1 1 10em;
    min-width: 0;
  }

  .num {
    width: 6.5em;
  }

  .inline {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .start {
    align-self: flex-start;
  }
</style>
