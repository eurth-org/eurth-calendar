import { describe, expect, it } from 'vitest';
import { createCalendar, describeCalendar, normalizeCalendar } from '../../src/engine/index.js';
import { randomCalendar } from '../../src/maker/random.js';
import { seeded } from '../engine/helpers.js';

describe('a random calendar', () => {
  it('is always a calendar that works', () => {
    const random = seeded(1582);
    const kinds = new Set<string>();
    for (let i = 0; i < 1500; i++) {
      const definition = randomCalendar(random);
      expect(normalizeCalendar(definition)).toEqual({ calendar: definition, issues: [] });
      const calendar = createCalendar(definition);
      expect(calendar.toDays(calendar.fromDays(98_765))).toBe(98_765);
      expect(calendar.holidays(7).length).toBeGreaterThan(0);
      expect(describeCalendar(calendar)).not.toMatch(/undefined|NaN/);
      expect(definition.name.length).toBeGreaterThan(5);
      expect(new Set(definition.months.map((month) => month.name)).size).toBe(definition.months.length);
      expect(new Set(definition.weekdays).size).toBe(definition.weekdays.length);
      kinds.add(`${definition.moons.length > 0}/${definition.intercalary.length > 0}/${definition.leap.length > 0}/${definition.epoch !== null}`);
    }
    // Every mix turns up: with and without moons, days outside the months, leap years and Earth.
    expect(kinds.size).toBe(16);
  });

  it('is the same calendar for the same roll of the dice, and another for another', () => {
    expect(randomCalendar(seeded(7))).toEqual(randomCalendar(seeded(7)));
    expect(randomCalendar(seeded(7))).not.toEqual(randomCalendar(seeded(8)));
    expect(randomCalendar().months.length).toBeGreaterThan(0);
  });
});
