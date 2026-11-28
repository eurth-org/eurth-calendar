<script lang="ts">
  /*
   * One page of the calendar: a month as a table of weeks, or a block of days outside the week
   * as a list. Every mark has its words: a moon's sign is followed by its name, a holiday is
   * written out, and today says "Today". Small pages (the year view) keep the marks and put
   * the words where a screen reader finds them.
   */
  import { phaseLabel, shortName, type Calendar } from '../engine/index';
  import { tidyNote } from '../maker/edit';
  import type { CellMoon, GridCell, PartGrid } from '../maker/grid';
  import MoonIcon from './MoonIcon.svelte';

  let { calendar, grid, today = null, small = false }: { calendar: Calendar; grid: PartGrid; today?: number | null; small?: boolean } = $props();

  const weekdays = $derived(calendar.definition.weekdays);
  /** What a moon's sign means, after its name: "full moon", "first quarter". */
  const phaseWords = (moon: CellMoon) => (moon.phase === 'new' || moon.phase === 'full' ? `${moon.phase} moon` : phaseLabel(moon.phase));
  const note = (cell: GridCell) => tidyNote(calendar.definition, 'month' in cell.date ? { month: cell.date.month, day: cell.date.day } : { intercalary: cell.date.intercalary, day: cell.date.day });
</script>

{#snippet day(cell: GridCell)}
  <span class="figure eu-data" class:holiday={cell.holidays.length > 0}>{cell.day}</span>
  {#if cell.days === today}<span class="today">Today</span>{/if}
  {#each cell.moons as moon (moon.moon + moon.phase)}
    <span class="moon">
      <MoonIcon phase={moon.phase} />
      {#if small}<span class="eu-visually-hidden">{moon.name} {phaseWords(moon)}</span>{:else}<span>{shortName(moon.name)}<span class="eu-visually-hidden"> {phaseWords(moon)}</span></span>{/if}
    </span>
  {/each}
  {#each cell.holidays as holiday (holiday.holiday)}
    {#if small}<span class="eu-visually-hidden">{holiday.name}</span>{:else}<span class="feast">{holiday.name}</span>{/if}
  {/each}
  {#if !small && note(cell)}<span class="feast">{note(cell)}</span>{/if}
{/snippet}

{#if grid.inWeek}
  <table class="page" class:small style:--columns={weekdays.length}>
    <caption class="eu-visually-hidden">{grid.title}</caption>
    <thead>
      <tr>
        {#each weekdays as name, i (i)}
          <th scope="col"><abbr title={name}>{small ? Array.from(shortName(name)).slice(0, 2).join('') : shortName(name)}</abbr></th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each grid.rows as row, r (r)}
        <tr>
          {#each row as cell, c (c)}
            {#if cell}
              <td class:is-today={cell.days === today}>{@render day(cell)}</td>
            {:else}
              <td class="empty"></td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
{:else}
  <!-- Days outside the week have no weekday to stand under, so they stand in a row of their own. -->
  <ul class="strip" class:small aria-label={`${grid.title}, outside the week`}>
    {#each grid.rows[0] ?? [] as cell (cell?.days)}
      {#if cell}<li class:is-today={cell.days === today}>{@render day(cell)}</li>{/if}
    {/each}
  </ul>
{/if}

<style>
  .page {
    width: 100%;
    /* Wide enough for a day's words: a long week scrolls sideways sooner than it squeezes. */
    min-width: calc(var(--columns) * 2.6rem);
    border-collapse: collapse;
    table-layout: fixed;
  }

  .page.small {
    min-width: 0;
  }

  th {
    padding: var(--space-2) var(--space-1);
    border-bottom: 1px solid var(--line-strong);
    color: var(--ink-muted);
    font: var(--type-label);
    text-align: start;
  }

  abbr {
    text-decoration: none;
  }

  td,
  .strip li {
    height: calc(var(--size-target) * 1.6);
    padding: var(--space-1);
    border-bottom: 1px solid var(--line);
    vertical-align: top;
    overflow-wrap: anywhere;
  }

  .small td,
  .small.strip li {
    height: auto;
    border-bottom: 0;
    text-align: center;
  }

  .small th {
    text-align: center;
  }

  .is-today {
    outline: 2px solid var(--selected);
    outline-offset: -2px;
    border-radius: var(--radius-sm);
  }

  .figure {
    display: inline-block;
    min-width: 1.6em;
  }

  /* A holiday is boxed as well as named: a shape, not a colour. */
  .figure.holiday {
    padding: 0 var(--space-1);
    border: 2px solid var(--ink);
    border-radius: var(--radius-sm);
    font-weight: 700;
    text-align: center;
  }

  .today,
  .feast,
  .moon {
    display: block;
    font: var(--type-note);
  }

  .today {
    font-weight: 700;
    white-space: nowrap;
  }

  .moon {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--ink-muted);
  }

  .small .moon {
    display: inline-flex;
  }

  .strip {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .strip li {
    min-width: calc(var(--size-target) * 1.6);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-md);
  }

  .small.strip li {
    min-width: 0;
    border: 0;
  }
</style>
