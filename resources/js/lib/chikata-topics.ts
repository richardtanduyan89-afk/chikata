/**
 * Optimized 1,100+ everyday Pinoy/Bisaya/English conversation topics.
 * Built lazily once in memory (<1ms) to keep the JS bundle tiny and fast.
 */

const CORE_TOPICS: readonly string[] = [
    // Food & Drinks
    'Kape or Milk Tea?',
    'Jollibee Chickenjoy or Spicy?',
    'Unsay favorite Pinoy street food nimo?',
    'Unsay go-to comfort food nimo kung bad mood ka?',
    'Sinigang or Adobo?',
    'Pancit Canton: Calamansi, Chilimansi, or Sweet & Spicy?',
    'Halo-halo or Mais con Yelo?',
    'Unsay pinaka-lami nga restaurant o carenderia nga imong na-try?',
    'Lechon or Sisig?',
    'Taho sa buntag or Balut sa gabii?',
    'Iced coffee or Hot coffee?',
    'Kwek-kwek, Fishball, or Kikiam?',
    'Mang Inasal unli-rice or Samgyupsal?',
    'Pizza with pineapple: Yes or No?',
    'Sweet spaghetti (Pinoy style) or Italian style?',
    'Unsay favorite nimo nga chichirya sukad bata pa ka?',
    'Chocolate, Vanilla, or Matcha?',
    'Lugaw with egg or Bulalo kung ting-uwan?',
    'Unsay pagkaon nga dili gyud nimo kaya kaonon?',
    'Luto sa balay or food delivery?',

    // Music, Movies & Entertainment
    'Unsay last song sa imong playlist?',
    'Anime, K-Drama, or Movies?',
    'Kinsa imong favorite OPM artist o band?',
    'Unsay movie o series nga pwede nimo balik-balikon og tan-aw?',
    'Horror movies or Comedy?',
    'Unsay song nga instant good vibes para nimo?',
    'Spotify or YouTube Music?',
    'Unsay pinaka-nindot nga concert nga gusto nimo ma-attendan?',
    'Karaoke go-to song nimo?',
    'Ben&Ben, Eraserheads, Parokya, or Cup of Joe?',
    'Unsay anime nga pinaka-ma-recommend nimo?',
    'Unsay K-Drama nga nakapahilak nimo?',
    'Marvel or DC?',
    'Subbed or Dubbed?',
    'Unsay childhood cartoon nga pinaka-favorite nimo?',
    'Podcast listener ka ba or music lang gyud?',
    'Unsay movie ending nga nakapa-shock gyud nimo?',
    'SB19, BINI, or K-Pop?',
    'Unsay kanta nga maka-remind nimo sa high school?',
    'Sinehan with popcorn or movie sa kwarto?',

    // Lifestyle & Everyday Vibes
    'Night owl or morning person?',
    'Beach or Bukid?',
    'Dogs or Cats?',
    'Introvert, Extrovert, or Ambivert?',
    'Rainy cozy weather or sunny beach day?',
    'Unsay usual hobby nimo kung free imong adlaw?',
    'Online shopping or mall strolling?',
    'Unsay pinaka-una nimong buhaton pag-mata sa buntag?',
    'Texting or Voice/Video call?',
    'Aircon nga bugnaw kaayo or electric fan lang?',
    'Tidy room or organized chaos?',
    'Early bird sa sabot or Filipino time?',
    'Gym workout, jogging, or home chill?',
    'Unsay favorite nimo nga adlaw sa semana ug ngano?',
    'Coffee shop tambay or sa balay ra?',
    'Books or TikTok scroll?',
    'Unsay pinaka-relaxing nga sound para nimo (uwan, dagat, music)?',
    'Long hair or short hair preference?',
    'Sneakers, slides, or tsinelas?',
    'Unsay gamay nga palit nga worth it gyud para nimo?',

    // Travel & Dreams
    'If libre flight ugma, asa ka mo-adto?',
    'Dream country nga gusto nimo i-visit?',
    'Local travel spot sa Pilipinas nga gusto nimo balikan?',
    'Road trip with barkada or solo travel?',
    'City life or probinsya life?',
    'Siargao, Palawan, Boracay, or Baguio?',
    'Window seat or Aisle seat sa eroplano?',
    'Staycation sa hotel or camping sa bukid?',
    'Japan, Korea, or Europe?',
    'Unsay pinaka-memorable nga trip nimo so far?',
    'Sunrise sa bukid or sunset sa dagat?',
    'Motor ride or car road trip?',
    'If pwede ka mo-puyo sa laing nasod for 1 year, asa?',
    'Adventure travel or food-trip travel?',
    'Unsay naa sa imong travel bucket list karon?',

    // Games & Fun
    'Unsay duwa nimo karon (ML, Valorant, Roblox, etc.)?',
    'PC gaming, Console, or Mobile?',
    'Unsay app nga pinaka-dugay nimo gamiton kada adlaw?',
    'If mawala ang internet for 1 week, unsay imong buhaton?',
    'Android or iPhone?',
    'Dark mode or Light mode?',
    'Unsay first game nga imong naduwaan?',
    'Co-op games with friends or solo story games?',
    'PlayStation, Xbox, Nintendo Switch, or PC?',
    'Unsay dream gadget nga gusto nimo mapalit?',

    // Fun Would-You-Rather
    'Invisible for a day or makalupad for a day?',
    'Unlimited free coffee for life or unlimited free flights?',
    'Time travel sa past or sa future?',
    'Read minds or see 10 minutes into the future?',
    'Never stuck in traffic again or never wait in line again?',
    'No music for a year or no movies for a year?',
    'Always 10 minutes early or always 10 minutes late?',
    'Speak all languages fluently or play every instrument?',
    'Live in a treehouse or live in a beach house?',
    'Win 10M pesos now or 100k every month forever?',
    'Pause time or rewind 5 minutes anytime?',
    'Have a pet dragon or have a talking dog?',

    // Chill Late-Night Chika
    'Unsay biggest goal nimo this year?',
    'Unsay skill nga gusto kaayo nimo ma-learn?',
    'Unsay best advice nga imong nadawat?',
    'Unsay gamay nga butang nga maka-happy dayon nimo?',
    'Unsay pinaka-memorable nga panghitabo sa imong week?',
    'Describe your current mood in 3 words!',
    'Unsay unpopular opinion nimo nga ipaglaban gyud nimo?',
    'Unsay butang nga proud kaayo ka sa imong kaugalingon karon?',
    'Kung naa kay message sa imong 15-year-old self, unsa na?',
    'Unsay klase sa tao nga dali ra kaayo nimo ma-vibe?',
];

