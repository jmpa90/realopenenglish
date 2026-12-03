# Open decisions for the owner

Status: 3 Dec 2026, rewritten after the independent review: shorter, and in the order they are needed. Each
decision is four lines: the recommended answer first, the alternatives, what it blocks. Background is in the
linked files. Answers go into `docs/decisions.md`.

**(waits)** means no default is ever applied: it involves money, data, the AWS account, opening access,
learners' privacy, or the plan itself. The others take the recommended answer after 48 hours.

Teaching decisions are in the content plan (`docs/content-plan.md`, section 15) and are not repeated here.

## Ready to send: what phase 0 needs

```
1. ¿Hacemos las pruebas con los dos alumnos en sus propios teléfonos? Son unas dos horas tuyas en total.
   Necesito saber qué teléfono y navegador usa cada uno y si tienen la app de ChatGPT. (D14)
2. Antes de probar, ¿les cuentas tú que el micrófono envía su voz a Google o Apple, y que el botón de
   ChatGPT envía su nombre y sus frases a OpenAI? Hay un borrador del aviso en privacy.md. (D16)
3. ¿Qué puede llevar el texto que va a ChatGPT? Recomiendo: nombre de pila, tema, respuestas elegidas y
   frases del día; nada de texto libre. (D24)
4. ¿Gasto unos centavos en Amazon Polly para comparar una voz grabada con la voz del teléfono? (D11)
5. Los avisos de problemas los lee un asistente de IA. ¿Está bien que lea eso, y nada de lo guardado en
   las cuentas? (D23)
```

## Blocks phase 0

**D14. The learners' phones, and two hours with them** (a fact and a favour, not a choice)
Needed: each phone's model and browser, whether ChatGPT's app is installed, and time for the tests.
Without it: every statement about voice and microphone stays a guess.
Blocks: all of phase 0. See `roadmap.md`, phase 0.

**D16. What learners are told, and the privacy position** (waits)
Recommended: adults only; tell both learners aloud before phase 0; adopt the draft notice before phase 2;
a lawyer's reading before anyone beyond the first testers is invited or any recording leaves a phone.
Or: lawyer first; or carry on without a notice (not recommended). See `privacy.md`.

**D24. What the hand-off to ChatGPT may contain** (waits)
Recommended: first name, topic, answers chosen from options, the day's phrases, the last note; no free text;
shown to the learner before the first send; the link first, with copy beside it.
Or: copy and paste only; or as today, which includes up to 300 characters of free text.

**D11. Where the English voice comes from** (waits: costs cents, new AWS service)
Recommended: in phase 0, play the phone's voice and two generated ones to both learners; decide on that.
Or: stay with the phone's voices untested; or record a person.
Blocks: the voice comparison; whether audio files are part of the build.

**D23. What AI agents may read of learners' data** (waits)
Recommended: what a learner sends as a report, yes, and she is told; anything stored in accounts, never
without you and that learner.
Or: no learner text to agents at all, which means you triage every report yourself.

## Blocks phase 1

**D22. A separate AWS account for this project** (waits: an organisation-level act)
Recommended: yes, a new member account; build staging and the new production there; the proof of concept
stays where it is until cutover. Nothing to migrate, because no account data exists yet.
Or: stay in the current account and keep relying on rules. Blocks: where staging is created.

**D1. Front-end stack** (waits: the plan)
Recommended: Astro 7 static site with Svelte 5 for interactive parts.
Or: SvelteKit 3; no framework; Next.js. Best case against: `architecture-options.md`, section 6.
Blocks: phase 1.

**D4. A staging copy of the site** (waits: new infrastructure)
Recommended: yes, one copy, zero cost idle; it is also where you look at work in progress.
Or: none, and check after things are live. A preview per pull request is deferred.
Blocks: the phase 1 pipeline.

**D5. How production releases are approved** (waits: the plan)
Recommended: automatic once staging passes; only changes touching money, data, access or privacy wait for
you; you look at staging once a week.
Or: every release waits for your tap. Blocks: the deploy workflow.

**D3. Branch protection**
Recommended: for now a free guard (the deploy refuses commits that skipped the checks); GitHub Pro before
anyone beyond the first testers is invited (waits: it costs).
Or: Pro now; or make the repository public (not recommended).

Also needed here, decided elsewhere: one design direction (`design/system`), and the content plan's defaults.

## Before phase 2 or 3

**D25. "Avisar un problema" inside the site** (waits: a new credential, a new place data goes)
Recommended: yes; the server files the issue, so learners need no GitHub account and no access to a
repository that holds papers about them. You create one token limited to issues.
Or: keep GitHub templates. Blocks: nothing; shapes phase 2.

**D6. How learners sign in** (waits)
Recommended: Google, plus a personal invitation link you send for those without Google; long sessions.
Or: Google only; or codes by e-mail (needs a domain and a mail service).
Blocks: phase 3. Also yours: creating the Google client, and saying when sign-in is switched on.

**D9. What is measured, and for how long** (waits)
Recommended: a short list of first-party events with the account, kept 12 months; logs kept 30 days;
nothing from guests; no third parties ever.
Or: nothing at all. See `privacy.md`, rows 15 and 16.

**D10. Who sees a learner's records** (waits)
Recommended: you see technical events; a learner's phrases and progress only if they switch sharing on;
text that matched no topic keeps only the unmatched words unless the screen says you will read it.
Or: you see everything, said plainly in the notice.

**D7. Registering the name** (waits: costs)
Working name already chosen: "Ya Entendí", `yaentendi.cl`.
Recommended: register before sign-in goes live, so the sign-in address never changes under real accounts.
Blocks: the Google client's final settings; phase 6.

**D15. A person reading the English**
Recommended: you read one lesson per topic for the first topics; a paid native reader for a sample is your
call (waits: costs).
Or: models only (not recommended: a beginner cannot report wrong English).

**D20. Who is invited, and which topics are live** (waits)
Recommended: family and friends by invitation; only topics that passed both language reviews are live, the
rest show "pronto".
Or: everything written is live.

## Later

**D19 and D2. The ChatGPT plugin, and with it the server's language** (waits)
Recommended: decide after the plugin study and phase 0's ChatGPT results. Until then the Python account
service stays as it is, and no lesson logic is put on the server.
Or: start the plugin now. See `architecture-options.md`, section 7.

**D21. Alarms and a cost alert** (waits: needs your address)
Recommended: e-mail alarms on errors and an alert at US$5 a month, before the first real release.
Or: none.

## Not asked: the coordinator's defaults

You can overrule any of these; otherwise they stand.

- **CloudFront pricing** (was D8): stay on pay-as-you-go; look again when a domain is attached.
- **Paid device testing** (was D12): none; the learners' phones and the check page instead.
- **Replies to learners' reports** (was D13): signed as the project's assistant; closed seven days after a
  fix if nobody answers, with a note that answering reopens it.
- **Unanswered questions** (was D17): the recommended answer after 48 hours, never for "(waits)".
- **The proof of concept during the build** (was D18): stays live, fixes and the phase 0 pages only, until
  the new site replaces it.
- Tools inside the chosen stack, file layout, which agent and model does what, the order of work inside a
  phase, bug fixes that do not change what the product does, reverting a bad deploy.
