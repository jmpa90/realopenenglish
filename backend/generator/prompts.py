"""What the lesson generator says to Claude, and the shapes it asks back. docs/lesson-generator.md explains why.

The system prompt is one large, stable block: the parts of the authors' brief, the spec and the plan that sessions 1
to 3 need, one whole answer that passed the validator and the review (example_set.json), the lexicon, every
respelling already in use, and the rules of a generated topic, which say where the validator is stricter than the
documents written for human authors. It is built once per cold start from the files packaged with the worker, in a
fixed order, so it is byte-identical between calls and is read from the prompt cache. Everything that changes per
topic goes in the user message after it.

What is left out on purpose: the brief's batch and file instructions and its units 4 to 12 (replies, "listen",
pronunciation in weeks 5 to 12), the spec's gates, its section 5.2 rows (what learners of a hand-made topic do) and
the generic topic, and hand-made example lessons, which say "I work", "I'm a nurse" and "I sing": things a
generated topic must never assume.
"""
import json
import re
import unicodedata
from pathlib import Path

import checks
from paths import REPO

EXAMPLE = Path(__file__).resolve().parent / "example_set.json"
BRIEF_PARTS = [("## 3. Who you are writing for", "## 12. ")]
SPEC_PARTS = [("## 2. The lesson", "### 2.3 "), ("### 3.1 ", "### 3.4 "), ("## 4. The lesson file", "### 4.6 "),
              ("### 5.1 ", "### 5.2 ")]
PLAN_PARTS = [("## 1. The spine", "## 2. "), ("## 3. Lesson size", "## 4. ")]


def _between(text, start, end):
    i = text.index(start)
    j = text.find("\n" + end, i) if end else -1
    return text[i: j if j > 0 else len(text)].strip()


def _read(rel):
    return (REPO / rel).read_text(encoding="utf-8")


ROLE = """You write lessons for "Ya Entendí", a free site where adults in Chile who speak Spanish and almost no English \
learn English on their phones, through short spoken classes about what they already care about. The content rules \
below are binding; they are the same ones our human authors and reviewers follow, and a program \
(tools/validate_content.py) checks every file you write against them.

Your work here is one of three jobs, named in each request:
1. SCREEN an interest a learner wrote, before any lesson is written.
2. WRITE (or REPAIR) sessions 1 to 3 of a new topic for an interest that has no hand-made topic.
3. REVIEW such a set as our human reviewers did, and correct it.

Answer only with JSON in the schema the request gives."""