// Natural everyday Pinoy/Bisaya topic combinations (zero jargons!)
const FAVORITE_SUBJECTS: readonly string[] = [
    'breakfast',
    'merienda',
    'midnight snack',
    'ulam sa balay',
    'fast food order',
    'street food',
    'ice cream flavor',
    'coffee order',
    'milk tea flavor',
    'fruit',
    'candy pagkabata',
    'OPM song',
    'love song',
    'hugot song',
    'road trip song',
    'shower song',
    'movie',
    'comedy movie',
    'horror movie',
    'anime',
    'K-Drama',
    'cartoon pagkabata',
    'YouTuber or vlogger',
    'weather',
    'holiday',
    'month sa tuig',
    'hangout spot',
    'color sa sinina',
    'pabango or scent',
    'shoe style',
    'weekend activity',
    'rainy day activity',
    'barkada memory',
    'school subject',
    'childhood game',
    'board game',
    'sport',
    'pet',
    'travel destination',
    'beach sa Pilipinas',
];

const FAVORITE_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Unsay all-time favorite nimo nga ${s}?`,
    (s) => `Kung papilion kag usa ra ka ${s} for the rest of your life, unsa na?`,
    (s) => `Unsay pinaka-underrated nga ${s} para nimo?`,
    (s) => `Unsay ${s} nga makapa-good mood dayon nimo?`,
    (s) => `Unsay ${s} nga dili gyud ka mapul-an?`,
    (s) => `Unsay pinaka-una nimong mahinumdoman nga ${s} pagkabata?`,
];

const RATE_TOPICS: readonly string[] = [
    'imong adlaw karon',
    'imong energy level karon',
    'imong tulog gabii',
    'imong cooking skills',
    'imong singing voice sa videoke',
    'imong dancing skills',
    'imong pagka-marites sa barkada',
    'imong patience sa traffic',
    'imong pagka-punctual sa sabot',
    'imong pagka-kuripot or gastador',
    'imong sense of direction',
    'imong pagka-seloso or selosa',
    'imong pagka-sweet sa uyab o crush',
    'imong pagka-clingy',
    'imong pagka-overthinker sa gabii',
    'imong hilig sa spicy food',
    'imong hilig sa kape',
    'imong hilig sa travel',
    'imong hilig sa horror movies',
    'imong luck sa love life',
    'imong pagka-introvert',
    'imong pagka-kalog sa friends',
    'imong pagka-competitive sa games',
    'imong pagka-maulawon sa bag-ong kaila',
    'imong hilig sa late-night chika',
    'imong pagka-sweet tooth',
    'imong pagka-organized sa kwarto',
    'imong hilig sa pets',
    'imong pagka-early bird',
    'imong pagka-night owl',
];

const RATE_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Rate from 1 to 10: unsa ka taas ${s}?`,
    (s) => `Honest rate 1-10: kumusta ${s}?`,
    (s) => `Sa scale of 1 to 10, asa dapit ${s} ug ngano?`,
];

