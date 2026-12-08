"""Respelling ("say"): the tokens of section 3 and the lexicon."""
import re
from .limits import SLOT_TOKEN_RE, VOWELS


# ---------- Respelling ("say") ----------
def say_token_problem(tok):
    """Returns None when a respelling token follows the rules of section 3, else what is wrong."""
    if not re.fullmatch(r"[A-Za-zÜü]+(-[A-Za-zÜü]+)*", tok):
        return "only letters and hyphens are allowed (no accents, digits or punctuation)"
    syls = tok.split("-")
    upper = [s for s in syls if s.isupper()]
    if any(not (s.isupper() or s.islower()) for s in syls):
        return "each syllable is all lower case or all capitals"
    if len(syls) == 1 and upper:
        return "a one-syllable word is written in lower case"
    if len(syls) > 1 and len(upper) != 1:
        return "a word with several syllables has exactly one stressed syllable in capitals"
    for s in (x.lower() for x in syls):
        if not any(v in s for v in VOWELS):
            return f"syllable '{s}' has no vowel"
        if re.search(r"[qwxñ]", s):
            return f"'{s}': q, w, x and ñ are not used"
        if re.search(r"c(?!h)", s):
            return f"'{s}': use k for the k sound (c only appears in ch)"
        if re.search(r"(?<![cs])h", s):
            return f"'{s}': h only appears in ch and sh (the English h is written j)"
        if "ll" in s or "rr" in s:
            return f"'{s}': ll and rr are not used"
        if re.search(r"g[ei]", s):
            return f"'{s}': write gue/gui for a hard g before e or i"
        if re.search(r"ü", s) and not re.search(r"gü[ei]", s):
            return f"'{s}': ü only appears in güe/güi"
        if re.search(r"y(?![aeiou])", s):
            return f"'{s}': y is a consonant here and must be followed by a vowel (final /dʒ/ is ch, final /i/ is i)"
        if re.search(r"j(?![aeiou])", s):
            return f"'{s}': j (English h) must be followed by a vowel"
        if re.search(r"aa|ee|oo", s):
            return f"'{s}': vowels are not doubled (only ii marks a long sound)"
        if re.search(r"(?<!^)uu", s):
            return f"'{s}': uu only appears at the start of a syllable (w + u)"
    return None


def say_sound_problem(word, tok):
    """Returns None when the respelling of one English word writes the sounds section 3.3 gives its letters, as far as
    a machine can tell, else what is wrong: z is the th of think and nothing else (the English s and z sounds are s:
    "sandwiches" is SAND-ui-chis), and a th before a final s keeps the s ("months" is manzs, not month's manz). A number
    is spelled as it sounds ("3" is zrii). Army round 5, tester `content`, C-19."""
    w, t = word.lower(), tok.lower()
    if "z" in t and "th" not in w and not w.isdigit():
        return "z is the th of think (section 3.3); the English s and z sounds are written s"
    if re.search(r"ths$", w) and not t.endswith("s"):
        return f"the final s of '{word}' is said: write it (months: manzs)"
    return None


def en_tokens(text):
    """Splits an English sentence into ('slot', id) and ('word', text) tokens, without punctuation."""
    out = []
    for raw in text.split():
        m = SLOT_TOKEN_RE.match(raw)
        if m:
            out.append(("slot", m.group(1)))
        else:
            w = raw.strip(".,?")
            if w:
                out.append(("word", w))
    return out


def say_tokens(text):
    out = []
    for raw in text.split():
        m = re.fullmatch(r"\{([a-z]+)\}", raw)
        out.append(("slot", m.group(1)) if m else ("word", raw))
    return out


def lower_tokens(text):
    return [v.lower() for k, v in en_tokens(text) if k == "word"]


# "live" is two words: the verb (liv) follows its subject or helper; anywhere else it is the adverb (laiv).
LIVE_VERB_AFTER = {"i", "we", "you", "to", "don't", "didn't", "can", "can't", "they", "always",
                   "never", "sometimes", "really", "just", "still", "also", "doesn't", "usually"}


def check_say(rep, where, en, say, lexicon, seen):
    """Word-by-word alignment of an English text and its respelling, plus the lexicon."""
    if not isinstance(en, str) or not isinstance(say, str):
        rep.add(where, "en and say must be text")
        return
    et, st = en_tokens(en), say_tokens(say)
    if len(et) != len(st):
        rep.add(where, f"'say' has {len(st)} words and 'en' has {len(et)}; they must match word for word "
                       f"(en: {en!r}, say: {say!r})")
        return
    for i, ((ek, ev), (sk, sv)) in enumerate(zip(et, st)):
        prev = et[i - 1][1].lower() if i and et[i - 1][0] == "word" else None  # the word before this one
        if ek == "slot" or sk == "slot":
            if (ek, ev) != (sk, sv):
                rep.add(where, f"slot placeholders are not in the same position in 'en' and 'say' ({en!r} / {say!r})")
            continue
        problem = say_token_problem(sv) or say_sound_problem(ev, sv)
        if problem:
            rep.add(where, f"respelling '{sv}' (for '{ev}'): {problem}")
            continue
        key = ev.lower()
        fixed = lexicon.get(ev if ev.isupper() and ev in lexicon else key)  # "IT" is not "it"
        if fixed is not None:
            allowed = fixed if isinstance(fixed, list) else [fixed]
            if key == "live":  # the verb after its subject or helper ("I live", "to live"); otherwise the adverb
                after_slot = i and et[i - 1][0] == "slot"  # "Where does {person} live?": the slot is the subject
                allowed = ["liv"] if prev in LIVE_VERB_AFTER else ["liv", "laiv"] if len(et) == 1 or after_slot else ["laiv"]
            if sv not in allowed:
                rep.add(where, f"'{ev}' must be respelled {' or '.join(allowed)} (the lexicon), found '{sv}'")
        else:
            seen.setdefault(key, {}).setdefault(sv, where)
