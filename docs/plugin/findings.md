# The spoken class as a ChatGPT plugin: findings

*3 Dec 2026. Spike on branch `spike/chatgpt-plugin`. Nothing was deployed, nothing was submitted to OpenAI,
and nothing here was tried inside ChatGPT: I had no ChatGPT account to test with. Every claim about ChatGPT is
a quotation from OpenAI's documentation as fetched today, with its link, or is marked **not documented**.*

## Verdict

**A plugin delivers most of the owner's class, but not the first ten seconds of it.**

| The owner asked for | With a plugin | Evidence |
|---|---|---|
| The tutor knows the learner's name, which class this is, what was covered last time and today's plan | **Yes, automatically.** One tool call returns it from the site | Section 4; built and tested in `plugin/` |
| Review first, then new material | **Yes**, as instructions in a skill | Section 5 |
| Beginner's vocabulary, Spanish as the working language | **Probably**, as instructions the model usually follows. There is no hard control | Section 5 |
| When the learner says they want to finish, the tutor's note is recorded on the site | **Yes, with no copying.** One tool call writes it to the account. The first time, ChatGPT may ask for a tap on the screen | Sections 1 and 4 |
| The class starts like a real teacher, with a spoken welcome | **No.** The learner still has to open voice and speak first. Then the tutor gives the welcome | Section 1 |
| A link from the site starts the class | **No.** No documented link starts voice or selects a plugin | Section 1 |

So the plugin removes the copy and paste in both directions (the prepared text going in, the note coming
back) and the "press send" step. It leaves two actions for the learner: tap the voice button and say a start
phrase such as "hola profe, mi clase de Tu Inglés".

What it cannot do:

- Make the tutor speak first, or start voice from the site.
- Guarantee the tutor stays in Spanish and inside the lesson's English. A skill is instructions, not a filter.
- Accept "sí, guarda mi nota" by voice when ChatGPT asks for approval. Approval is a tap on the screen.
- Reach learners who have no account on the site. Guest profiles live in the browser and are invisible to it.
- Work for learners whose ChatGPT plan does not offer it. Which plans can use a third-party plugin with its
  skill in voice is not stated anywhere I could find (section 2).

**The three things only a real test can answer** are in section 9. The first one decides whether any of this
is worth building: whether the voice tutor actually follows a plugin's skill. That test needs one evening and
no review by OpenAI (see `plan.md`, phase 1).

**Shortest path to a private trial with the two first users** is in section 7.4 and in `plan.md`.

## What I verified of the brief