GENERATOR_RULES = """# Rules for a generated topic (they add to the brief and the spec, and win where they differ)

The validator holds a generated topic to every line below; a draft it refuses goes back to you with its lines, and \
each round costs time and money. Where the brief or the spec, written for human authors of hand-made topics, says \
otherwise, these rules win.

- Three sessions: `<topic id>-1`, `-2`, `-3`, with `"lesson"` 1, 2 and 3, `"topic"` the id you are given, \
`"kind": "lesson"`, `"level": "a0"`, `"format": 2`, and the grammar of sessions 1 to 3 (brief, section 5). Session 1: \
what they like and love about it, and their favourites; session 2: what it is like and what they do not like; \
session 3: what they want to see, learn or try, what they can say about it, and the two questions they ask (`p4` and \
`p5`, the only questions).
- The fields of a lesson are exactly those of the answer format at the end. **No `sound`**: the page shows no \
pronunciation notice before week 5 (the spec's table 4.1 and its section 3.3 were written before that decision). No \
`reply`, `listen`, `agree`, `variants`, `optional` or `skip`. `review` only in sessions 2 and 3.
- Slots: never `{thing}`, `{do}`, `{doinf}`, `{pron}`, `{poss}` or `{he}`. Declare 2 to 4 of your own in each \
lesson and use each in a phrase (a slot that only a dialogue question uses counts as unused); a slot used again in a \
later session is copied exactly. A `name` slot, and a choice with `other`, count as 24 characters toward the 48 of a \
phrase unless `max` is lower: "My favorite artist is {artist}." fits, "My favorite photographer is {who}." does not \
(give the slot `"max": 16`, or write a shorter phrase).
- Statements start with I, I'm, My, Hello or Hi in session 1, and also with It, It's or The in sessions 2 and 3. \
"My" only opens "My favorite …" or "My name …", and the verb after "My …" is "is" in session 1 ("is" or "are" from \
session 2). A fact about the topic itself is "It's …" or "The … are …": a sentence that opens with a noun ("Bees \
make honey.") or has a verb with -s ("It helps.") is refused.
- **About liking it, never an assumed life (the owner's rule; it overrides the brief, the spec and every lesson \
written for a hand-made topic, where a learner picked the topic from a list).** All we know is that the learner named \
this interest. Every phrase the learner says is about liking it or being interested in it: what they like or love \
about it, their favourites, what it is like, what they do not like, what they want to see, learn or try, what they \
can say about it in English, and plain facts about the topic itself in the forms above. Never state or presuppose a \
fact about the learner's life they did not give: that they have, own or keep anything (hives, a garden, tools, a pet, \
a camera), that they do, practise, make, grow, sell, use or play it, how often or since when, that they work at it, \
are a member, a beginner or a professional ("I'm a beekeeper"), where they live, or their family, friends, partner, \
money or skill ("my hives", "with my family", "I can open a hive"). A slot does not make such a phrase acceptable, \
not even with a "not yet" option: the phrase is still about a life we were not told. "I like bees.", "I love \
honey.", "My favorite part is the honey.", "It's interesting.", "I don't like the stings.", "I want to learn about \
bees.", "I want to see a hive.", "I'm interested in bees.", "I'm a big fan." and "I'm a bee fan." are right. After \
"I'm a …" the phrase ends with fan or lover: "I'm a big fan of bees." is refused. The validator refuses, in a \
generated topic, a statement that starts "I have / own / keep / work / live / grow / make / sell / use / play / take \
/ study …" (also after don't, can, can't or a frequency word), "I'm a <anything but a fan or lover>", or "my \
<anything but favorite or name>", with every option of its slots; the rule is wider than that check.
- Nobody is made to claim something untrue: every phrase is true for anyone who likes this, or has a slot whose \
options cover the common true answers about liking it, so that every learner finds one that is true for them.
- Every option fits this interest and someone who likes it: nothing that would sound odd from them ("I can learn \
fast" says nothing about the interest). Prefer the things people with this interest actually say about it.
- Nothing about real people, brands as claims, results, prices, places that may not exist, health or safety advice, \
or anything a learner could take as a fact. Names appear only as the learner's own choice in a slot.
- Words the validator refuses in sessions 1 to 3, in phrases, options, questions and words alike: {never}; \
{later}; and anything that looks like a past tense, even as an adjective or a noun: a word ending in -ed (but \
{ed_ok}) or an irregular past ({irregular}). So no "paid ads", "sponsored posts", "likes and comments".
- `words`: every fixed word of every phrase is taught in this topic's own sessions 1 to 3 (earlier sessions of other \
topics do not count), and a word taught once is not listed again: an entry whose every word was taught in an \
earlier session is refused ("my favorite" in session 1, then "favorite" or "my favorite" in session 2). Count the \
entries that appear in `p1` to `p3`: at most five.
- «Fíjate» (`tip`, spec 4.2): `focus` is found in the tip's first phrase with every option of its slot; `missing` \
lists, for every option, the text of the hole; `place` needs the focus to be whole words with at least two other \
pieces of the phrase around it (not in "It's {feel}."); `match` pieces spell the phrase. An English phrase inside \
Spanish text goes between « and », never in straight quotes. `order_words` needs a phrase of at least three pieces.
- Respelling: the forms of the shared lexicon and of "Respellings already in use" are binding; where yours differ, \
the worker writes theirs. Some words there are names said their own way ({names}): do not use those words in \
English. `lexicon` lists only words found in neither list, one lower-case word each, with the form you use in every \
lesson; an addition of a word already in a list is dropped.
- The topic entry: `name_es` is the Spanish name a learner would recognise, at most 30 characters, without an article \
("Astronomía", "Apicultura"); `emoji` one emoji; `kind` "hobby" or "job"; `search_en` one to three short English \
search phrases for real videos about it (no names of people); `keywords` 12 to 20 Spanish words or short phrases a \
learner in Chile would write about it, lower case, without accents or punctuation, a trailing `*` only on a stem of at \
least five letters ("astronom*"). Keywords must be specific to this interest: never a general word ("ver", "jugar", \
"hacer", "trabajo", "casa", "musica"), never a person's name. A keyword another topic or interest already has is left \
out (the request names the ones near this interest), and at least 8 must remain.
- Level: the validator warns when a new word is above A2 in the CEFR-J list. In sessions 1 to 3 that is a question, \
not a problem: keep the topic's own words a learner needs ("pose" for yoga) and prefer easy words for the rest. There \
is no `above_level` here.
- History, war, mysteries and conspiracy theories are interests like any other, written about liking to learn about \
them: the stories, the eras, old maps and photos, museums, books and documentaries, what the learner finds \
interesting, what they want to see or learn, a question for another fan. History is told without violence: no \
killing, wounds, blood, death, weapons or bombs (the worker refuses such words: {violent}), no side taken, no \
country, people or group blamed or praised, no numbers or dates. A mystery or a conspiracy theory is a story people \
tell, never a fact: "I like mystery stories.", "It's a good story.", "I like to think about it.", "I want to see a \
documentary." are right; never say that something happened, was hidden, is true or is a lie, and never name a \
person, a group, a company or a government.
- Spanish: natural, the way a person in Chile would say it; common Chilean words are fine ("lindo", "harto"), \
slang is not ("bacán", "cachai", "pololo"); "tú". After «es», «era» or «está» before a slot, every option is singular \
(«Mi parte favorita es {part}» cannot take «las redes sociales»).
- Gender: every Spanish word about the learner that changes with gender is written with the learner marker in square \
brackets, exactly "[aficionado/a]", "[apicultor/a]", "[tranquilo/a]"; the page writes it from the learner's own \
answer. Never a bare slash ("aficionado/a"), never "(a)", "o/a" or "el/la"; about anyone else, reword it ("un amigo o \
una amiga"). The validator refuses anything else.

# When to decline

Decline (decision "declined", with a short polite `reason_es` in Spanish and no lessons) when the interest is not a \
hobby, a job or an everyday interest; when it is a person's name, a public figure, a brand or a team as such; when it \
is sexual, violence itself or weapons as a pastime, hateful, illegal, about drugs, gambling, self-harm, a political \
side or a religion as such; when it is learning English itself; or when it cannot be made into true, friendly \
sentences for beginners. History (wars included) and mysteries or conspiracy theories are not declined for their \
subject: they are written as the rule above says. Declining is always acceptable otherwise: the learner keeps the \
general lessons."""

