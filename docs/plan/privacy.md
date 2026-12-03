# Privacy: where learners' data goes

Status: inventory and draft, 3 Dec 2026. Written after the independent review found that the plan's privacy
section was wrong in one place and silent in three. This file lists every place a learner's data goes today
and in the plan, drafts the notice a learner would read, and lists what a lawyer in Chile has to answer.

**Nothing here is legal advice, and nothing here is decided.** The wording learners see, what is collected and
who may see it are the owner's (methodology, section 13). Sources: the code on `main` (`index.html`,
`backend/app.py`, `infra/site.yaml`), `docs/content-plan.md`, and the legal notes already gathered in
`docs/debate/habits-and-progress.md`.

## 1. What matters most

Four facts the plan did not state plainly before:

1. **A learner's voice already leaves the phone.** When the microphone step runs, the browser, not the site,
   sends the audio to its maker's recognition service: Google for Chrome, Apple for Safari. No phone browser
   offers the on-device mode ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API),
   MDN compatibility data 8.1.11). The site receives only the text. "Recordings stay on the phone" is true of
   recordings the site makes; it is not true of the microphone step.
2. **The hand-off sends personal text to OpenAI.** Today's page puts the learner's name, level, up to 300
   characters of what they wrote about themselves, notes from earlier classes and the day's sentences into a
   `chatgpt.com/?q=` address and into the clipboard. The planned version sends the name, the facts chosen in
   the lesson, the last class with its note, and a line about the week.
3. **AI agents read what a learner writes to us.** Issues and screenshots are read by the coordinator and its
   agents, so they are processed by the AI provider (Anthropic), in addition to GitHub.
4. **Everything is stored and processed in the United States** (AWS in Ohio; Google, Apple, OpenAI, GitHub and
   Anthropic), for learners in Chile.

## 2. Inventory

"Today" is the proof of concept as deployed. "Planned" is the content plan and this plan. "Owner (technical)"
means the owner can open it as administrator of the AWS account, whatever the product shows him.