| Claim in the brief | Result |
|---|---|
| Developer docs at `developers.openai.com/plugins/llms.txt`, full export, per-page Markdown | True. The export is 740 KB, 16,014 lines; I read it by section |
| A plugin can contain skills, one remote MCP server and optional UI | True, with a nuance: a package may declare several servers but "only one MCP server can be connected per plugin" ([submission](https://developers.openai.com/plugins/deploy/submission.md)) |
| Submission needs individual or business verification, domain verification and review | True (section 7) |
| Voice ("Live") supports plugins on web, iOS and Android since September 2026 | True: release notes of 23 Sep 2026 |
| Spoken approval is not supported | True, verbatim (section 1) |
| Plan availability varies | True, and vague (section 2) |
| Custom GPTs are being retired in favour of plugins | True: "Custom GPTs are scheduled to retire on Dec 11, 2026" ([FAQ](https://help.openai.com/en/articles/20001519)) |

One thing the brief did not have: the developer docs for plugins **never mention voice**. The word appears
nowhere in the 16,014 lines. Everything known about plugins in voice comes from the help centre.

---

## 1. Voice

### 1.1 Can a plugin's skill and tools drive a voice session end to end?

Tools: yes, documented. Skills in voice: **not documented**.

> "Live now supports plugins on web, iOS, and Android. You can use the plugins and connected apps available to
> your account during a Voice conversation and follow written responses in the chat."
> ([release notes, 23 Sep 2026](https://help.openai.com/en/articles/6825453-chatgpt-release-notes))

> "During a Live conversation, ask ChatGPT to use a plugin available to your account. You may need to connect
> the app and sign in before it can be used. Your existing app permissions and workspace restrictions still
> apply." ([ChatGPT Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice))

> "Support in voice conversations varies by app and available features. If an app is unavailable in voice, use
> a supported text conversation."
> ([Connecting and managing app accounts](https://help.openai.com/en/articles/20001494-connecting-and-managing-app-accounts-in-chatgpt))

Three reasons to doubt that a skill governs the spoken tutor the way it governs a text chat:

1. **The voice model is not the model that does the work.** "For questions that require web search, deeper
   reasoning, or more complex work, it delegates to our latest frontier model behind the scenes and brings the
   result back into the conversation when it's ready"
   ([Introducing GPT-Live](https://openai.com/index/introducing-gpt-live/)). Tool calls plausibly run in the
   background model. Whether the skill's rules about *how to speak* reach the model that speaks is not stated.
2. **Personalisation does not all carry over.** "Preset ChatGPT personalities do not currently apply to Live"
   ([ChatGPT Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice)). Project instructions do
   carry over ("You can also use voice in Projects, referencing recent project chats, sources, and project
   instructions", release notes, 10 Sep 2026). Skills are mentioned in neither list.
3. **A skill has to be selected, and in voice there is no @.** In text, "ChatGPT automatically uses your
   installed plugins when they're relevant to your request. You can also select a plugin directly with an @
   mention" ([Plugins in ChatGPT](https://help.openai.com/en/articles/20001256)). And: "Automatic selection
   depends on the task and available capabilities; the plugin will not necessarily run on every request"
   ([GPT retirement FAQ](https://help.openai.com/en/articles/20001519)). A spoken "hola profe" may get a
   plain "¡Hola!" with no plugin. The start phrase should name the plugin, and the skill's description is
   written for that.

A way around point 3 that the documentation supports: voice "works within a chat, so you can listen while
following the response in text, type when you cannot speak, and review earlier messages without starting
over". The learner can start in text with the plugin selected (the plugin's page shows up to three starter
prompts) and then tap voice in the same chat.

### 1.2 What happens when a tool needs approval during voice?

> "On web and mobile, if an action needs your approval, Voice will prompt you to review it on screen. Use the
> on-screen controls to approve or decline; spoken approval is not supported."
> ([ChatGPT Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice))

Whether saving the note needs approval depends on the learner's permission setting:

From [Managing app permissions](https://help.openai.com/en/articles/20001495):

- "Always ask: ChatGPT asks before reading app information or making changes."
- "Allow read-only tools: ChatGPT can read without asking but asks before making changes."
- "Allow low-risk tools: ChatGPT automatically approves low-risk actions. Higher-risk actions may require
  confirmation or be denied."
- "Allow all tools: ChatGPT can perform supported actions without additional approval prompts. This option
  carries elevated risk."

> "If you make no changes to your Plugins settings, the default permission setting is 'Allow low-risk
> actions.'" (release notes, 14 Sep 2026)

The approval card can also remember the answer: "Always allow: When offered for an eligible, explicitly
connected personal account, allow supported future actions without repeated prompts."

What counts as "low-risk" is **not documented**. The listed examples of actions that "may require additional
review" include "Creating, editing, or deleting a file or record", which describes our note. The developer
guide for custom servers is stricter: "Write actions by default require confirmation" and "Tools without
[`readOnlyHint`] are treated as write actions"
([Add custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server.md)).

Consequences for the design, all applied in the prototype:

- `get_next_class` is read-only and marked so. Under every setting except "Always ask" it runs with no prompt,
  so the welcome is not interrupted.
- `save_class_note` is an additive write, marked not destructive and not open-world, which is the best case
  for being treated as low-risk. Expect one on-screen tap at the end of the first class; the learner can
  choose "Always allow".
- The skill tells the tutor to say, in Spanish, "look at the screen" when that happens, and never to claim a
  note was saved when it was not.
- A learner whose phone is locked or in a pocket ("Background conversations") will not see the card. The note
  can still be saved afterwards in the same chat, by voice or text ("guarda mi nota").

### 1.3 Can the plugin make the tutor speak first?

No. Nothing in the plugin documentation lets a plugin start a turn in voice, and the product's own flow puts
the learner first:

> "Select the Voice icon in the message bar. […] After Voice opens, begin speaking to start the conversation."
> ([ChatGPT Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice))

Two adjacent facilities exist, and neither does it:

- An onboarding skill runs "in a new conversation" when the user runs setup after installing
  ([Package your plugin](https://developers.openai.com/plugins/build/plugins.md)). That is once, in text.
- A plugin's UI can send a user message into a conversation (`ui/message`, with `target: "new"` to open a new
  one, [extensions spec](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md)). That needs the
  optional UI, which Free and Go do not get (section 6), and nothing says the reply would be spoken.

The current site already works around the same limit: the tutor's first written reply is "Toca el botón de voz
y di: hola profe" (`docs/content-spec.md`, section 6.1, on local `main`). With the plugin that written step
disappears, but the learner still speaks first.

### 1.4 Can a conversation be started in voice with a plugin already selected, by link or otherwise?

No documented way.

- The only documented links are to a plugin's listing, `https://chatgpt.com/plugins/<plugin-id>`, and deep
  links into a plugin's own sidebar page, `https://chatgpt.com/plugins/<plugin-id>/app/<tool-name>?path=…`
  (desktop, Work on the web and iOS; "Not supported" on Android;
  [extensions spec](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md)). Neither opens voice.
- `https://chatgpt.com/?q=…`, which the site uses today, appears nowhere in the plugin docs or the help
  articles I read. It is undocumented behaviour.
- "App selection applies to the message where you use it, not the entire conversation"
  ([Connecting custom MCP servers](https://help.openai.com/en/articles/12584461)), so even a chat started with
  the plugin selected relies on automatic selection afterwards.
- On the phone there is a setting that helps: "turn on Start with Voice under Settings > Voice. When this
  setting is on, opening ChatGPT to a new or empty conversation starts Voice automatically". With it, the class
  is: open ChatGPT, say the start phrase.
- A web search found an Android app link `https://chatgpt.com/voice` mentioned in a third-party pull request.
  It is not in OpenAI's documentation and I did not test it. If it works, the site's button could open voice
  directly. Worth one try on a phone; not to be relied on.

---

## 2. Plans and limits

### 2.1 Which plans can install and use a third-party plugin

The public comparison says all personal plans can use plugins, and that making them is not for Free:

| [chatgpt.com/pricing](https://chatgpt.com/pricing/) | Free | Go | Plus | Pro |
|---|---|---|---|---|
| Discover & use Plugins | Yes | Yes | Yes | Yes |
| Create & share Plugins | No | Yes | Yes | Yes |
| Share Plugins with your workspace | No | No | No | Yes |
| Developer mode (beta) | No | No | Yes | Yes |
| Sites | No | No | Yes | Yes |
| Voice | Yes | Expanded | Expanded | Unlimited* |

The help centre hedges every one of those:

> "The plugin directory is available across ChatGPT plans. Installing or using an individual plugin depends on
> your plan, workspace, role, region, and its included capabilities."
> ([Plugins in ChatGPT](https://help.openai.com/en/articles/20001256))

> "The Plugins Directory is available, but installing or using a specific plugin, app, or template depends on
> your plan, workspace, role, and surface. Some capabilities require Plus or higher."
> ([What is ChatGPT Go?](https://help.openai.com/en/articles/11989085))

> "Free and Go users can use Voice in Chat with the plugins their plan supports." (release notes, 23 Sep 2026)

> "On Free and Go accounts, you can discover plugins through the directory and recommendations, but plugin
> extensions are not available to these plans."
> ([Troubleshooting](https://help.openai.com/en/articles/20001497-troubleshooting-plugins-and-apps-in-chatgpt))

**Not documented:** whether a third-party plugin made of a skill plus an MCP server is among "the plugins
their plan supports" on Free and Go. The one statement about skills by plan is about personal skills, and it
names no personal plan: "Skills are available to eligible ChatGPT Business, Enterprise, Healthcare, and Edu
users" ([Skills in ChatGPT](https://help.openai.com/en/articles/20001066)). A plugin's bundled skills are
described separately ("Bundled skills become available when you start a new chat",
[learn.chatgpt.com](https://learn.chatgpt.com/docs/plugins.md)) with no plan attached.

Connecting an **unpublished** server is more restricted, and the sources disagree:

- Pricing page: "Developer mode (beta)" on Plus and Pro only.
- Help centre: "Custom MCP server connections and full MCP support are available for ChatGPT Business and
  Enterprise/Edu customers on ChatGPT web" and "Pro users can connect custom MCP servers with read/fetch
  permissions" ([Connecting custom MCP servers](https://help.openai.com/en/articles/12584461)). The same
  article says "You don't need to turn on Developer Mode first", so parts of it are older than others.
- Developer guide: no plan named, only "Use ChatGPT on the web. Workspace permissions and security
  restrictions […] apply" ([Add custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server.md)).

This matters only for the private trial (section 7.4), not for a published plugin.

### 2.2 Voice limits per plan

From [ChatGPT Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice), "measured over a rolling
24-hour period":

| Plan | Limit |
|---|---|
| Free | "Limited access to GPT-Live-1.1 Quip. Limits may change." |
| Go | "3 hours with GPT-Live-1.1 Quip" |
| Plus | "3 hours with GPT-Live-1.1" |
| Pro ($100) | "15 hours with GPT-Live-1.1" |
| Pro ($200) | "Unlimited GPT-Live-1.1*" |
| Business Standard | "3 hours with GPT-Live-1.1. Additional usage consumes 1.25 credits per minute." |

- A ten to fifteen minute class fits every paid plan many times over. Free's limit has no number.
- The Go article contradicts the table: "Voice mode is included with the same usage limits as the Free tier."
- Free and Go get the smaller voice model ("Quip", "a mini version of the model"). Whether it follows a
  skill's rules as well as the full model is unknown.
- A class can be cut off: "A Voice conversation may end when you reach a usage limit, the maximum session
  length, or when a long conversation reaches its context limit." The maximum session length has no number.
- "App use may count toward your ChatGPT plan limits, feature-specific allowances, and limits imposed by the
  app provider" ([Connected apps](https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt)).
- Advanced and Standard voice retire on 11 Dec 2026; only Live remains
  ([notice](https://help.openai.com/en/articles/20001638-retiring-advanced-and-standard-voice-in-chatgpt)).

### 2.3 Chile

- Chile is on the list of [supported countries](https://help.openai.com/en/articles/7947663-chatgpt-supported-countries).
- GPT-Live is "rolling out now to ChatGPT users globally across iOS, Android, and ChatGPT.com". Live has
  "Mexican Spanish" voices; there is no Chilean one. "For certain languages, the model may have a non-native
  accent or gaps in fluency."
- Custom MCP servers: "Are there geo restrictions? No."
- A published plugin is offered in the countries its developer lists (`publication.countries`, for example
  `["CL"]`), and "Only submit the plugin if you intend for it to be publicly available in the countries you
  define during submission" ([review requirements](https://developers.openai.com/plugins/deploy/app-review.md)).
- No source states that plugins in voice are restricted in Chile, and none states that they are available
  there. "The options available to you may depend on your plan, workspace settings, region, app version, and
  parental controls."

### 2.4 Age

- OpenAI's terms: "You must be at least 13 years old or the minimum age required in your country to consent to
  use the Services. If you are under 18 you must have your parent or legal guardian's permission"
  ([Terms of Use](https://openai.com/policies/terms-of-use/)).
- Plugins: "Plugins must be suitable for general audiences, including users aged 13–17. Plugins may not
  explicitly target children under 13" ([guidelines 3.2](https://developers.openai.com/plugins/plugin-guidelines.md)).
- A linked parent can turn Voice off for a teen ([parental controls](https://help.openai.com/en/articles/12315553)).
- The site's own position is adults only (`docs/debate/habits-and-progress.md`, section 3). That is compatible:
  the plugin must be *suitable* for 13 to 17, and it is; the site decides who may have an account.

---

## 3. Identity

### 3.1 What ChatGPT requires

A server with private data must implement "an OAuth 2.1 flow that conforms to the MCP authorization spec"
([Authentication](https://developers.openai.com/plugins/build/auth.md)). In plain terms:

| Requirement | Source text | What the site would add |
|---|---|---|
| Protected resource metadata | "You need an HTTPS endpoint such as `GET https://your-mcp.example.com/.well-known/oauth-protected-resource` (or advertise the same URL in a `WWW-Authenticate` header on `401 Unauthorized` responses)" | Done in the prototype by the MCP SDK, with the 401 challenge. Tested |
| Authorization server metadata | "Your identity provider must expose one of the well-known discovery documents" (`/.well-known/oauth-authorization-server` or `/.well-known/openid-configuration`) | New route |
| PKCE | "`code_challenge_methods_supported`: must include `S256`. MCP servers are unsupported when their authorization server metadata omits this field" | New: verify S256 at the token endpoint |
| Client registration | "Supported clients use Client ID Metadata Documents (CIMD), dynamic client registration (DCR), predefined OAuth clients, and PKCE". CIMD is "the preferred client registration method"; "DCR is still supported" | New: a registration endpoint (DCR) is the least code. CIMD means fetching and validating `https://chatgpt.com/oauth/client.json` |
| Resource indicator | "Expect ChatGPT to append `resource=https%3A%2F%2Fyour-mcp.example.com` to both the authorization and token requests […] copy that value into the access token (commonly the `aud` claim)" | The prototype's tokens already carry the MCP URL as audience and the server refuses any other. Tested |
| Token checks on every call | "you must assume the token is untrusted and perform the full set of resource-server checks yourself—signature validation, issuer and audience matching, expiry, replay considerations, and scope enforcement" | Done in the prototype. Tested: wrong audience, wrong key, expired, the page's cookie token, wrong scope |
| Scopes | Per tool, `securitySchemes: [{type: "oauth2", scopes: […]}]`; "requests must be limited to what is necessary" (guidelines 4.4) | One scope, `classes`, on every tool |
| Redirect URI | `https://chatgpt.com/connector/oauth/{callback_id}`, or the stable `https://chatgpt.com/connector_platform_oauth_redirect` when the server returns `iss` in every authorization response (RFC 9207) | Allow-list both forms. Returning `iss` is a few lines and gives the stable one |
| Refresh | "If OAuth is configured without offline_access, ChatGPT may lose access after the original authorization expires […] and users may need to reauthenticate" ([help centre](https://help.openai.com/en/articles/12584461)) | Issue refresh tokens; advertise `offline_access` |
| Keep clients alive | "Keep the registered OAuth client and any client secret valid while the MCP server connection is in use" | Registered clients are stored, not expired |
| Email for workspace rules | For submission: "expose a UserInfo Endpoint that returns the user's `email` claim and `email_verified: true`. Advertise and enable the `openid` and `email` scopes" ([guide](https://developers.openai.com/plugins/guides/submit-claude-plugin.md)) | Probably required for a public plugin. The site already holds Google's verified email |

Not available to us: "ChatGPT does **not** support machine-to-machine OAuth grants such as client credentials,
service accounts, or JWT bearer assertions, nor can it present custom API keys". So there is no shortcut such
as a per-learner key typed into ChatGPT. The submission portal also has no API-key flow.

OpenAI's advice is blunt: "We *strongly* recommend that you use an existing established identity provider
rather than implementing authentication from scratch yourself." For a site whose backend is one Lambda and one
table, a hosted provider (Auth0, Stytch) would add a vendor and a second user directory. The alternative is
about 300 lines in `backend/app.py`, reusing its signing code. That is a real trade-off for the owner's
planning round; I lean to writing it, with the MCP SDK's authorization-server handlers as the reference
(`mcp.server.auth` in SDK 1.30.0 implements authorize, token, register, revoke and the metadata documents).

"Sign in with ChatGPT" would be the natural fit, and it is closed to us for now: "currently available to
selected commercial partners through a limited trial" ([SIWC](https://developers.openai.com/siwc/chatgpt-plugin.md)).
The interest form is already drafted in `docs/openai-sign-in-with-chatgpt-application.md`.

### 3.2 What that means for a site with Google sign-in and a cookie session

The site becomes an OAuth **authorization server** in front of its existing Google sign-in. Google stays the
only way a learner proves who they are.

1. The learner taps Connect in ChatGPT. ChatGPT opens `https://<site>/oauth/authorize?…` in a browser.
2. The site looks for its session cookie. `SameSite=Lax` cookies are sent on this kind of top-level
   navigation, so a learner already signed in on that browser goes straight to step 4.
3. No session: the site runs the Google sign-in it already has, then returns to step 2.
4. A consent page in Spanish says what ChatGPT will be able to do: read the next class, save the class note,
   the contact log and recorded moments.
5. The site sends the browser back to ChatGPT with a one-time code. ChatGPT exchanges it for an access token
   (one hour) and a refresh token.
6. Every tool call carries the access token. The MCP server resolves it to the account id. The model never
   sees or supplies an account id.

Consequences:

- **Google sign-in must be live first.** It is still off (README, next step 1).
- **Guest mode does not work with the plugin.** A guest's profile is in `localStorage`; the server has
  nothing to read. The plugin's first job for a guest is to say "create your account on the site".
- **Google inside an in-app browser is a risk.** Google refuses sign-in from embedded web views (from memory
  of Google's policy; not re-read today). Whether the ChatGPT phone apps open a plugin's sign-in in the system
  browser or in an embedded view is **not documented**. If embedded, Google sign-in fails there and the learner would have to connect on a computer
  first. Test on both phones before anything else in phase 2.
- **Reviewers cannot use Google.** "Provide a login and password for a fully featured demo account […]
  Plugins that require additional login steps, such as a new account sign-up or 2FA through an inaccessible
  account, will be rejected" (guidelines 1.4). The authorization page needs a second door: a demo account with
  a password, for reviewers only.
- **Two backend guards need exceptions.** `backend/app.py` refuses every non-GET request without the `x-roe`
  header. ChatGPT's servers call the token and registration endpoints and `/mcp` with POST and no such header.
  Those routes are protected by PKCE, the client registration and bearer tokens instead.
- **Deleting the account must revoke the connection**: refresh tokens and grants go with it.
- **The page's cookie token must never work as an API token.** Tested in the prototype: a `web` session token
  presented to `/mcp` gets 401.
- Optional: a profile tool marked `_meta["openai/profile"]: true` lets ChatGPT label the connection and
  recognise the same learner after reconnecting. The docs single out Google: "use the stable `sub` rather than
  the email claim". The prototype returns the site's account id, which is already stable and opaque.

---

## 4. Data flow

### 4.1 The tools

Built in `plugin/roe_mcp/`. Each has a title, a "Use this when…" description, explicit `readOnlyHint`,
`destructiveHint` and `openWorldHint`, an output schema and a `securitySchemes` entry, as
[Build an MCP server](https://developers.openai.com/plugins/build/mcp-server.md) and guideline 6.3 require.

| Tool | Reads | Writes | Hints |
|---|---|---|---|
| `get_next_class` | The account's name; the last class in the profile and its lesson file; the class before it and its note; the last three contact entries | Nothing | read-only |
| `save_class_note` | The class named by `lesson_id` | The note on that class: phrases understood, phrases to review, comprehension, words, one comment. Also one line in `facts`, so today's page shows it unchanged | additive write |
| `log_daily_contact` | The contact log | One entry: date (today or yesterday), kind, how much was understood, optional title | additive write |
| `record_milestone` | The milestones | One entry: date, kind, the learner's own words | additive write |
| `get_learner_profile` | The account | Nothing. Returns `{id, name}` for ChatGPT's account label | read-only |

`get_next_class` returns, for a learner on her second class (real output of the prototype, shortened):

```json
{"status": "ready", "learner_name": "Camila", "class_number": 2, "first_class": false,
 "class_label_es": "Mi día a día, clase 2: Mi tarde", "lesson_id": "daily-life-2",
 "last_class": {"title_es": "Mi mañana", "result_es": "4 de 5 frases bien",
                "comment_es": "Dijiste muy claro a qué hora te levantas."},
 "review": [{"id": "R1", "en": "I work in a hospital.", "es": "Trabajo en un hospital."},
            {"id": "R2", "en": "I get up at seven.", "es": "Me levanto a las siete."}],
 "phrases": [{"n": 1, "en": "I have lunch at one.", "es": "Almuerzo a la una.", "say": "Ai jav lanch at uan"}, "…"],
 "allowed_english": ["I work in a hospital.", "I get up at seven.", "I have lunch at one.", "…"],
 "say_to_start": "hola profe", "say_to_finish": "quiero terminar"}
```

That is the welcome the owner asked for, as data: name, which class, what the last one covered and how it
went, the plan (review, then new), and the closed list of English for the lesson. It mirrors the hand-off
text of `docs/content-spec.md`, section 6.2, field for field: `{class_label}`, `{last}`, `{review}`,
`{phrases}`. The review picks first the phrases the last note marked, as the spec says.

### 4.2 How the note is stored without the learner copying anything

1. The learner says "quiero terminar".
2. The tutor calls `save_class_note(lesson_id, understood=[1,2,3,4], to_review=[5], comprehension="buena",
   words_to_review=["late"], comment_es="…")`.
3. The server checks the token, finds the account, validates the values and writes the note on that class in
   the profile, in the shape the content spec already defines for a pasted note
   (`{"ok": […], "review": […], "comprehension": …, "words": […], "comment": …}`).
4. The tool answers with a Spanish sentence for the tutor to say: "Guardé tu nota: tu profe te entendió 4 de 5
   frases. Para repasar: frase 5."
5. The next time the learner opens the site, `GET /api/me` returns the profile with the note.

Step 5 is tested: `plugin/tests/test_server.py` runs a class through the MCP server over HTTP and then calls
the site's own `backend/app.py` handler with the learner's cookie session against the same store, and finds
the note, the contact entry and the milestone.

The structured arguments replace the text format `NOTA DE CLASE … FIN DE NOTA` and its tolerant parser. The
judgement is the same and stays honest: "understood" means the tutor understood the phrase without helping.

### 4.3 What production needs that the prototype does not have

- **The class must exist on the server before the spoken class.** Today the page does not store a class
  entry. `docs/content-spec.md`, section 8, already plans it ("store the class as waiting for its note"). The
  plugin needs that entry server-side, with the lesson id and the learner's slot values.
- **Two writers on one item.** The page saves the whole profile with one `PUT`, and so does the prototype.
  A page left open with an old copy would overwrite a note the plugin just saved. Production should keep
  notes, contact and milestones in their own items (`note#<account>#<lesson>` and so on), or version the
  profile and refuse stale writes. The 32 KiB cap on the profile is a second reason.
- **Lesson content.** The server reads lesson files to build the phrases. The prototype has two fixture
  lessons in the content-spec format; production reads `content/lessons/`.
- **Privacy review of what tools return.** A common rejection is "Your plugin returns user-related data types
  that are not disclosed in your privacy policy", and reviewers are told to look for "timestamps; internal
  account IDs". `get_next_class` returns dates of recent contact, and the profile tool returns the account
  id (which the documented profile contract requires). Either drop the dates or disclose them.
- "Do not request the full conversation history, raw chat transcripts, or broad contextual fields"
  ([Security & Privacy](https://developers.openai.com/plugins/guides/security-privacy.md)). The note is five
  short fields. A transcript must never be added to it.

---

## 5. Skill design

### 5.1 How a skill constrains the tutor

A skill is "a folder containing a `SKILL.md` file": a name, "a description that tells the model when to
consider the skill", and instructions. "The model first sees skill metadata, including the name and
description. It loads the complete instructions when the user's request matches the skill or the user invokes
it directly" ([Skills](https://developers.openai.com/plugins/concepts/skills.md)).

The draft is `plugin/package/skills/spoken-class/SKILL.md`. It carries the six rules of the present hand-off
text, as a workflow:

| Owner's requirement | In the skill |
|---|---|
| Welcome by name, which class, last time, today's plan | Section 2: call `get_next_class` first, then five items in order, in the tutor's own words |
| Review first, then new material | Section 4: review from a Spanish cue; then one new phrase at a time |
| Spanish as the working language, closed English vocabulary | Section 3: only `allowed_english` and `words`, said exactly as written; what to do when asked for more |
| Repeat after me | Section 4: meaning, slow model, repetition, one extra try, then recall from Spanish |
| Gentle correction | Section 4: say it right, one repetition, never "mal", never a comment on accent |
| The end-of-class note | Section 5: on "quiero terminar", one call to `save_class_note`, then say the result |

Two things the server adds because a skill alone cannot: the closed vocabulary is *data* returned by the tool
for that learner and that lesson, not a list written into the skill; and the note is validated on the server
(numbers 1 to 5, three allowed values for comprehension, lengths), so a careless tutor cannot store nonsense.

### 5.2 The documented limits of that control

- **Instructions, not enforcement.** Nothing in the documentation offers a vocabulary filter, a language lock
  or any hard constraint on what the model says. The only tools are the description (when to load) and the
  body (what to do).
- **The learner outranks the skill, by design.** Authors must "make the priority of explicit user instructions
  over skill guidelines clear" ([Build skills](https://developers.openai.com/plugins/build/skills.md)). A
  learner who says "háblame en inglés" will be obeyed. The draft says so openly.
- **It may not load.** "the plugin will not necessarily run on every request" (GPT retirement FAQ).
- **It must not fight the platform.** Plugin and tool metadata "must not […] override platform instructions or
  safeguards, conceal behavior, or impersonate another party" (guidelines 3.3). Server instructions should not
  "try to change the model's personality", and only "the first 512 characters" are sure to be read
  ([Build an MCP server](https://developers.openai.com/plugins/build/mcp-server.md)). The prototype's server
  instructions are 504 characters and say only which tool to call when.
- **Behaviour changes with the model.** "A migrated plugin may respond differently. Compare familiar prompts
  and at least one harder case" (GPT retirement FAQ). OpenAI replaces the voice model without asking: GPT-Live-1
  in July, 1.1 in October.
- **No scripts in Chat.** "Standard Chat, including Instant, does not currently support running scripts
  bundled with installed plugins." The draft uses none.
- **Voice works against a beginner's pauses.** "Long pauses, background speech, or other sounds may still
  cause Live to respond." The help article's own advice: "At the start of the conversation, you can ask Live
  to wait until you are ready for a response."
- **The transcript is not a record.** "Voice transcripts are not verbatim records and may not exactly match
  what was said." The tutor's judgement of a phrase rests on what the voice model heard, and how well it hears
  a Chilean beginner is unknown (`docs/content-spec.md`, section 9, says the same).
- **Skills are scanned at submission**: "Passing safety and security scans for every bundled skill. Scans can
  take up to 2 hours." A skill that tells the model to stay in one language and one word list is unusual but
  breaks no rule I found.

---

## 6. Optional UI

A plugin's server can return a small page that ChatGPT shows in the chat (an "MCP App"). Voice can show it:
Live can "show visual results through supported widgets".

What a panel could add to a voice class:

- The phrase being taught, in English, Spanish and the respelling (`say`), large, while the tutor speaks. For
  a beginner who reads better than they hear, that is real help.
- A visible "Guardar mi nota" step at the end.

Why not now:

- **Free and Go do not get it.** "On Free and Go accounts […] plugin extensions are not available to these
  plans"; "Free and Go web extensions are coming soon"
  ([what's new, 28 Sep to 2 Oct](https://learn.chatgpt.com/docs/whats-new/september-28-october-2-2026.md)).
  Extension support on the web means "the Work browser, excluding classic ChatGPT" (extensions spec).
- **The text is already on screen.** "With Live, ChatGPT's responses also appear as text in the chat while
  they are spoken."
- **Many learners will not be looking.** Voice runs with the phone locked.
- **The fitting display mode does not exist.** The UI guidelines describe picture-in-picture for a "quiz, or
  learning session", but "ChatGPT supports `inline` and `fullscreen`, but not `pip`" (extensions spec).
- **It adds review surface**: a content security policy, the UI guidelines, "must function reliably in ChatGPT
  on both desktop and mobile, including any UI components" (guideline 1.2).

The documentation's own rule decides it: "Keep tools useful without the component". Build the class without
UI. Revisit a phrase card after real classes show whether learners look at the screen.

---

## 7. Publishing path

### 7.1 From zero to listed

Sources: [Upload and submit](https://developers.openai.com/plugins/deploy/submission.md),
[review requirements](https://developers.openai.com/plugins/deploy/app-review.md),
[submission errors](https://developers.openai.com/plugins/deploy/submission-errors.md),
[guidelines](https://developers.openai.com/plugins/plugin-guidelines.md).

| # | Step | Requirement |
|---|---|---|
| 1 | An OpenAI Platform organisation | The owner of the organisation can submit. A project with EU data residency cannot |
| 2 | Identity verification | "If you want to publish under your own name, complete **individual verification**." "Publishing under an unverified individual or business name will result in rejection." The directory shows the verified name |
| 3 | A domain and four public pages | Website, support, privacy policy and terms of service, all HTTPS: "all four listing URLs are required". "Public URLs must be accessible and identify the same publisher as the submission" |
| 4 | The MCP server in production | "a stable, publicly reachable HTTPS endpoint", streamable HTTP, "typically ending in `/mcp`". Not a tunnel, not a test endpoint |
| 5 | OAuth working, with a demo account | Section 3. "our review team must be able to log into a demo account with no further configuration required", no MFA, no email or SMS codes, with sample data |
| 6 | Tool metadata | Unique names, accurate descriptions, explicit `readOnlyHint`, `destructiveHint`, `openWorldHint` on every tool |
| 7 | The package ZIP | `plugin.json` at the root, `skills/`, `mcp.json`, icons (square, at least 48 px). No `.app.json`, no lifecycle hooks. At least one valid skill |
| 8 | Upload and automated checks | Metadata checks; skill scans (up to two hours) |
| 9 | Connect and scan the server | **Domain verification**: "host the exact challenge token as plain text at the URL shown in the portal", `https://<challenge-base-host>/.well-known/openai-apps-challenge`, on the MCP hostname or a parent domain. Then OAuth sign-in and a tool scan |
| 10 | Review information | "Five positive test cases", "Three negative test cases", "A video walkthrough", release notes, reviewer credentials (entered in the portal, never in the ZIP) |
| 11 | Countries and translations | `publication.countries`, for example `["CL"]`; translated subtitle and description. Importing translations "doesn't yet change the text shown in the Plugins Directory" |
| 12 | Submit, with policy attestations | One review at a time per plugin |
| 13 | Review | "Review timelines may vary […] Please do not contact support to request expedited review" |
| 14 | Publish | "Once approved, you can publish it". It does not publish itself |
| 15 | Afterwards | "OpenAI scans your hosted MCP server daily"; tool changes go live after automated checks. Skill or listing changes need a new ZIP and a new review |

Being published is close to being unlisted, which suits a small course: "Plugins appear on the directory's main
pages only if OpenAI selects them for enhanced distribution. To confirm that your plugin is published, search
for it using the exact publication name or open its directory URL from the plugin submission portal." The site
would link to that URL.

The draft package in `plugin/package/` has the manifest, the review cases and the publication fields in this
format, and `plugin/tests/test_package.py` holds it to the limits above (30 characters for the name and the
subtitle, three starter prompts of at most 128 characters, exactly five and three test cases, and so on).

One inconsistency I could not resolve: OpenAI's docs put the OAuth settings inside each server entry of
`mcp.json`, under `extensions["com.openai"].auth`. The schema that the docs tell you to declare
(`https://agent-plugins.org/schemas/1.0.0/mcp.schema.json`, downloaded today) allows only `type`, `url` and
`headers` there. The draft follows the docs; a test records that the schema accepts the file without that
block and rejects it with it. The portal's upload validation is the judge, and the block can be dropped
because "Omitted optional values remain available for discovery".

### 7.2 What review checks

Stated checks: the server connects with the given credentials; every test case produces the expected result
"on the supported ChatGPT and Codex surfaces"; tool output contains nothing undisclosed in the privacy policy;
annotations match behaviour; listing text is accurate. "We may perform automated scans or manual reviews."

The privacy policy must explain "at minimum, the categories of personal data collected, the purposes of use,
the categories of recipients, data retention timelines, and any controls offered to your users" (guideline
4.1). No specific content is prescribed for the terms of service; the URL is required. Support contact
details are required (guideline 2.2).

### 7.3 Expected obstacles for a free, hobby-scale educational plugin run by an individual

In order of how likely they are to hurt:

1. **"Not natively supported".** Plugins "should provide functionality or workflows that are not natively
   supported by the products' built-in capabilities" (guideline 1.1). ChatGPT already teaches languages by
   voice, and has a Study Mode. The answer is the course, the learner's history and the saved note, which
   ChatGPT does not have. The listing text says exactly that.
2. **"Trial or demo plugins will not be accepted."** "Plugins should be stable, responsive, and complete"
   (guideline 1.2). Two lessons and a placeholder name would not pass. A real course and a real name come
   first.
3. **The demo account.** Our only sign-in is Google. Reviewers need a password login (section 3.2).
4. **The domain is fixed for good.** "The MCP server origin (`scheme`, `hostname`, or `port`) can't change
   between versions. To use a different origin, submit a new plugin with the new MCP server origin." The site
   still runs on a CloudFront address and "Tu Inglés" is a placeholder. Choosing the name and domain is a hard prerequisite.
5. **The listing must not say "free".** "Do not advertise pricing, subscriptions, free trials, discounts, or
   promotions" (guideline 1.3). A test in the prototype keeps the word out of the listing.
6. **Individual verification** means the owner's legal name is shown as the developer in the directory.
7. **The demo video and eight test cases** are an afternoon of work, and the cases must pass on phone and web.
8. **Review time is open-ended**, and "We may reject or remove any plugin from our services at any time and
   for any reason without notice".
9. **Not a problem:** commerce rules (nothing is sold), advertising (none), restricted data (none collected).

### 7.4 Using it privately, without a public listing

| Route | Who can use it | Skill included | On the phone, in voice | Review | Documented for personal plans |
|---|---|---|---|---|---|
| **A. Custom MCP server** added by each person in their own account | That account | No. Tools and server instructions only | Adding is "web only"; using on mobile afterwards is implied, not stated | None ("Review the risk warning") | **Contradictory** (section 2.1): pricing page says Plus and Pro; help centre says Business, Enterprise and Edu |
| **B. Business workspace**: the owner is admin, adds the server, uploads the plugin ZIP, publishes it to the workspace | Members of the workspace | Yes | Yes: plugins and Live are available in Business | None | Yes, end to end. Costs seats |
| **C. Local marketplace** file read by the ChatGPT desktop app | That computer | Yes | Not stated. Marketplaces appear "In Work mode or Codex in the ChatGPT desktop app" | None | Yes, for the desktop app |
| **D. ChatGPT Sites** hosting the server | The owner. "Pro and personal-account users can't currently share their Site-hosted plugin directly with other ChatGPT users through invitations or a share link" | No. "Sites plugins don't currently support editing skills or reference files" | Unclear | None | Plus and Pro |
| **E. Public plugin limited to Chile** | Anyone in Chile who has the link or the exact name | Yes | Yes | Full | Yes |

OpenAI's own answer to the question: "For private or workspace-only use, use a custom MCP server connection
instead" of submitting. There is no "unlisted" or "invite-only" setting for personal accounts.

**Shortest path to a private trial with the two first users:**

1. **The owner alone, route A, on his own account** (one evening once a test server is up). This answers the
   biggest unknown, whether voice follows the plugin, before anything else is built. A bare custom server has
   no skill, so the prototype has a switch (`ROE_MCP_RULES_IN_RESULT=1`) that sends the skill's instructions
   with the class. If his plan refuses to add the server, that is itself the answer to "which plans", and the
   test moves to route B.
2. **The two learners, route B**, a Business workspace with three seats for one month, if step 1 went well.
   It is the only private route that is documented from start to finish, includes the skill and works on a
   phone. It breaks the rule that the site pays for no AI, for one month and two people; that is the owner's
   call. If step 1 showed that route A works on a personal plan the learners already have, use A instead and
   pay nothing.
3. Route E only after a trial that the learners liked.

---

## 8. Costs and risks for us

**Hosting.** The server is five small request and response tools. With `stateless_http` and `json_response`
(the settings in OpenAI's own Python example) there are no long-lived connections, so it fits the existing
Lambda and table behind CloudFront at `/mcp`. Cost at this scale rounds to zero. Two details: the MCP SDK
brings compiled dependencies (pydantic), so the Lambda needs a proper build or a layer, which today's
single-file deploy does not have; the alternative is to speak the three needed JSON-RPC methods by hand in
`backend/app.py`, at the price of tracking the protocol ourselves. And "Components feel sluggish when tool
calls take longer than a few hundred milliseconds": a cold Lambda start in the middle of a spoken welcome is
a pause the learner hears.

**Rate limits.** Ours: the endpoint is public, so it needs a cap on requests and on registered OAuth clients.
OpenAI's on us: a daily scan, plus the learners' calls, three or four per class. The learners': their plan's
voice allowance (section 2.2).

**Money.** A domain. OpenAI charges nothing that I found for verification or submission. Route B of the trial
costs Business seats for a month. No AI cost falls on the site: the learner's plan pays for every word.

**Policy risk.** Low for this content. The exposures are the ones in 7.3, and the open-ended removal clause.

**Dependence on one vendor.** Extension systems for ChatGPT have short lives. From today's reading: the App
Directory was replaced by the Plugin Directory in July 2026 (release notes, 9 Jul), and the retirement of
custom GPTs was announced on 11 Sep 2026 for 11 Dec 2026, three months' notice. From memory, not re-checked
today: the first "ChatGPT plugins" of 2023 were withdrawn in 2024. Voice models and limits change by release
note; Free's voice allowance carries the words "Limits may change."

What breaks if OpenAI changes or ends the programme, and what survives:

| Breaks | Survives |
|---|---|
| The skill format, the manifest, the listing, the review status | The MCP server: an open protocol that other assistants also speak |
| The connection flow details (redirect URIs, client registration) | The OAuth server on the site: standard, and reusable for any other client |
| Voice behaviour, plan access, approval rules | All learner data: it never leaves the site's table |
| | The `chatgpt.com/?q=` hand-off, which should stay as the fallback for learners the plugin does not reach |

The work splits roughly in two: the half that is ours and standard (tools, OAuth, the class entry on the
server) and the half that is OpenAI's packaging. Only the second half is at risk.

---

## 9. The three biggest unknowns

1. **Does the voice tutor follow the skill?** Does a spoken start phrase load the plugin with no @, and does
   Live then stay in Spanish, keep to the lesson's English, wait through pauses and call `save_class_note` at
   the end? Section 1.1 gives three documented reasons for doubt. One evening of testing answers it.
2. **Which of our learners' plans can use it, and can anything be shared privately?** Free and Go "can use
   Voice in Chat with the plugins their plan supports" and no page says which those are. For the trial, the
   sources contradict each other on whether a personal account can connect an unpublished server at all.
3. **Does the sign-in and the save work on a phone without friction?** Whether Google sign-in survives the
   browser that the ChatGPT app opens, and whether saving the note under the default "Allow low-risk actions"
   interrupts the class with an approval card.

A fourth, smaller: whether review accepts an individual's course as more than what ChatGPT does natively.

---

## 10. What I ran, and what I could not

Ran, all on this machine, on loopback:

- `mcp==1.30.0`, the version OpenAI's page pins for its Python examples ("install the SDK with
  `python -m pip install mcp==1.30.0`"). PyPI's newest is 2.3.0; the documented examples use the 1.x API.
- `python -m unittest discover -s tests -t .` in `plugin/`: **44 tests pass**. 27 on the tools' logic, 8 that
  start the server and drive it over streamable HTTP with the SDK's own MCP client and bearer tokens
  (including the 401 challenge, the protected-resource metadata, token rejection and the site's `/api/me`
  seeing the saved note), 9 on the package.
- `python -m roe_mcp.server`, then **MCP Inspector 2.17.0** in CLI mode
  (`npx @modelcontextprotocol/inspector@latest --cli http://127.0.0.1:3000/mcp --transport http …`):
  `tools/list`, then `get_next_class`, `save_class_note`, `record_milestone`, a call with a value outside the
  schema (refused), `tools/list` without a token (Inspector answered `auth_required` and asked for an
  interactive OAuth sign-in, which shows it found the 401 and the metadata), and `get_next_class` again
  (now "no class").
- The manifest against the published Agent Plugins schema: valid.
- `backend/test_app.py`: still 9 passing; the backend is untouched.

Could not run:

- **Anything inside ChatGPT.** No account. So: no real voice session, no real OAuth round trip with ChatGPT
  as the client, no approval card, no plugin upload, no portal validation of the ZIP.
- **The OAuth authorization server.** Not built; the prototype is the resource-server half. Tokens are minted
  by a helper with the site's own signing code.
- **A browser.** The Inspector's web interface and its OAuth debugger were not used, only its CLI.
- **The published `mcp.json` schema with the OAuth block**: it fails, as described in 7.1.
- Lesson content is two fixture lessons written for the tests, not the course on local `main`.

How to run it again, from `plugin/`:

```
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests -t .
.venv/bin/python -m roe_mcp.server                      # http://127.0.0.1:3000/mcp, bearer token required
.venv/bin/python -m roe_mcp.server --token camila       # a token for the demo learner
```