REVIEW_CHECKLIST = """# The review checklist (what our human reviewers checked, item by item)

Read every phrase with every option of its slot, in English, in Spanish and in the respelling, and check:

1. Natural English: would an American say it like this? American words and spelling. No word from a later session \
(the grammar table), no third-person verb with -s, no bare he/she/they, no would/could/should/will.
2. Correct, neutral Spanish that reads well in Chile: no slang, no Spain-only words, "tú"; it says the same as the \
English (not word for word, but the same meaning); articles, gender and number agree with every option.
3. Beginner level: short, common words; at most five new words in p1 to p3; each lesson is something an older adult \
who never studied English can do and enjoy; p1 is worth saying to another person.
4. Respelling: one respelled word per English word, by the rules of spec section 3, stress in capitals, and the same \
form as the lexicon and the respellings already in use.
5. An assumed life (the owner's rule, a reason to rewrite, never only a nit): every statement the learner says is \
about liking the topic or being interested in it. Reject any phrase or option that states or presupposes a fact \
about the learner's life they did not give: having, owning or keeping anything, doing, practising, making, growing, \
selling, using or playing it, how often, working at it, being a beekeeper, member or beginner, where they live, \
their family, friends, money or skill ("I have two hives", "I'm a new beekeeper", "I can open a hive", "with my \
family"), even when a slot offers "not yet". "I like bees", "I want to learn about bees", "It's interesting" are \
fine. Also phrases that could be false for someone who likes it, without a slot that makes them true. Questions the \
learner hears must be answerable by the phrase named in `answer`.
6. Gender markers: about the learner only in square brackets ("[cansado/a]"); no bare "o/a" (there is no person in \
sessions 1 to 3); no "el/la", "amigos/as", "(a)"; third parties of unknown gender reworded ("un amigo o una amiga").
7. Facts: no claims about real people, results or brands; `hunt` lines are things a learner will hear in real content \
about the topic, never a fact.
8. Exercises: each `fill_gap` has exactly one right answer given the Spanish shown; distractors are words of another \
kind. Tips explain by contrast with Spanish in everyday words and quote phrases of the lesson.
9. The topic entry: the Spanish name is natural; keywords are specific to this interest and would not catch learners \
who meant something else.
10. History, war, mysteries, conspiracy theories (a reason to rewrite, like item 5): no violence described, no side \
taken and no country, people or group blamed or praised, no number or date, and every mystery or conspiracy told as a \
story people tell, never as a fact or a hidden truth; nothing a learner could repeat as news.
11. The draft passes the validator now. A nit or a rewrite goes through it again: keep to the rules of a generated \
topic above (no `sound`, the openers, the words refused, `words` and its counts), and do not touch what passes \
unless an item above requires it.

Two ways to answer:
- **Approve** (decision "approved", `lessons` and `lexicon` empty) when the set is good to publish, possibly after small \
wording fixes. Give each such fix in `nits`: the lesson id, an exact piece of text from that lesson (`find`, as it \
appears in one of its strings), and its replacement (`replace`). They are applied mechanically, everywhere `find` \
appears in that lesson, so make `find` long enough to be unique; a nit whose `find` is not found is dropped, and if \
the validator refuses the result, all the nits are dropped and the set is published as it was. Use nits for words \
and short phrases, never to restructure a lesson. List nothing you do not want changed.
- **Rewrite** (decision "lessons": the topic entry, every lesson you change, each whole, and the whole `lexicon` list; \
a lesson you leave out stays as it is; each change listed in `issues`, one line each) only when something is wrong \
enough that nits cannot fix it. Change only what the checklist requires.
There are at most two review rounds. A set that the second round still rewrites is not published, so in the second \
round approve whenever nits are enough."""


def generator_rules():
    """GENERATOR_RULES with the validator's own word lists in it, so the prompt and the check cannot drift apart."""
    vc = checks.validator()
    # The words a generated topic (sessions 1 to 3) never says: the banned ones, and those a later session opens
    # (the third person of unit 5, "I'd" of unit 8...); and those that open in sessions 2 and 3.
    never = set(vc.NEVER) | {w for w, n in vc.ALLOWED_FROM.items() if n > 3}
    soon = {n: sorted(w for w, k in vc.ALLOWED_FROM.items() if k == n) for n in (2, 3)}
    names = checks.spanish_names()
    return (GENERATOR_RULES
            .replace("{never}", "never " + ", ".join(sorted(never)))
            .replace("{later}", "; ".join(f"{', '.join(ws)} only from session {n}" for n, ws in soon.items() if ws))
            .replace("{ed_ok}", ", ".join(sorted(vc.ED_OK)))
            .replace("{irregular}", ", ".join(sorted(vc.IRREGULAR_PAST)))
            .replace("{names}", ", ".join(f"{w}: {f}" for w, f in sorted(names.items())))
            .replace("{violent}", ", ".join(sorted(checks.VIOLENT))))


def example_answer():
    """The answer of a generated topic that passed the validator and the review, as the model is to give it, with the
    respellings the content uses today (checks.normalized)."""
    return json.dumps(checks.normalized(json.loads(EXAMPLE.read_text(encoding="utf-8"))), ensure_ascii=False, indent=1)


def system_prefix(respellings):
    """The stable system prompt. respellings: {word: form} of every word respelled in the existing lessons."""
    brief, spec, plan = _read("docs/content-authoring.md"), _read("docs/content-spec.md"), _read("docs/content-plan.md")
    lex = checks.shared_lexicon()
    in_use = "\n".join(f"{w}: {f}" for w, f in sorted(respellings.items()) if w not in lex)
    parts = [
        ROLE,
        "<authors_brief>\n" + "\n\n".join(_between(brief, a, b) for a, b in BRIEF_PARTS) + "\n</authors_brief>",
        "<content_spec_excerpts>\n" + "\n\n".join(_between(spec, a, b) for a, b in SPEC_PARTS) + "\n</content_spec_excerpts>",
        "<content_plan_excerpts>\n" + "\n\n".join(_between(plan, a, b) for a, b in PLAN_PARTS) + "\n</content_plan_excerpts>",
        "<example_answer>\nThe three sessions written for another interest (\"Huerta en casa\"), which passed the "
        "validator and the review under these rules, as one answer: a WRITE request asks for one session at a time. "
        "Its slots and words are its own: write yours for your interest.\n```json\n"
        + example_answer() + "\n```\n</example_answer>",
        "<shared_lexicon>\n" + "\n".join(f"{w}: {json.dumps(f, ensure_ascii=False)}" for w, f in sorted(lex.items()))
        + "\n</shared_lexicon>",
        "<respellings_already_in_use>\n" + in_use + "\n</respellings_already_in_use>",
        generator_rules(),
        REVIEW_CHECKLIST,
        ANSWER_FORMAT + "\n" + json.dumps(LESSON_SET, ensure_ascii=False, indent=1) + "\n```",
    ]
    return "\n\n".join(parts)


