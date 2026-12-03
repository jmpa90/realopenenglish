# Open decisions for the owner

Status: 3 Dec 2026. Every decision that is the owner's, with options, a recommended default, and what waits on
it. The recommended option is listed first. When one is answered it goes into the decisions log
(`docs/decisions.md`) and leaves this list (methodology, section 10).

The content plan (`docs/content-plan.md`) keeps its own short list of teaching decisions and real tests. They
are not repeated here; D15 points at them.

"Default after 48 h" says whether the recommended option may be applied if he does not answer. "Waits" means it
never is: it involves money, data, the shared AWS account, opening access or learners' privacy, or it is part
of the plan the owner asked to agree before anything is built (stack, language, pipeline).

## Ask first

These five unblock the foundation phase. Ready to send, in Spanish, as one batch:

```
1. ¿Con qué construimos la página? (D1)
   a) Astro + Svelte, sitio estático (recomendado)  b) SvelteKit  c) Sin framework  d) Next.js/React
2. ¿En qué lenguaje queda el servidor? (D2)
   a) Todo en TypeScript, reescribiendo ahora el servicio de cuentas (recomendado)
   b) Dejar el servicio de cuentas en Python y el resto en TypeScript
   c) Todo el servidor en Python (lo ya escrito se queda; la lógica de las clases existe dos veces)
3. ¿Creo una copia de pruebas del sitio en AWS (costo esperado: cero) para probar cada cambio en tu
   celular antes de publicarlo? (D4)   a) Sí (recomendado)  b) No
4. Cuando un cambio pasa todas las pruebas, ¿se publica solo o esperas dar el visto bueno? (D5)
   a) Solo, salvo los cambios que marque para ti (recomendado)  b) Siempre con tu visto bueno
5. ¿Qué celular y navegador usa cada alumno, y tienen la app de ChatGPT? (D14)
```

## At a glance

| # | Decision | Recommended | Needed by | Default after 48 h |
|---|---|---|---|---|
| D1 | Front-end stack | Astro 7 static with Svelte 5 | Phase 1 | Waits (the plan) |
| D2 | Backend language | TypeScript throughout; port the account service now | Phase 1 | Waits (the plan) |
| D3 | Branch protection | Guard in the deploy workflow now; GitHub Pro before outsiders are invited | Phase 1; again at phase 6 | Yes for the free guard; the paid plan waits |
| D4 | Staging and previews | Create both | Phase 1 | Waits (new infrastructure in the shared account) |
| D5 | How production deploys are released | Automatic after staging passes, except lines marked for the owner | Phase 1 | Waits (the plan) |
| D6 | How learners sign in | Google plus personal invitation links | Phase 3 | Waits |
| D7 | Public name and domain | Working name chosen ("Ya Entendí", `yaentendi.cl`); register it before sign-in goes live | Phase 3 | Waits |
| D8 | CloudFront pricing | Stay on pay-as-you-go | Phase 6 | Yes (no change) |
| D9 | What is measured | A short list of first-party events; no third parties | Phase 3 | Waits |
| D10 | Data model and who sees learners' records | New table by record; the owner sees a learner's content only with that learner's yes | Phase 3 | Waits |
| D11 | Where the English voice comes from | The phone's own voices for now; decide again with diagnostic data | End of phase 1 | Yes (no spend) |
| D12 | Paying for device testing | No; use the learners' phones and the diagnostic page | End of phase 1 | Yes (no spend) |
| D13 | Voice of replies to the learner's issues | Signed as the project's assistant; close after seven quiet days | Phase 0 | Yes |
| D14 | Which phones and browsers must work | The learners' own, once known | Phase 0 | A fact to supply |
| D15 | Human reading of lessons; the content plan's open points | Owner reads one lesson per topic for the first topics; accept the plan's defaults | Phase 4; the plan's tests in phase 2 | Yes |
| D16 | Privacy and legal position | Adults only; plain privacy page; no recordings off the phone; lawyer before that changes | Phase 3 | Waits |
| D17 | Delay before a default applies | 48 hours | Phase 0 | Yes |
| D18 | The proof of concept during the build | Keep it live, fixes only, until cutover at the end of phase 2 | Phase 0 | Yes |
| D19 | When to start the ChatGPT plugin | After its study reports and after phase 2 | Phase 5's gate | Waits |
| D20 | Scope and audience of the first release | Family and friends by invitation; only reviewed topics live | Phase 4 | Waits |
| D21 | Alarms and cost alert | E-mail alarms and an alert at US$5 a month | Phase 6 | Waits (needs his address) |

