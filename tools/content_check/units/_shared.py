"""What the files of units 4 to 12 share: counting the phrases of a lesson that carry one of the unit's forms.
(Not a unit: it registers nothing.)"""
from ..limits import SLOT_RE
from ..say import en_tokens, lower_tokens

NUMBERS = {"one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
           "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty",
           "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred", "thousand", "million", "half"}
DAYS = {"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"}
MONTHS = {"january", "february", "march", "april", "may", "june", "july", "august", "september", "october",
          "november", "december"}


def words_of(st, phrase):
    """The lower-case words a phrase can say: its own and those of the options of its slots."""
    en = str(phrase.get("en", ""))
    words = set(lower_tokens(en))
    for sid in SLOT_RE.findall(en):
        for o in (st.slots.get(sid) or {}).get("options") or []:
            if isinstance(o, dict):
                words |= {t.lower() for t in str(o.get("en", "")).replace("-", " ").split()}
    return words


def phrases_with(st, words=(), test=None):
    """How many of the lesson's phrases say one of the words, or a word for which test(word) is true."""
    words = set(words)
    return sum(1 for p in st.phrases.values()
               if any(w in words or (test is not None and test(w)) for w in words_of(st, p)))


def after(st, first, second):
    """How many phrases say a word of 'second' right after a word of 'first' ("can" + "i")."""
    out = 0
    for p in st.phrases.values():
        toks = [v.lower() for k, v in en_tokens(str(p.get("en", ""))) if k == "word"]
        out += any(a in first and b in second for a, b in zip(toks, toks[1:]))
    return out


def lesson_says(st, *words):
    return phrases_with(st, words) > 0
