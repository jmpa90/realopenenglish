# The landing's first paint (14 Dec 2026)

Before this change `index.html` showed «Cargando…» until about forty scripts and four content files had arrived, and
«Esta página necesita JavaScript» to anything that does not run them. On a phone in the lab (Lighthouse 12, mobile
preset) the landing appeared at 5.0 s (LCP) and the swap from «Cargando…» to the landing was a layout shift of 0.92
(CLS; 0.1 is the limit Google calls good). Link previews, crawlers that do not run scripts, and a slow connection saw
an empty page.

## What it does now

Static rendering with progressive enhancement, the standard pattern for a client-rendered app's entry page
(web.dev, [Rendering on the Web](https://web.dev/articles/rendering-on-the-web), «static rendering» and
«rehydration»; MDN, [Progressive enhancement](https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement)):

- **The landing is in `index.html` as plain HTML**, between the markers `<!-- first paint … -->` and
  `<!-- /first paint -->` inside `<main id="view" data-v="landing">`: the heading, the main button, the three reasons,
  a few topics and the blog, as links to the public pages (`tools/site/`). It is the output of `views.landing` in
  `js/app/landing.js`, word for word: `node tests/shell.test.js --write` writes it, and `node tests/shell.test.js`
  (CI, «Page logic tests») fails when the two differ. **Change the landing in `js/app/landing.js`, then run
  `--write`.** The markup it draws assumes «Continuar con Google» is on, as it is in production.
- **The app adopts it** (`js/app/boot.js`, `ui.adopt` in `js/app/render.js`): the nodes on the screen are kept (only
  «Cargando…» goes, and the Google button and its line where Google is not offered), so nothing is painted again, the
  scroll and the focus stay, and the tap guard does not swallow a tap. Drawn over in place instead (`render(true)`)
  when the first paint was hidden or differs (`?login=error`). It waits for `/auth/providers` (asked with the
  lessons, 2 s at most) so that the Google button is drawn once. A tap on «Empezar ahora» before the lessons are read
  is kept (`ui.startSoon`) and the first run starts as soon as they are in; «Continuar con Google» likewise
  (`ui.loginSoon`).
- **`js/shell.js`** (in the head, before the page is read; a file, not an inline script, for the CSP) sets
  `data-boot` on `<html>`: `app` for anyone the app does not greet with the landing (a profile, a first run or a class
  left half-way on this phone, an account's cookie, the icon on the home screen, `?semana=`, `?empezar=`, `?login=`):
  they see «Cargando…» as before, never the landing for a moment before their own screen. `nog` where the app never
  offers Google (the browsers of WhatsApp, Instagram, Facebook; the icon on an iPhone): the Google button of the
  first paint is hidden there, so it does not vanish under the reader's eyes. The test compares its in-app test with
  `js/pwa-logic.js`, `inAppBrowser`. It only reads `localStorage` and the cookie; it writes nothing.
- **The app's scripts are `defer`red**: same order, same single scope, run before `DOMContentLoaded` as before, but
  they no longer hold the first paint.
- **Font fallbacks with metrics**: `"Lexend fallback"` and `"Bricolage Grotesque fallback"` are the system's Arial
  scaled to each font (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`), so the swap to the
  web font moves no line (web.dev, [CSS size-adjust for @font-face](https://web.dev/articles/css-size-adjust); the
  method of `next/font` and `fontaine`). The numbers come from the font files with fontTools (average advance over the
  landing's own words; the headings against Arial Bold at weight 800). On a phone without Arial (Android) the
  `local()` face is missing and the stack goes on to `system-ui` as before.
- **Without JavaScript** the landing reads whole except its buttons and the animation, and a note says the classes
  need JavaScript, with links to the topics and the blog.

Nothing else changed: the first run, the guest and account paths, the PWA's shell (it reads the scripts from
`index.html`, `js/shell.js` included), the CSP (no inline script; `infra/test_site.py`), no cookie and no third party.

## Numbers (lab, Lighthouse 12.8, simulated throttling)

Both versions served by `tests/local_server.py` (Google on) on the same Linux machine, Lighthouse's Chromium; median
of three runs. The local server does not compress (production sends Brotli), so absolute times are pessimistic; the
comparison is what counts.

| | Phone before | Phone after | Desktop before | Desktop after |
|---|---|---|---|---|
| Performance | 41 | 87 | 70 | 99 |
| First Contentful Paint | 3.9 s | 1.5 s | 0.7 s | 0.4 s |
| Largest Contentful Paint | 8.1 s | 3.9 s | 1.5 s | 0.9 s |
| Cumulative Layout Shift | 0.922 | 0 | 0.823 | 0.016 |
| Total Blocking Time | 120 ms | 60 ms | 0 ms | 0 ms |
| Accessibility, Best practices, SEO | 100, 100, 100 | 100, 100, 100 | 100, 100, 100 | 100, 100, 100 |

Unthrottled, the largest paint is the first one (56 ms, the heading and the lead), where it was 149 ms after
«Cargando…». The published site before the change measured 47 on a phone (LCP 5.0 s, CLS 0.92) and 32 on a desktop.
