# The spoken class as a ChatGPT plugin: plan

*3 Dec 2026. Follows `findings.md`. Effort is agent work: **S** up to half a day, **M** one to two days,
**L** three to five days. No dates. Nothing here has been started beyond the prototype in `plugin/`.*

## The order, and why

Four phases, each gated by the one before. The first phase is one evening and decides whether the rest is
worth doing: it tests in real voice whether the tutor follows the plugin at all. Until then, building the
sign-in and the listing would be building on a guess.

```
1. Voice test with demo data   →  2. Real accounts   →  3. Trial with two learners   →  4. Public listing
   (owner alone, one evening)      (sign-in, real data)     (private, two weeks of classes)    (review by OpenAI)
```

The present hand-off (`chatgpt.com/?q=` and the pasted note) stays in place throughout and afterwards, as the
path for learners the plugin does not reach.

## What the owner has to do himself

Everything not on this list is agent work.

| When | Action | His time |
|---|---|---|
| Now | Say whether to run the phase 1 test, and which ChatGPT plan he and the two learners have | 2 min |
| Phase 1 | In ChatGPT on the web: Plugins, the plus button, **Add custom MCP server**, paste the address he is given, "No authentication", **Create as a plugin**, install | 5 min |
| Phase 1 | On his phone: open voice, say the start phrase, take the demo class, say "quiero terminar", then answer six yes or no questions | 15 min |
| Already pending (README) | Turn on Google sign-in; choose the name and buy the domain | as before |
| Phase 2 | Connect his own account to the plugin once on his phone, to see whether Google sign-in works there | 5 min |
| Phase 3 | Choose the trial route. If it is the workspace route: create a ChatGPT Business workspace, pay three seats for one month, invite the two learners | 20 min |
| Phase 4 | Create an OpenAI Platform organisation and complete **individual verification** with his own identity document | 20 min |
| Phase 4 | Read and approve the privacy policy, the terms and the listing text. Accept that his verified name is shown as the developer | 30 min |
| Phase 4 | Press **Submit for review**, and later **Publish** | 5 min |

Decisions that are his, each with my recommendation:

1. **Run the voice test?** Yes. It is cheap and it settles the largest unknown.
2. **Pay for a Business workspace for the trial?** Only if the test shows his learners' own plans cannot
   connect an unpublished server. It is the one place the site would pay for AI, for one month.
3. **List publicly under his own name?** Decide after the trial. The alternative is business verification.

## Phase 1. Voice test with demo data

Answers: does a spoken start phrase load the plugin; does the tutor stay in Spanish and inside the lesson's
English; does it wait; what happens on screen when the note is saved.

| Step | Work | Effort |
|---|---|---|
| 1.1 | Put the prototype online for the test only: the demo learner, no real data, no sign-in, an address that cannot be guessed, the skill's instructions sent with the class (`ROE_MCP_RULES_IN_RESULT=1`). A separate throwaway function, not the site's stack; deleted after the test. Needs the owner's go-ahead: this spike deployed nothing | S |
| 1.2 | The owner adds the server and takes the class (his two actions above) | owner |
| 1.3 | Read the server's log against his six answers; write the result into `findings.md`, section 9 | S |

The six questions:

1. Did the teacher greet you as Camila and name the class, without you typing anything?
2. Did it speak Spanish the whole time?
3. Did it say any English beyond the phrases of the class?
4. When you paused to think, did it wait?
5. When you said "quiero terminar", did the screen ask you to approve something? Did the teacher say the note
   was saved?
6. Start again in text, choosing the plugin with @, then tap voice. Was anything different?

If a Free or Go account is at hand, repeat questions 1 to 3 there: those plans use the smaller voice model.

**Gate.** Questions 1 to 3 fail in voice: stop here. The cheap alternative is a ChatGPT Project holding the
teaching rules (voice uses project instructions), which fixes the tutor's behaviour but returns nothing to
the site. They pass: go on.

If ChatGPT will not let his account add the server at all, that answers part of the plan question; repeat the
test from a Plus account or go straight to the workspace route.

## Phase 2. Real accounts

Answers: does sign-in work on a phone; does the note land on the real account.

