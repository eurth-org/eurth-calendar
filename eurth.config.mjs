// What this tool is called and where it lives. Read at build time only: astro.config.mjs, the
// frontmatter of .astro pages, tests and tools/. Never import this from a Svelte component or a
// <script>: it pulls in the list of every Eurth tool, and browser code must not carry that
// (HANDBOOK.md, Launch). Hand the component what it needs as props instead.
import { defineSite } from '@eurth/style/build';

export const site = defineSite({
  // The subdomain, and the tool's id in @eurth/style's tools.json.
  id: 'cal',
  name: 'Calendar',
  url: 'https://cal.eurth.org',
  // "<Name>: free online <thing> maker for worldbuilders"
  title: 'Calendar: free online calendar maker for worldbuilders',
  description:
    "A free online calendar maker for worldbuilders: name the months, set the leap years, hang a few moons, mark the holidays, and see your world's year. No account needed.",
  tagline: 'Your world, your weeks',
  // What Calendar does, for the About window every page has (HANDBOOK.md, Shell). Calendar has
  // no keyboard shortcuts of its own, so there is no `keys`.
  about: [
    "Set up a year: its months, the days that belong to no month, its week, its leap years, its moons and its holidays. Calendar lays it out a page at a time, like a desk calendar, or as the whole year, with each moon's phases and each holiday on its day.",
    "Press Random or pick one of the five ready-made calendars, then change what's in front of you. Whatever you type, the year on show is one that works. Link it to Earth's dates and the converter turns any of them into yours and back. The finished year comes as a PDF for the wall.",
  ],
  pages: [
    { href: '/', label: 'Maker' },
    { href: '/examples/', label: 'Examples' },
    { href: '/guide/', label: 'Guide' },
    { href: '/glossary/', label: 'Glossary' },
  ],
  repo: 'https://github.com/eurth-org/eurth-calendar',
  ogAlt: 'Calendar, a calendar maker for worldbuilders, at cal.eurth.org: the Eurth yurt beside a month of the Selunnan Reckoning.',
  // Turning a page makes a small sound, once the visitor switches sound on in the footer.
  sound: true,
});