## The decisions

### D1. Front-end stack
- **Options:** (a) Astro 7 building a static site, Svelte 5 for interactive parts; (b) SvelteKit 3, static;
  (c) no framework: plain pages, TypeScript modules, web components; (d) Next.js 16 with React 19.
- **Recommended:** (a). Real pages with small scripts suit phones and older users; one page per file and a
  framework-free logic package suit many agents; the lesson files get a built-in check.
- **Best argument against:** it adds a fast-changing toolchain to a two-user product; (c) would have almost
  nothing to upgrade. See `architecture-options.md`, section 6.
- **Blocks:** phase 1 entirely.

### D2. Backend language
- **Options:** (a) TypeScript for everything that ships, rewriting the 280-line account service now under
  tests that the current one also passes; (b) keep the Python account service, TypeScript for the rest;
  (c) Python on the server throughout, including the plugin.
- **Recommended:** (a). The lesson logic must run on the phone in any case, and the plugin needs the same
  logic on the server; one language means one copy. No account exists yet, so this is the cheapest moment.
- **Best argument against:** everything written on the server side so far is Python (the account service, the
  content validator, the plugin prototype), OpenAI's plugin examples are Python, and the owner reads it. (a)
  rewrites working sign-in code for no visible gain.
- **If (c):** shared behaviour is kept equal in two languages by test vectors, as a standing rule.
- **Blocks:** phase 1 structure; the data work in phase 3. Staying on DynamoDB is recommended either way.
- **Worth doing first:** read the plugin study's findings; it is the main consumer of server-side logic.

### D3. Branch protection
- **Options:** (a) keep the rule as a convention plus a free guard: the deploy refuses commits that did not
  come through a checked pull request; (b) GitHub Pro for the owner's account, with protection applied to
  administrators too; (c) make the repository public.
- **Recommended:** (a) now, (b) before anyone outside the family is invited. (c) is not recommended: lessons,
  issues and plans would be public.
- **Blocks:** nothing immediately. Without (b), "nobody pushes to `main`" is a promise, not a lock.
- **Note:** GitHub refused protection for this repository today. The price of Pro was not confirmed.

### D4. Staging and previews
- **Options:** (a) a second copy of the site stack for staging, plus a preview address for every pull
  request; (b) staging only; (c) neither: check after it is live.
- **Recommended:** (a). The owner reviews on a phone; an address to open is the cheapest check there is.
  Expected cost: zero when idle, cents in use.
- **Blocks:** the pipeline in phase 1; the owner's look at any visible change.
- **Why it waits for him:** it creates resources in the AWS account shared with the game, and a second role
  for GitHub.

### D5. How production deploys are released
- **Options:** (a) automatic once staging passes, except lines the coordinator marks as needing the owner
  (anything that changes what a learner sees or how a lesson teaches, and everything in the methodology's
  section 13); (b) every production deploy waits for the owner's tap; (c) fully automatic.
- **Recommended:** (a). (b) makes the owner the bottleneck for typo fixes; (c) lets product changes go live
  unseen.
- **Blocks:** the deploy workflow's design in phase 1.

### D6. How learners sign in
- **Options:** (a) Google, plus a personal invitation link the owner sends for those who do not use Google;
  (b) Google only; (c) add a code by e-mail (needs a domain and a mail service first).
