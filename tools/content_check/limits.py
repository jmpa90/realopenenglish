"""Limits and grammar tables (docs/content-spec.md, sections 4.3 and 4.4). Units 1 and 2 are the base tables here;
from unit 3 each unit adds its own rows from a file of units/ (see units/__init__.py)."""
import re


# ---------- Limits (docs/content-spec.md, section 4.3) ----------
FORMAT = 2
SESSIONS = 12  # units 1 and 2: the twelve sessions of the spine (docs/content-plan.md)
# Units 3 to 12 (docs/course-plan.md): four authored lessons each, sessions 13 to 52, two in the learner's interest
# (the topic strand) and two in their life (the life strand); the page builds the unit's review and checkpoint.
UNIT_FROM = 13
WRITTEN_UNTIL = None  # the last session with a grammar row, set by apply_units(); a later unit waits for its row (4.4)


def unit_of(n):
    return 1 if n <= 6 else 2 if n <= SESSIONS else 3 + (n - UNIT_FROM) // 4


def strand_of(n):
    """'topic' or 'life' for a session of unit 3 or later (topic, life, topic, life); None before."""
    return None if n < UNIT_FROM else "topic" if (n - UNIT_FROM) % 2 == 0 else "life"


def class_where(n):
    """How the learner and the tutor name a class, by its week: "semana 1, clase 5", "semana 3, clase 4" (the
    classes of units 1 and 2 are the six of each week; from unit 3: topic, life, Tu repaso, topic, life, Tu minuto).
    js/logic.js classWhere says the same (tester round 3, m2)."""
    k = (n - 1) % 6 + 1 if n <= SESSIONS else (1, 2, 4, 5)[(n - UNIT_FROM) % 4]
    return f"semana {unit_of(n)}, clase {k}"


def unit_sessions(u):
    return list(range(UNIT_FROM + 4 * (u - 3), UNIT_FROM + 4 * (u - 2)))


CHECKPOINTS = {6: (1, 2, 3, 4, 5), 12: (7, 8, 9, 10, 11)}  # checkpoint session -> the sessions it reviews
PHRASES = 5
CORE = 3  # p1 to p3 are a complete short lesson; p4 and p5 extend it
CORE_NEW_WORDS = 5
MIN_WORDS_IN_PHRASE = 2
MAX_PHRASE_CHARS = 48
SLOTS = (2, 4)
OPTIONS = (2, 9)          # 9 since 5 Dec 2026: «science fiction» added to the reading slots that were full (the two learners)
OPTION_WORDS = 3
OPTION_EN_CHARS = 24
OPTION_ES_CHARS = 32
NAME_SLOT_MAX = 24        # a slot's max: how the 48-character rule counts a typed name (24 if absent)
# What the page lets a learner type (js/logic.js nameMax): a title, or an artist's name, 40 characters; a person's
# name 30, whatever the slot's max says (content tester C-1, B's tester B-2; the coordinator, 8 Dec 2026).
TITLE_MAX, PERSON_MAX = 40, 30
ARTIST_SLOTS = {"artist", "liveact", "author"}   # a person's slot that takes an artist's name (js/logic.js nameKind)
NAME_SLOT_WORDS = 2
EXERCISES = (5, 6)
DIALOGUE = 3
QUESTION_WORDS = 7
REVIEW = (2, 3)
HUNT = 3
CHECKPOINT_REVIEW = 12
CHECKPOINT_DIALOGUE = 5
TEXT_LIMITS = {"title_es": 40, "goal_es": 160, "ask_es": 60, "placeholder_es": 40, "note_es": 90,
               "tip.title_es": 50, "tip.text_es": 140, "sound.title_es": 50, "sound.text_es": 140,
               "tip.scene_es": 80, "tip.why_es": 320, "tip.chunk_es": 24, "sound.why_es": 320,
               "word.es": 40, "phrase.es": 70}
LEVELS = {"a0"}


def name_max(s):
    """The longest name a learner can type into a slot (type 'name' or 'other'), as the page takes it."""
    kind = s.get("name_of") or ""
    if kind == "title" or (kind == "person" and s.get("id") in ARTIST_SLOTS):
        return TITLE_MAX
    return PERSON_MAX if kind == "person" else name_allowance(s)


