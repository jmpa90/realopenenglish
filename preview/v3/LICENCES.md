# Preview v3: what each direction is built on

Everything is self-hosted; no page loads anything from another server. Built by `src/build.js` from the npm
packages below (exact versions), with the fonts cut down to the Latin characters Spanish and English need.

## Shared foundations

| What | Source | Version | Licence |
|---|---|---|---|
| Colour scales (every palette is a set of Radix steps; steps 11 and 12 are the text colours) | Radix Colors, `@radix-ui/colors` | 3.0.0 | MIT (`licences/MIT-Radix-Colors.txt`) |
| Tokens: easings, round, blob and hand-drawn corner shapes | Open Props, `open-props` | 1.7.23 | MIT (`licences/MIT-Open-Props.txt`) |

## A · Jardín

| What | Source | Version | Licence |
|---|---|---|---|
| Headings and English | Fraunces (variable; soft axis at 100), `@fontsource-variable/fraunces` | 5.3.0 | SIL OFL 1.1 (`a/fonts/OFL-Fraunces.txt`) |
| Text | Atkinson Hyperlegible Next (the file the live page already uses) | — | SIL OFL 1.1 (`a/fonts/OFL-AtkinsonHyperlegibleNext.txt`) |
| Icons | Phosphor Icons, duotone, `@phosphor-icons/core` | 2.1.1 | MIT (`licences/MIT-Phosphor-Icons.txt`) |
| Pictures | The site's own orange cat (`assets/avatars`), re-inked; the branch and the sprout were drawn for this preview | — | ours |

## B · Día claro

| What | Source | Version | Licence |
|---|---|---|---|
| Headings and English | Bricolage Grotesque, `@fontsource-variable/bricolage-grotesque` | 5.3.0 | SIL OFL 1.1 (`b/fonts/OFL-BricolageGrotesque.txt`) |
| Text | Lexend, `@fontsource-variable/lexend` | 5.3.0 | SIL OFL 1.1 (`b/fonts/OFL-Lexend.txt`) |
| Icons | Lucide, `lucide-static` | 1.87.0 | ISC (`licences/ISC-Lucide.txt`) |
| Pictures | Fluent Emoji Flat (Microsoft), `@iconify-json/fluent-emoji-flat` | 1.2.6 | MIT (`licences/MIT-Fluent-Emoji.txt`) |

## C · Vecinos

| What | Source | Version | Licence |
|---|---|---|---|
| Headings and English | Newsreader (roman and one italic), `@fontsource-variable/newsreader` | 5.3.0 | SIL OFL 1.1 (`c/fonts/OFL-Newsreader.txt`) |
| Text | Instrument Sans, `@fontsource-variable/instrument-sans` | 5.3.0 | SIL OFL 1.1 (`c/fonts/OFL-InstrumentSans.txt`) |
| Icons | Tabler Icons, `@tabler/icons` | 3.55.0 | MIT (`licences/MIT-Tabler-Icons.txt`) |
| Pictures | Open Peeps by Pablo Stanley (drawings: CC0 1.0, public domain), composed with `@opeepsfun/open-peeps` (MIT) | 1.0.6 | CC0 1.0 / MIT (`licences/CC0-Open-Peeps.txt`) |

## D · Día claro con vecinos and E · Vecinos a plena luz

The two blends add nothing new. D uses B's fonts, icons and emoji plus three Open Peeps people (outline and clothes
in B's blue and yellow); its font licence texts are in `d/fonts/`. E uses C's Newsreader (roman only), Instrument
Sans, Tabler icons and four Open Peeps people; its font licence texts are in `e/fonts/`.

No third-party logo or trademark is drawn anywhere; "Google" and "ChatGPT" appear only as words, as on the live page.