- **Recommended:** (a). One tap, nothing to remember, fits growth by invitation.
- **Blocks:** phase 3. Also needs from the owner: creating the Google client and storing its secret
  (`docs/google-login.md`), and saying when sign-in is switched on.
- **Related:** how long a session lasts. Recommended: long, renewed on use; being signed out is the worst
  outcome for the older learner.

### D7. Public name and domain
- **Status:** partly decided on 3 Dec 2026: working name "Ya Entendí" with `yaentendi.cl`, not final, nothing
  registered (`docs/decisions.md`).
- **Still open:** whether and when to register the domain, where, and when the name becomes final.
- **Recommended:** register before sign-in is switched on (phase 3), not at phase 6: the name appears in the
  Google consent screen, the sign-in redirect address, the installed app's name and icon, the privacy page
  and the plugin's listing, and each is rework if it changes later.
- **Blocks:** the Google client's final settings; phase 6.
- **Cost:** the yearly fee for a `.cl` domain (not looked up), plus about US$0.50 a month for DNS on
  pay-as-you-go.

### D8. CloudFront pricing
- **Options:** (a) stay on pay-as-you-go (free allowance of 1 TB and 10 million requests a month); (b) move
  the distribution to the "Free" flat-rate plan (US$0, no overage charges ever, DNS included, but at most five
  routing rules, no access logs, and three such plans per AWS account, which the game may want).
- **Recommended:** (a) for now. Revisit when a domain is attached: (b) would then cover the DNS fee and cap
  the bill at zero whatever happens.
- **Blocks:** nothing.

### D9. What is measured
- **Options:** (a) a short written list of first-party events (class started and finished, step reached,
  voice or microphone unavailable, hand-off opened, page error), stored with the account, expiring after a
  fixed time, listed on the privacy page; (b) nothing beyond the learner's own records; (c) a third-party
  analytics service.
- **Recommended:** (a). It answers the owner's real questions (does the microphone work on their phones,
  where do they stop) without any third party. (c) is not recommended.
- **Blocks:** the events part of phase 3; the privacy page.

### D10. Data model, and who sees a learner's records
- **Options, storage:** (a) a new DynamoDB table with one item per record, the old one-blob table kept until
  he says to remove it; (b) keep one blob per learner.
- **Options, visibility:** (a) the owner sees technical events for everyone, and a learner's own content
  (phrases, notes, moments) only if that learner has switched sharing on; (b) the owner sees everything;
  (c) the owner sees nothing personal.
- **Recommended:** (a) and (a). Records can be analysed and merged across devices. The content plan already
  takes the same line on visibility: sharing is the learner's switch, off by default.
- **Blocks:** phase 3. Creating a table is new infrastructure; removing the old one is deletion.