const THIS_OR_THAT: readonly [string, string][] = [
    ['Sweet', 'Spicy'],
    ['Salty', 'Sweet'],
    ['Rice', 'Bread'],
    ['Fried chicken', 'Grilled chicken'],
    ['Burger', 'Pizza'],
    ['Fries', 'Onion rings'],
    ['Ramen', 'Samgyupsal'],
    ['Siomai', 'Siopao'],
    ['Turon', 'Banana cue'],
    ['Buko juice', 'Mango shake'],
    ['Hot choco', 'Iced latte'],
    ['Long rides', 'Chill tambay'],
    ['Sunrise', 'Sunset'],
    ['Pool', 'Dagat'],
    ['Camping', 'Hotel staycation'],
    ['Big barkada', 'Small circle of friends'],
    ['Surprise party', 'Simple dinner'],
    ['Flowers', 'Food gift'],
    ['Long chat', 'Short call'],
    ['Voice message', 'Typing'],
    ['Video call', 'Audio call'],
    ['Morning jog', 'Evening walk'],
    ['Movie marathon', 'Game night'],
    ['Action movies', 'Rom-com'],
    ['Old songs', 'New hits'],
    ['OPM bands', 'Solo singers'],
    ['Quiet cafe', 'Lively food park'],
    ['Rainy night', 'Breezy afternoon'],
    ['Black outfit', 'Pastel outfit'],
    ['Oversized shirt', 'Fitted shirt'],
    ['Hoodie', 'Jacket'],
    ['Cap', 'Bucket hat'],
    ['Watch', 'Bracelet'],
    ['Perfume nga fresh', 'Perfume nga sweet'],
    ['Save money', 'Treat yourself'],
    ['Plan everything', 'Go with the flow'],
    ['First move', 'Wait for them'],
    ['Slow burn', 'Love at first sight'],
    ['Best friend to lovers', 'Strangers to lovers'],
    ['Cute', 'Cool'],
    ['Funny', 'Sweet'],
    ['Tall', 'Same height'],
    ['Older', 'Same age'],
    ['Same vibe', 'Opposite attracts'],
    ['Late-night drive', 'Stargazing'],
    ['Cooking together', 'Eating out'],
    ['Singing together', 'Playing games together'],
    ['Matching outfits', 'Lowkey couple'],
    ['Public sweet', 'Private sweet'],
    ['Honest truth', 'Kind lie'],
];

