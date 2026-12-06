"""The categories of a topic written on request (gen-*) or of an interest row: which icon its stamp carries.
Keywords follow content/catalogue.json: lower case without accents, a trailing * for 'a word that starts like this',
matched by the page's own keywordHits (js/logic.js) on the text normText() makes. category_of() is the rule the page
runs (preview/bitacora/stamps.html, categoryOf), here to check it against the rows."""
import re
import unicodedata

ORDER = ['history', 'science', 'music', 'arts', 'animals', 'food', 'health', 'sport', 'nature', 'travel', 'tech', 'family', 'home',
         'work', 'general']

CATS = {
    'history': dict(tint='#fff3c4', label_en='HISTORY', icon_es='un reloj de arena', keywords=[
        'histori*', 'history', 'historic*', 'guerra*', 'war', 'wars', 'batalla*', 'battle*', 'militar*', 'military', 'antigu*', 'ancient',
        'antique*', 'medieval*', 'edad media', 'imperio*', 'empire*', 'romano*', 'roman', 'romans', 'egipt*', 'egypt*', 'vikingo*',
        'viking*', 'pirata*', 'pirate*', 'castillo*', 'castle*', 'arqueolog*', 'archaeolog*', 'archeolog*', 'mitolog*', 'mytholog*',
        'museo*', 'museum*', 'monument*', 'patrimonio', 'heritage', 'conspira*', 'misterio*', 'mystery', 'mysteries', 'enigma*',
        'numismat*', 'coin', 'coins', 'monedas', 'estampilla*', 'filatel*', 'philatel*', 'stamp collecting', 'dinastia*', 'dynast*',
        'revolucion*', 'revolution*', 'civilizac*', 'civilization*', 'ruinas', 'ruins', 'piramide*', 'pyramid*'],
        emoji='📜 🏛 ⏳ ⌛ 🗿 🏺 🏰 👑 🪙 🏯 🕰 📯 ⚓'),
    'science': dict(tint='#eef3ff', label_en='SCIENCE', icon_es='un cohete', keywords=[
        'cienc*', 'scien*', 'ciencia ficcion', 'science fiction', 'sci fi', 'scifi', 'asimov', 'astronom*', 'astrofisic*', 'astrophysic*',
        'espacio', 'space', 'espacial*', 'planeta*', 'planet*', 'galaxia*', 'galax*', 'universo', 'universe', 'cosmo*', 'telescop*',
        'estrellas', 'astronaut*', 'cohete*', 'rocket*', 'satelite*', 'satellite*', 'fisica', 'physics', 'quimica', 'chemistry',
        'biolog*', 'genetic*', 'genetica', 'matematic*', 'math', 'maths', 'mathematic*', 'dinosaur*', 'fosil*', 'fossil*',
        'paleontolog*', 'laborator*', 'experiment*', 'invento*', 'invention*', 'alien*', 'extraterrest*', 'ovni*', 'ufo', 'ufos',
        'futuris*'],
        emoji='🔭 🚀 🔬 🧪 ⚗ 🧬 🪐 🌌 🛸 👽 🧮 🦖 🦕 ☄ 🌠 🧲 ⚛ 🥼'),
    'music': dict(tint='#ffe9e2', label_en='MUSIC', icon_es='dos notas musicales', keywords=[
        'music*', 'musica*', 'cancion*', 'canciones', 'song*', 'cantar', 'canto', 'cantante*', 'singer*', 'singing', 'coro', 'coros',
        'choir*', 'guitarra*', 'guitar*', 'piano*', 'violin*', 'drum*', 'tambor*', 'trompeta*', 'trumpet*', 'saxo*', 'flauta*',
        'flute*', 'ukelele*', 'ukulele*', 'acordeon*', 'accordion*', 'charango*', 'banda', 'bandas', 'band', 'bands', 'concierto*',
        'concert*', 'opera*', 'rock', 'jazz', 'blues', 'heavy metal', 'rap', 'hip hop', 'reggaeton', 'cumbia*', 'tango*', 'bolero*',
        'folclor*', 'folklor*', 'folk', 'cueca*', 'baile*', 'bailar', 'danza*', 'dance*', 'ballet*', 'k pop', 'kpop', 'dj', 'vinilo*',
        'vinyl*', 'radio', 'karaoke', 'orquesta*', 'orchestra*', 'sinfon*', 'symphon*', 'composit*', 'compositor*'],
        emoji='🎵 🎶 🎸 🎹 🎻 🥁 🎤 🎧 🎷 🎺 💃 🕺 🩰 📻 🪗 🪕 🎼 🪘 🎙'),
    'arts': dict(tint='#eef3ff', label_en='ARTS', icon_es='una paleta de pintor', keywords=[
        'arte', 'artes', 'art', 'arts', 'artist*', 'pintura*', 'pintar', 'pintor*', 'paint', 'paints', 'painting*', 'painter*', 'dibuj*', 'drawing', 'ilustra*',
        'illustrat*', 'acuarela*', 'watercolor*', 'escultur*', 'sculpt*', 'ceramic*', 'ceramica', 'alfarer*', 'pottery', 'arcilla',
        'fotograf*', 'photograph*', 'photo', 'photos', 'foto', 'fotos', 'camara*', 'camera*', 'teatro*', 'theater*', 'theatre*',
        'actuacion', 'acting', 'impro', 'improv*', 'poesia', 'poetry', 'poem*', 'poema*', 'escritura', 'escribir', 'writing',
        'escritor*', 'literat*', 'periodism*', 'journalis*', 'caligraf*', 'calligraph*', 'lettering', 'tipograf*', 'typograph*',
        'tatuaj*', 'tattoo*', 'grafiti*', 'graffiti', 'street art', 'arte urbano', 'mural*', 'diseno', 'design*', 'disenador*', 'moda',
        'fashion*', 'ropa', 'clothes', 'clothing', 'costura', 'sewing', 'coser', 'bordad*', 'embroider*', 'crochet', 'tejid*', 'tejer',
        'knit*', 'macrame', 'manualidad*', 'craft*', 'artesan*', 'handmade', 'orfebr*', 'joyer*', 'jewel*', 'bisuteria', 'candle*',
        'jabon*', 'soap*', 'resina*', 'resin*', 'cuero', 'leather*', 'origami', 'scrapbook*', 'maquillaje*', 'makeup', 'make up',
        'manicur*', 'nail art', 'peluquer*', 'hair*', 'barber*', 'estilismo', 'cosplay*', 'anime', 'manga', 'comic*', 'historieta*',
        'animacion*', 'animation*', 'magia', 'magic*', 'mago', 'magos', 'ilusionis*', 'humor*', 'comedia*', 'comedy', 'stand up',
        'circo*', 'circus', 'malabar*', 'juggl*', 'titere*', 'puppet*', 'arquitect*', 'architect*', 'modelismo', 'model building',
        'maqueta*', 'miniatura*', 'miniature*', 'tallado*', 'carving', 'perfum*', 'vintage', 'ropa usada', 'thrift*', 'zapatilla*', 'sneaker*'],
        emoji='🎨 🖌 🖍 🖼 📷 📸 🎭 ✏ ✍ 🧵 🧶 🪡 💄 💅 👗 👠 👜 💇 ✂ 🪄 🤹 🎪 🖋 🕯 🪞'),
    'animals': dict(tint='#fff3c4', label_en='ANIMALS', icon_es='una huella de animal', keywords=[
        'animal*', 'mascota*', 'pet', 'pets', 'perro*', 'perrito*', 'dog', 'dogs', 'cachorro*', 'puppy', 'puppies', 'gato*', 'gatito*',
        'cat', 'cats', 'kitten*', 'caball*', 'horse*', 'equitac*', 'hipica', 'ave', 'aves', 'pajaro*', 'bird*', 'loro*', 'parrot*',
        'gallina*', 'chicken*', 'pez', 'peces', 'acuario*', 'aquarium*', 'tortuga*', 'turtle*', 'conejo*', 'rabbit*', 'hamster*',
        'reptil*', 'serpiente*', 'snake*', 'insect*', 'bicho*', 'mariposa*', 'butterfl*', 'abeja*', 'bee', 'bees', 'apicult*',
        'beekeep*', 'colmena*', 'hormiga*', 'arana*', 'spider*', 'veterinar*', 'vet', 'zoo', 'zoos', 'zoolog*', 'fauna', 'wildlife',
        'ballena*', 'whale*', 'delfin*', 'dolphin*', 'oso', 'osos', 'bear', 'bears', 'vaca', 'vacas', 'cow', 'cows', 'oveja*', 'sheep'],
        emoji='🐶 🐕 🐱 🐈 🐾 🐴 🐎 🐦 🦜 🐝 🐞 🦋 🐠 🐟 🐢 🐇 🐰 🦉 🐄 🐑 🐓 🦆 🐜 🐍 🦎 🐹 🦁 🐘 🐬 🐳 🦮 🐩 🐤'),
    'food': dict(tint='#ffe9e2', label_en='FOOD', icon_es='un plato con tenedor y cuchillo', keywords=[
        'comida*', 'food*', 'cocin*', 'cook*', 'receta*', 'recipe*', 'gastronom*', 'chef', 'chefs', 'reposter*', 'pasteler*', 'pastry',
        'pastries', 'baking', 'bake*', 'hornear', 'pan', 'panader*', 'bread*', 'torta*', 'cake*', 'galleta*', 'cookie*', 'chocolat*',
        'helado*', 'ice cream', 'cafe', 'coffee*', 'barista*', 'tea', 'teas', 'te verde', 'infusion*', 'mate', 'yerba*', 'vino', 'vinos',
        'wine*', 'enolog*', 'sommelier*', 'cerveza*', 'beer*', 'brew*', 'cocktail*', 'coctel*', 'trago*', 'bartend*', 'mixolog*',
        'queso*', 'cheese*', 'sushi', 'pizza*', 'asado*', 'parrilla*', 'barbecue', 'bbq', 'grill*', 'mermelada*', 'jam', 'jams',
        'conserva*', 'kombucha', 'fermenta*', 'ferment*', 'vegan*', 'vegetarian*', 'empanada*', 'pasta', 'pastas', 'ramen', 'burger*',
        'hamburgues*', 'sandwich*', 'dulces', 'candy', 'restaurant*', 'foodie*'],
        emoji='🍳 🍕 🍰 🧁 🍷 🍺 🍻 ☕ 🍵 🧉 🍸 🍹 🍫 🧀 🍣 🍔 🥐 🍞 🥖 🥗 🍓 🍯 🍩 🍪 🍝 🌮 🥟 🥘 🍲 🫖 🍦 🥧 🍜 🥩 🍗 🥂 🫕 🍱 🍛 🌶 🍴 🍽'),
    'health': dict(tint='#e1f6fd', label_en='HEALTH', icon_es='un corazón que late', keywords=[
        'salud', 'health*', 'healthy', 'medic*', 'doctor*', 'enfermer*', 'nurse', 'nurses', 'nursing', 'hospital*', 'clinic*',
        'terapia*', 'therap*', 'terapeut*', 'psicolog*', 'psycholog*', 'psiquiat*', 'mental', 'bienestar', 'wellness', 'wellbeing',
        'autocuidado', 'self care', 'self help', 'autoayuda', 'desarrollo personal', 'personal development', 'nutric*', 'nutrition*',
        'dieta*', 'diet', 'diets', 'meditac*', 'meditat*', 'mindfulness', 'yoga', 'pilates', 'respiracion', 'breathing', 'sleep',
        'kinesiolog*', 'fisioterap*', 'physiotherap*', 'physio', 'masaje*', 'massage*', 'dental', 'dentist*', 'odontolog*',
        'farmac*', 'pharma*', 'primeros auxilios', 'first aid', 'paramedic*', 'cuidador*', 'caregiv*', 'adulto mayor',
        'adultos mayores', 'elderly', 'geriatr*', 'skincare', 'skin care', 'cuidado de la piel', 'dermat*', 'piel', 'anatom*', 'reiki'],
        emoji='🩺 💊 🏥 🧘 ❤ 🫀 🧠 🦷 💉 🩹 💆 🛌 🩻'),
    'sport': dict(tint='#e9f6e9', label_en='SPORT', icon_es='una pelota', keywords=[
        'deport*', 'sport*', 'atletism*', 'athlet*', 'tenis', 'tennis', 'padel', 'squash', 'badminton', 'ping pong', 'tenis de mesa',
        'table tennis', 'basquet*', 'basket*', 'volei*', 'volley*', 'voleibol', 'handball', 'balonmano', 'rugby', 'hockey', 'beisbol',
        'baseball', 'softbol', 'softball', 'golf*', 'bowling', 'bolos', 'boliche', 'billar*', 'pool', 'snooker', 'futbol americano',
        'american football', 'football', 'natacion', 'nadar', 'swim*', 'surf*', 'bodyboard*', 'kitesurf*', 'windsurf*', 'paddle*',
        'stand up paddle', 'remo', 'remar', 'rowing', 'kayak*', 'canotaje', 'canoe*', 'rafting', 'vela', 'navegacion a vela',
        'sailing', 'velero*', 'buceo', 'bucear', 'diving', 'scuba', 'snorkel*', 'escalada', 'escalar', 'climbing', 'climb*',
        'bouldering', 'ciclism*', 'ciclist*', 'cycling', 'bicicleta*', 'bici', 'bicis', 'bike*', 'biking', 'mtb', 'running', 'correr',
        'trote', 'trotar', 'jogging', 'maraton*', 'marathon*', 'triatl*', 'triathl*', 'boxeo', 'box', 'boxing', 'kickboxing',
        'artes marciales', 'martial art*', 'karate*', 'judo*', 'taekwondo', 'jiu jitsu', 'jiujitsu', 'mma', 'kung fu', 'lucha*',
        'wrestl*', 'esgrima', 'fencing', 'tiro con arco', 'archery', 'patin*', 'skat*', 'longboard*', 'snowboard*', 'ski', 'skiing',
        'esqui*', 'gimnasia', 'gymnastic*', 'calistenia', 'calisthenic*', 'crossfit', 'pesas', 'weightlifting', 'powerlifting',
        'fisicoculturismo', 'bodybuilding', 'parkour', 'frisbee', 'slackline*', 'saltar la cuerda', 'jump rope', 'paintball',
        'pole', 'pole dance', 'rodeo', 'polo', 'cricket', 'motocross', 'karting', 'gimnasio', 'gym', 'fitness', 'parapente',
        'paragliding'],
        emoji='⚽ 🏀 🏐 🎾 🏓 🏸 ⚾ 🥎 🏈 🏉 🏒 🏑 ⛳ 🥊 🥋 🤺 🏹 🏊 🚴 🚵 🏃 🧗 🛶 🚣 🏄 ⛷ 🏂 ⛸ 🛹 🤸 🏋 🎳 🎱 🥏 🤾 🏌 🤽 🛼 🪂 🥅'),
    'nature': dict(tint='#e9f6e9', label_en='NATURE', icon_es='unas montañas con sol', keywords=[
        'naturaleza', 'nature', 'natural', 'jardin*', 'garden*', 'huert*', 'horticult*', 'hortaliza*', 'cultiv*', 'semilla*', 'seed*',
        'abono*', 'compost*', 'planta*', 'plant*', 'bonsai*', 'suculenta*', 'succulent*', 'cactus', 'flor', 'flores', 'floral*',
        'flower*', 'orquidea*', 'orchid*', 'rosas', 'arbol*', 'tree*', 'bosque*', 'forest*', 'selva', 'jungle', 'montan*',
        'mountain*', 'cerro*', 'trekking', 'senderis*', 'hiking', 'hike*', 'caminata*', 'camping', 'acampar', 'campamento*',
        'aire libre', 'outdoor*', 'pesca*', 'pescar', 'fishing', 'caza', 'cazar', 'hunting', 'mar', 'ocean*', 'oceano*', 'playa*',
        'beach*', 'rio', 'rios', 'river*', 'lago*', 'lake*', 'volcan*', 'geolog*', 'piedra*', 'roca*', 'rocks', 'minerales',
        'mineral*', 'cristales', 'crystal*', 'hongo*', 'mushroom*', 'setas', 'fungi', 'micolog*', 'clima', 'weather', 'meteorolog*',
        'lluvia', 'termas', 'hot spring*', 'picnic*', 'ecolog*', 'reciclaj*', 'recycl*', 'medio ambiente', 'environment*',
        'sustentab*', 'sustainab*', 'sostenib*', 'permacultur*', 'agricult*', 'agro*', 'granja*', 'farm', 'farms', 'farming',
        'scout*', 'terrari*', 'glaciar*', 'glacier*', 'desierto*', 'desert*', 'parques nacionales', 'national park*'],
        emoji='🌱 🌿 🍃 🌳 🌲 🌸 🌻 🌷 🌹 🌺 🍄 ⛰ 🏔 🌋 🌊 🏞 🌦 ⛅ 🌧 ❄ 🌈 🎣 🏕 ⛺ ♻ 🪨 💎 🌵 🍂 🍁 🐚 🌾 🥕 🪺 🪵'),
    'travel': dict(tint='#e1f6fd', label_en='TRAVEL', icon_es='una maleta', keywords=[
        'viaj*', 'travel*', 'turism*', 'touris*', 'turista*', 'mochil*', 'backpack*', 'vacacion*', 'vacation*', 'holiday*',
        'crucero*', 'cruise*', 'avion*', 'aviation', 'airplane*', 'aeropuerto*', 'airport*', 'piloto*', 'pilot*', 'azafata*',
        'auxiliar de vuelo', 'flight*', 'vuelo*', 'idioma*', 'language*', 'lenguas', 'traduc*', 'translat*', 'interpret*', 'mapa*',
        'map', 'maps', 'cartograf*', 'geograf*', 'geograph*', 'paises', 'countries', 'culturas', 'cultures', 'tren', 'trenes',
        'train', 'trains', 'ferrocarril*', 'railway*', 'road trip', 'roadtrip', 'camper*', 'motorhome*', 'casa rodante', 'hostal*',
        'hostel*', 'hotel*', 'expat*', 'pasaporte*', 'souvenir*'],
        emoji='✈ 🧳 🗺 🌍 🌎 🌏 🧭 🚆 🚂 🚄 🚢 🛳 🏖 🏝 🚐 🛫 🛬 🎒 🚞 🌐 🏨'),
    'tech': dict(tint='#e1f6fd', label_en='TECH', icon_es='un computador portátil', keywords=[
        'tecnolog*', 'technolog*', 'tech', 'comput*', 'informatic*', 'programac*', 'programming', 'programmer*', 'programador*',
        'coding', 'code', 'codigo*', 'software', 'hardware', 'app', 'apps', 'aplicacion*', 'internet', 'web', 'pagina web',
        'website*', 'redes sociales', 'social media', 'youtube', 'youtuber*', 'streamer*', 'streaming', 'robot*', 'robotic*',
        'inteligencia artificial', 'artificial intelligence', 'ia', 'ai', 'datos', 'data', 'analitica', 'analytics', 'estadistic*',
        'statistic*', 'excel', 'electron*', 'electric*', 'electricista*', 'arduino', 'dron*', 'drone*', '3d', 'impresion 3d',
        'ciberseg*', 'cyber*', 'hacker*', 'hacking', 'podcast*', 'edicion de video', 'video edit*', 'editar videos', 'videos',
        'domotica', 'smart home', 'gadget*', 'celular*', 'smartphone*', 'mecanic*', 'ingenier*', 'engineer*', 'radio control',
        'control remoto', 'rc', 'cripto*', 'crypto*', 'blockchain'],
        emoji='💻 🖥 ⌨ 🖱 📱 🤖 🛰 🔌 💾 💿 📀 📡 🔋 🖨 ⚙ 🎛 📹 📊'),
    'family': dict(tint='#fff3c4', label_en='FAMILY', icon_es='una familia', keywords=[
        'familia*', 'family', 'families', 'hijo', 'hijos', 'hija', 'hijas', 'children', 'kids', 'ninos', 'nino', 'ninas', 'bebe',
        'bebes', 'baby', 'babies', 'crianza', 'parenting', 'maternidad', 'motherhood', 'paternidad', 'fatherhood', 'abuel*',
        'grandparent*', 'grandchild*', 'nieto*', 'nieta*', 'sobrino*', 'primos', 'pareja*', 'couple*', 'matrimonio*', 'boda*',
        'wedding*', 'embarazo*', 'pregnan*', 'genealog*', 'arbol genealogico', 'family history', 'ancestr*', 'antepasado*',
        'niner*', 'nanny', 'nannies', 'childcare'],
        emoji='👪 👶 🍼 👵 👴 🧓 💍 👰 🤵 🤰'),
    'home': dict(tint='#ffe9e2', label_en='HOME', icon_es='una casa', keywords=[
        'hogar*', 'home', 'casa', 'casas', 'decorac*', 'decorat*', 'decor', 'interiorismo', 'interior design', 'diseno de interiores',
        'mueble*', 'furniture', 'carpinter*', 'woodwork*', 'bricolaje', 'diy', 'reparac*', 'remodel*', 'renovat*', 'limpieza',
        'limpiar', 'cleaning', 'aseo', 'orden', 'ordenar', 'organiz*', 'minimalis*', 'lavanderia', 'laundry', 'gasfiter*',
        'plomer*', 'plumb*', 'feng shui', 'electrodomestic*'],
        emoji='🏠 🏡 🛋 🪑 🛏 🧹 🧺 🧼 🧽 🪚 🛠 🧰 🪛 🔑 🚪 🪟'),
    'work': dict(tint='#e1f6fd', label_en='WORK', icon_es='un maletín', keywords=[
        'negocio*', 'business*', 'emprend*', 'entrepreneur*', 'startup*', 'empresa*', 'company', 'companies', 'marketing',
        'publicidad', 'advertis*', 'ventas', 'venta', 'sales', 'selling', 'vender', 'comercio*', 'commerce', 'ecommerce',
        'contabil*', 'contador*', 'accounting', 'accountant*', 'finanza*', 'financ*', 'inversion*', 'invertir', 'invest*', 'day trading', 'forex',
        'bolsa de valores', 'stock market', 'stocks', 'econom*', 'banco*', 'bank*', 'seguros', 'insurance', 'abogad*', 'lawyer*', 'law',
        'legal', 'juridic*', 'notari*', 'recursos humanos', 'human resources', 'rrhh', 'reclut*', 'recruit*', 'liderazgo',
        'leadership', 'gestion*', 'management', 'manager*', 'gerente*', 'administrac*', 'administrat*', 'oficina*', 'office',
        'secretar*', 'logistic*', 'bodega*', 'warehouse*', 'aduana*', 'customs', 'importac*', 'exportac*', 'inmobiliar*',
        'real estate', 'propiedades', 'consultor*', 'consult*', 'project management', 'mineria', 'mining', 'miner', 'miners',
        'seguridad', 'security', 'guardia*', 'call center', 'atencion al cliente', 'customer service', 'telemarketing'],
        emoji='💼 📈 📉 🧾 💰 💵 💸 🏦 🗂 🤝 🏢 📣 📢 📋 🖇 📎 📇 🏭 ⚖ 🪪'),
    'general': dict(tint='#fff3c4', label_en='I LOVE IT', icon_es='una estrella', keywords=[
        'juego de mesa', 'juegos de mesa', 'board game*', 'ajedrez', 'chess', 'naipes', 'cartas', 'cards', 'coleccion*',
        'collect*', 'puzzle*', 'rompecabeza*', 'crucigrama*', 'crossword*', 'trivia', 'acertijo*', 'adivinanza*', 'riddle*', 'bingo',
        'escape room*', 'salas de escape', 'lego', 'juguete*', 'toy', 'toys', 'noticias', 'news', 'fiesta*', 'party', 'parties',
        'tarot', 'astrolog*', 'horoscopo*', 'politica', 'politics', 'filosof*', 'philosoph*', 'voluntariad*', 'volunteer*',
        'biblia', 'bible', 'terror', 'horror', 'historias de terror', 'creepypasta*', 'lengua de senas', 'sign language'],
        emoji='⭐ 🌟 ✨ ♟ 🃏 🧩 🎲 🀄 🎉 🎊 🎁 📰 🗞 📺 🔮 🙏 🎰 🪁 🧸 🪀 🎈'),
}

