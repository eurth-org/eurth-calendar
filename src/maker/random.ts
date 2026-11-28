/**
 * A calendar nobody asked for: what the Random button rolls.
 *
 * It picks a kind of year (even months, uneven months, or months that follow a moon), names
 * everything from a handful of syllables, and adds a week, perhaps a few days outside the
 * months, a leap rule, moons and holidays. Whatever it rolls goes through normalizeCalendar,
 * so the result is always a calendar that works.
 */
import { formatIsoDate, normalizeCalendar, rataDieToGregorian, type CalendarDefinition, type Holiday, type Intercalary, type LeapRule, type Moon } from '../engine/index.js';

const STARTS = ['Ar', 'Bel', 'Cor', 'Dun', 'El', 'Far', 'Gal', 'Hes', 'Il', 'Jor', 'Kal', 'Lum', 'Mar', 'Nor', 'Os', 'Per', 'Quil', 'Ras', 'Sel', 'Tor', 'Ul', 'Ven', 'Wyn', 'Yar', 'Zen', 'Ash', 'Bryn', 'Thal'];
const ENDS = ['a', 'en', 'is', 'or', 'un', 'eth', 'ar', 'il', 'os', 'ane', 'ith', 'um', 'ora', 'esh', 'ien'];
const KINDS = ['Reckoning', 'Count', 'Calendar', 'Almanac', 'Round', 'Tally'];
const FEASTS = ['Fair', 'Feast', 'Vigil', 'Market', 'Fast', 'Games', 'Night', 'Rest'];
const TURNS = ['Midyear Day', 'Yearsend', 'Festival', 'Long Night', 'Turning'];
const MOON_PHASES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];

/** A random calendar. Give a seeded generator to get the same one twice. */
export function randomCalendar(random: () => number = Math.random): CalendarDefinition {
  const whole = (min: number, max: number): number => min + Math.floor(random() * (max - min + 1));
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const chance = (odds: number): boolean => random() < odds;
  const used = new Set<string>();
  const word = (): string => {
    for (;;) {
      const made = `${pick(STARTS)}${pick(ENDS)}`;
      if (!used.has(made)) {
        used.add(made);
        return made;
      }
    }
  };

  const people = word();
  const moons: Moon[] = Array.from({ length: pick([0, 1, 1, 1, 2, 2, 3]) }, () => ({
    name: word(),
    period: chance(0.5) ? whole(9, 60) : Math.round((9 + random() * 70) * 100) / 100,
    phase: pick(MOON_PHASES),
  }));

  // The year: even months, uneven ones, or months that follow the first moon.
  const kind = moons.length > 0 && chance(0.25) ? 'lunar' : chance(0.5) ? 'even' : 'uneven';
  const count = kind === 'lunar' ? 12 : whole(6, 16);
  const base = kind === 'lunar' ? Math.floor(moons[0]!.period) : whole(20, 40);
  const months = Array.from({ length: count }, (_, i) => ({
    name: word(),
    days: kind === 'even' ? base : kind === 'lunar' ? base + (i % 2 === 0 ? 1 : 0) : base + whole(-2, 2),
  }));

  const weekdays = Array.from({ length: whole(5, 10) }, () => `${pick(STARTS)}day`).filter((name, i, all) => all.indexOf(name) === i);

  const intercalary: Intercalary[] = [];
  if (chance(0.45)) {
    const midyear = chance(0.5);
    intercalary.push({ name: pick(TURNS), after: midyear ? Math.floor(count / 2) : count, days: chance(0.5) ? 1 : whole(2, 6), inWeek: chance(0.3) });
  }

  const leap: LeapRule[] = [];
  if (chance(0.6)) {
    const every = whole(2, 8);
    const except = chance(0.4) ? [every * whole(5, 30)] : [];
    if (intercalary.length > 0 && chance(0.5)) leap.push({ every, except, days: 1, to: { intercalary: 1 } });
    else leap.push({ every, except, days: 1, to: { month: whole(1, count) } });
  }

  const holidays: Holiday[] = [{ type: 'date', name: `${people} Day`, month: 1, day: 1 }];
  for (let i = whole(1, 3); i > 0; i--) {
    const month = whole(1, count);
    holidays.push({ type: 'date', name: `${word()} ${pick(FEASTS)}`, month, day: whole(1, months[month - 1]!.days) });
  }
  if (chance(0.6)) holidays.push({ type: 'weekday', name: `${word()} ${pick(FEASTS)}`, month: whole(1, count), weekday: whole(1, weekdays.length), nth: pick([1, 2, 3, -1]) });
  if (moons.length > 0) {
    holidays.push({ type: 'moon', name: `${moons[0]!.name} ${pick(FEASTS)}`, moon: 1, phase: pick(['new', 'full'] as const), nth: pick([1, -1]), month: chance(0.5) ? 0 : whole(1, count) });
  }
  if (intercalary.length > 0 && intercalary[0]!.days > 0) holidays.push({ type: 'date', name: intercalary[0]!.name, intercalary: 1, day: 1 });

  return normalizeCalendar({
    v: 1,
    name: `${people}${chance(0.5) ? 'n' : ''} ${pick(KINDS)}`,
    era: `${people[0]}${pick(['R', 'C', 'A', 'Y', 'E'])}`,
    eraBefore: chance(0.6) ? `before the ${pick(['Founding', 'Landing', 'Crowning', 'Flood', 'Accord'])}` : '',
    months,
    intercalary,
    weekdays,
    firstWeekday: whole(1, weekdays.length),
    leap,
    // A link to Earth now and then: day 1 of year 1 somewhere in the last two thousand years.
    epoch: chance(0.35) ? formatIsoDate(rataDieToGregorian(whole(1, 730_000))) : null,
    moons,
    holidays,
  }).calendar;
}