def name_allowance(s):
    """A typed name as the 48-character rule counts it: its slot's max, 24 if absent. A longer name a learner types
    wraps on the page; the hand-off is checked with name_max."""
    return min(int(s.get("max", NAME_SLOT_MAX)), NAME_SLOT_MAX)


def max_words(n):
    return 7 if n == 1 else 8 if n == 2 else 9


def new_words(n):
    return (6, 9) if n == 1 else (4, 8)


# Slots the page fills without the lesson declaring them (section 4.2).
#   name: the learner's name.  pron, poss: "él o ella", asked once per lesson that uses them.
#   thing, do: the learner's interest, from content/interests.json; only in the generic topic.
#   doinf: Spanish only, the infinitive of {do} ("Quiero {doinf} más").
#   he: "He" or "She" as a bare subject, from unit 5 (docs/course-plan.md 2.1): the person or pet the learner named.
RESERVED = {"name", "pron", "poss", "thing", "do", "he"}
# The proper names a learner may type into a slot that goes inside an English sentence (spec 4.2, "Slot").
NAME_KINDS = {"person", "pet", "team", "place", "title", "brand"}
ES_ONLY = {"doinf": "do"}
RESERVED_VALUES = {
    "pron": [{"id": "he", "en": "he's", "es": "él", "say": "jiis"},
             {"id": "she", "en": "she's", "es": "ella", "say": "shiis"}],
    "poss": [{"id": "he", "en": "his", "es": "su", "say": "jis"},
             {"id": "she", "en": "her", "es": "su", "say": "jer"}],
    "he": [{"id": "he", "en": "he", "es": "él", "say": "ji"},
           {"id": "she", "en": "she", "es": "ella", "say": "shi"}],
}
RESERVED_WORDS = {"he's": "pron", "she's": "pron", "his": "poss", "her": "poss", "he": "he", "she": "he"}  # may be listed in 'words'
THIRD_PERSON_FROM = 5
# Unit 5 (docs/course-plan.md 2.1, decision 2): third person -s, doesn't, Does...? and {he}, only about a person or
# pet the learner named. Unit 9: that person's past (Mateo came to my house).
THIRD_S_FROM = 21
PERSON_PAST_FROM = 37
PERSON_KINDS = {"person", "pet"}
# Words that may stand between a subject and its verb (Mateo usually plays; He never cooks).
SUBJECT_ADVERBS = {"always", "usually", "sometimes", "never", "often", "really", "also"}
# From unit 9 a past statement may open with these before its subject (First, I went... When I was young, I...).
PAST_LEADS = {"first", "then", "after", "that", "yesterday", "last", "week", "night", "year", "month", "weekend",
              "and", "but", "so", "when", "later", "today"}
MY_VERBS = {}  # verbs a unit lets follow "My ..." besides is, are, can, was, were: {word: first session} (units/)
SUBJECT_VERBS = {"is", "can", "can't", "was"}  # the only words allowed right after a person's name as subject

# Grammar by session (section 4.4). A word is allowed from the session given here.
STATEMENT_OPENERS = {"i": 1, "i'm": 1, "my": 1, "hello": 1, "hi": 1, "it": 2, "it's": 2, "the": 2, "they're": 5,
                     "there": 7, "there's": 7, "we": 9, "we're": 11}  # from unit 3: units/
QUESTION_OPENERS = {"do": 1, "what": 1, "what's": 1, "where": 1, "when": 1, "who": 1, "who's": 1, "how": 1,
                    "is": 1, "are": 1, "can": 3, "and": 3, "why": 4, "was": 8, "were": 8, "did": 10}
