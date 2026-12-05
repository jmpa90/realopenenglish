# Data the validator reads

Third-party data, used only by the content validator (`tools/content_check/`). None of it is served to the
page. The lesson generator's worker packs the two data files with their licence and terms
(`tools/build_worker.py`, `REPO_DATA`), so the same rules run on generated lessons. `build.py` rebuilds every file here from its source,
pinned by commit and checked by SHA-256; nothing else needs the network.

| File | What | Source | Licence |
|---|---|---|---|
| `cmudict-subset.txt.gz` | The entries of the CMU Pronouncing Dictionary for about 18,800 words: every word of `content/` and every headword of the CEFR-J Wordlist with its regular forms. One line per word: `word<TAB>pronunciation\|pronunciation`. A subset, otherwise unmodified | [cmusphinx/cmudict](https://github.com/cmusphinx/cmudict), `cmudict.dict` at commit `74790861f652b15e4ac49015a90074ad62a27690` | BSD-style, Copyright (C) 1993-2015 Carnegie Mellon University: `LICENSE-cmudict.txt` (the notice travels with the file, as its first condition asks) |
| `cefrj-wordlist.tsv` | 7,020 words with a CEFR level, A1 to B2 (`word<TAB>level`): the lowest level of each headword across its parts of speech | The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. Retrieved from http://www.cefr-j.org/download.html on 1/20/2020, through [openlanguageprofiles/olp-en-cefrj](https://github.com/openlanguageprofiles/olp-en-cefrj), `cefrj-vocabulary-profile-1.5.csv` at commit `d4e45b75b38f27b30dfc5c44d8c571aec7e7092f` | Free for research and commercial use provided the dataset is cited; copyright Tono Laboratory, TUFS: `TERMS-cefrj.txt` |

Used by `../lesson/level.py` (the level of a lesson's new words: warnings in units 1 to 3, errors from unit 4) and
by `../pronounce.py` (respellings: stressed syllable and vowel class, warnings).
