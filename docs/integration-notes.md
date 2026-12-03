# Integrating content batches: what a later pass repeats

Done on 3 Dec 2026 for batches A to F (all 26 topics, 114 lessons). For the next batch of lessons:

1. `git fetch origin content/batch-X:refs/remotes/origin/content/batch-X` and merge it into `main`. On a conflict
   in a lesson keep the batch's file, then reapply step 4 to it.
2. `python3 tools/validate_content.py --complete` (no topic means every topic). CI runs the same. Expect:
   - **lexicon clashes** between `content/lexicon/*.json` files: pick the form most lessons use, fix the
     other lexicon file and its lessons;
   - **`review` naming `p4`/`p5`:** repoint to a core phrase of the same lesson;
   - **both-genders Spanish:** see step 4.
3. `python3 -m unittest tools/test_validate_content.py`, `node tests/logic.test.js` (it also checks that no
   lesson leaves a slash for any learner), `cd backend && python3 -m unittest test_app`.
4. **Gendered forms.** Authors write "cansado/a". About the learner it becomes "[cansado/a]"; about the named
   person or pet of a `{pron}` lesson it stays bare; about a chosen thing add `agree` and `"g"` on that slot's
   options (see `cars-2`); a third party the page does not know is reworded. In a `{pron}` lesson check each
   bare form by hand: the validator only catches sentences that open with *I*. Do not reword for taste.
5. `test_pending_then_complete` builds its unfinished topics by deleting files from a copy; it does not depend
   on any topic being unfinished.
6. A new site folder must be added to the deploy step and the smoke check in `.github/workflows/ci.yml`, and to
   `tests/local_server.py`. `intro/` is copied from `origin/video/intro:video/intro/`; three font sizes in
   `intro.css` were raised to 11.5 px here, so reapply that if the files are copied again. The text inside the
   animation is a copy (`C` in `intro.js`).
7. Push `main`, wait for CI, then check live at 375×812 (`tests/live_check.js <url>`): landing with the
   animation, a first run, sessions in sequence, the generic topic, the hand-off text and a pasted note.

Open after this pass: `tests/e2e.js` still describes the page before the batches (four Formula 1 lessons,
"adelantar") and fails; `tests/live_check.js` replaces it for now.