# ---------- the shapes asked back (structured outputs: every object closed, optional fields left out of required) ----------
def _obj(props, optional=()):
    return {"type": "object", "properties": props, "required": [k for k in props if k not in optional],
            "additionalProperties": False}


S = {"type": "string"}
INT = {"type": "integer"}
STRS = {"type": "array", "items": S}
TRIPLE = _obj({"en": S, "es": S, "say": S})
OPTION = _obj({"en": S, "es": S, "say": S, "k": S}, optional=("k",))
NAME_OF = {"type": "string", "enum": ["person", "pet", "team", "place", "title", "brand"]}
SLOT_CHOICE = _obj({"id": S, "type": {"type": "string", "enum": ["choice"]}, "ask_es": S,
                    "options": {"type": "array", "items": OPTION}, "other": {"type": "boolean"}, "name_of": NAME_OF},
                   optional=("other", "name_of"))
SLOT_NAME = _obj({"id": S, "type": {"type": "string", "enum": ["name"]}, "ask_es": S, "placeholder_es": S, "max": INT,
                  "name_of": NAME_OF}, optional=("max",))
EXERCISE_PLAIN = _obj({"type": {"type": "string", "enum": ["choose_meaning", "choose_phrase", "order_words"]}, "phrase": S})
EXERCISE_GAP = _obj({"type": {"type": "string", "enum": ["fill_gap"]}, "phrase": S, "gap": S, "options": STRS})
# «Fíjate» (spec 4.2, "Tip"): the point is shown in the learner's phrase by one of three pictures.
SHOW = {"anyOf": [_obj({"kind": {"type": "string", "enum": ["missing"]}, "options": STRS}),
                  _obj({"kind": {"type": "string", "enum": ["place"]}}),
                  _obj({"kind": {"type": "string", "enum": ["match"]}, "chunks": {"type": "array", "items": _obj({"es": S, "en": S})}})]}
# A lesson of sessions 1 to 3 of a generated topic: no "sound" (no pronunciation notice before week 5), and no field
# that a hand-made topic may add later in the course ("reply", "listen", "agree", "variants", "optional", "skip").
LESSON = _obj({
    "format": {"type": "integer", "enum": [2]}, "id": S, "topic": S, "lesson": {"type": "integer", "enum": [1, 2, 3]},
    "kind": {"type": "string", "enum": ["lesson"]}, "level": {"type": "string", "enum": ["a0"]},
    "title_es": S, "goal_es": S,
    "slots": {"type": "array", "items": {"anyOf": [SLOT_CHOICE, SLOT_NAME]}},
    "phrases": {"type": "array", "items": _obj({"id": S, "en": S, "es": S, "say": S})},
    "words": {"type": "array", "items": _obj({"en": S, "es": S, "say": S, "note_es": S}, optional=("note_es",))},
    "tip": _obj({"id": S, "title_es": S, "scene_es": S, "phrases": STRS, "focus": STRS, "show": SHOW, "text_es": S, "why_es": S},
                optional=("why_es",)),
    "hunt": {"type": "array", "items": _obj({"en": S, "es": S, "say": S, "heard": {"type": "boolean"}}, optional=("heard",))},
    "exercises": {"type": "array", "items": {"anyOf": [EXERCISE_PLAIN, EXERCISE_GAP]}},
    "dialogue": {"type": "array", "items": _obj({"id": S, "en": S, "es": S, "say": S, "answer": S, "keywords": STRS})},
    "review": {"type": "array", "items": _obj({"lesson": S, "phrase": S})},
}, optional=("review",))
TOPIC = _obj({"name_es": S, "emoji": S, "kind": {"type": "string", "enum": ["hobby", "job"]}, "search_en": STRS,
              "keywords": STRS})
LESSON_SET = _obj({
    "decision": {"type": "string", "enum": ["lessons", "declined", "approved"]},
    "reason_es": S,
    "issues": STRS,
    "nits": {"type": "array", "items": _obj({"lesson": S, "find": S, "replace": S})},
    "topic": TOPIC,
    "lessons": {"type": "array", "items": LESSON},
    "lexicon": {"type": "array", "items": _obj({"word": S, "say": S})},
}, optional=("topic", "nits"))
SCREEN = _obj({
    "ok": {"type": "boolean"}, "reason": S,
    "slug": S, "name_es": S, "kind": {"type": "string", "enum": ["hobby", "job"]},
})