# Every interest row of content/interests.json, by hand: where its icon is the one a learner would pick.
ROWS = {
    'nature': 'fishing weather hunting mushrooms rocks ocean hot-springs picnics recycling scouts terrariums mountaineering volcanoes flowers',
    'general': ('chess board-games cards dominoes puzzles crosswords kites darts news philosophy astrology tarot bible volunteering politics '
                'true-crime lego role-playing trading-cards action-figures stickers reality-shows parties shopping bingo sign-language trivia '
                'escape-rooms online-courses word-games horror riddles'),
    'science': 'astronomy science math dinosaurs space',
    'arts': ('photography theater magic comedy journaling calligraphy sculpture tattoos makeup fashion nails hair candles soap leather resin '
             'vintage-clothes model-building miniatures sneakers perfumes juggling cosplay digital-art graphic-design graffiti whittling'),
    'animals': 'birdwatching beekeeping horse-racing insects cats dogs animals',
    'sport': ('climbing kayaking sailing diving archery paragliding rafting rodeo table-tennis bowling pool baseball hockey gymnastics '
              'martial-arts wrestling rowing badminton skating paintball calisthenics snowboarding bodyboarding paddleboarding kitesurfing '
              'fencing parkour frisbee squash triathlon longboarding slacklining jump-rope football-us pole-dancing ice-skating'),
    'music': 'ballet folk-dance radio opera',
    'history': 'history archaeology mythology stamps coins antiques museums',
    'travel': 'languages maps trains aviation',
    'work': 'investing economics',
    'family': 'family-history',
    'tech': 'drones electronics robotics video-making social-media rc-cars podcasts',
    'food': 'wine beer coffee tea mate cocktails jam chocolate sushi kombucha cheese',
    'home': 'decorating organizing',
    'health': 'meditation skincare self-help',
}
ROW_CAT = {r: k for k, v in ROWS.items() for r in v.split()}


