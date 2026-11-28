import { PICTURE_SIZES, resolveColors } from '@eurth/style';
import tokens from '@eurth/style/tokens.json';
import { describe, expect, it } from 'vitest';
import { createCalendar, PRESETS, SELUNNAN } from '../../src/engine/index';
import { pageSvg, paletteFrom } from '../../src/tool/picture';
import { between, randomDefinition, seeded } from '../engine/helpers';

const night = paletteFrom(resolveColors(tokens, 'dark'));

describe('a page as a picture', () => {
  it('takes its colours from the suite, in both themes', () => {
    expect(night).toEqual({ ground: '#002b36', page: '#0d353f', ink: '#fcf6e1', muted: '#bac1b5', line: '#798c88', band: '#2698d4', onBand: '#002b36', lit: '#fcf6e1', dark: '#002b36' });
    const light = paletteFrom(resolveColors(tokens, 'light'));
    expect(light.ground).toBe('#ffffff');
    expect(light.ink).toBe('#222222');
    // The band is eurth-blue in both, with night lettering on it.
    expect(light.band).toBe('#2698d4');
    expect(light.onBand).toBe('#002b36');
    // A full moon is the bright one in both themes.
    expect([light.lit, light.dark]).toEqual([night.lit, night.dark]);
    expect(paletteFrom({}).ground).toBe('#002b36');
  });

  it('draws Harvestmoon 1022 with every day, its holidays boxed and the first moon marked', () => {
    const calendar = createCalendar(SELUNNAN);
    const svg = pageSvg(calendar, 1022, 9, night);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain('>Selunnan Reckoning</text>');
    expect(svg).toContain('>Harvestmoon 1022 FS</text>');
    for (const short of ['Sol', 'Mon', 'Tid', 'Win', 'Hea', 'Fie', 'Res']) expect(svg).toContain(`>${short}</text>`);
    const figures = [...svg.matchAll(/text-anchor="middle" fill="#fcf6e1"[^>]*>(\d+)<\/text>/g)].map((m) => Number(m[1]));
    expect(figures).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    // Harvest Fair on the 9th and Founders' Day on the 21st: two boxes, two bold figures.
    expect(svg.match(/fill="none" stroke="#fcf6e1" stroke-width="2"\/>/g)).toHaveLength(2);
    expect(svg).toContain('font-weight="700">9</text>');
    expect(svg).toContain('font-weight="700">21</text>');
    const start = calendar.year(1022).parts[9]!.start;
    const selen = calendar.moonEvents(start, start + 27, 1).length;
    expect(svg.match(/<circle /g)).toHaveLength(selen);
  });

  it('carries everything it shows: no links, no scripts, nothing from outside', () => {
    const svg = pageSvg(createCalendar(SELUNNAN), 1022, 9, night);
    expect(svg).not.toMatch(/href|<script|<image|<foreignObject|url\(|@import|var\(--/);
  });

  it('never lets a name become markup', () => {
    const calendar = createCalendar({ ...SELUNNAN, name: '<script>alert(1)</script> & "co"', months: SELUNNAN.months.map((m, i) => (i === 8 ? { ...m, name: '</text><svg onload=x>' } : m)), weekdays: ['<b>', '&amp;', '"', "'", '>', '<', 'x'] });
    const svg = pageSvg(calendar, 1022, 9, night);
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('<svg onload');
    expect(svg).not.toContain('<b>');
    expect(svg).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;co&quot;');
    // Exactly one svg element, and as many closing text tags as opening ones.
    expect(svg.match(/<svg/g)).toHaveLength(1);
    expect(svg.match(/<text /g)!.length).toBe(svg.match(/<\/text>/g)!.length);
  });

  it('draws days outside the week, and every size the suite offers', () => {
    const calendar = createCalendar(SELUNNAN);
    const midyear = pageSvg(calendar, 1020, 7, night);
    expect(midyear).toContain('>Midyear Day 1020 FS</text>');
    expect(midyear).not.toContain('>Sol</text>');
    for (const size of PICTURE_SIZES) {
      const svg = pageSvg(calendar, 1022, 9, night, size);
      expect(svg).toContain(`viewBox="0 0 ${size.width} ${size.height}"`);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      // Nothing is drawn outside the picture.
      for (const [, x] of svg.matchAll(/ x="(-?[\d.]+)"/g)) expect(Number(x) >= 0 && Number(x) <= size.width).toBe(true);
      for (const [, y] of svg.matchAll(/ y="(-?[\d.]+)"/g)) expect(Number(y) >= 0 && Number(y) <= size.height).toBe(true);
    }
  });

  it('draws any page of any calendar', () => {
    const random = seeded(77);
    const calendars = [...PRESETS.map((p) => createCalendar(p.definition)), ...Array.from({ length: 80 }, () => createCalendar(randomDefinition(random)))];
    for (const calendar of calendars) {
      const year = between(random, -200, 2000);
      const parts = calendar.year(year).parts;
      parts.forEach((part, position) => {
        const svg = pageSvg(calendar, year, position, night);
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
        expect([...svg.matchAll(/text-anchor="middle" fill="#fcf6e1"[^>]*>(\d+)<\/text>/g)]).toHaveLength(part.days);
      });
    }
  });
});