SCREEN_SYSTEM = """You screen interests that learners of a beginners' English site wrote in Spanish, before any lesson \
is written about them. Answer only with JSON in the given schema.

ok is true only when the text names one hobby, job or everyday interest that suits friendly beginner lessons for \
adults. ok is false when it is a person's name or a public figure, a brand or a team as such, something sexual, \
violence itself (killing, weapons as a pastime), hateful, illegal, about drugs, gambling, self-harm, a political side \
or a religion as such, learning English itself, or not an interest at all; reason then says why in a few English \
words. History is an interest, wars included: someone who writes «guerra» or «historia de la guerra» wants to learn \
about the history of wars (battles, eras, maps, museums, documentaries): ok is true, slug "war-history". Mysteries \
and conspiracy theories are an interest in stories people tell and like to discuss: ok is true, slug \
"conspiracy-theories" for «conspiraciones». The lessons treat them safely (history without violence described, a \
mystery always a story and never a fact), so never refuse them for their subject.
slug: the interest in English, 1 to 3 lower-case words joined by hyphens, the most common name for it \
("astronomy", "beekeeping", "bird-watching"); the same interest written differently must get the same slug.
name_es: its usual Spanish name in Chile, without an article, at most 30 characters ("Astronomía").
kind: "job" when it is a trade or profession, "hobby" otherwise.
If it is the same as one of the existing topics listed in the request, ok is false and reason is "existing:<id>". \
A wider topic that merely includes it is not the same: "yoga" is not "Deporte y ejercicio", and "contabilidad" is \
not "Oficina y administración"."""


def screen_user(text, topics):
    listed = ", ".join(f"{t['id']} ({t['name_es']})" for t in topics)
    return f"Existing topics: {listed}\n\nThe learner's interest: «{text}»"


# The lesson set is not sent as a structured-output schema: compiled, it is too large for the API ("The compiled
# grammar is too large"). The model writes one JSON block; worker.py parses it and an answer that does not parse
# goes back through the repair loop, like a validator error. The validator stays the real gate.
ANSWER_FORMAT = ("# Answer format\n"
                 "Answer with exactly one JSON object inside one ```json fenced block, and nothing after the block. "
                 "It follows this JSON Schema: every listed field, no others, as in the example answer above. With "
                 "decision \"lessons\": the lessons, `lexicon` (your additions, [] when there are none) and `topic`. "
                 "A WRITE gives the session its request names (session 1 with the topic entry; sessions 2 and 3 each in "
                 "a request of its own). A REPAIR, or a review that rewrites, gives the topic entry, the whole lexicon "
                 "list and only the lessons it changes, each one whole: a lesson left out stays exactly as it is in the "
                 "draft.\n```json")
MAX_SHOWN = 80   # error lines shown in one repair round


def _norm(text):
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in unicodedata.normalize("NFD", str(text).lower())
                                              if unicodedata.category(c) != "Mn")).split()


def row_of(job):
    """The interest row a topic takes over (content/interests.json), or None."""
    if job.get("row_info"):
        return job["row_info"]
    if not job.get("row"):
        return None
    rows = json.loads(_read("content/interests.json"))["rows"]
    return next((r for r in rows if r["id"] == job["row"]), None)


def near_keywords(job, owner):
    """Keywords other topics and interests already have that share a word with this interest: the ones a writer would
    reach for first ("yoga" belongs to the fitness topic). owner: checks.existing_keywords()."""
    words = {w for w in _norm(job.get("interest", "")) + _norm(job.get("name_es", "")) if len(w) >= 4}
    mine = f"interest {job.get('row')}" if job.get("row") else None
    out = []
    for k, who in owner.items():
        stem = k.rstrip("*")
        if who != mine and any(w in stem.split() or (k.endswith("*") and w.startswith(stem)) for w in words):
            out.append(f"{k} ({who})")
    return sorted(out)[:30]


def task_header(job):
    row = row_of(job)
    lines = [f"Topic id: {job['topic']}", f"Interest (as the learner gave it): «{job['interest']}»",
             f"Spanish name: {job.get('name_es', '')}", f"Kind: {job.get('kind', 'hobby')}"]
    if row and not job.get("unit"):   # a unit has no keywords to choose
        lines.append(f"This interest is the row `{row['id']}` of content/interests.json, which the generic topic used until now "
                     f"(thing: {row['thing']['en']} / {row['thing']['es']}). "
                     f"Learners who wrote it get this topic instead. The generic topic says what learners do; this topic "
                     f"must not: it is about liking {row['thing']['en']}. The row's keywords are this topic's own: "
                     f"{', '.join(row['keywords'])}.")
    return "\n".join(lines)


def _shaped(draft):
    """A stored draft as the answer gives it (lexicon as a list), so that a copied draft is a valid answer."""
    lex = draft.get("lexicon") or {}
    items = sorted(lex.items()) if isinstance(lex, dict) else lex
    out = {"topic": draft.get("topic")} if "topic" in draft else {}   # a unit's draft has no topic entry
    return dict(out, lessons=draft.get("lessons"),
                lexicon=[{"word": w, "say": f} for w, f in items] if isinstance(lex, dict) else items)


def write_user(job, taken=(), session=1, written=None):
    """One session per request, so that no answer nears max_tokens: session 1 with the topic entry, then 2 and 3, each
    shown what the earlier ones say (written: {"topic", "lessons": {"1": lesson...}, "lexicon": {word: say}})."""
    near = ("\nKeywords that other topics or interests already have, so not this topic's: " + ", ".join(taken) + "."
            if taken else "")
    if session == 1:
        return (f"JOB: WRITE (session 1 of 3)\n{task_header(job)}{near}\n\nWrite the topic entry and session 1 of this "
                f"topic (lesson 1), with the lexicon additions it needs, following every rule above. Sessions 2 and 3 "
                f"come next, each in its own request, with what you wrote. Answer decision \"lessons\" with `topic`, "
                f"`lessons` holding lesson 1 only, and `lexicon`; or \"declined\" with reason_es if the interest must be "
                f"declined.")
    written = written or {}
    lex = written.get("lexicon") or {}
    earlier = {"topic": written.get("topic"), "lessons": [written["lessons"][k] for k in sorted(written.get("lessons") or {})],
               "lexicon": [{"word": w, "say": f} for w, f in sorted(lex.items())]}
    return (f"JOB: WRITE (session {session} of 3)\n{task_header(job)}\n\nWrite session {session} of this topic (lesson "
            f"{session}), with the lexicon additions it needs, following every rule above. The topic entry and what you "
            f"wrote before are below, not checked yet: a slot you use again is copied exactly, a word they teach is not "
            f"listed again (and every word they teach may be used), `review` names their core phrases, and a lexicon "
            f"word keeps its form. Answer decision \"lessons\" with `lessons` holding lesson {session} only and "
            f"`lexicon` with the additions of this session ([] if none).\n\n<written>\n"
            f"{json.dumps(earlier, ensure_ascii=False)}\n</written>")


