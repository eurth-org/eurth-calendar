import { describe, expect, it } from 'vitest';
import { createCalendar, SELUNNAN, TIDEWATCH } from '../../src/engine/index';
import { calendarMarkdown } from '../../src/tool/markdown';

describe('the calendar as Markdown', () => {
  it('has the year as a table, the holidays with their dates, the words and the link', () => {
    const text = calendarMarkdown(createCalendar(SELUNNAN), 1020, 'https://cal.eurth.org/?d=1.abc');
    // Punctuation is escaped so nothing typed can become markup; read it as a reader would see it.
    const shown = text.replace(/\\/g, '');
    expect(shown.startsWith('# Selunnan Reckoning\n\nSelunnan Reckoning: 13 months of 28 days')).toBe(true);
    expect(shown).toContain('| 9 | Harvestmoon | 28 |');
    expect(shown).toContain('Midyear Day (outside the months)');
    expect(shown).toContain('A week has 7 days: Solday, Monday, Tideday, Windday, Hearthday, Fieldday, Restday.');
    expect(shown).toContain('| Selen | 29.5 |');
    expect(shown).toContain('## Holidays in 1020 FS');
    expect(shown).toContain("| Founders' Day | 21 Harvestmoon |");
    expect(shown).toContain('| Midyear Day | Midyear Day |');
    expect(shown).toContain('Every 5th year adds a day to Midyear Day.');
    expect(text.trimEnd().endsWith('[Open Selunnan Reckoning in Calendar](https://cal.eurth.org/?d=1.abc)')).toBe(true);
    // Tables are well formed: every row of a table has as many cells as its head.
    for (const block of text.split('\n\n').filter((part) => part.startsWith('|'))) {
      const widths = block.split('\n').map((row) => row.split('|').length);
      expect(new Set(widths).size).toBe(1);
    }
  });

  it('leaves out what a calendar does not have', () => {
    const bare = calendarMarkdown(createCalendar({}), 1, 'https://cal.eurth.org/');
    expect(bare.startsWith('# Calendar\n')).toBe(true);
    expect(bare).not.toContain('## Moons');
    expect(bare).not.toContain('## Holidays');
    expect(calendarMarkdown(createCalendar(TIDEWATCH), 3, 'https://cal.eurth.org/')).toContain('## Moons');
  });

  it('keeps what a visitor typed from turning into markup', () => {
    const calendar = createCalendar({ ...SELUNNAN, name: '*Stars* [x](y)', months: SELUNNAN.months.map((m, i) => (i === 0 ? { ...m, name: 'A|B _c_' } : m)), holidays: [{ type: 'date', name: '# Not a heading', month: 1, day: 1 }] });
    const text = calendarMarkdown(calendar, 1022, 'https://cal.eurth.org/');
    expect(text).not.toContain('# *Stars*');
    expect(text).not.toMatch(/\| A\|B/);
    expect(text).not.toContain('| # Not a heading');
    expect(text).not.toMatch(/(^|[^\\])\[x\]\(y\)/);
  });
});
