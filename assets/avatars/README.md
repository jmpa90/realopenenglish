# Avatars

A learner picks an animal and dresses it with items earned by studying. This folder holds the art, the list of
what exists and when it unlocks, and a page to look at all of it. It is a proof of concept: nothing here is wired
into `index.html` yet.

All art in this folder is original vector drawing made for this project. It contains no existing characters,
logos, team or brand marks, and nothing traced.

## What is here

| Path | What it is |
|---|---|
| `bases/<id>.svg` | The nine animals: four cats, two dogs, a fox, a penguin and an owl. |
| `bases/<id>.paw.svg` | The animal's paw (a flipper for the penguin), drawn on top of a held object so the animal holds it. |
| `items/<slot>/<id>.svg` | 47 items: 10 backgrounds, 12 for the head, 5 glasses, 7 for the neck, 13 held objects. |
| `manifest.json` | Every base and item: id, Spanish name, slot, file, layer order, unlock rule. Also sample outfits. |
| `gallery.html` | Loads the manifest; pick an animal, toggle items, see every animal in several outfits and at 48 px. |
| `tools/build_bases.py` | Generates `bases/` from one shared template. Edit it, not the base SVGs. |
| `tools/validate.py` | Checks the manifest against the files and the SVG rules below. |

To look at the set: `cd assets/avatars && python3 -m http.server 8000`, then open
`http://localhost:8000/gallery.html` (the page fetches `manifest.json`, so it needs a server).

Items are hand-written SVG and are the source of truth. Bases are generated: change the animal's parameters in
`tools/build_bases.py` and run it, so that all animals keep the same head, body, eyes and paw.

## Composing an avatar

Every SVG uses the same 240 x 240 canvas, so an avatar is a stack of same-size layers, lowest `order` first:

| Order | Layer | Slot | Notes |
|---|---|---|---|
| 0 | background | `background` | Always one. Default `bg-cream`. |
| 10 | animal | `base` | Always one. |
| 30 | neck | `neck` | Optional, one at most. |
| 40 | glasses | `face` | Optional, one at most. |
| 50 | head | `head` | Optional, one at most. Hats, headphones and the flower share this slot. |
| 60 | held object | `held` | Optional, one at most. |
| 70 | paw | (none) | The base's `paw_file`. Shown only when a held object is worn. |

Clip the stack to the canvas corner radius, 52 of 240 (`border-radius: 21.67%; overflow: hidden`). Backgrounds
already have rounded corners; held objects reach into the corner and rely on the clip.

`gallery.html` has the reference code in `layers()`: about ten lines.

## Style rules

The look is a flat sticker with a dark outline: simple, warm, calm faces, small eyes. It has to read at 48 px and
still look good at 240 px.

**Canvas.** `viewBox="0 0 240 240"`, origin top left. One file per item, under 6 kB, with a `<title>` in English.
No raster images, no `<text>`, no fonts, no links, no `<use>`, no scripts. Element ids (clip paths, patterns)
start with the file name, such as `held-flag-check`, so files can be inlined in one page without clashes.

**Outline.** Colour `#17203a`. Width 4 for the outline of every shape, 3 for inner details (seams, stripes with
an outline, toes), 2 to 2.5 for the smallest marks. Round caps and round joins. Every item file starts with
`<g fill="none" stroke="#17203a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">`.

Two things have no outline: coat markings inside an animal (stripes, patches, muzzle), and everything in a
background. Backgrounds stay flat and low in contrast so the animal stands out.

**Palette.** Use these and nothing else; pick two or three per item.

| Use | Colours |
|---|---|
| Site colours | ink `#17203a`, coral `#ff6b4a`, dark coral `#e2512f`, yellow `#ffc94d`, green `#1f9d6b`, blue `#3557e0` |
| Dark fill that still shows the outline | navy `#2f3d6e`, night `#2b3766`, slate `#3d465e` |
| Whites | warm white `#fffaf2`, cream `#fff1dc`, sand `#f6e7cf` |
| Coats | orange `#f3a556`, stripe orange `#d87f35`, fox `#ee7b3c`, tan `#c07a42`, brown `#8a5536`, owl `#a87453`, dark brown `#7d5239`, points `#7a5646`, fox ears `#4a3340`, grey `#a4abbc`, grey patch `#8790a6`, dark grey `#737b91` |
| Small accents | pink `#f7b7a8`, nose `#f08a80`, eye green `#8fca7a`, light blue `#6fa8e8`, straw `#edcf85`, wood `#d9a066` |
| Background tints | `#f1e2c8`, `#ffcfc2`, `#cfdcff`, `#cdebdb`, `#ffe2b8`, `#9fb0e0`, `#8cc7a6`, `#c5cde3`, `#eef1f8`, muted accents `#e8826a` and `#f0cf7a` |