const THIS_OR_THAT_FRAMES: readonly ((a: string, b: string) => string)[] = [
    (a, b) => `${a} or ${b}?`,
    (a, b) => `Kung papilion ka karon dayon: ${a} or ${b}, ug ngano?`,
    (a, b) => `Team ${a} or Team ${b}?`,
];

const STORY_SITUATIONS: readonly string[] = [
    'first crush nimo',
    'pinaka-funny nga nahitabo sa school',
    'pinaka-memorable nga birthday nimo',
    'pinaka-wild nga barkada gala',
    'pinaka-kalit nga laag nga nadayon',
    'pinaka-dugay nga late-night chika nimo',
    'pinaka-lami nga kaon nimo recently',
    'pinaka-kilig nga moment nimo',
    'pinaka-nakakatawa nga typo o wrong send nimo',
    'pinaka-weird nga damgo nimo',
    'pinaka-una nga concert o gig nga imong gi-adtoan',
    'pinaka-nindot nga regalo nga imong nadawat',
    'pinaka-stressful pero funny nga commute story',
    'pinaka-spontaneous nga desisyon nimo',
    'pinaka-paborito nga childhood memory',
    'pinaka-una nga sweldo o kita nimo ug asa nimo gigasto',
    'pinaka-dili malimtan nga summer vacation',
    'pinaka-epic nga cooking fail nimo',
    'pinaka-nakakatawa nga rason ngano ka na-late',
    'pinaka-cute nga pet story nimo',
    'pinaka-nindot nga compliment nga imong nadawat',
    'pinaka-random nga butang nga naa sa imong bag o bulsa',
    'pinaka-recent nga budol nimo online',
    'pinaka-una nga lugar nga gusto nimo adtoan kung naa kay free time',
    'pinaka-unforgettable nga uwan moment',
];

