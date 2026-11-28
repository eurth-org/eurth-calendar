/**
 * The calendar as Markdown: for a post on the Eurth forum or a page of a wiki. Tables for the
 * months, the moons and a year's holidays, the calendar in plain sentences, and at the end the
 * link that brings it back. Anything a visitor typed goes through markdownText(), so a month
 * called "*Stars*" stays a name and does not become emphasis.
 */
import { markdownTable, markdownText } from '@eurth/style';
import { describeCalendar, formatYear, summarizeCalendar, type Calendar } from '../engine/index';

/** A date without its year: "9 Harvestmoon", "Midyear Day". */
function dayWords(calendar: Calendar, days: number): string {
  return calendar.format(days, 'long').replace(` ${formatYear(calendar.definition, calendar.yearOf(days))}`, '');
}

/**
 * @param year the year whose holidays are listed with their dates
 * @param link the link that opens this calendar in the maker
 */
export function calendarMarkdown(calendar: Calendar, year: number, link: string): string {
  const d = calendar.definition;
  const name = d.name === '' ? 'Calendar' : d.name;
  const layout = calendar.year(year);
  const lines: string[] = [`# ${markdownText(name)}`, '', markdownText(summarizeCalendar(calendar)), ''];

  lines.push('## The year', '');
  lines.push(
    markdownTable(
      ['', 'Month', 'Days'],
      layout.parts.map((part) => [part.kind === 'month' ? part.index : '', part.kind === 'month' ? part.name : `${part.name} (outside the months)`, part.kind === 'month' ? d.months[part.index - 1]!.days : d.intercalary[part.index - 1]!.days]),
    ),
    '',
  );
  lines.push(`A week has ${d.weekdays.length} ${d.weekdays.length === 1 ? 'day' : 'days'}: ${d.weekdays.map((weekday) => markdownText(weekday)).join(', ')}.`, '');

  if (d.moons.length > 0) {
    lines.push('## Moons', '', markdownTable(['Moon', 'Cycle in days'], d.moons.map((moon) => [moon.name, moon.period])), '');
  }

  const holidays = calendar.holidays(year);
  if (holidays.length > 0) {
    lines.push(`## Holidays in ${markdownText(formatYear(d, year))}`, '', markdownTable(['Holiday', 'Day'], holidays.map((holiday) => [holiday.name, dayWords(calendar, holiday.days)])), '');
  }

  lines.push('## In words', '');
  for (const paragraph of describeCalendar(calendar).split('\n\n')) lines.push(markdownText(paragraph), '');
  lines.push(`[Open ${markdownText(name)} in Calendar](${link})`, '');
  return lines.join('\n');
}