Pure black and pure white are not used, except white for the eye highlight. No gradients, shadows, or filters.
Transparency is used only for the lens tint of glasses (`fill-opacity=".14"`).

**Proportions.** The animal is a bust: a large head, about 57% of the canvas wide, over narrow shoulders that run
off the bottom edge. Eyes are small (about 8% of the head width each) and sit just above the middle of the head.

## Anchor points

All animals share these. An item drawn to them fits every animal.

| Anchor | Coordinates | Meaning |
|---|---|---|
| Head outline | `M120 50C160 50 188 76 188 110C188 146 158 168 120 168C82 168 52 146 52 110C52 76 80 50 120 50Z` | Same for every animal. |
| Head top | (120, 50) | Head is 52..188 wide, 50..168 tall. |
| Eyes | (96, 108) and (144, 108) | Eye shapes stay within a radius of 13. |
| Nose | (120, 128) | Muzzle and mouth reach down to y 165. |
| Chin / neck | (120, 168) | Shoulders appear under the head at about (86, 161) and (154, 161). |
| Body outline | `M46 244C48 196 78 150 120 150C162 150 192 196 194 244Z` | Same for every animal. |
| Paw | a mitten with three toes, centre (182, 214) | Covers x 160..201, y 197..231. |

Ears differ per animal and are the reason for the zones below: pointed ears (cats, fox, owl tufts) rise from the
sides of the head to about y 20 and x 42..114 (mirrored on the right); floppy ears (dogs) hang over the sides of
the head from y 55 to y 148, out to x 34 and x 206.

The paw has to read as a paw on every coat. Its outline has three toes, and on a dark coat the lines between
the toes are drawn in a light colour (`toes` in `tools/build_bases.py`). The penguin has a two-tone flipper.
A dog must not read as a cat: no upright triangle ears, a broad muzzle with a large nose, and for the quiltro
a beard, a tongue and a shaggy chest.

### Zones per slot

**Head.** A hat sits on top of the head, between the ears, and is drawn over them. Its lower edge follows
`M72 72Q120 60 168 72` (centre at y 66). Keep the crown inside x 70..170 so pointed ears stay visible on both
sides; the top may rise to y 4. A brim may be wider (the straw hat spans x 40..200) but must stay above y 90 so
the eyes stay clear. Headphones follow the head: band `M50 112C50 26 190 26 190 112`, cups at x 34..60 and
180..206, y 92..140.

**Face.** Lenses are centred on the eyes, at most 22 in radius. Arms run to (54, 98) and (186, 98). Nothing below
y 130, so the nose stays visible. A cap brim ends at y 90 and anything hanging from a hat stays above y 82 or
right of x 170, so hats and glasses can be worn together.

**Neck.** A band wraps the join between head and body: `M66 152Q120 184 174 152L178 174Q120 208 62 174Z`. The
top edge touches the chin at (120, 168). Things that hang (scarf tail, tie, medal) stay inside x 82..158.

**Held.** Objects live in the lower right corner, inside x 162..236 and y 110..236. The grip, or the lower left
part of the object, passes under the paw. Keep the object right of x 166 above y 150, so it does not cover the
face. Thin objects (flag, spoon, pencil, microphone) lean about 10 to 15 degrees to the right.

**Background.** Fills the whole canvas, clipped to `<rect width="240" height="240" rx="52"/>`. The animal covers
the middle; put the interest in the top corners and along the sides.

## Adding an item

1. Copy the closest existing item in the same slot and keep its opening `<g>`.
2. Draw inside the slot's zone, with the palette and outline widths above.
3. Add one line to `manifest.json` with the slot's `order` and an unlock rule.
4. Run `python3 tools/validate.py`.
5. Open the gallery and check the item on a cat, a dog, the fox and the penguin (pointed, floppy, large and no
   ears), and at 48 px. If it is not recognisable at 48 px, simplify it.

For a new animal, add an entry to `ANIMALS` in `tools/build_bases.py` (coat, markings, ears, face, paw colour),
run the script, and add the base to the manifest. Do not move the head, body, eyes or paw.

## Manifest

```json
{"id": "head-chef", "name": "Gorro de chef", "slot": "head", "file": "items/head/head-chef.svg", "order": 50,
 "unlock": {"type": "topic", "topic": "cooking", "lessons": 1}}
```

Ids, code and docs are in English. `name` is the Spanish shown to learners, in Chilean usage (jockey, humita,
cabritas, chupalla, quiltro). Bases also carry `paw_file`. `outfits` are named sets of items used by the gallery;
the main page could offer them as one-tap looks.

### Unlock rules

A rule is one of seven shapes. Numbers are whole and at least 1.