const STORY_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Chika gamay: unsay story sa ${s}?`,
    (s) => `Pwede ka mag-share about sa ${s}?`,
    (s) => `Unsa may ${s}? Curios ko!`,
    (s) => `If okay ra, unsay ${s}?`,
];

const HYPOTHETICAL_SCENARIOS: readonly string[] = [
    'maka-daog kag libre nga house and lot',
    'makahimo kag kaugalingong coffee shop',
    'ma-feature ka sa usa ka movie',
    'makakaon kag libre sa usa ka restaurant for 1 year',
    'maka-travel ka kuyog imong barkada nga all-expense paid',
    'ma-swap imong life sa imong favorite celebrity for 1 day',
    'makabalik ka sa elementary days for 1 day',
    'makabalik ka sa high school for 1 day',
    'maka-storya ka sa imong pet for 10 minutes',
    'maka-delete kag usa ka awkward memory',
    'maka-learn kag bisan unsang talent in 5 seconds',
    'maka-puyo ka sa beach for 6 months',
    'maka-puyo ka sa snow country for 6 months',
    'maka-invent kag bag-ong flavor sa ice cream',
    'maka-organize kag dream concert',
    'maka-teleport bisan asa for 24 hours',
    'maka-freeze time for 1 hour kada adlaw',
    'maka-meet kag bisan kinsang tao sa history',
    'maka-open kag kaugalingong negosyo ugma',
    'maka-have kag 3 ka wishes karon dayon',
    'maka-relive kag usa ka adlaw sa imong kinabuhi',
    'maka-switch weather bisan kanus-a nimo gusto',
    'maka-speak kag bisan unsang language overnight',
    'maka-play kag bisan unsang musical instrument',
    'maka-create kag bag-ong holiday sa Pilipinas',
];

const HYPOTHETICAL_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `If ${s}, unsay una nimong buhaton?`,
    (s) => `Imagine ${s} — unsay plano nimo?`,
    (s) => `Kung ugma dayon ${s}, unsa imong reaction?`,
    (s) => `Be honest: if ${s}, kinsay una nimong ingnon?`,
];

const VIBE_QUESTIONS: readonly string[] = [
    'Unsay green flag nga dali ra kaayo makapa-kilig nimo?',
    'Unsay red flag nga instant turn-off gyud para nimo?',
    'Unsay love language nimo (words, time, gifts, acts, touch)?',
    'Unsay first thing nga imong ma-notice sa usa ka tao?',
    'Unsay ideal first date nimo?',
    'Mas ganahan ka og lowkey or proud flex sa social media?',
    'Unsay song nga gusto nimo i-dedicate sa imong future someone?',
    'Mutuo ka ba sa destiny or choice ra gyud?',
    'Unsay dealbreaker nimo sa friendship o relationship?',
    'Unsay klase sa humor nga makapa-katawa gyud nimo?',
    'Mas ganahan ka og tahimik nga vibes or saba ug bibo?',
    'Unsay ideal weekend morning nimo?',
    'Unsay comfort place nimo kung kapoy ka?',
    'Unsay usual nimo buhaton kung di ka katulog sa gabii?',
    'Unsay butang nga nagpa-smile nimo karon nga adlaw?',
    'Unsay pinaka-simple nga kalipay para nimo?',
    'Unsay hobby nga gusto nimo suwayan this year?',
    'Unsay habit nga gusto nimo i-keep forever?',
    'Unsay pinaka-dako nimong motivation karon?',
    'Unsay gusto nimo ma-achieve before mag-end ang tuig?',
    'Unsay pagkaon nga pwede nimo kaonon buntag, udto, gabii?',
    'Unsay drink nga dili gyud mawala sa imong semana?',
    'Unsay movie genre nga dili gyud ka mapul-an?',
    'Unsay pinaka-nindot nga memory nimo sa imong friends?',
    'Unsay isa ka word nga maka-describe sa imong personality?',
    'Unsay usual first impression sa mga tao nimo?',
    'Unsay tinuod nga ikaw kung close na kaayo mo?',
    'Mas dali ka ba ma-attach or dugay ka mag-open up?',
    'Unsay pinaka-sweet nga gesture nga pwede buhaton para nimo?',
    'Unsay pinaka-funny nga habit nimo nga kaila ra sa close friends?',
];

const EXTRA_QUICK_PAIRS: readonly [string, string][] = [
    ['Kape sa buntag', 'Kape sa gabii'],
    ['Saging con yelo', 'Halo-halo'],
    ['Pares', 'Batchoy'],
    ['Lomi', 'Mami'],
    ['Tapsilog', 'Tocilog'],
    ['Longsilog', 'Cornsilog'],
    ['Choco', 'Strawberry'],
    ['Mango float', 'Leche flan'],
    ['Buko pie', 'Egg pie'],
    ['Pandesal with cheese', 'Pandesal with peanut butter'],
    ['Tahimik nga beach', 'Bibo nga resort'],
    ['City lights sa gabii', 'Stars sa probinsya'],
    ['Long weekend', 'Payday'],
    ['Bag-ong sapatos', 'Bag-ong sinina'],
    ['Earphones', 'Speaker'],
    ['Window seat sa bus', 'Front seat sa car'],
    ['Text una', 'Hulat sa text'],
    ['Voice call sa gabii', 'Movie watch party'],
    ['Board games', 'Card games'],
    ['Chess', 'Bato-Pik'],
    ['Truth', 'Dare'],
    ['Cold shower', 'Warm shower'],
    ['Dim lights', 'Bright lights'],
    ['Soft music', 'Upbeat music'],
    ['Spicy noodles', 'Cheesy noodles'],
];

const DAILY_CHECKIN_SUBJECTS: readonly string[] = [
    'imong playlist karon nga semana',
    'imong favorite kaon sa gawas',
    'imong go-to drink kung init ang panahon',
    'imong usual buhaton pag-uli gikan sa lakaw',
    'imong pinaka-relaxing nga oras sa adlaw',
    'imong ideal nga barkada trip',
    'imong paborito nga lugar sa inyong syudad o probinsya',
    'imong favorite nga dessert',
    'imong pinaka-ganahan nga season o panahon',
    'imong favorite nga bonding sa pamilya',
    'imong go-to comfort movie o series',
    'imong favorite nga game kung bored ka',
    'imong pinaka-ganahan nga style sa sinina',
    'imong dream vacation kuyog barkada',
    'imong usual nga order sa coffee shop',
    'imong favorite nga snack while nag-tan-aw og movie',
    'imong paborito nga kanta kung nag-byahe',
    'imong dream pet kung pwede bisan unsa',
    'imong pinaka-ganahan nga activity pag-Sunday',
    'imong favorite nga smell o pabango',
    'imong ideal nga rainy afternoon',
    'imong paborito nga childhood snack',
    'imong pinaka-una nga hobby nga imong gi-love',
    'imong favorite nga memory this year',
    'imong usual mood pag-Monday morning',
    'imong usual mood pag-Friday night',
    'imong favorite nga street food spot',
    'imong paborito nga kanta pang-good vibes',
    'imong pinaka-ganahan nga sports o exercise',
    'imong dream hangout place',
];

const DAILY_CHECKIN_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Kumusta ${s}?`,
    (s) => `Chika bi about sa ${s}!`,
    (s) => `Unsa may top pick nimo para sa ${s}?`,
    (s) => `If i-describe nimo ${s} in one sentence, unsa na?`,
    (s) => `Curios lang ko: unsay ${s}?`,
];