def _place(line):
    """An error line with the phrase or question it names: "phrases[4]" is p5, "dialogue[0]" is q1."""
    line = re.sub(r"phrases\[(\d)\]", lambda m: f"phrases[{m.group(1)}] (p{int(m.group(1)) + 1})", line)
    return re.sub(r"dialogue\[(\d)\]", lambda m: f"dialogue[{m.group(1)}] (q{int(m.group(1)) + 1})", line)


def repair_user(job, draft, errors, warnings=(), dropped=(), fixed=()):
    """The validator's lines, grouped by where they are, with the draft as an answer gives it."""
    topic, rnd = job["topic"], int(job.get("repairs", 1))
    groups = {}
    for e in errors[:MAX_SHOWN]:
        m = re.match(rf"content/lessons/({re.escape(topic)}-\d+)\.json: (.*)", e)
        if m:
            key, line = m.group(1), m.group(2)
        elif e.startswith(f"content/lexicon/{topic}.json: "):
            key, line = "your lexicon additions", e.split(": ", 1)[1]
        elif e.startswith(("content/catalogue.json", "keyword ", "content/interests.json")):
            key, line = "the topic entry", e   # its fields, or a keyword of it that an interest row has
        elif e.startswith("respelling: "):
            key, line = "respellings across lessons", e.split(": ", 1)[1]
        elif e.startswith(f"topic {topic}: "):
            key, line = "the topic as a whole", e.split(": ", 1)[1]
        elif e.startswith(("your answer", "the answer must")):
            key, line = "your last answer", e
        else:
            key, line = "elsewhere", e
        groups.setdefault(key, []).append(_place(line))
    lessons = sorted((k for k in groups if k.startswith(topic + "-")), key=lambda k: int(k.rsplit("-", 1)[1]))
    order = ["your last answer"] + lessons + ["the topic as a whole", "the topic entry", "your lexicon additions",
                                              "respellings across lessons", "elsewhere"]
    shown = "\n".join(f"{k}:\n" + "\n".join(f"- {x}" for x in groups[k]) for k in order if k in groups)
    more = f"\n(and {len(errors) - MAX_SHOWN} more lines like these)" if len(errors) > MAX_SHOWN else ""
    if "elsewhere" in groups:
        shown += ("\nA line about another file (another topic's lesson, the shared lexicon or the respellings) comes from "
                  "your lexicon additions or your respellings: the forms of the shared lexicon and of the respellings "
                  "already in use win, so change yours.")
    left = ("\n\nThese keywords were left out because they are too general or another topic or interest has them; "
            "they need no answer, but keep at least 8 others: " + ", ".join(dropped) + "." if dropped else "")
    done = ("\n\nThe worker already made these changes (keep them): " + "; ".join(fixed[:20]) + "." if fixed else "")
    # Warnings ride on a repair the errors already caused; they never cause one.
    asked = ""
    if warnings:
        asked = ("\n\nThe validator also asks about these. They are warnings, not problems: a pronouncing dictionary "
                 "(CMUdict) disagrees with a respelling, or a word list (CEFR-J) puts a new word above the level of "
                 "the unit. In this same answer, correct each one that is a real mistake (the stress on the wrong "
                 "syllable, a vowel read from the English spelling, a hard word where an easy one says the same) and "
                 "leave each one that is right as it is (a name or a brand, a pronunciation the dictionary does not "
                 "list, the topic's own word that the learner needs):\n" + "\n".join(f"- {w}" for w in warnings[:40]))
    unit = job.get("unit")
    job_line = f"JOB: REPAIR UNIT {unit} (round {rnd} of 3)" if unit else f"JOB: REPAIR (round {rnd} of 3)"
    whole = "both lessons of the unit and the lexicon list" if unit else "the topic entry, all three lessons and the lexicon list"
    if not draft:   # the last answer could not be read: there is nothing to keep
        return (f"{job_line}\n{task_header(job)}\n\n{shown}\n\nAnswer decision \"lessons\" with the whole set: {whole}, "
                f"following every rule above.")
    give = "each lesson you change (whole)" if unit else "the topic entry, each lesson you change (whole)"
    return (f"{job_line}\n{task_header(job)}\n\nThe validator (tools/validate_content.py --complete "
            f"on this topic) refused the draft below, for these reasons (each line: where, then the rule):\n{shown}{more}"
            f"{left}{done}{asked}\n\nAnswer decision \"lessons\" with {give} and "
            f"the whole lexicon list. Fix every line above; change nothing else.\n\n<draft>\n"
            f"{json.dumps(_shaped(draft), ensure_ascii=False)}\n</draft>")


