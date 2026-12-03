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
   bare form is refused in any phrase or question that does not carry `{pron}`, `{poss}` or the name slot,
   and in the options it shows (statements and questions alike). Do not reword for taste.
5. `test_pending_then_complete` builds its unfinished topics by deleting files from a copy; it does not depend
   on any topic being unfinished.
6. A new site folder must be added to the deploy step and the smoke check in `.github/workflows/ci.yml`, and to
   `tests/local_server.py`. `intro/` is copied from `origin/video/intro:video/intro/`; three font sizes in
   `intro.css` were raised to 11.5 px here, so reapply that if the files are copied again. The text inside the
   animation is a copy (`C` in `intro.js`).
7. Before pushing, run the browser test against the local server (`python3 tests/local_server.py --no-google`,
   then `node tests/live_check.js http://localhost:8765`); push `main`, wait for CI, and run it again against
   the published address. It is the only browser test (`tests/e2e.js` described the page before the batches
   and was deleted): landing, first runs, sessions in sequence, a checkpoint, the pets gate with its three
   answers, the learner's gender (first run, a profile never asked, "Sobre mí"), the generic topic, the
   hand-off text and pasted notes.
8. A topic with a `gate` (spec 4.6): a change to a lesson of that topic is also a change to its variant.
   `python3 tools/validate_content.py` reports a variant's problems as `[variant <id>]`. `docs/review-applied.md`
   says what the review pass of 3 Dec changed and what it left.
