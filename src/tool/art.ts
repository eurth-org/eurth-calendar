/**
 * Pictures for the written pages, drawn at build time by the same code as the maker: a page
 * of one of the ready-made calendars, with words that describe it and the link that opens that
 * calendar in the maker. Build time only: it resolves the suite's colours from its tokens.
 */
import { resolveColors } from '@eurth/style';
import tokens from '@eurth/style/tokens.json';
import { createCalendar, encodeCalendar, PRESETS, type Calendar } from '../engine/index';
import { partGrid } from '../maker/grid';
import { pageSvg, paletteFrom, type Palette } from './picture';

/** The Night colours, as plain values: pictures can't use the stylesheet's custom properties. */
export const night: Palette = paletteFrom(resolveColors(tokens, 'dark'));

export interface Art {
  /** The picture, as a data address for an <img>. */
  src: string;
  /** What it shows, for whoever cannot see it. */
  alt: string;
  /** The link that opens the calendar in the maker. */
  href: string;
  width: number;
  height: number;
}

/** A page of a calendar in a sentence: "Harvestmoon 1022 FS in the Selunnan Reckoning: 28 days in weeks of 7, …". */
export function describePage(calendar: Calendar, year: number, position: number): string {
  const grid = partGrid(calendar, year, position);
  const d = calendar.definition;
  const cells = grid.rows.flat().filter((cell) => cell !== null);
  const days = `${grid.part.days} ${grid.part.days === 1 ? 'day' : 'days'}`;
  const week = grid.inWeek ? `in weeks of ${d.weekdays.length}, from ${d.weekdays[0]} to ${d.weekdays[d.weekdays.length - 1]}` : 'outside the week';
  const holidays = cells.flatMap((cell) => cell.holidays.map((holiday) => `${holiday.name} on day ${cell.day}`));
  const moon = d.moons[0];
  const phases = moon === undefined ? [] : cells.flatMap((cell) => cell.moons.filter((event) => event.moon === 1 && (event.phase === 'new' || event.phase === 'full')).map((event) => `${event.phase} on day ${cell.day}`));
  let text = `${grid.title} in the ${d.name || 'calendar'}: ${days} ${week}.`;
  if (holidays.length > 0) text += ` Boxed: ${holidays.join(', ')}.`;
  if (moon !== undefined && phases.length > 0) text += ` ${moon.name} is ${phases.join(', ')}.`;
  return text;
}

/**
 * A page of a ready-made calendar as a picture.
 * @param preset the preset's id
 * @param position the page's place among the year's parts
 */
export function art(preset: string, year: number, position: number, size: { width: number; height: number } = { width: 1200, height: 630 }): Art {
  const definition = PRESETS.find((candidate) => candidate.id === preset)!.definition;
  const calendar = createCalendar(definition);
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pageSvg(calendar, year, position, night, size))}`,
    alt: describePage(calendar, year, position),
    href: `/?d=${encodeCalendar(definition)}`,
    ...size,
  };
}