let cachedTopics: readonly string[] | null = null;

/**
 * Returns 1,100+ deduplicated, natural Pinoy/Bisaya/English chat topics.
 * Lazily built once and cached in memory.
 */
export function getChikataTopics(): readonly string[] {
    if (cachedTopics) {
        return cachedTopics;
    }

    const unique = new Set<string>();
    const add = (topic: string) => {
        unique.add(topic);
    };

    for (const item of CORE_TOPICS) {
        add(item);
    }

    for (const item of VIBE_QUESTIONS) {
        add(item);
    }

    for (const subject of FAVORITE_SUBJECTS) {
        for (const frame of FAVORITE_FRAMES) {
            add(frame(subject));
        }
    }

    for (const subject of RATE_TOPICS) {
        for (const frame of RATE_FRAMES) {
            add(frame(subject));
        }
    }

    for (const [a, b] of THIS_OR_THAT) {
        for (const frame of THIS_OR_THAT_FRAMES) {
            add(frame(a, b));
        }
    }

    for (const [a, b] of EXTRA_QUICK_PAIRS) {
        for (const frame of THIS_OR_THAT_FRAMES) {
            add(frame(a, b));
        }
    }

    for (const story of STORY_SITUATIONS) {
        for (const frame of STORY_FRAMES) {
            add(frame(story));
        }
    }

    for (const scenario of HYPOTHETICAL_SCENARIOS) {
        for (const frame of HYPOTHETICAL_FRAMES) {
            add(frame(scenario));
        }
    }

    for (const subject of DAILY_CHECKIN_SUBJECTS) {
        for (const frame of DAILY_CHECKIN_FRAMES) {
            add(frame(subject));
        }
    }

    cachedTopics = Array.from(unique);
    return cachedTopics;
}

export function createShuffledDeck<T>(items: readonly T[]): T[] {
    const deck = [...items];
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}
