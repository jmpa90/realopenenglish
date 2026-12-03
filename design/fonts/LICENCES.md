# Fonts in this folder

All four families are licensed under the SIL Open Font License 1.1, which allows self-hosting, subsetting and
bundling with a product, free of charge. The files are the Latin subsets (variable weight) published by the
Fontsource project on npm; nothing here is loaded from a third-party server.

| Family | Files | Used by | Copyright | Licence |
|---|---|---|---|---|
| Literata | `literata-latin-wght-{normal,italic}.woff2` | Direction A | The Literata Project Authors (github.com/googlefonts/literata) | OFL 1.1 |
| Atkinson Hyperlegible Next | `atkinson-hyperlegible-next-latin-wght-{normal,italic}.woff2` | Direction A | Braille Institute of America | OFL 1.1 |
| Lexend | `lexend-latin-wght-normal.woff2` | Direction B | The Lexend Project Authors (github.com/googlefonts/lexend) | OFL 1.1 |
| Bricolage Grotesque | `bricolage-grotesque-latin-wght-normal.woff2` | Direction C | The Bricolage Grotesque Project Authors (github.com/ateliertriay/bricolage) | OFL 1.1 |
| Nunito | `nunito-latin-wght-{normal,italic}.woff2` | Direction C | The Nunito Project Authors (github.com/googlefonts/nunito) | OFL 1.1 |

Source packages: `@fontsource-variable/literata`, `@fontsource-variable/atkinson-hyperlegible-next`,
`@fontsource-variable/lexend`, `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/nunito`.
The real build must ship the full OFL text with the fonts (each package carries it as `LICENSE`).

The Latin subset covers Spanish (á é í ó ú ü ñ ¿ ¡ « »). It does not cover languages outside Western Europe.