# A reaction is true as an answer to someone else (Me too. That's nice. Really? That's great.): only p4 or p5, from
# unit 3 (docs/course-plan.md, 2.1).
REACTION_OPENERS = {"me", "that's", "really"}
# From unit 4 every question the learner asks carries the other person's answer ("reply"): the page answers with it
# in "Pregúntame tú", "Tu repaso" and "Tu minuto", and the tutor may say it (docs/course-plan.md, decision 8).
REPLY_FROM = 17
# "Escucha a alguien" (the lesson's "listen", docs/course-plan.md E7): allowed from unit 5, and from unit 8 the
# second lesson of each strand (the unit's third and fourth session) must carry one.
LISTEN_FROM = 21
LISTEN_NEEDED_FROM = 33
LISTEN_LINES = (3, 5)
LISTEN_GLOSS = 2
# From unit 4: at most 12 new words or chunks per strand in a unit (two lessons; 24 a week for the learner), and at
# least three of a lesson's five phrases are made mostly of words of earlier sessions (docs/course-plan.md 4.3).
REUSE_FROM = 17
STRAND_NEW_WORDS = 12
REUSE_PHRASES = 3
QUESTIONS_FROM_UNIT_3 = 3  # from unit 3 asking back is the function: up to three questions, also in the core
HEARD_EARLY = {"did": 9}  # in a dialogue question the learner only hears, allowed one session before
ALLOWED_FROM = {"don't": 2, "not": 2, "never": 2, "but": 2, "isn't": 2, "aren't": 2,
                "can": 3, "can't": 3, "cannot": 3, "because": 4, "they're": 5,
                "was": 8, "were": 8, "wasn't": 8, "weren't": 8, "we": 9, "had": 9,
                "did": 10, "didn't": 10, "going": 11, "we're": 11}
PAST_VERBS_FROM = 9
THIRD_S = {"likes", "loves", "goes", "plays", "watches", "works", "lives", "wants", "makes", "eats", "sleeps",
           "drives", "uses", "runs", "says", "knows", "needs", "cooks", "reads", "wins", "loses", "sells",
           "teaches", "helps", "studies", "speaks", "listens", "gets", "gives", "comes", "takes", "writes",
           "sings", "dances", "jumps", "walks", "thinks", "feels", "looks", "buys", "pays", "starts", "finishes"}
NEVER = {"does", "doesn't", "has", "hasn't", "haven't", "he", "she", "they", "their", "would", "could", "should",
         "will", "won't", "i'll", "i'd", "i've", "gonna", "wanna", "he's", "she's", "his", "her", "hers"} | THIRD_S
BE_PAST = {"was", "were", "wasn't", "weren't"}
IRREGULAR_PAST = {"went", "made", "got", "had", "saw", "ate", "bought", "took", "wrote", "drove", "ran", "came",
                  "gave", "felt", "met", "said", "told", "found", "left", "paid", "sent", "spent", "drank", "sang",
                  "swam", "rode", "built", "taught", "thought", "brought", "slept", "won", "lost", "broke", "knew",
                  "heard", "kept", "sold", "sat", "stood", "woke", "wore", "flew", "grew", "drew", "threw", "forgot"}
ED_OK = {"tired", "excited", "interested", "retired", "married", "bored", "relaxed", "worried", "scared", "red",
         "bed", "need", "feed", "speed", "hundred", "seed", "weed", "indeed", "closed", "fried",
         # adjectives the authors needed (reported with batches B to F)
         "stressed", "crowded", "self-employed", "surprised", "confused", "exhausted", "experienced",
         "talented", "complicated", "special-ed"}
# A past form that is also a noun ("a saw") is the noun right after one of these.
NOUN_AFTER = {"a", "an", "the", "my", "your", "our", "this", "that"}
PAST_NOUNS = {"saw", "left"}
OWN_PAST_OPENERS = {"i", "it", "we", "my"}

TIPS = {
    "subject-i": {1}, "adjective-first": {1}, "i-like": {1}, "a-with-jobs": {1}, "im": {1},
    "dont": {2}, "its": {2}, "frequency": {2}, "and-but": {2}, "plural-s": {2},
    "want-to": {3}, "can": {3}, "questions-do": {3}, "and-you": {3},
    "because": {4}, "really-very": {4}, "too": {4},
    "he-she": {5}, "be": {5}, "his-her": {5}, "theyre": {5},
    "there-are": {7}, "numbers": {7}, "time-at-on": {7}, "how-many": {7},
    "was": {8}, "last-yesterday": {8},
    "past-ed": {9}, "past-irregular": {9}, "we": {9},
    "did-question": {10}, "didnt": {10},
    "going-to": {11}, "future-time": {11},
}
# From unit 3, each unit's tips are in its file of units/.
SOUNDS = {"h", "th-d", "th-z", "v", "sh", "j", "r", "w", "er", "long-i", "s-start", "final", "a-ei", "silent-e",
          "o-a", "ed", "ng"}
