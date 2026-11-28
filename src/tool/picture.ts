/**
 * A page of the calendar as a picture: an SVG that carries everything it shows, so it can be
 * copied, downloaded, or photographed for the sharing image.
 *
 * A picture cannot use the stylesheet's custom properties, so the colours come in as plain
 * values, taken from the same tokens (see paletteFrom).
 */
import { shortName, type Calendar } from '../engine/index';
import { partGrid, type GridCell } from '../maker/grid';

/** The colours a picture is drawn in. */
export interface Palette {
  /** Behind everything. */
  ground: string;
  /** The page itself. */
  page: string;
  ink: string;
  muted: string;
  line: string;
  /** The band at the top of the page. */
  band: string;
  /** Text on the band. */
  onBand: string;
  /** The lit part of a moon, and its dark part: the same in both themes, so a full moon is always the bright one. */
  lit: string;
  dark: string;
}

/** A palette from the suite's colours: pass resolveColors(tokens, 'dark') or 'light'. */
export function paletteFrom(colours: Record<string, string>): Palette {
  return {
    ground: colours.surface ?? '#002b36',
    page: colours['surface-raised'] ?? '#0d353f',
    ink: colours.ink ?? '#fcf6e1',
    muted: colours['ink-muted'] ?? '#bac1b5',
    line: colours['line-strong'] ?? '#798c88',
    band: colours['eurth-blue'] ?? '#2698d4',
    onBand: colours.night ?? '#002b36',
    lit: colours.parchment ?? '#fcf6e1',
    dark: colours.night ?? '#002b36',
  };
}

const escape = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A text cut to a number of characters, with an ellipsis when something had to go. */
const cut = (text: string, most: number): string => {
  const chars = Array.from(text);
  return chars.length <= most ? text : `${chars.slice(0, Math.max(1, most - 1)).join('').trimEnd()}${String.fromCodePoint(0x2026)}`;
};

const round = (value: number): number => Math.round(value * 100) / 100;

/** A moon's principal phase as a small drawing: a dark disc when new, a bright one when full, half and half at the quarters. */
function moonMark(x: number, y: number, r: number, phase: string, palette: Palette): string {
  const ring = `stroke="${palette.ink}" stroke-width="${round(Math.max(1, r / 5))}"`;
  const disc = `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${phase === 'new' ? palette.dark : palette.lit}" ${ring}/>`;
  if (phase === 'new' || phase === 'full') return disc;
  // The dark half is on the left at the first quarter, as the Moon looks from the north of Earth.
  const sweep = phase === 'first-quarter' ? 0 : 1;
  return `${disc}<path d="M${round(x)} ${round(y - r)}A${round(r)} ${round(r)} 0 0 ${sweep} ${round(x)} ${round(y + r)}Z" fill="${palette.dark}"/>`;
}

/**
 * One page of the calendar (a month, or an intercalary block) as SVG text.
 * @param position the page's place among the year's parts, as in calendar.year(year).parts
 */
export function pageSvg(
  calendar: Calendar,
  year: number,
  position: number,
  palette: Palette,
  size: { width: number; height: number } = { width: 1200, height: 630 },
): string {
  const { width, height } = size;
  const grid = partGrid(calendar, year, position);
  const weekdays = calendar.definition.weekdays;
  const columns = weekdays.length;
  const chunked: (GridCell | null)[][] = [];
  if (grid.inWeek) chunked.push(...grid.rows);
  else for (let i = 0; i < (grid.rows[0]?.length ?? 0); i += columns) chunked.push(grid.rows[0]!.slice(i, i + columns));

  const margin = Math.min(width, height) * 0.06;
  const pageX = margin;
  const pageY = margin;
  const pageW = width - 2 * margin;
  const pageH = height - 2 * margin;
  const band = pageH * 0.2;
  const pad = pageW * 0.04;
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="system-ui, Arial, sans-serif">`,
    `<rect width="${width}" height="${height}" fill="${palette.ground}"/>`,
    `<rect x="${round(pageX)}" y="${round(pageY)}" width="${round(pageW)}" height="${round(pageH)}" rx="12" fill="${palette.page}"/>`,
    // The band a desk calendar is bound with: rounded at the top, square where it meets the page.
    `<path d="M${round(pageX)} ${round(pageY + band)}V${round(pageY + 12)}a12 12 0 0 1 12 -12H${round(pageX + pageW - 12)}a12 12 0 0 1 12 12V${round(pageY + band)}Z" fill="${palette.band}"/>`,
  ];

  const titleSize = Math.min(band * 0.42, pageW / 16);
  const most = Math.floor((pageW - 2 * pad) / (titleSize * 0.56));
  out.push(
    `<text x="${round(pageX + pad)}" y="${round(pageY + band * 0.44)}" font-size="${round(titleSize * 0.5)}" font-weight="700" fill="${palette.onBand}">${escape(cut(calendar.definition.name || 'Calendar', most * 2))}</text>`,
    `<text x="${round(pageX + pad)}" y="${round(pageY + band * 0.84)}" font-size="${round(titleSize)}" font-weight="700" fill="${palette.onBand}">${escape(cut(grid.title, most))}</text>`,
  );

  const top = pageY + band + pad * 0.5;
  const cell = (pageW - 2 * pad) / columns;
  const head = grid.inWeek ? Math.min(cell * 0.5, pageH * 0.07) : 0;
  const rowH = Math.min((pageY + pageH - pad * 0.5 - top - head) / Math.max(chunked.length, 1), cell * 1.1);
  const figure = Math.min(rowH * 0.46, cell * 0.42);

  if (grid.inWeek) {
    const letters = cell >= figure * 3.2 ? 3 : cell >= figure * 2.2 ? 2 : 1;
    weekdays.forEach((name, i) => {
      out.push(
        `<text x="${round(pageX + pad + cell * (i + 0.5))}" y="${round(top + head * 0.7)}" font-size="${round(Math.min(head * 0.6, figure * 0.8))}" text-anchor="middle" fill="${palette.muted}">${escape(Array.from(shortName(name)).slice(0, letters).join(''))}</text>`,
      );
    });
    out.push(`<line x1="${round(pageX + pad)}" y1="${round(top + head)}" x2="${round(pageX + pageW - pad)}" y2="${round(top + head)}" stroke="${palette.line}" stroke-width="1"/>`);
  }

  chunked.forEach((row, r) => {
    row.forEach((day, c) => {
      if (day === null) return;
      const x = pageX + pad + cell * c;
      const y = top + head + rowH * r;
      if (day.holidays.length > 0) {
        out.push(`<rect x="${round(x + 3)}" y="${round(y + 3)}" width="${round(cell - 6)}" height="${round(rowH - 6)}" rx="2" fill="none" stroke="${palette.ink}" stroke-width="2"/>`);
      }
      out.push(
        `<text x="${round(x + cell / 2)}" y="${round(y + rowH / 2 + figure * 0.36)}" font-size="${round(figure)}" text-anchor="middle" fill="${palette.ink}"${day.holidays.length > 0 ? ' font-weight="700"' : ''}>${day.day}</text>`,
      );
      const moon = day.moons.find((event) => event.moon === 1);
      if (moon !== undefined) {
        const radius = Math.min(figure * 0.24, cell * 0.1);
        out.push(moonMark(x + cell - radius - 7, y + radius + 8, radius, moon.phase, palette));
      }
    });
  });

  out.push('</svg>');
  return out.join('');
}