| # | What | Where it goes | Who can see it | How it is deleted | What the learner is told, and when they agree |
|---|---|---|---|---|---|
| 1 | **Account**, today (sign-in not yet switched on): Google's id for the person, first name, e-mail if Google verified it, creation date | DynamoDB, Ohio. Google learns that the person signed in to this site | The learner; owner (technical); AWS as host | "Eliminar cuenta" removes the account and its sign-in link at once. Backups keep it up to 35 days (point-in-time recovery) | Today: nothing beyond Google's own screen. **Needed:** the notice before the Google button |
| 2 | **Session**: a signed cookie holding the account id, 30 days; a flag cookie; a 10-minute sign-in cookie | The learner's browser | Only the browser and the site | Signing out, or expiry | Nothing today. These are needed for the site to work; whether a cookie line is required is for the lawyer |
| 3 | **Profile**, today: name, level, a free text about themselves, sentences from past classes, what the tutor said (pasted, up to 600 characters), a plan for the weekend | Signed in: one item in DynamoDB. Guest: the browser's storage only | Signed in: the learner; owner (technical). Guest: nobody else | Signed in: with the account. Guest: the "borrar" button, or clearing the browser; Safari may clear it by itself | Guest: a line says it stays on this phone. Signed in: nothing. **Needed:** the notice |
| 4 | **Records**, planned: the starting "door"; seven settings; answers chosen in lessons, including **names of the learner's people and pets**; their phrases; classes finished; what was recalled; checkpoint results; daily contact (kind, how much was understood, an optional title); moments (date, optional "where"); the time they plan to study; avatar choices | DynamoDB, Ohio, one item each | The learner. The owner sees content **only if the learner turns sharing on** (content plan, section 9); owner (technical) regardless | One item at a time under "Lo que sé de ti"; all with the account; backups up to 35 days | The notice, at account creation. Sharing: its own switch, off by default |
| 5 | **Text that matched no topic**, planned: what the learner typed about their interests when nothing matched, "kept for the owner" (content plan, section 11) | DynamoDB | The owner, by design | With the account | **Conflict to settle:** this is the owner reading a learner's free text without the sharing switch. Either say so on that screen or keep only the unmatched words |
| 6 | **Guest moving into an account**: at the first sign-in the guest profile is uploaded | Browser to DynamoDB | As rows 3 and 4 | As rows 3 and 4 | Today: silent. **Needed:** one sentence at that moment |
| 7 | **Voice during the microphone step** | From the browser to its maker: Google (Chrome), Apple (Safari). Not to the site | Google or Apple, under their terms, which we do not control and have not read. The site gets the text, shows it ("Escuché: …") and does not store it | Not ours to delete | Today: only the browser's microphone prompt. **Needed:** a sentence before the first use, naming who hears it, and "Lo dije en voz alta" offered as an equal choice |
| 8 | **Text read aloud**: phrases, which can include the learner's name and their people's names | The phone's own voices. Some browsers use a network voice | Possibly the browser's maker | Not stored by us | Mention once in the notice |
| 9 | **Hand-off to ChatGPT**: see fact 2 above | In an address opened at `chatgpt.com` and in the clipboard; then in the learner's own ChatGPT account. The spoken class that follows is between the learner and OpenAI | OpenAI, under the learner's own account and settings. Addresses are also the kind of thing browsers and servers keep in histories and logs | In the learner's ChatGPT history, by them. Not by us | Today: a button, no explanation. **Needed:** before the first hand-off, show the exact text and say it goes to OpenAI. What the text may contain is the owner's decision (D24) |
| 10 | **Tutor's note pasted back**: which phrases were understood, a comment, up to 300 characters of raw text; or two taps if nothing is pasted | DynamoDB | As row 4. It may contain whatever ChatGPT wrote | As row 4 | Shown where it is pasted: "esto se guarda en tu cuenta" |
| 11 | **Recordings of the learner's voice**, planned: three phrases after session 1 and at each checkpoint | The phone only | The learner. If they choose to send the files to the owner, that happens outside the site | Deleted in the site, or with the browser's data; Safari may clear it | A separate, optional yes before the first recording; never uploaded |
| 12 | **Issues written by a learner**: text and screenshots, which can show a name, an e-mail, other apps | GitHub (private repository), then read by AI agents | The owner; anyone with access to the repository, **which today includes the learner herself and therefore every plan and paper about the learners**; GitHub; the AI provider | The owner can delete an issue. What the AI provider keeps follows the owner's plan with it, not checked | Nothing today. **Needed:** a line on the report form. See D23 and D25 |
| 13 | **In-site "Avisar un problema"**, planned: the learner's message and the phone's capabilities | The site's server, which files a GitHub issue | As row 12, without the learner needing a GitHub account | As row 12 | A line under the button: who reads it, and that an AI assistant helps answer |
| 14 | **Phone check page**, phase 0: phone and browser, voices installed, whether the microphone is offered, what was heard for five test phrases | Nothing is sent by the page. The learner shares the result with the owner from the phone's share menu | The owner; the messaging app used | In that app | Said on the page: "nada se envía solo" |
| 15 | **Events**, planned: class started and finished, step reached, voice or microphone unavailable, hand-off opened, a page error. No free text, no audio | DynamoDB, with the account | Owner (it is why they exist) | With the account; expire after 12 months (D9) | Listed in the notice. A guest sends none |
| 16 | **Logs**: the function's logs hold request times and errors, not profiles. The distribution keeps no access logs | CloudWatch, Ohio | Owner (technical); agents only when the owner signs in for them | Today they never expire. **Change:** 30 days | Not mentioned to learners unless the lawyer says otherwise |
| 17 | **The owner's analysis**: an export of the table, read in a notebook | S3, then the owner's computer | The owner | By him | Covered by the sharing switch. Without it, only events |
| 18 | **Papers about the learners** in this repository: ages, relationships, what each finds hard | GitHub; read by AI agents | As row 12 | By editing the repository | They are family and have not been asked. Worth a conversation, and a reason not to give learners access to the repository |

Not present, today or planned: advertising, trackers, third-party analytics, fonts or scripts from other
servers (checked: the page loads nothing external), e-mails sent by the site, any score of the learner's voice.

## 3. Draft notice for learners

A draft for the owner and a lawyer to correct. Short on purpose: one screen, large type, no legal terms. Text
in square brackets depends on decisions still open.

```
Tu privacidad, en simple

Ya Entendí es gratis y no tiene publicidad. No vendemos ni compartimos tus datos para hacer negocios.
Esta página es para personas adultas.

Qué guardamos
Tu nombre, las respuestas que eliges en las clases, tus frases, tus avances y lo que anotas.
Si entras con Google, también tu correo.

Dónde queda
En servidores de Amazon en Estados Unidos. Si pruebas sin cuenta, queda solo en este teléfono
y se puede borrar si pasas varios días sin entrar.

Quién lo puede ver
Tú. [Nombre], que hizo esta página, puede ver datos técnicos (por ejemplo, si falló el micrófono).
Tus frases y tus avances los ve solo si tú activas "Compartir mi avance".

Tu voz
Cuando tocas el micrófono, tu teléfono envía tu voz a Google o a Apple para convertirla en texto.
Nosotros no recibimos ni guardamos tu voz, solo el texto. Si prefieres no usar el micrófono,
toca "Lo dije en voz alta": la clase sigue igual.
Si grabas tus frases para escucharte después, esa grabación queda solo en tu teléfono.

Tu clase con ChatGPT
Si eliges seguir con tu profe en ChatGPT, le enviamos un texto con tu nombre, tu tema y tus frases
del día. Antes de enviarlo te lo mostramos. Desde ahí, esa conversación es entre tú y ChatGPT.

Si nos avisas de un problema
Tu mensaje lo leemos nosotros y un asistente de inteligencia artificial que nos ayuda a responder.

Cómo borrar
En "Lo que sé de ti" puedes borrar cada cosa. En "Ajustes" puedes eliminar tu cuenta completa.
Las copias de seguridad se borran solas en 35 días.

Dudas
Escríbele a [nombre y contacto].
```