# Pronunciation by level (the owner's decision of 5 Dec 2026, docs/course-plan.md, decision 11). Weeks 1 to 4 are for
# understanding and daring to say things: no "sound" in a lesson. That is an error in unit 4; in units 1 to 3 the
# field is optional and not judged while their lessons and the lesson generator, written before the decision, still
# carry one (the page does not show it): once they are clean, SOUND_LEGACY_UNTIL becomes 0. Weeks 5 to 8: a
# sound is optional and only one of the few that change the meaning or block understanding. Weeks 9 to 12: optional,
# any of the list, as deliberate work on the learner's own phrases.
SOUND_FROM_UNIT = 5
SOUND_LEGACY_UNTIL = 3
SOUND_ANY_FROM_UNIT = 9
SOUNDS_MEANING = {"final", "long-i", "sh", "v", "j"}
EXERCISE_TYPES = {"choose_meaning", "choose_phrase", "order_words", "fill_gap"}

# Spanish that would not read naturally in Chile (peninsular forms, formal usted).
ES_BANNED = ["vosotros", "vosotras", "vuestro", "vuestra", "vuestros", "vuestras", "ordenador", "coche", "movil",
             "zumo", "patata", "aparcar", "vale", "habeis", "teneis", "sois", "podeis", "quereis", "usted",
             "futbol", "espana"]  # "futbol" catches the missing accent: accents are kept when checking this list

LESSON_FIELDS = {"format", "id", "topic", "lesson", "kind", "level", "title_es", "goal_es", "slots", "phrases",
                 "words", "tip", "sound", "hunt", "exercises", "dialogue", "review"}
# agree: the choice slot whose answer decides "o/a" endings (section 4.2).
# variants: other wordings of this lesson, by the id of an answer to the topic's gate (section 4.6).
OPTIONAL_FIELDS = {"review", "agree", "variants", "sound", "listen"}
VARIANT_FIELDS = {"title_es", "goal_es", "slots", "phrases", "words", "tip", "sound", "hunt", "exercises", "dialogue",
                  "review", "agree", "listen"}
VARIANT_BY_ID = {"phrases", "dialogue"}  # a variant replaces these item by item (by id); any other field whole
CHECKPOINT_FIELDS = {"format", "id", "topic", "lesson", "kind", "level", "title_es", "goal_es", "review", "dialogue"}

SLOT_RE = re.compile(r"\{([a-z]+)\}")
SLOT_TOKEN_RE = re.compile(r"^\{([a-z]+)\}[.,?]?$")
EN_CHARS_RE = re.compile(r"^[A-Za-z0-9' .,?{}-]+$")
VOWELS = "aeiouü"


def apply_units():
    """Adds the rows of every unit registered by units/ (registry.unit) to the tables above, in place, and sets
    WRITTEN_UNTIL. Run once, by the package's __init__, before the modules that read WRITTEN_UNTIL are imported."""
    global WRITTEN_UNTIL
    from .registry import UNITS
    for u in sorted(UNITS, key=lambda x: x["number"]):
        STATEMENT_OPENERS.update(u["statement_openers"])
        QUESTION_OPENERS.update(u["question_openers"])
        ALLOWED_FROM.update(u["allowed_from"])
        NEVER.difference_update(u["allowed_from"])  # a unit that names the session of a banned word opens it there
        MY_VERBS.update(u["my_verbs"])
        for tip, sessions in u["tips"].items():
            TIPS[tip] = TIPS.get(tip, set()) | set(sessions)
    WRITTEN_UNTIL = max(s for u in UNITS for s in u["sessions"])