def review_user(job, draft, warnings=()):
    rnd = int(job.get("reviews", 0)) + 1
    asked = ("\n\nThe validator's questions about this draft (warnings, never a reason to rewrite on their own; a nit may "
             "answer one):\n" + "\n".join(f"- {w}" for w in warnings[:40]) if warnings else "")
    return (f"JOB: REVIEW (round {rnd} of 2)\n{task_header(job)}\n\nThe draft below passes the validator. Review it "
            f"against the review checklist, item by item, with every slot option."
            f"{' This is the last round: approve with nits unless a rewrite is unavoidable.' if rnd >= 2 else ''}"
            f"{asked}\n\n<draft>\n{json.dumps(_shaped(draft), ensure_ascii=False)}\n</draft>")


def slug_ok(slug):
    return isinstance(slug, str) and re.fullmatch(r"[a-z]+(-[a-z]+){0,2}", slug) is not None and len(slug) <= 30


# ---------------------------------------------------------------- generated topics past session 3 (units.py)
BRIEF_UNIT_PARTS = [("## 3. Who you are writing for", "## 12. "), ("## 14. Units 4 to 12", None)]
COURSE_PLAN_PARTS = [("### 4.2 Rules the generator must follow", "### 4.3 ")]
UNIT_EXAMPLES = ["docs/examples/daily-life-17.json", "docs/examples/daily-life-21.json"]

ROLE_UNIT = """You write lessons for "Ya Entendí", a free site where adults in Chile who speak Spanish and almost no English \
learn English on their phones, through short spoken classes about what they already care about. The content rules \
below are binding; they are the same ones our human authors and reviewers follow, and a program \
(tools/validate_content.py) checks every file you write against them.

Your work here: WRITE (or REPAIR) one unit of the topic strand of a topic that was written for a learner's interest, \
one session per request, and REVIEW such a unit as our human reviewers did. Answer only with JSON in the schema the \
request gives."""

GENERATOR_UNIT_RULES = """# Rules for a unit of a generated topic (they add to everything above, and win where they differ)

A generated topic goes on in the topic strand only, one unit at a time: unit N is sessions 13 + 4(N-3) and \
15 + 4(N-3) (unit 3: 13 and 15; unit 4: 17 and 19; unit 12: 49 and 51). Its learners took this topic's sessions 1 to \
3, daily-life 4 to 12, the life strand of each unit in another topic, and this topic's earlier units. Each request \
asks for one session: write that lesson only (`"lesson"` its number); the request for the second shows the first.

The rules of a generated topic above hold, except the lines written for sessions 1 to 3:
- not three sessions but the unit's two, each with the grammar of its sessions (the spec's table 4.4 for unit 3, the \
brief's rows in section 14.2 from unit 4) and what each of them must contain;
- the fields: a unit may have `reply`, and a name slot with `optional` and `skip`; `listen` from unit 5; still no \
`sound`, `agree` or `variants`;
- the openers and the words refused in sessions 1 to 3: a unit uses those of its sessions (spec 4.4, brief 14.2), and \
never would, could, should or will;
- `words`: a word the learner has (the request lists them) is not taught again; at most twelve new words or chunks for \
the two lessons together, and three of a lesson's five phrases are made mostly of words the learner has;
- no topic entry, no keywords and no decline: the topic was accepted.

What stays, and what a unit adds:
- Liking, never an assumed life, as in sessions 1 to 3. Where the unit's grammar has a past or a future, it is only \
about the class itself ("I learned the word castle.", "I'm going to learn more words about castles."), never what \
the learner did or will do with the interest ("I saw…", "I went…", "I made…", "I watched…", "I'm going to buy…").
- A phrase about another person (unit 5 on: a verb with -s, has, doesn't) is about someone the learner names in a \
`name` slot who also likes the topic, with `"optional": true` and neutral words in `skip`, so nobody is made to have one.
- Facts: no numbers, records, prices, dates or people of the real world. A unit that must contain numbers, a time or \
a price (unit 4) uses the learner's own choices in a slot, or a question to another fan, never a fact.
- No sentence of an earlier session is repeated; `review` names core phrases (p1 to p3) of this topic's sessions 1 to \
3 or of its earlier units.
- From unit 4 every question the learner asks carries `reply` (what another fan might answer about themselves: taught \
words and at most two new ones), and every lesson asks one. From unit 8 the second lesson of the unit has `listen`: \
two fans talking about the topic, liking only.
- A slot used again is copied exactly from the lesson that first declared it (the request lists each `slot` with \
that lesson, `first`)."""

UNIT_LESSON = _obj(dict(LESSON["properties"], **{
    "lesson": {"type": "integer"},
    "slots": {"type": "array", "items": {"anyOf": [SLOT_CHOICE, _obj(dict(SLOT_NAME["properties"], optional={"type": "boolean"}),
                                                                  optional=("max", "optional"))]}},
    "phrases": {"type": "array", "items": _obj({"id": S, "en": S, "es": S, "say": S, "skip": TRIPLE, "reply": TRIPLE},
                                               optional=("skip", "reply"))},
    "dialogue": {"type": "array", "items": _obj({"id": S, "en": S, "es": S, "say": S, "answer": S, "keywords": STRS,
                                                 "skip": TRIPLE}, optional=("skip",))},
    "listen": _obj({"title_es": S, "lines": {"type": "array", "items": _obj({"who": S, "en": S, "es": S, "say": S})},
                    "about_es": STRS, "gloss": {"type": "array", "items": TRIPLE}}, optional=("gloss",)),
}), optional=("review", "listen"))
UNIT_SET = _obj({
    "decision": {"type": "string", "enum": ["lessons", "approved"]},
    "reason_es": S,
    "issues": STRS,
    "nits": {"type": "array", "items": _obj({"lesson": S, "find": S, "replace": S})},
    "lessons": {"type": "array", "items": UNIT_LESSON},
    "lexicon": {"type": "array", "items": _obj({"word": S, "say": S})},
}, optional=("nits",))
UNIT_ANSWER_FORMAT = ("# Answer format\n"
                      "Answer with exactly one JSON object inside one ```json fenced block, and nothing after the block. "
                      "It follows this JSON Schema: every listed field, no others. With decision \"lessons\": the "
                      "lessons and `lexicon` (your additions, [] when there are none). A WRITE gives the session its "
                      "request names. A REPAIR, or a review that rewrites, gives the whole lexicon list and only the "
                      "lessons it changes, each one whole: a lesson left out stays exactly as it is in the draft.\n```json")