def _norm(t):
    t = ''.join(ch for ch in unicodedata.normalize('NFD', str(t).lower()) if not unicodedata.combining(ch))
    return ' ' + re.sub(r'[^a-z0-9]+', ' ', t).strip() + ' '


def _hits(t, keywords):
    n, first = 0, len(t)
    for kw in keywords:
        pos = t.find(' ' + kw[:-1]) if kw.endswith('*') else t.find(' ' + kw + ' ')
        if pos >= 0:
            n, first = n + 1, min(first, pos)
    return n, first


def category_of(entry, rows=None):
    """A generated topic's catalogue entry (id, name_es, keywords, emoji, kind, row): its interest row's category; else
    the category with most keyword hits in its id, name and keywords, its emoji counting as one more, the earliest hit
    and then ORDER breaking ties; else 'work' for a job and 'general' for the rest."""
    rows = ROW_CAT if rows is None else rows
    if entry.get('row') in rows:
        return rows[entry['row']]
    t = _norm(' '.join([re.sub(r'^gen-', '', entry.get('id', '')).replace('-', ' '), entry.get('name_es', '')] + list(entry.get('keywords') or [])))
    em, best = (entry.get('emoji') or '').replace('\ufe0f', ''), None
    for i, k in enumerate(ORDER):
        n, first = _hits(t, CATS[k]['keywords'])
        n += bool(em) and em in CATS[k]['emoji'].replace('\ufe0f', '').split()
        if n and (best is None or (-n, first, i) < best[0]):
            best = ((-n, first, i), k)
    return best[1] if best else 'work' if entry.get('kind') == 'job' else 'general'