### D11. Where the English voice comes from
- **Options:** (a) the phone's own voices, as the content spec assumes, measured by the diagnostic page;
  (b) audio files generated ahead of time for every phrase and option (Amazon Polly lists US$16 per million
  characters for neural voices and US$30 for generative ones, [pricing](https://aws.amazon.com/polly/pricing/);
  the whole planned content is far below one million characters, but typed names could not be covered);
  (c) recorded by a person.
- **Recommended:** (a) for now, and decide again at the end of phase 1 with the diagnostics from the real
  phones. The voice sits behind an interface so that changing the source does not touch a lesson.
- **Blocks:** nothing now; possibly phase 2 if the phones' voices are poor.

### D12. Paying for device testing
- **Options:** (a) no: the learners' phones, the diagnostic page and a five-minute check by a person at each
  gate; (b) a cloud of real phones (AWS Device Farm lists US$0.17 per device minute after a free trial; other
  services exist outside AWS).
- **Recommended:** (a). A device cloud cannot speak or listen like a learner, which is the part that matters.
- **Blocks:** nothing.

### D13. Voice of replies to the learner's issues
- **Options:** (a) replies signed as the project's assistant, so she knows it is not her partner typing;
  (b) unsigned; (c) the owner answers himself from drafts.
- **Recommended:** (a), in Spanish, informal, and closing an issue seven days after a fix if she has not
  replied, with a note that answering reopens it.
- **Blocks:** issue handling from now on.

### D14. Which phones and browsers must work
- **Needed:** each learner's phone model, browser, and whether the ChatGPT app is installed and its voice has
  been used. Recommended policy once known: those phones are the reference; everything else is best effort.
- **Blocks:** every statement about speech; test priorities; the design's smallest width.

### D15. Human reading of lessons, and the open pedagogy points
- **Options, reading:** (a) the owner reads one lesson per topic on the preview for the first topics, then
  says when to stop; (b) he reads everything; (c) agents only.
- **Recommended:** (a).
- **Teaching:** the content plan settles the debate papers and leaves four decisions to the owner (which
  topics get twelve sessions, whether he asks the learners to share progress, whether a recording may ever
  leave the phone, what to do if ChatGPT's voice disobeys) and eight assumptions that only a real test can
  settle. Recommended: accept the plan's defaults now, run its tests in phase 2, and revisit after watching
  both learners.
- **Blocks:** phase 4's rhythm; nothing in phase 1.

### D16. Privacy and legal position
- **Options:** (a) adults only; a plain-Spanish privacy page listing everything stored and measured;
  recordings stay on the phone; a lawyer is consulted before any recording or voice analysis leaves a phone;
  (b) the same, with a lawyer consulted before the first release; (c) allow server recordings with consent.
- **Recommended:** (a). The new Chilean law now applies from 15 Oct 2027 and treats the voice as sensitive
  data; the habits paper lists the questions for a lawyer.
- **Blocks:** phase 3's privacy page; anything involving recordings.

### D17. Delay before a default applies
- **Options:** (a) 48 hours, as in the game project; (b) 24 hours; (c) defaults never apply.
- **Recommended:** (a), and never for decisions marked "waits".
- **Blocks:** how this list itself is worked.

### D18. The proof of concept during the build
- **Options:** (a) keep it live at the current address, fixes only, until the new site replaces it at the end
  of phase 2; (b) replace it early with a "coming soon" page; (c) keep improving it in parallel.
- **Recommended:** (a). The learners keep something to use, and (c) would split attention.
- **Blocks:** nothing; sets expectations for the learner's issues about the current page.

### D19. When to start the ChatGPT plugin
- **Options:** (a) after its study reports and after phase 2 proves the lesson; (b) now, in parallel; (c) not
  planned.
- **Recommended:** (a). The pages read today do not say whether a plugin reaches voice mode or free plans,
  which is the whole reason to want one.
- **Blocks:** nothing in the first release. The architecture keeps `/mcp` and the shared logic ready.

### D20. Scope and audience of the first release
- **Options, audience:** (a) family and friends by invitation; (b) open to anyone with the address.
- **Options, content:** (a) only topics whose lessons passed both language reviews are live, starting with
  the four twelve-session topics and the learners' own; the rest show as "pronto"; (b) everything written is
  live; (c) only the learners' topics.
- **Recommended:** (a) and (a). 114 lessons are being written tonight; written is not reviewed.
- **Blocks:** phase 4's exit; phase 6.

### D21. Alarms and cost alert
- **Options:** (a) e-mail alarms on errors and an AWS budget alert at US$5 a month; (b) another threshold;
  (c) none.
- **Recommended:** (a). Needs the address to send to.
- **Blocks:** phase 6.

## Not asked: the coordinator decides these

So that the owner knows what he is not being bothered with. He can overrule any of them.

- Tools inside the chosen stack: test runners, linter, the Node version, how the build is wired.
- File and package layout, naming, the import rules between packages.
- Which agent, model and effort for each task; how many lines run in parallel.
- The order of work inside a phase.
- Bug fixes that do not change what the product does.
- Rolling back a bad deploy.