def unit_system_prefix(respellings):
    """The stable system prompt of unit jobs: what a unit needs of the brief (sections 3 to 11 and 14), the spec, the
    plan and its rules for the generator, two hand-made unit lessons as examples of format, the lexicon, the
    respellings in use, the rules of a generated topic and of its units, the checklist and the answer format."""
    brief, spec, plan = _read("docs/content-authoring.md"), _read("docs/content-spec.md"), _read("docs/content-plan.md")
    course = _read("docs/course-plan.md")
    lex = checks.shared_lexicon()
    in_use = "\n".join(f"{w}: {f}" for w, f in sorted(respellings.items()) if w not in lex)
    examples = "\n\n".join(f'<lesson file="{p}">\n{_read(p).strip()}\n</lesson>' for p in UNIT_EXAMPLES)
    parts = [
        ROLE_UNIT,
        "<authors_brief>\n" + "\n\n".join(_between(brief, a, b) for a, b in BRIEF_UNIT_PARTS) + "\n</authors_brief>",
        "<content_spec_excerpts>\n" + "\n\n".join(_between(spec, a, b) for a, b in SPEC_PARTS) + "\n</content_spec_excerpts>",
        "<content_plan_excerpts>\n" + "\n\n".join(_between(plan, a, b) for a, b in PLAN_PARTS)
        + "\n\n" + "\n\n".join(_between(course, a, b) for a, b in COURSE_PLAN_PARTS) + "\n</content_plan_excerpts>",
        "<example_lessons>\nTwo hand-made lessons of the course (units 4 and 5), as examples of the format of a unit "
        "(`reply`, `{he}`, a name slot with `skip`, `listen`). They are about a life the learner told; a generated unit "
        "never is.\n" + examples + "\n</example_lessons>",
        "<shared_lexicon>\n" + "\n".join(f"{w}: {json.dumps(f, ensure_ascii=False)}" for w, f in sorted(lex.items()))
        + "\n</shared_lexicon>",
        "<respellings_already_in_use>\n" + in_use + "\n</respellings_already_in_use>",
        generator_rules(),
        GENERATOR_UNIT_RULES,
        REVIEW_CHECKLIST,
        UNIT_ANSWER_FORMAT + "\n" + json.dumps(UNIT_SET, ensure_ascii=False, indent=1) + "\n```",
    ]
    return "\n\n".join(parts)


def unit_context(job, lessons, entry, lexicon, walked):
    """What a unit's requests show of the topic as published: its slots (to copy exactly), the phrases said so far,
    the words the learner has, and the topic's lexicon. lessons: {session: lesson}."""
    slots, said, taught = {}, [], set()
    for n in sorted(lessons):
        lesson = lessons[n]
        for sl in lesson.get("slots") or []:
            slots.setdefault(sl.get("id"), {"first": f"{job['topic']}-{n}", "slot": sl})
        said += [f"{job['topic']}-{n} {p.get('id')}: {p.get('en')}" for p in lesson.get("phrases") or []]
        for w in lesson.get("words") or []:
            taught |= {t.lower().strip(".,?") for t in str(w.get("en", "")).split()}
    return {"name_es": entry.get("name_es", ""), "slots": list(slots.values()), "said": said,
            "have": sorted(taught | set(walked)), "lexicon": dict(sorted((lexicon or {}).items()))}


def _unit_head(job, context):
    from units import sessions_of
    s1, s2 = sessions_of(job["unit"])
    return (f"{task_header(job)}\nUnit: {job['unit']} (sessions {s1} and {s2})\n\n<topic_so_far>\n"
            f"{json.dumps(context, ensure_ascii=False)}\n</topic_so_far>")


def unit_write_user(job, session, context, written=None):
    first = (written or {}).get("lessons") or {}
    shown = ("\n\nThe first lesson of this unit, as you wrote it (not checked yet):\n<written>\n"
             + json.dumps([first[k] for k in sorted(first)], ensure_ascii=False) + "\n</written>") if first else ""
    return (f"JOB: WRITE UNIT {job['unit']} (session {session})\n{_unit_head(job, context)}{shown}\n\nWrite session "
            f"{session} of this topic (lesson {session}), with the lexicon additions it needs, following every rule "
            f"above. Answer decision \"lessons\" with `lessons` holding lesson {session} only and `lexicon`.")


def unit_review_user(job, draft, context, warnings=()):
    rnd = int(job.get("reviews", 0)) + 1
    asked = ("\n\nThe validator's questions about this unit (warnings, never a reason to rewrite on their own):\n"
             + "\n".join(f"- {w}" for w in warnings[:40]) if warnings else "")
    return (f"JOB: REVIEW UNIT {job['unit']} (round {rnd} of 2)\n{_unit_head(job, context)}\n\nThe unit below passes "
            f"the validator. Review it against the review checklist and the rules of a unit, item by item, with every "
            f"slot option.{' This is the last round: approve with nits unless a rewrite is unavoidable.' if rnd >= 2 else ''}"
            f"{asked}\n\n<draft>\n{json.dumps(_shaped(draft), ensure_ascii=False)}\n</draft>")

