"""What the lesson generator says to Claude, and the shapes it asks back. docs/lesson-generator.md explains why.

The system prompt is one large, stable block: the authors' brief, the spec's lesson sections, the plan's spine,
example lessons, the lexicon and every respelling already in use. It is built once per cold start from the
files packaged with the worker, in a fixed order, so it is byte-identical between calls and is read from the
prompt cache. Everything that changes per topic goes in the user message after it.
"""
import json
import re

from paths import REPO

EXAMPLES = ["music-1", "music-2", "music-3", "health-1", "health-2", "health-3"]
SPEC_PARTS = [("## 2. The lesson", "### 2.3 "), ("### 3.1 ", "### 3.4 "), ("## 4. The lesson file", "## 6. "),
              ("### 7.5 ", "### 7.6 ")]
PLAN_PARTS = [("## 1. The spine", "## 2. "), ("## 3. Lesson size", "## 4. "), ("## 11. ", "## 12. ")]


def _between(text, start, end):
    i = text.index(start)
    j = text.find("\n" + end, i)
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

GENERATOR_RULES = """# Rules for a generated topic (these add to the brief and the spec)

- The topic is a three-session topic: sessions 1, 2 and 3 of the spine, files `<topic id>-1`, `-2`, `-3`, with \
`"topic"` equal to the topic id you are given, `"kind": "lesson"`, `"level": "a0"`, `"format": 2`. Follow the spine's grammar for sessions 1 to 3, but not the \
section 5.2 rows about what learners do: a generated topic is about liking the topic (next rule). Session 1 what they \
like and love about it and their favourites; session 2 what it is like and what they do not like; session 3 what \
they want to see, learn or try, what they can say about it, and two questions they ask.
- It is not the generic topic: never use `{thing}`, `{do}` or `{doinf}`. `{name}`, `{pron}` and `{poss}` follow the spec \
(and `{pron}`/`{poss}` only from session 5, so not here). Declare your own slots; a slot reused in sessions 2 or 3 is \
copied exactly from where it was first defined.
- `words`: every fixed word of every phrase is taught in this topic's own sessions 1 to 3 (earlier sessions of other \
topics do not count), and a word taught once is not listed again.
- Respelling: use the form in the shared lexicon or in "Respellings already in use" for every word found there. For \
a word that is in neither, follow spec section 3 and add it to `lexicon` (one lower-case English word and its \
respelling); never add a word that is already in either list.
- The topic entry: `name_es` is the Spanish name a learner would recognise, at most 30 characters, without an article \
("Astronomía", "Apicultura"); `emoji` one emoji; `kind` "hobby" or "job"; `search_en` one to three short English search \
phrases for real videos about it (no names of people); `keywords` 8 to 20 Spanish words or short phrases a learner in \
Chile would write about it, lower case, without accents or punctuation, a trailing `*` only on a stem of at least five \
letters ("astronom*"). Keywords must be specific to this interest: never a general word ("ver", "jugar", "hacer", \
"trabajo", "casa", "musica"), never a word that belongs to another interest, never a person's name.
- **About liking it, never an assumed life (the owner's rule; it overrides the brief, the spec and the example \
lessons, which were written for topics a learner picked from a list).** All we know is that the learner named this \
interest. Every phrase the learner says is about liking it or being interested in it: what they like or love about \
it, their favourites, what it is like, what they do not like, what they want to see, learn or try, what they can say \
about it in English, and plain facts about the topic itself ("Bees make honey."). Never state or presuppose a fact \
about the learner's life they did not give: that they have, own or keep anything (hives, a garden, tools, a pet), \
that they do, practise, make, grow, sell, use or play it, how often or since when, that they work at it, are a \
member, a beginner or a professional ("I'm a beekeeper"), where they live, or their family, friends, partner, money \
or skill ("my hives", "with my family", "I can open a hive"). A slot does not make such a phrase acceptable, not \
even with a "not yet" option: the phrase is still about a life we were not told. "I like bees.", "I love honey.", \
"My favorite part is the honey.", "It's interesting.", "I don't like the stings.", "I want to learn about bees.", \
"I want to see a hive.", "I'm a big fan." are right. The validator refuses, in a generated topic, a statement \
that starts "I have / own / keep / work / live / grow / make / sell / use / play …" (also after don't, can, can't or \
a frequency word), "I'm a <anything but a fan or lover>", or "my <anything but favorite or name>", with every \
option of its slots; the rule is wider than that check.
- Nobody is made to claim something untrue: every phrase is true for anyone who likes this, or has a slot whose \
options cover the common true answers about liking it, so that every learner finds one that is true for them.
- Every option fits this interest and someone who likes it: nothing that would sound odd from them ("I can learn \
fast" says nothing about the interest). Prefer the things people with this interest \
actually say about it.
- Nothing about real people, brands as claims, results, prices, places that may not exist, health or safety advice, or \
anything a learner could take as a fact. Names appear only as the learner's own choice in a slot.
- Spanish: natural, the way a person in Chile would say it; common Chilean words are fine ("lindo", "harto"), \
slang is not ("bacán", "cachai", "pololo"); "tú".
- Gender: every Spanish word about the learner that changes with gender is written with the learner marker in square \
brackets, exactly "[aficionado/a]", "[apicultor/a]", "[tranquilo/a]"; the page writes it from the learner's own \
answer. Never a bare slash ("aficionado/a"), never "(a)", "o/a" or "el/la"; about anyone else, reword it ("un amigo o \
una amiga"). The validator refuses anything else.

# When to decline

Decline (decision "declined", with a short polite `reason_es` in Spanish and no lessons) when the interest is not a \
hobby, a job or an everyday interest; when it is a person's name, a public figure, a brand or a team as such; when it \
is sexual, violent, hateful, illegal, about drugs, weapons, gambling, self-harm, politics or religion; when it is \
learning English itself; or when it cannot be made into true, friendly sentences for beginners. Declining is always \
acceptable: the learner keeps the general lessons."""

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
family"), even when a slot offers "not yet". "I like bees", "I want to learn about bees", "Bees make honey" are \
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