| Rule | Unlocked when |
|---|---|
| `{"type": "free"}` | From the start. |
| `{"type": "lessons", "count": N}` | The learner has completed N lessons in total. |
| `{"type": "checkpoint", "lesson": N}` | The learner passes the checkpoint (review) lesson at position N. |
| `{"type": "streak", "days": N}` | The learner reaches N days in a row with a lesson. |
| `{"type": "chatgpt_note"}` | The learner pastes a ChatGPT conversation note back for the first time. |
| `{"type": "topic", "topic": T, "lessons": N}` | The learner has completed N lessons of topic T. |
| `{"type": "milestone", "milestone": M}` | The learner records the lived moment M. |

Topics are listed under `topics` in the manifest: `formula1`, `cooking`, `football`, `series`.

### Lived moments

The site exists for the moment a learner notices they understood English without trying. Those moments happen
outside the lessons, so they have a rule of their own, `milestone`, and their items cannot be earned by lesson
counts. The moments are listed under `milestones` in the manifest, each with the Spanish sentence the learner
would recognise:

| Milestone | The moment | Item |
|---|---|---|
| `song_word` | Caught a word in a song | vinyl record (held) |
| `joke_laugh` | Laughed at a joke in English | star glasses (face) |
| `no_translation` | Understood something without translating it | light bulb (head) |
| `series_line` | Understood a line of a series without subtitles | clapperboard (held) |
| `real_conversation` | Spoke with someone in English | HI! sign (held) |

A moment is recorded once, when the learner says it happened (a "me pasó" button, or the tutor asking at the
start of a lesson) or when a pasted ChatGPT note mentions it. It rests on the learner's word: there is nothing
to verify, and the items are keepsakes of the moment, not prizes for effort. To add one, add the moment to
`milestones` and give an item the rule.

### The schedule

| When | Unlocks |
|---|---|
| Free | 3 cats and 2 dogs; 3 backgrounds, wool beanie, flower, round glasses, scarf, collar with bell, mug |
| Lesson 1 | mint background, bow tie |
| Lesson 2 | Siamese cat, book |
| Lesson 3 | cap |
| Lesson 4 | bandana |
| Checkpoint 5 | graduation cap, medal |
| Lesson 6 | fox, pencil |
| Lesson 7 | sunglasses |
| Lesson 8 | mountains background, striped scarf |
| Lesson 9 | beret |
| Checkpoint 10 | owl, bookshelf background, reading glasses |
| Lesson 11 | necktie |
| Lesson 12 | trophy |
| Lessons 15, 20 | straw hat, monocle |
| First ChatGPT note | headphones, microphone |
| Streak 3, 5, 7, 14, 30 days | fish; penguin; party hat and confetti; night sky; crown |
| Formula 1, lessons 1, 2, 3 | racing cap, chequered flag, finish line background |
| Cooking, lessons 1, 2, 3 | chef hat, wooden spoon, kitchen background |
| Football, lesson 1 | football |
| Series, lesson 1 | popcorn |
| Lived moments | vinyl record, star glasses, light bulb, clapperboard, HI! sign |

A new learner can already choose among five animals and nine items. Every lesson up to the twelfth unlocks
something, and the streak, ChatGPT, topic and lived-moment rewards run alongside.

## Integrating with the main page later

Nothing below is done; these are the points to settle when the avatar moves into `index.html`.

- **Profile.** Store the choice as `avatar: {base: "cat-orange", items: {background: "bg-cream", head: null,
  face: null, neck: null, held: null}}`. Ids are stable; names and files can change in the manifest.
- **Rendering.** Fetch `assets/avatars/manifest.json` once, then stack `<img>` layers as `layers()` in
  `gallery.html` does. The same stack works at any size: 40 to 48 px next to the name, 200 px or more in the
  profile and at the end of a lesson.
- **What the page already knows.** `user.lessons` covers `lessons` rules. A pasted ChatGPT summary (a fact with
  topic `chatgpt`) covers `chatgpt_note`.
- **What the page does not track yet.** Streak days, lessons per topic, checkpoint lessons and lived moments.
  Until checkpoints exist, a `checkpoint` rule can be treated as `lessons` with the same number. Lived moments
  need a list in the profile, such as `milestones: ["song_word"]`, and a place to record one.
- **Topic keys.** The page uses Spanish keys: `futbol` maps to `football`, `cocina` to `cooking`, `series` to
  `series`. There is no Formula 1 topic in the page yet, and `semana` has no items.
- **Who decides.** In guest mode the browser can work out unlocks from the local profile. With accounts, the
  server should compute what is unlocked and refuse an avatar that uses a locked item.
- **Moment of reward.** Compare the unlocked set before and after a lesson and show the new item on the
  learner's own animal on the recap screen, with a button to wear it.
- **Deploy.** CI uploads only `index.html` to the site bucket. `assets/avatars/` (without `tools/`) has to be
  synced too, with a long cache time for the SVGs and a short one for `manifest.json`.
- **Accessibility.** Layers are decorative (`alt=""`); give the stack one label, such as "Gato naranjo con
  bufanda".
