# Data the validator reads

Third-party data, used only by the content validator (`tools/content_check/`). None of it is served to the
page, and the lesson generator's worker does not pack it. `build.py` rebuilds every file here from its source,
pinned by commit and checked by SHA-256; nothing else needs the network.

| File | What | Source | Licence |
|---|---|---|---|
| `cmudict-subset.txt.gz` | The entries of the CMU Pronouncing Dictionary for about 18,800 words: every word of `content/` and every headword of the CEFR-J Wordlist with its regular forms. One line per word: `word<TAB>pronunciation\|pronunciation`. A subset, otherwise unmodified | [cmusphinx/cmudict](https://github.com/cmusphinx/cmudict), `cmudict.dict` at commit `74790861f652b15e4ac49015a90074ad62a27690` | BSD-style, Copyright (C) 1993-2015 Carnegie Mellon University: `LICENSE-cmudict.txt` (the notice travels with the file, as its first condition asks) |

Used by `../pronounce.py` (respellings: stressed syllable and vowel class, warnings).