| Step | Work | Effort |
|---|---|---|
| 2.1 | The site as OAuth authorization server, in `backend/app.py`: the two discovery documents, `/oauth/authorize` with a consent page in Spanish on top of the existing Google sign-in, `/oauth/token` with PKCE S256 and refresh tokens, client registration, the `iss` parameter, a UserInfo endpoint; revocation when an account is deleted; the two guard exceptions. Tests in the style of `backend/test_app.py`, with a fake ChatGPT client on loopback | L |
| 2.2 | The MCP endpoint at `/mcp` on the site's stack, on the real table and the real lesson files. Decide first: the SDK inside the Lambda (needs a dependency build) or the three JSON-RPC methods written by hand | M |
| 2.3 | The page stores a class on the server when the lesson is finished (already required by `docs/content-spec.md`, section 8), shows notes, contact and moments that arrived through the plugin, and explains how to connect | M |
| 2.4 | Notes, contact and moments in their own items, or versioned profile writes, so the page and the plugin cannot overwrite each other | S to M |
| 2.5 | The owner connects on his phone (his action above). If Google sign-in fails inside the ChatGPT app, add a "connect on a computer first" path before going further | owner, then S |

Infrastructure changes (new routes to the function) go through the AWS connector, as the README says.

Not in this phase: the optional UI, Client ID Metadata Documents (dynamic registration is enough to start),
several accounts per learner.

## Phase 3. Trial with the two first users

| Step | Work | Effort |
|---|---|---|
| 3.1 | Route **A** if phase 1 showed personal plans can add the server: each learner adds it on the web once, with help. Route **B** otherwise: the owner's Business workspace; upload the plugin ZIP under Admin console, Plugins, Add, **Upload plugin**; share it with the two members | S |
| 3.2 | Finish the package in `plugin/package/`: real name, real addresses, icons from the design work | S |
| 3.3 | Two weeks of classes. Count per class: note saved or not, approval cards, times the tutor left Spanish or the word list, classes cut off | S, plus the learners' classes |

**Gate.** The two learners prefer it to copy and paste, and at least four of five classes end with a saved
note. Otherwise stay with the hand-off.

## Phase 4. Public listing

Only after a trial that worked. The steps and their sources are in `findings.md`, section 7.1.

| Step | Work | Effort |
|---|---|---|
| 4.1 | Name and domain final. The server's address cannot change after publication without submitting a new plugin | owner |
| 4.2 | Four public pages: site, support, privacy policy, terms. The policy lists what is collected (name, classes, notes, contact log, moments), why, who receives it, how long it is kept and how to delete it. The legal questions already listed in `docs/debate/habits-and-progress.md` apply | M |
| 4.3 | A demo account with a password on the authorization page, for reviewers, with sample classes | S |
| 4.4 | Platform organisation and individual verification | owner |
| 4.5 | Final ZIP; the five positive and three negative test cases run on phone and web; the demo recording | M |
| 4.6 | Upload, fix what the automated checks find, host the domain challenge file at `/.well-known/openai-apps-challenge`, connect and scan the server, fill in the reviewer details | S |
| 4.7 | Submit, wait, publish; link the listing from the site | owner, open-ended wait |
| 4.8 | Upkeep: look at the daily scan results; rerun the eight test prompts whenever OpenAI changes the voice model; a new ZIP and review for any change to the skill | S each time |

## Effort in total

| Phase | Agent work | Owner |
|---|---|---|
| 1 | About one day | 20 minutes |
| 2 | Seven to ten days | 5 minutes, plus the two pending README items |
| 3 | About two days, spread over two weeks of classes | 20 minutes, and three seats for a month on route B |
| 4 | Four to six days, then OpenAI's review | About an hour |

## What would change this plan

- OpenAI opens "Sign in with ChatGPT" to us: step 2.1 shrinks to linking the two identities.
- OpenAI documents a link that opens voice with a plugin, or lets a plugin speak first: the last gap closes
  and the site's button becomes the start of the class.
- Phase 1 fails: none of phases 2 to 4 happens. Step 2.3 is still needed by the site on its own.
