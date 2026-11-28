// The calendar section, written into a real profile with @eurth/profile and read back: what
// "Save profile" and "Load profile" do in the maker.
import { createProfile, getSection, parseProfile, serialiseProfile, setSection, validateProfile, SECTION_OWNERS } from '@eurth/profile';
import { describe, expect, it } from 'vitest';
import { calendarLink, fromProfileSection, PRESETS, SELUNNAN, toProfileSection } from '../../src/engine/index';

const link = calendarLink('https://cal.eurth.org/', SELUNNAN, 'd');

describe('the calendar in a nation profile', () => {
  it('is ours to write', () => {
    expect(SECTION_OWNERS.calendar).toContain('cal');
  });

  it('passes the profile schema, for every preset', () => {
    for (const preset of PRESETS) {
      const section = toProfileSection(preset.definition, { link: calendarLink('https://cal.eurth.org/', preset.definition, 'd') });
      const profile = setSection(createProfile('Teland'), 'calendar', section);
      const checked = validateProfile(JSON.parse(serialiseProfile(profile)));
      if (!checked.ok) throw new Error(`${preset.id}: ${JSON.stringify(checked.errors)}`);
      expect(checked.ok).toBe(true);
    }
  });

  it('comes back whole from a saved file', () => {
    const profile = setSection(createProfile('Teland'), 'calendar', toProfileSection(SELUNNAN, { link }));
    const read = parseProfile(serialiseProfile(profile));
    if (!read.ok) throw new Error(JSON.stringify(read.errors));
    expect(read.profile.meta.nation).toBe('Teland');
    expect(fromProfileSection(getSection(read.profile, 'calendar'))).toEqual({ calendar: SELUNNAN, issues: [] });
    // And from its link alone, if another tool kept only the simple fields.
    const { definition: _, ...simple } = getSection(read.profile, 'calendar') as Record<string, unknown>;
    expect(fromProfileSection(simple)).toEqual({ calendar: SELUNNAN, issues: [] });
  });

  it('leaves every other section exactly as it was, known or not', () => {
    const before = {
      ...createProfile('Teland'),
      identity: { commonName: 'Teland', motto: 'We were here first' },
      flag: { link: 'https://flag.eurth.org/?s=1', summary: 'A horizontal tricolour.' },
      somethingNew: { from: 'a tool that does not exist yet', keep: [1, 2, 3] },
    };
    const after = setSection(before as ReturnType<typeof createProfile>, 'calendar', toProfileSection(SELUNNAN, { link })) as unknown as Record<string, unknown>;
    expect(after.identity).toEqual(before.identity);
    expect(after.flag).toEqual(before.flag);
    expect(after.somethingNew).toEqual(before.somethingNew);
    expect((after.calendar as { name: string }).name).toBe('Selunnan Reckoning');
  });

  it('reads a profile that has no calendar as having none', () => {
    expect(fromProfileSection(getSection(createProfile('Teland'), 'calendar'))).toBeNull();
  });
});
