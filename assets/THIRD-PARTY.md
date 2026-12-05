# What the page's look is built on (design D, "Día claro con vecinos")

Everything is served from our own bucket; nothing is loaded from another server. Licence texts are in
`assets/licences/` and beside the fonts.

| What | Where | Source | Licence |
|---|---|---|---|
| Headings and English | `assets/fonts/bricolage-grotesque-wght.woff2` | Bricolage Grotesque (`@fontsource-variable/bricolage-grotesque` 5.3.0), Latin subset, weights 600–800 | SIL OFL 1.1 (`assets/fonts/OFL-BricolageGrotesque.txt`) |
| Text | `assets/fonts/lexend-wght.woff2` | Lexend (`@fontsource-variable/lexend` 5.3.0), Latin subset, weights 400–600 | SIL OFL 1.1 (`assets/fonts/OFL-Lexend.txt`) |
| Icons | the `<svg>` symbols at the top of `index.html` | Lucide (`lucide-static` 1.87.0) | ISC (`assets/licences/ISC-Lucide.txt`) |
| People | `assets/people/*.svg` | Open Peeps by Pablo Stanley, composed with `@opeepsfun/open-peeps` 1.0.6; colours ours | CC0 1.0 / MIT (`assets/licences/CC0-Open-Peeps.txt`) |
| People in the emails | `assets/email/*.png` | the three `assets/people/*.svg` drawn at 192×232 on a light plate (Chromium screenshot; docs/email.md) | CC0 1.0 / MIT, as above |
| Pictures on the landing | `assets/emoji/*.svg` | Fluent Emoji Flat (`@iconify-json/fluent-emoji-flat` 1.2.6) | MIT (`assets/licences/MIT-Fluent-Emoji.txt`) |
| Colours | the tokens in `index.html` | Radix Colors 3.0.0 steps (indigo, slate, amber, sky, grass, tomato) | MIT (`assets/licences/MIT-Radix-Colors.txt`) |
| Animals | `assets/avatars/` | drawn for this site | ours |
| Sound effects | `assets/sounds/` | synthesised for this site by `tools/sounds/render.py` (no recordings or samples) | ours |

How the pieces were built (subsetting, composing the people): `preview/v3/src/build.js`.
