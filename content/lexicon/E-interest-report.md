# Interest rows read inside the my-interest lessons (batch E)

All 159 rows of `content/interests.json` were rendered through `my-interest-1` to `-3`
(`python3 tools/validate_content.py --render my-interest`) and read in every frame:

- `{thing}`: *I like {thing}.* / *My favorite thing is {thing}.* / *Do you like {thing}?*
  ("Me gusta {thing}." / "Lo que más me gusta es {thing}." / "¿Te gusta {thing}?")
- `{do}`: *I {do} {when}.* / *I {do} {who}.* / *I {do} every {period}.* / *I don't {do} {when}.* /
  *I sometimes {do} {where}.* / *I want to {do} {wish}.* / *I can't {do} {when}.*
  ("{do} …" / "No {do} …" / "A veces {do} …" / "Quiero {doinf} …" / "No puedo {doinf} …")

No row produces an ungrammatical sentence in these frames. The rows below read wrong or awkward; the table was
not edited.

## Rows that break a phrase

| Row | Where | Problem | Proposed fix |
|---|---|---|---|
| `weather` | *I like weather.* / *My favorite thing is weather.* | Not something a person says; "I like the weather" means something else. The Spanish is "la meteorología" | `thing.en`: "meteorology", `say`: "mi-ti-o-RA-lo-yi" |
| `makeup` | "Maquillo los fines de semana." / "No maquillo solo/a." | "Maquillo" needs an object in Spanish; alone it reads incomplete | `do.es`: "hago maquillaje", `do.es_inf`: "hacer maquillaje" |
| `self-help` | "Leo desarrollo personal todos los días." | "Leer desarrollo personal" is not natural Spanish | `do.es`: "leo libros de autoayuda", `es_inf`: "leer libros de autoayuda", `thing.es`: "leer libros de autoayuda" |
| `astrology`, `family-history`, `drones`, `journaling`, `skincare`, `decorating`, `organizing` | Any question addressed to the learner with `{do}`: *When do you read my horoscope?* "¿Cuándo sueles leer mi horóscopo?" | `do` carries "my" / "mi", which is wrong when another person asks. Statements are fine | I removed `{do}` from every question of the generic lessons (they ask *When do you do it?*). If questions with `{do}` are wanted, these rows need a form without "my", or the spec should forbid `{do}` in questions |

## Rows that are correct but could be more natural

| Row | Where | Remark | Proposed fix |
|---|---|---|---|
| `radio` | *I like radio.* | A little bare | `thing.en`: "the radio", `say`: "de REI-di-ou" |
| `folk-dance` | *I like folk dance.* | "folk dancing" is what people say | `thing.en`: "folk dancing", `say`: "fouk DAN-sing" |
| `wine` | *I taste wine on weekends.* | Stiff | `do.en`: "go wine tasting", `say`: "gou uain TEIS-ting" |
| `ocean` | *I watch the ocean every day.* | "look at" is the natural verb, and matches "miro el mar" | `do.en`: "look at the ocean", `say`: "luk at de OU-shan" |
| `fencing` | *I do fencing.* | Understood, slightly foreign | `do.en`: "go fencing" |
| `slacklining` | *I do slacklining.* | Same | `do.en`: "go slacklining" |
| `investing` | *I invest money every week.* | Fine; "invest" alone reads better in *I want to invest more often.* | `do.en`: "invest", `do.es`: "invierto", `es_inf`: "invertir" |
| `tea`, `mate`, `coffee`, `beer`, `jam`, `cheese`, `kombucha` | *I want to drink tea more.* | With a plain "more" the natural order is "drink more tea" ("tomar más té") | No table change: the lessons offer "more often" / "más seguido" instead of "more" |

## Limits of the generic lessons that come from the table's shape

- `{do}` counts as four words, so in session 1 a phrase is *I {do}* plus at most two words. "With whom" therefore
  offers only *alone, with friends, with family, with others*: "with my partner" does not fit.
- Spanish cannot put "de" or "a" before `{thing}` ("de el ajedrez"), so no phrase does.
- `do.es` is the "yo" form and `es_inf` the infinitive; there is no "tú" form, which is the second reason the
  questions do not carry `{do}`.
