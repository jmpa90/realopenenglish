# Sources of the surprise postcards

The postcards of «Mi bitácora» (`content/postcards.json`; `docs/ux-bitacora.md`, «Sorpresas») are presented as true
curiosities, so every claim was checked before it went live. This file keeps one short note per card: what it
claims, where that was checked, and why a card changed. The cards themselves carry no notes.

Review of 6 Dec 2026. The rules applied, card by card:
- **True and stable.** No records and no counts of today, which change. A number is rounded only where the rounding
  stays true («about», «a little more than»).
- **Stories as stories.** A story people tell, or a myth, says so («People say…») and is never told as true; a story
  made up for the card says so too («Imagine…»), in the spirit of classic robot and space fiction, with no author's
  characters or text.
- **Framing.** No country, people or group blamed or praised; history without violence; no brand is the point of a
  card.
- **Level.** English A1–A2. Every word was levelled with the course's own CEFR-J data
  (`tools/content_check/lesson/level.py`). The words above A2 are each the card's subject, a topic's own word or a
  Spanish cognate; they are listed at the end.

Sources were read on the day of the review. Where sources disagree, the card says only what they all support.

## Topics (two cards each)

`kept` means the card was true as written; `fixed` names what changed in it; `new` replaces a card that was dropped.

| Card | Claim | Checked against | Review |
|---|---|---|---|
| soccer 1 | 11 players a side; during play only the goalkeeper handles the ball, in their own penalty area | IFAB Laws of the Game: [Law 3](https://www.theifab.com/laws/latest/the-players/), [Law 12](https://www.thefa.com/football-rules-governance/lawsandrules/laws/football-11-11/law-12---fouls-and-misconduct), [Law 15](https://www.thefa.com/football-rules-governance/lawsandrules/laws/football-11-11/law-15---the-throw-in) | fixed, misleading: «Only one can use their hands» forgot the throw-in and that the goalkeeper's hands are only allowed near their own goal |
| soccer 2 | two halves of 45 minutes; half-time not over 15 minutes | [IFAB Law 7](https://www.theifab.com/laws/latest/the-duration-of-the-match/) | fixed: the break is «not more than» 15 minutes, not 15 |
| formula1 1 | first world championship race in 1950 (Silverstone, 13 May) | [Formula 1](https://www.formula1.com/en/latest/article/f1-first-race-1950-silverstone.2f2zI6BmGT9bnK4vX10paZ) | fixed: «races all over the world» → «in many countries» (no race on every continent) |
| formula1 2 | a pit crew changes four wheels in under three seconds | [Guinness, 1.80 s in 2023](https://guinnessworldrecords.com/world-records/108666-fastest-formula-one-pit-stop) | fixed, level: «tires» → «wheels» (the crew changes the whole wheel) |
| fitness 1 | first modern Olympics, 1896, in Athens | [olympics.com, Athens 1896](https://www.olympics.com/en/olympic-games/athens-1896) | fixed: «athletes from more than two hundred countries» was a count of today, and the teams include territories; now where they were |
| fitness 2 | a marathon is 42.195 km | [Britannica](https://www.britannica.com/sports/Why-Is-a-Marathon-26-2-Miles) | fixed: «forty-two kilometers» → «a little more than»; the walking line is encouragement, not a figure |
| cooking 1 | tomatoes and potatoes are native to the Americas | potato: [Spooner et al., PNAS](https://www.pnas.org/doi/10.1073/pnas.0507400102); tomato: [Molecular Biology and Evolution, 2020](https://academic.oup.com/mbe/article/37/4/1241/5810829) | kept |
| cooking 2 | closed honey keeps for years; old honey found still good | [Smithsonian](https://www.smithsonianmag.com/science-nature/the-science-behind-honeys-eternal-shelf-life-1218690/) | fixed: honey keeps only if kept closed; the find stays a story («People say»); Spanish «durar buena» was not natural |
| music 1 | Beethoven was almost deaf late in life; at the Ninth's premiere (1824) someone turned him to see the applause | [History.com](https://www.history.com/this-day-in-history/may-7/beethoven-ninth-symphony-debuts-vienna), [Caroline Unger](https://en.wikipedia.org/wiki/Caroline_Unger) | fixed: the first line is now the fact; the scene, told differently by witnesses, stays «People say» |
| music 2 | 88 keys: 52 white, 36 black | [Classic FM](https://www.classicfm.com/discover-music/instruments/piano/why-pianos-have-88-keys/) | fixed: «A piano» → «Most pianos» (some have 85 or 97 keys) |
| movies-series 1 | early films had no recorded sound, and usually live music | [Library of Congress](https://blogs.loc.gov/now-see-hear/2014/06/the-sound-of-silents/) | fixed, misleading: «The first movies had no sound» (they had live music, and the first sound experiments are of 1894–95) → «Early movies had no recorded sound»; the very first films had no words on screen, so the second line is the piano |
| movies-series 2 | many films are shot in front of a green screen | [chroma key](https://en.wikipedia.org/wiki/Chroma_key) | kept |
| video-games 1 | Tennis for Two (1958): a court line, a net line and a ball | [Brookhaven National Laboratory](https://www.bnl.gov/about/history/firstvideo.php), [display](https://en.wikipedia.org/wiki/Tennis_for_Two) | kept («one of the first»: earlier games exist) |
| video-games 2 | orchestras record game music, and there are concerts of it | [Video Games Live](https://en.wikipedia.org/wiki/Video_Games_Live) | fixed: «Many people listen to it at home» said nothing; now the concerts |
| travel 1 | about 7,000 languages | [Ethnologue: 7,164](https://www.ethnologue.com/insights/how-many-languages/) | kept («about» stays true as the count moves) |
| travel 2 | January is summer in Chile and winter in Canada | [NASA Space Place, seasons](https://spaceplace.nasa.gov/seasons/en/) | new: «The longest flights take about nineteen hours» was a record, and longer flights are planned |
| reading 1 | «robot» comes from Čapek's play R.U.R., written 1920 | [MIT Press Reader](https://thereader.mitpress.mit.edu/origin-word-robot-rur/) | kept |
| reading 2 | a robot that reads every book | original fiction | fixed, framing: a made-up story now says so («Imagine…») |
| pets 1 | adult cats sleep 12–16 hours; dogs sleep a lot | [Chewy vets](https://www.chewy.com/education/cat/training-and-behavior/cats-sleep-much); dogs about half the day, [AKC](https://www.akc.org/expert-advice/lifestyle/why-do-dogs-sleep-so-much/) | fixed: «Adult cats often» (kittens and old cats sleep more); Spanish «harto» → «mucho» |
| pets 2 | a group of cats is a clowder | [Dictionary.com](https://www.dictionary.com/browse/clowder) | fixed, level: «rare» (B1, and a false friend of «raro») → «Not many people know this word» |
| gardening 1 | young sunflowers track the sun; mature ones face east | [Atamian et al., Science 2016](https://www.science.org/doi/10.1126/science.aaf9793) | kept |
| gardening 2 | some bamboo grows up to 91 cm a day | [Guinness](https://www.guinnessworldrecords.com/world-records/fastest-growing-plant) | kept («fastest growing», as the source) |
| cars 1 | the first car (1886) did about 16 km/h, slower than a galloping horse | [Benz Patent-Motorwagen](https://en.wikipedia.org/wiki/Benz_Patent-Motorwagen) | kept |
| cars 2 | in 1888 a woman drove about 100 km to her mother's town and bought fuel at a pharmacy | [Britannica](https://www.britannica.com/biography/Bertha-Benz), [German Patent Office](https://www.dpma.de/english/our_office/publications/ingeniouswomen/berthabenz/index.html) | new: «Many cars today can park by themselves / The driver just watches» was a claim of today, and most such systems need the driver |
| crafts 1 | knitting is hundreds of years old | [V&A](https://www.vam.ac.uk/articles/the-history-of-hand-knitting), [history of knitting](https://en.wikipedia.org/wiki/History_of_knitting) | fixed, contestable: «more than a thousand years» (the oldest true knitting is from about 1000–1300) |
| crafts 2 | an origami crane folds from one square of paper | [orizuru](https://en.wikipedia.org/wiki/Orizuru) | fixed, level: «sheet» → «piece of paper» |
| family 1 | mother's mother, grandmother, great-grandmother | the words themselves | kept |
| family 2 | families meet every day or on Sundays | a kindness, no figure | kept |
| daily-life 1 | Earth's day is 24 hours; Venus turns once in 243 days, its year is 225 | [Snopes](https://www.snopes.com/fact-check/one-day-on-venus-is-longer-than-a-year-on-venus/), [NASA](https://science.nasa.gov/venus/venus-facts/) | fixed: «a day on Venus» from sunrise to sunrise is 117 days, shorter than its year; now «one turn» |
| daily-life 2 | people blink about 15 times a minute | [Cleveland Clinic: 14–17](https://my.clevelandclinic.org/health/body/blinking) | kept |
| data-science 1 | the 1947 moth in the Harvard Mark II; «bug» is older | [Smithsonian](https://www.si.edu/object/log-book-computer-bug:nmah_334663) | kept (the «first bug» is told as «People say») |
| data-science 2 | rows across, columns down | the words themselves | kept |
| programming 1 | Ada Lovelace's 1843 program for the Analytical Engine, never finished | [Britannica](https://www.britannica.com/story/ada-lovelace-the-first-computer-programmer), [Note G](https://en.wikipedia.org/wiki/Note_G) | fixed: «before there were computers» → «for a machine that was never finished» |
| programming 2 | the first mouse: a wooden shell on two metal wheels | [Computer History Museum](https://www.computerhistory.org/revolution/input-output/14/350) | kept |
| office 1 | a CTA is a call to action | [call to action](https://en.wikipedia.org/wiki/Call_to_action_(marketing)) | fixed: a CTA «can be» a button, not always |
| office 2 | «@» is read «at» | [Merriam-Webster](https://www.merriam-webster.com/dictionary/at%20sign) | kept |
| sales 1 | a smile can be heard in the voice | [Drahota et al. 2008](https://www.sciencedaily.com/releases/2008/01/080111224745.htm) | kept |
| sales 2 | «How can I help you?» | the phrase itself | kept |
| health 1 | about 100,000 heartbeats a day | [Cleveland Clinic](https://health.clevelandclinic.org/facts-about-the-heart) | kept |
| health 2 | adults usually 206 bones; newborns 275–300, some fuse | [Cleveland Clinic](https://health.clevelandclinic.org/how-many-bones-does-a-baby-have) | fixed: «usually» (the count varies) |
| teaching 1 | «school» from Greek skholē, leisure | [Etymonline](https://www.etymonline.com/word/school) | fixed: «learning was what people did» → «some people used their free time to learn» |
| teaching 2 | «you learn twice when you teach» | a saying, told as one | kept |
| trades 1 | heat makes the Eiffel Tower a little taller | [Tour Eiffel](https://www.toureiffel.paris/en/news/history-and-culture/why-does-eiffel-tower-change-size) | kept («a little»: the official site says millimetres, the press up to 15 cm) |
| trades 2 | some buildings are over 2,000 years old | [Pyramids of Giza](https://www.britannica.com/topic/Pyramids-of-Giza) | kept |
| driving 1 | the first traffic light, gas-lit, London, December 1868 | [Smithsonian](https://www.smithsonianmag.com/history/when-street-light-first-came-london-disaster-ensued-180970965/) | kept |
| driving 2 | road signs share shapes and colours across countries | [Vienna Convention, 1968](https://en.wikipedia.org/wiki/Vienna_Convention_on_Road_Signs_and_Signals) | kept |
| hospitality 1 | «restaurant» first meant a strengthening broth | [Merriam-Webster](https://www.merriam-webster.com/wordplay/the-history-of-restaurant) | kept |
| hospitality 2 | «check in», «check out» | the words themselves | kept |
| business 1 | big companies that began in a garage | told as «People say» | fixed: «Every business starts small» is not true → «Many businesses» |
| business 2 | a startup is a new company | the word itself | kept |
| row:history 1 | the Mary Celeste, found empty in December 1872 | [Royal Museums Greenwich](https://www.rmg.co.uk/stories/maritime-history/mystery-mary-celeste) | kept |
| row:history 2 | the Voynich manuscript: parchment of 1404–1438, never read | [University of Arizona via ScienceDaily](https://www.sciencedaily.com/releases/2011/02/110210153016.htm) | kept |

## Categories (new)

A topic written for the learner (`gen-*`) or an interest row with no cards of its own takes the cards of its
category, the category of its stamp (`content/stamps.json`). More cards go to the categories of the two learners'
interests (`docs/ux-two-learners.md`).

| Card | Claim | Checked against |
|---|---|---|
| history 1 | Christmas 1914: in places the fighting stopped, both sides sang; football «people say» | [Imperial War Museums](https://www.iwm.org.uk/history/the-real-story-of-the-christmas-truce) |
| history 2 | «tank» was a secret name in December 1915; workers were told the machines would carry water | [IWM](https://www.iwm.org.uk/history/how-britain-invented-the-tank-in-the-first-world-war), [OED date](https://en.wikipedia.org/wiki/Tank) |
| history 3 | pigeons carried messages in both World Wars; 32 got the Dickin Medal | [PDSA](https://www.pdsa.org.uk/what-we-do/animal-awards-programme/pdsa-dickin-medal) |
| history 4 | the Great Pyramid (c. 2560 BC) was about 2,500 years old at Cleopatra's birth (69 BC) | [Britannica, Giza](https://www.britannica.com/topic/Pyramids-of-Giza), [Britannica, Cleopatra](https://www.britannica.com/biography/Cleopatra-queen-of-Egypt) |
| history 5 | the Rosetta Stone: one decree in three scripts; read in 1822 | [British Museum](https://www.britishmuseum.org/collection/object/Y_EA24), [Live Science](https://www.livescience.com/archaeology/science-history-rosetta-stone-is-deciphered-opening-a-window-into-ancient-egyptian-civilization-sept-27-1822) |
| history 6 | the Great Wall is not visible from the Moon (a myth told as one) | [NASA](https://www.nasa.gov/image-article/great-wall), [NASA history PDF](https://www.nasa.gov/wp-content/uploads/static/history/PDFs/great_wall_less_great_from_space.pdf) |
| history 7 | Rapa Nui's oral tradition says the moai walked | [University of Arizona](https://anthropology.arizona.edu/news/dr-terry-hunt-publishes-walking-statues-oral-history-meets-archaeology), [Nature](https://www.nature.com/articles/nature.2012.11613) |
| history 8 | Viking helmets found have no horns; the horns are 19th-century costume | [History.com](https://www.history.com/articles/did-vikings-really-wear-horned-helmets) |
| science 1 | sunlight takes about 8 min 20 s to reach Earth | [Smithsonian, How Things Fly](https://howthingsfly.si.edu/ask-an-explainer/how-long-does-it-take-light-sun-get-earth) |
| science 2 | no wind or rain on the Moon, so the 1969 footprints last very long | [NASA, weather on the Moon](https://science.nasa.gov/moon/weather-on-the-moon/), [Big Think](https://bigthink.com/starts-with-a-bang/astronaut-footprints-disappearing-moon/) |
| science 3 | a day on Mars is 24 h 39 min | [Royal Museums Greenwich](https://www.rmg.co.uk/stories/space-astronomy/how-long-day-on-mars) |
| science 4 | Voyager 1 and 2 (1977) carry a golden record: music, greetings in 55 languages | [NASA](https://science.nasa.gov/mission/voyager/voyager-golden-record-overview/) |
| science 5 | a robot gardener on Mars | original fiction, said so («Imagine…») |
| science 6 | a ship whose travellers are born on the way | original fiction, said so («Imagine…») |
| music 1 | Mozart's first pieces at about five, written down by his father | [Morgan Library, K. 1a–1d](https://www.themorgan.org/music-manuscripts-and-printed-music/115399), [Nannerl Notenbuch](https://en.wikipedia.org/wiki/Nannerl_Notenbuch) |
| music 2 | Haydn's Symphony No. 94, «Surprise», for its sudden loud chord | [Symphony No. 94](https://en.wikipedia.org/wiki/Symphony_No._94_(Haydn)) (the «to wake the audience» story is left out: Haydn denied it) |
| music 3 | Vivaldi's Four Seasons: birdsong, a storm, winter's cold, as its sonnets say | [Australian Chamber Orchestra](https://www.aco.com.au/news/2023-february/the-poems-that-inspired-vivaldi-four-seasons) |
| music 4 | «pianoforte», soft and loud: Cristofori's piano could play both | [Merriam-Webster](https://www.merriam-webster.com/wordplay/the-word-history-and-origin-of-piano), [The Met](https://www.metmuseum.org/essays/the-piano-the-pianofortes-of-bartolomeo-cristofori-1655-1731) |
| music 5 | orchestras tune to an A, usually given by the oboe | [Classic FM](https://www.classicfm.com/discover-music/instruments/oboe/features/orchestras-tune-to-oboe/) |
| arts 1 | the oldest surviving camera photograph, c. 1827, took hours or days of light | [Harry Ransom Center](https://www.hrc.utexas.edu/niepce-heliograph/) |
| arts 2 | ultramarine, made from lapis lazuli, could cost as much as gold | [Winsor & Newton archive](https://eu.winsornewton.com/blogs/articles/winsor-newton-archive-the-colour-once-more-valuable-than-gold) |
| arts 3 | «break a leg» means «good luck» | [Break a leg](https://en.wikipedia.org/wiki/Break_a_leg) (origin unknown, so none is given) |
| animals 1 | cats lack a working sweet taste receptor | [Li et al., PLoS Genetics 2005](https://journals.plos.org/plosgenetics/article?id=10.1371/journal.pgen.0010003) |
| animals 2 | most cats have 18 toes, 5 front and 4 back | [PetMD](https://www.petmd.com/cat/general-health/polydactyl-cats) |
| animals 3 | an octopus has three hearts and blue blood | [Smithsonian](https://www.smithsonianmag.com/science-nature/ten-curious-facts-about-octopuses-7625828/) |
| animals 4 | hummingbirds fly backwards and hover | [Smithsonian NMNH](https://www.smithsonianmag.com/blogs/national-museum-of-natural-history/2022/09/02/four-reasons-why-there-is-more-to-hummingbirds-than-meets-the-eye/) |
| animals 5 | a giraffe's neck has seven bones, like ours | [National Geographic](https://www.nationalgeographic.com/science/article/how-giraffes-became-winners-by-a-neck) |
| food 1 | chocolate comes from cacao seeds; in Mesoamerica it was drunk | [World History Encyclopedia](https://www.worldhistory.org/Chocolate_in_Mesoamerica/) |
| food 2 | carrots were mostly purple, white or yellow; orange came later | [Live Science](https://www.livescience.com/why-are-carrots-orange.html) (the William of Orange story is left out: a myth) |
| food 3 | peanuts are legumes, in the bean and pea family | [Britannica](https://www.britannica.com/plant/peanut) |
| food 4 | water boils below 100 °C high up, so food takes longer | [USDA FSIS](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/high-altitude-cooking) |
| health 1 | the brain is about 2 % of body weight and uses about 20 % of its energy | [Scientific American](https://www.scientificamerican.com/article/why-does-the-brain-need-s/) |
| health 2 | we are about 1–2 cm taller in the morning; the spine's discs settle by day | [Indiana Public Media](https://indianapublicmedia.org/amomentofscience/tall/) |
| health 3 | the stapes, in the ear, is the smallest bone, about 3 mm | [Cleveland Clinic](https://my.clevelandclinic.org/health/body/ossicles) |
| sport 1 | basketball began in 1891 with peach baskets that kept their bottoms | [Britannica](https://www.britannica.com/sports/basketball) |
| sport 2 | in tennis «love» means zero | [Merriam-Webster](https://www.merriam-webster.com/wordplay/word-origin-of-love-in-tennis) |
| sport 3 | volleyball began in 1895 as «mintonette», for those who found basketball too hard | [olympics.com](https://www.olympics.com/ioc/news/what-history-volleyball-game-origin-mintonette-ymca-fivb-olympics), [Volleyball Hall of Fame](https://www.volleyhall.org/history-of-volleyball.html) |
| nature 1 | the Atacama is one of the driest places and can bloom after rain | [National Geographic](https://www.nationalgeographic.com/science/article/151103-atacama-desert-flower-bloom-el-nino) |
| nature 2 | a rainbow is a full circle; from a plane it can be seen whole | [Met Office](https://www.metoffice.gov.uk/learning/rainbows/full-circle-rainbow) |
| nature 3 | lightning heats the air to about five times the Sun's surface; thunder follows | [US National Weather Service](https://www.weather.gov/safety/lightning-temperature) |
| travel 1 | «travel» comes from «travail», toil | [Etymonline](https://www.etymonline.com/word/travel) |
| travel 2 | «passport»: leave to pass through a port | [Etymonline](https://www.etymonline.com/word/passport) |
| travel 3 | airliners cruise about 9–13 km up, above Everest (8,849 m) | [Flying](https://www.flyingmag.com/guides/how-high-do-planes-fly/) |
| tech 1 | SQL was first called SEQUEL (1974) | [History of Information](https://www.historyofinformation.com/detail.php?id=910), [SQL](https://en.wikipedia.org/wiki/SQL) |
| tech 2 | Python is named after a TV comedy, not the snake | [Python FAQ](https://docs.python.org/3/faq/general.html) |
| tech 3 | a «computer» was once a person who calculated | [NASA](https://www.nasa.gov/history/langleys-computers-1935-1970) |
| tech 4 | «emoji»: Japanese e (picture) + moji (letter); not «emotion» | [Science Friday](https://www.sciencefriday.com/articles/the-origin-of-the-word-emoji/) |
| tech 5 | network email in 1971; the first website 1990–91 | [Lemelson-MIT](https://lemelson.mit.edu/resources/ray-tomlinson), [CERN](https://home.cern/science/computing/the-birth-of-the-web/) |
| family 1 | «cousin» is one word for both | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/cousin) |
| family 2 | 2, 4, 8… ten generations back, 1,024 places in a family tree | arithmetic (places, not different people) |
| family 3 | «in-law»: family by law, not by blood | [Dictionary.com](https://www.dictionary.com/browse/in-law) |
| home 1 | «window» from Old Norse «wind eye»; first a hole for air and light | [Etymonline](https://www.etymonline.com/word/window) |
| home 2 | ice was cut from lakes in winter and kept in ice houses | [Ice house](https://en.wikipedia.org/wiki/Ice_house_(building)) |
| home 3 | «Home! Sweet Home!» is a song of 1823 | [Home! Sweet Home!](https://en.wikipedia.org/wiki/Home!_Sweet_Home!) |
| work 1 | «salary» from Latin sal, salt; why is unknown | [Wordorigins](https://www.wordorigins.org/big-list-entries/salary) (the «soldiers paid in salt» story is left out: a later myth) |
| work 2 | brainstorming was popularised by Alex Osborn, an advertising man: ideas first, judgment later | [Brainstorming](https://en.wikipedia.org/wiki/Brainstorming) |
| work 3 | «company», «companion»: Latin com + panis, with bread | [Merriam-Webster](https://www.merriam-webster.com/wordplay/history-of-word-companion) |
| work 4 | an A/B test shows two versions and compares them | [A/B testing](https://en.wikipedia.org/wiki/A/B_testing) |
| general 1 | «OK» first appeared in 1839, a joke for «all correct» | [Smithsonian](https://www.smithsonianmag.com/smart-news/how-word-ok-was-invented-175-years-ago-180953258/) |
| general 2 | the first crossword, 1913, diamond-shaped | [Guinness](https://www.guinnessworldrecords.com/world-records/first-crossword-puzzle) |
| general 3 | Socrates wrote nothing; we know him through his students | [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/socrates/) |
| general 4 | the Sphinx's riddle: four legs, two, three; a person | [University of Pittsburgh](https://sites.pitt.edu/~edfloyd/Class1130/sphinx.html) |

## Words above A2

The CEFR-J Wordlist puts these words above A2; each stays because it is the card's subject, a topic's own word or a
Spanish cognate, and the Spanish line under it says it.
- **B1:** beats, companion, emotion, folding, foot, fuel, giraffe, goalkeeper, helmets, horns, knitting, lightning,
  loud, orchestra, passport, peanuts, percent, pharmacy, philosopher, port, race, robot, seasons, stick, suddenly,
  surface, tank, taste, thunder.
- **B2:** backwards, blink, clapping, energy, helicopter, marathon, millimeters, mother-in-law, nuts, rainbow, salary,
  spreadsheet, version.
- **Not in the list** (rarer or names of things): bamboo, cacao, clowder, crossword, emoji, footprints, hummingbirds,
  mintonette, moai, moth, oboe, octopus, origami, pianoforte, pigeons, pyramid, startup.