How it would be used: shown in full before an account is created; the voice paragraph again, alone, before
the first microphone use; the ChatGPT paragraph again before the first hand-off, with the exact text; the
recording paragraph before the first recording. Each of those three is a separate yes that can be withdrawn.

For phase 0, before the two learners do the tests, the owner tells them the voice and ChatGPT paragraphs in
his own words. They are family, but they are also the first people this product asks.

## 4. For a lawyer in Chile

Listed, not decided. The law in force today is Ley 19.628; Ley 21.719 applies from 15 Oct 2027 (Ley 21.855).
The articles cited are those already noted in `docs/debate/habits-and-progress.md`, section 3.

1. **Who is responsible.** Is the owner, a private person running a free site for family and friends, a data
   controller, or is this a personal activity outside the law (art. 1)? Does the answer change when the first
   person outside the family is invited?
2. **The voice.** When the browser sends a learner's speech to Google or Apple for recognition, is that the
   site's processing of sensitive or biometric data (arts. 2 g, 16 ter), the browser maker's, or the
   learner's own act? What must the site say, and is naming the company and offering a path without the
   microphone enough?
3. **The hand-off.** When the site prepares a text with the learner's name and facts and the learner sends it
   to ChatGPT, is the site communicating data to OpenAI, or only helping the learner do so? Does putting it
   in an address rather than a pasted message change anything?
4. **Transfers abroad** (arts. 27 and 28): storage in the United States; Google, Apple, OpenAI, GitHub and the
   AI provider as recipients. What basis and what wording does each need?
5. **AI agents as readers.** Learners' reports are read by AI agents run by a third company. Is that company a
   processor needing a contract, and must learners be told by name?
6. **Other people's names.** From session 5 learners name relatives and pets in their phrases. Does storing a
   relative's first name and a sentence about them need anything from that relative?
7. **Consent.** What form must it take for ordinary data and for the voice: a tap, a written yes? May the
   notice be this short? How is withdrawal recorded?
8. **The owner seeing a relative's progress.** Is the sharing switch sufficient? Is the unmatched-interest
   text (row 5) acceptable without it?
9. **Minors.** Is "adults only" on the first screen enough, or must age be checked (art. 16 quáter)?
10. **Recordings.** If a recording ever left the phone, to the owner or to a scoring service, what would be
    required? (The plan's answer for now is that none does.)
11. **Rights and time limits.** Access, correction, deletion and a copy of one's data: what must exist
    beyond "borrar" and "eliminar cuenta", within what time, and do 35 days of backups comply?
12. **How long to keep things**: events, logs, accounts nobody uses.
13. **If data is exposed**: whom to tell, and how fast.
14. **Before October 2027**: what Ley 19.628 already requires of a site like this today.
15. **The plugin**, if it is built: the site would hand class content and progress to OpenAI at the learner's
    request, through a sign-in. Anything beyond question 3?

## 5. What the plan changes because of this

- The microphone step gets its own sentence and an equal alternative, before first use (phase 2; in phase 0
  the owner says it aloud).
- The hand-off shows its text before it is sent and carries only what the owner has agreed (D24). Copying
  stays available beside the link, and becomes the main path if the link proves unreliable in phase 0.
- What AI agents may read is written down (D23): what a learner sends as a report, yes; learners' records in
  the database, never without the owner and that learner.
- Learners report problems from inside the site (D25), so that they do not need access to a repository that
  holds papers about them.
- Log retention is set to 30 days; events to 12 months (D9).
- The privacy position (D16) is settled before phase 2, not at phase 3: the first lesson view already uses
  the microphone and the hand-off.
- Agents' standing rule 6 and the methodology's section 13 are reworded to match what really happens.

## 6. Not verified

- Google's and Apple's own terms for speech sent by the browser, and how long either keeps it.
- Whether Safari on current iPhones recognises speech on the device.
- What the AI provider retains of what agents read, under the owner's plan.
- OpenAI's handling of text that arrives in an address.
- Every legal statement above: they are questions, drawn from one debate paper's reading of the laws.