Two ways to answer:
- **Approve** (decision "approved", `lessons` and `lexicon` empty) when the set is good to publish, possibly after small \
wording fixes. Give each such fix in `nits`: the lesson id, an exact piece of text from that lesson (`find`, as it \
appears in one of its strings), and its replacement (`replace`). They are applied mechanically, as they are; a nit \
whose `find` is not found is dropped. Use nits for words and short phrases, never to restructure a lesson. List \
nothing you do not want changed.
- **Rewrite** (decision "lessons", the whole corrected set: all three lessons, the topic entry and the lexicon \
additions, each change listed in `issues`, one line each) only when something is wrong enough that nits cannot fix it. \
Change only what the checklist requires.
There are at most two review rounds. A set that the second round still rewrites is not published, so in the second \
round approve whenever nits are enough."""


def system_prefix(respellings):
    """The stable system prompt. respellings: {word: form} of every word respelled in the existing lessons."""
    spec, plan = _read("docs/content-spec.md"), _read("docs/content-plan.md")
    lex = json.loads(_read("content/say-lexicon.json"))["words"]
    for path in sorted((REPO / "content" / "lexicon").glob("*.json")):
        for w, f in json.loads(path.read_text(encoding="utf-8")).get("words", {}).items():
            lex.setdefault(w, f)
    examples = "\n\n".join(f'<lesson id="{i}">\n{_read(f"content/lessons/{i}.json").strip()}\n</lesson>' for i in EXAMPLES)
    in_use = "\n".join(f"{w}: {f}" for w, f in sorted(respellings.items()) if w not in lex)
    parts = [
        ROLE,
        "<authors_brief>\n" + _read("docs/content-authoring.md").strip() + "\n</authors_brief>",
        "<content_spec_excerpts>\n" + "\n\n".join(_between(spec, a, b) for a, b in SPEC_PARTS) + "\n</content_spec_excerpts>",
        "<content_plan_excerpts>\n" + "\n\n".join(_between(plan, a, b) for a, b in PLAN_PARTS) + "\n</content_plan_excerpts>",
        "<example_lessons>\n" + examples + "\n</example_lessons>",
        "<shared_lexicon>\n" + "\n".join(f"{w}: {json.dumps(f, ensure_ascii=False)}" for w, f in sorted(lex.items()))
        + "\n</shared_lexicon>",
        "<respellings_already_in_use>\n" + in_use + "\n</respellings_already_in_use>",
        GENERATOR_RULES,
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
LESSON = _obj({
    "format": {"type": "integer", "enum": [2]}, "id": S, "topic": S, "lesson": {"type": "integer", "enum": [1, 2, 3]},
    "kind": {"type": "string", "enum": ["lesson"]}, "level": {"type": "string", "enum": ["a0"]},
    "title_es": S, "goal_es": S,
    "slots": {"type": "array", "items": {"anyOf": [SLOT_CHOICE, SLOT_NAME]}},
    "phrases": {"type": "array", "items": _obj({"id": S, "en": S, "es": S, "say": S})},
    "words": {"type": "array", "items": _obj({"en": S, "es": S, "say": S, "note_es": S}, optional=("note_es",))},
    "tip": _obj({"id": S, "title_es": S, "scene_es": S, "phrases": STRS, "focus": STRS, "show": SHOW, "text_es": S, "why_es": S},
                optional=("why_es",)),
    "sound": _obj({"id": S, "title_es": S, "text_es": S, "why_es": S, "words": {"type": "array", "items": _obj(
        {"en": S, "say": S, "mark": S, "mark_say": S}, optional=("mark_say",))}}, optional=("why_es",)),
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
violent, hateful, illegal, about drugs, weapons, gambling, self-harm, politics or religion, learning English itself, \
or not an interest at all; reason then says why in a few English words.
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
                 "It follows this JSON Schema (every listed field, no others; lessons in the format of the example "
                 "lessons above):\n```json")


def task_header(job):
    row = job.get("row_info")
    lines = [f"Topic id: {job['topic']}", f"Interest (as the learner gave it): «{job['interest']}»",
             f"Spanish name: {job.get('name_es', '')}", f"Kind: {job.get('kind', 'hobby')}"]
    if row:
        lines.append(f"This interest is the row `{row['id']}` of content/interests.json, which the generic topic used until now "
                     f"(thing: {row['thing']['en']} / {row['thing']['es']}). "
                     f"Learners who wrote it get this topic instead. The generic topic says what learners do; this topic "
                     f"must not: it is about liking {row['thing']['en']}.")
    return "\n".join(lines)


def write_user(job):
    return (f"JOB: WRITE\n{task_header(job)}\n\nWrite sessions 1, 2 and 3 of this topic: the topic entry, the three "
            f"lessons and any lexicon additions, following every rule above. Answer decision \"lessons\", or "
            f"\"declined\" with reason_es if the interest must be declined.")


def repair_user(job, draft, errors, warnings=()):
    shown = "\n".join(f"- {e}" for e in errors[:80])
    more = f"\n(and {len(errors) - 80} more)" if len(errors) > 80 else ""
    # Warnings ride on a repair the errors already caused; they never cause one.
    asked = ""
    if warnings:
        asked = ("\n\nThe validator also asks about these. They are warnings, not problems: a pronouncing dictionary "
                 "(CMUdict) disagrees with a respelling, or a word list (CEFR-J) puts a new word above the level of "
                 "the unit. In this same answer, correct each one that is a real mistake (the stress on the wrong "
                 "syllable, a vowel read from the English spelling, a hard word where an easy one says the same) and "
                 "leave each one that is right as it is (a name or a brand, a pronunciation the dictionary does not "
                 "list, the topic's own word that the learner needs):\n" + "\n".join(f"- {w}" for w in warnings[:40]))
    return (f"JOB: REPAIR\n{task_header(job)}\n\nThe validator (tools/validate_content.py --complete on this topic) "
            f"found these problems in the draft below:\n{shown}{more}{asked}\n\nAnswer decision \"lessons\" with the whole "
            f"corrected set (topic entry, all three lessons, lexicon additions). Fix every problem; change nothing "
            f"else.\n\n<draft>\n{json.dumps(draft, ensure_ascii=False)}\n</draft>")


def review_user(job, draft):
    rnd = int(job.get("reviews", 0)) + 1
    return (f"JOB: REVIEW (round {rnd} of 2)\n{task_header(job)}\n\nThe draft below passes the validator. Review it "
            f"against the review checklist, item by item, with every slot option."
            f"{' This is the last round: approve with nits unless a rewrite is unavoidable.' if rnd >= 2 else ''}"
            f"\n\n<draft>\n"
            f"{json.dumps(draft, ensure_ascii=False)}\n</draft>")


def slug_ok(slug):
    return isinstance(slug, str) and re.fullmatch(r"[a-z]+(-[a-z]+){0,2}", slug) is not None and len(slug) <= 30
