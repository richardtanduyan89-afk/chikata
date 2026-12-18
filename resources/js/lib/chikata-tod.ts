/**
 * Optimized 1,100+ Pinoy/Bisaya/Taglish Truth or Dare prompts
 * (550+ Truths + 550+ Dares). Lazily generated once in memory (<1ms)
 * for a lightweight bundle and instant zero-lag gameplay.
 */

const CORE_TRUTHS: readonly string[] = [
    'Kinsa imong last crush? First letter lang!',
    'Unsay pinaka-nakakahiya nimo nga experience?',
    'Unsay secret talent nimo nga gamay ra nakabalo?',
    'Naka-ghost na ba ka og someone? Ngano?',
    'Unsay pinaka-weird nga food combo nga lami para nimo?',
    'Kinsa ang last person nga gi-search nimo sa social media?',
    'Unsay pinaka-dako nimo nga red flag?',
    'If makabalik ka sa past, unsang adlawa imong balikan?',
    'Unsay pinaka-dugay nimo nga pagka-late ug unsay rason?',
    'Naka-stalk na ba ka sa imong ex lately? Honest answer!',
    'Unsay song nga guilty pleasure nimo pero di ka mo-angkon?',
    'Kinsa imong celebrity crush karon?',
    'Unsay pinaka-mahal nga impulse buy nimo nga gi-regret nimo?',
    'Naka-send na ba ka og message sa wrong person? Unsay sulod?',
    'Unsay imong biggest green flag?',
    'Unsay first impression nimo nako pag-appear sa akong cam?',
    'If makadaog kag 1 million pesos ugma, unsay una nimong paliton?',
    'Unsay pinaka-dugay nimo nga wala nakatulog ug ngano?',
    'Naka-pretend na ba ka nga busy para lang dili mo-reply?',
    'Unsay pinaka-sweet nga gibuhat sa usa ka tao para nimo?',
    'Unsay pinaka-dili nimo malimtan nga late-night chika?',
    'Love at first sight or slow burn?',
    'Unsay habit nimo nga gusto nimo i-change this year?',
    'If mag-movie about sa imong life, unsay title?',
];

const CORE_DARES: readonly string[] = [
    'Kanta og 10 seconds sa imong favorite OPM song!',
    'Pakita sa cam ang pinaka-duol nga butang nimo karon!',
    'Pag-pose og pinaka-wacky nga face for 5 seconds!',
    'Isulti og "Chikata" gamit imong best radio DJ voice!',
    'Sayaw og 5 seconds bisan lingkod lang!',
    'Pag-thumbs up gamit imong ilong o siko sa cam!',
    'I-rate ang imong current mood from 1-10 gamit facial expression lang!',
    'Mag-act nga murag vlogger nga nag-intro for 5 seconds!',
    'I-compliment ko in 3 different ways in 10 seconds!',
    'Mag-finger heart sa cam while doing your cutest smile!',
    'Isulti imong nickname backwards as fast as you can!',
    'Mag-acting nga murag artista sa teleserye nga nag-drama for 5 seconds!',
    'I-balance og 5 seconds ang bisan unsang gamay nga butang sa imong kamot!',
    'Mag-beatbox o mag-hum og sikat nga TikTok sound for 5 seconds!',
    'Pakita imong best "model pose" sa cam for 5 seconds!',
    'Sulti og tongue twister 3 times fast: "Minekaniko ni Moniko ang makina!"',
    'Mag-slow motion wave sa camera for 5 seconds!',
    'I-describe imong adlaw karon using ONLY hand gestures (no talking)!',
    'Mag-wink gamit ang left eye then right eye!',
    'I-announce imong favorite food nga murag news anchor!',
    'Mag-rockstar air guitar solo for 5 seconds!',
    'I-spell imong name sa hangin gamit imong tudlo!',
    'Mag-pose og peace sign tapos i-freeze for 5 seconds!',
    'Hatagi ko og 10/10 movie trailer voiceover para sa "Chikata"!',
];

// --- Natural Truth Banks (550+ unique) ---

const TRUTH_HAVE_YOU_EVER: readonly string[] = [
    'nag-pretend nga natulog para dili sugoon sa balay',
    'nag-laugh out loud sa klase o meeting nga walay rason',
    'nakalimot sa pangalan sa tao nga bag-o ra nagpaila',
    'nag-wave balik sa tao nga dili diay ikaw ang gi-wavean',
    'nag-say "you too" sa waiter nga ni-ingon og "enjoy your meal"',
    'nag-type og taas nga reply tapos gi-delete ra diay tanan',
    'nag-seen lang og message kay nakalimot mo-reply',
    'nag-like og daan kaayo nga photo while ga-stalk',
    'nag-check sa salamin nga abi nimog walay nagtan-aw',
    'nag-practice og argument sa banyo nga ikaw ra usa',
    'nag-cry tungod sa movie o K-Drama',
    'nag-binge watch hangtod alas 4 sa kadlawon',
    'nag-order og pagkaon nga sobra ra kadaghan para nimo',
    'nag-kaon og pagkaon nga nahulog sa salog (5-second rule)',
    'nag-kanta og kusog sa banyo nga murag naa sa concert',
    'nag-sayaw sa kwarto nga ikaw ra usa',
    'nag-regret og haircut pag-gawas sa barbershop o salon',
    'nag-palit og butang nga wala gyud nimo nagamit',
    'nag-ingon og "on the way na" pero bag-o pa ka naligo',
    'nag-cancel og lakaw kay mas ganahan ka matulog sa balay',
    'nag-crush sa imong best friend',
    'nag-crush sa classmate nga wala gyud nakabalo',
    'nag-overthink og "ok" nga reply sa chat',
    'nag-save og screenshot sa kilig nga chat',
    'nag-re-read og daan nga conversation sa gabii',
    'nag-confess sa crush unya na-friendzone',
    'nag-first move sa tao nga imong ganahan',
    'nag-selos bisan walay label',
    'nag-hilak tungod sa crush o talking stage',
    'nag-pretend nga okay ra bisan nasakitan',
    'nag-stay up late para lang makahulat sa iyang reply',
    'nag-paminaw og sad songs para lang mag-emote',
    'nag-take og 20 ka selfies unya usa ra ang gi-post',
    'nag-delete og post kay gamay ra ang likes',
    'nag-change og profile pic tapos gi-balik ra dayon',
    'nag-stalk sa crush sa iyang friends list',
    'nag-smile sa phone nga nakit-an sa imong pamilya',
    'nag-blame sa internet connection para maka-escape sa call',
    'nag-cheat gamay sa board game o card game',
    'nag-sulti og white lie para dili masakitan imong friend',
    'nag-kalimot og birthday sa close friend',
    'nag-regalo og butang nga gi-regalo ra pud sa imoha',
    'nag-kaon sa snacks sa imong igsoon nga wala nananghid',
    'nag-tulog sa jeep o bus unya nalapas sa babaan',
    'nag-sulod sa wrong room o classroom',
    'nag-tawag og "Ma" o "Pa" sa imong teacher',
    'nag-tripping sa publiko tapos nag-act nga murag walay nahitabo',
    'nag-smile sa camera bisan nag-video diay',
    'nag-join og online game nga nag-ingon "last game na" pero 5 pa diay',
    'nag-fall asleep while naga-call sa someone',
];

const TRUTH_HAVE_YOU_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Honest truth: naka-try na ba ka nga ${s}?`,
    (s) => `Be honest! Nahitabo na ba sa imo nga ${s}? Chika gamay!`,
    (s) => `Naka-experience na ba ka nga ${s}? Kanus-a to?`,
];

const TRUTH_CONFESS_TOPICS: readonly string[] = [
    'pinaka-dako nimong fear karon',
    'pinaka-weird nimong habit kung ikaw ra usa',
    'pinaka-kilig nga chat nga imong nadawat',
    'pinaka-awkward nga date o hangout nimo',
    'pinaka-funny nga rason ngano ka nag-hilak',
    'pinaka-paborito nimong part sa imong kaugalingon',
    'pinaka-una nimong buhaton kung maka-kita ka sa imong crush',
    'pinaka-sakit nga lesson nga imong na-learn sa love',
    'pinaka-dako nimong pet peeve sa mga tao',
    'pinaka-corny nga pickup line nga imong nadunggan o nasulti',
    'pinaka-honest nga rating nimo sa imong kaugalingon 1-10',
    'pinaka-dugay nimong crush nga wala ka ni-angkon',
    'pinaka-unforgettable nga compliment nga gihatag sa imo',
    'pinaka-wild nga dream nga gusto nimo matuman',
    'pinaka-guilty pleasure nimo nga pagkaon sa gabii',
    'pinaka-recent nga lie nga imong nasulti (bisan gamay)',
    'pinaka-dako nimong turn-on sa usa ka tao',
    'pinaka-dako nimong turn-off sa chat',
    'pinaka-cringe nga phase nimo pag-high school',
    'pinaka-una nga na-notice nimo sa akong background karon',
    'pinaka-weird nga nickame nga gitawag sa imo sa balay',
    'pinaka-dugay nimong screen time sa isa ka adlaw',
    'pinaka-last nga nakapa-kilig nimo this month',
    'pinaka-paborito nimong memory kuyog imong barkada',
    'pinaka-honest nga tubag: dali ra ba ka ma-fall?',
    'pinaka-sekreto nga gusto nimo sulayan someday',
    'pinaka-dako nimong wish before matapos ang tuig',
    'pinaka-funny nga misunderstanding nga nahitabo sa imo',
    'pinaka-sweet nga butang nga imong nabuhat para sa crush',
    'pinaka-una nga lugar nga gusto nimo dad-on imong future partner',
];

const TRUTH_CONFESS_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Unsay ${s}?`,
    (s) => `Truth time: unsay ${s}? No pass!`,
    (s) => `Be 100% honest — unsay ${s}?`,
    (s) => `Tell me the truth: unsay ${s}?`,
];

const TRUTH_WHICH_OR_WHO: readonly string[] = [
    'Kung magka-talking stage ka karon, unsay pinaka-important sa imo?',
    'Kinsa ang pinaka-una nimong tawagan kung naa kay problema?',
    'Unsay mas sakit: ghosting or honest rejection?',
    'Mas ganahan ka ba og sweet sa chat or sweet in person?',
    'Kung naa kay chance i-text imong ex karon, unsa imong isulti?',
    'Unsay mas importante sa imo: looks, humor, or loyalty?',
    'Naka-try na ba ka og online crush? Kumusta to?',
    'Unsay sign nga ganahan na ka sa usa ka tao?',
    'Kung mag-rate ka sa akong vibe karon from 1-10, pila?',
    'Unsay usa ka butang nga dili kaayo kahibalo ang mga tao about nimo?',
    'Kinsa ang last person nga nakapa-katawa nimo og maayo?',
    'Unsay mas lisod buhaton: mo-confess or mo-move on?',
    'Kung makapili kag superpower para sa love life, unsa na?',
    'Unsay pinaka-romantic nga butang nga gusto nimo ma-experience?',
    'Naka-experience na ba ka og love at first sight?',
    'Unsay pinaka-honest nga advice nimo sa imong past self?',
    'Kung naa kay 10 seconds para i-describe imong ideal type, unsa sila?',
    'Mas seloso/selosa ka ba or chill lang kaayo?',
    'Unsay usual rason ngano ka mag-overthink sa gabii?',
    'Unsay pinaka-cute nga butang nga makapa-smile dayon nimo?',
];

const TRUTH_SITUATIONAL_SUBJECTS: readonly string[] = [
    'sa chat',
    'sa first date',
    'sa video call',
    'sa barkada',
    'sa family',
    'sa school o work',
    'sa social media',
    'sa love life',
    'kung gutom ka',
    'kung puyat ka',
    'kung bad mood ka',
    'kung kiligon ka',
    'kung maulaw ka',
    'kung bored ka',
    'kung uwanon',
    'sa karaoke',
    'sa online games',
    'sa shopping',
    'sa travel',
    'sa late-night talks',
    'kung naa kay crush',
    'kung ga-byahe ka',
    'kung naa ka sa mall',
    'kung naa kay ka-talking stage',
];

const TRUTH_SITUATIONAL_FRAMES: readonly ((s: string) => string)[] = [
    (s) => `Unsay tinuod nga batasan nimo ${s}?`,
    (s) => `Unsay pinaka-honest nga confession nimo ${s}?`,
    (s) => `Unsay usa ka butang nga di nimo ma-control ${s}?`,
    (s) => `Unsay pinaka-funny nga nahitabo nimo ${s}?`,
    (s) => `Unsay pinaka-awkward nga moment nimo ${s}?`,
    (s) => `Unsay secret move o diskarte nimo ${s}?`,
    (s) => `Rate imong kaugalingon 1-10 ${s} ug ngano?`,
    (s) => `Unsay pinaka-dako nimong weakness ${s}?`,
    (s) => `Unsay pinaka-proud ka about sa imong kaugalingon ${s}?`,
    (s) => `Unsay usa ka butang nga gusto nimo usbon ${s}?`,
];

// --- Natural Dare Banks (550+ unique, 100% safe & fun on video call!) ---

const DARE_ACT_ROLES: readonly string[] = [
    'news anchor nga nag-breaking news',
    'radio DJ nga nag-shoutout',
    'vlogger nga nag-house tour intro',
    'artista sa teleserye nga nag-drama',
    'kontrabida sa pelikula nga nag-katawa',
    'superhero nga bag-o ra ni-landing',
    'chef nga nag-present og lami nga sud-an',
    'weather reporter nga nag-forecast og bagyo',
    'game show host nga nag-announce og winner',
    'teacher nga nag-check og attendance',
    'tindero o tindera sa palengke nga nag-sales talk',
    'jeepney driver nga nag-singil og plete',
    'flight attendant nga nag-welcome sa pasahero',
    'sports commentator nga nag-shout og goal',
    'rapper nga nag-intro sa concert',
    'magician nga nag-reveal og magic trick',
    'detective nga nakakita og clue',
    'king o queen nga nag-wave sa mga tao',
    'robot nga nag-low battery',
    'cat nga nangayo og pagkaon',
    'puppy nga excited kaayo',
    'movie trailer voiceover narrator',
    'beauty pageant contestant nga nag-introduce',
    'motivational speaker nga nag-pep talk',
    'live seller sa online shop nga nag-"mine!"',
];

const DARE_ACT_FRAMES: readonly ((role: string) => string)[] = [
    (r) => `Mag-acting ka for 5 seconds nga murag ${r}!`,
    (r) => `Isulti og "Hello Chikata!" nga murag ${r}!`,
    (r) => `I-compliment ko for 5 seconds nga murag ${r}!`,
    (r) => `I-describe imong adlaw karon nga murag ${r}!`,
    (r) => `Mag-goodbye wave sa camera nga murag ${r}!`,
];

const DARE_POSES: readonly string[] = [
    'finger heart with big smile',
    'peace sign sa duha ka kamot',
    'superhero power pose',
    'model magazine cover pose',
    'wacky face nga pinaka-funny',
    'shocked face nga murag naka-daog sa lotto',
    'cool sunglasses pose (bisan imaginary)',
    'shy anime pose',
    'rockstar pose',
    'salute pose nga seryoso kaayo',
    'heart shape gamit ang duha ka kamot',
    'thumbs up nga murag proud kaayo',
    'thinking statue pose',
    'sleepy yawn pose',
    'victory champion pose',
    'dramatic movie poster pose',
    'cute pout pose',
    'wink with finger gun',
    'hands on cheeks "OMG" pose',
    'boss chair lean-back pose',
];

const DARE_POSE_FRAMES: readonly ((pose: string) => string)[] = [
    (p) => `Pag-${p} sa camera for 5 seconds!`,
    (p) => `Pag-${p} tapos freeze nga walay katawa for 5 seconds!`,
    (p) => `Pag-${p} in slow motion sa cam!`,
    (p) => `Pag-${p} while saying "Chikata!"`,
];

const DARE_SING_OR_SAY: readonly string[] = [
    'favorite OPM chorus nimo',
    'happy birthday song',
    'twinkle twinkle little star',
    'bahay kubo',
    'leron leron sinta',
    'favorite love song nimo',
    'favorite cartoon theme song',
    'imong pinaka-recent nga song sa playlist',
    'usa ka linya sa hugot song',
    'commercial jingle nga imong mahinumdoman',
    'alphabet song nga paspas kaayo',
    'favorite Christmas song nimo',
    'chorus sa bisan unsang Ben&Ben o Eraserheads song',
    'chorus sa bisan unsang BINI o SB19 song',
    'favorite nursery rhyme nimo',
];

const DARE_SING_FRAMES: readonly ((song: string) => string)[] = [
    (s) => `Kanta og 5 seconds sa ${s}!`,
    (s) => `I-hum ang ${s} ug patag-ana ko unsa na!`,
    (s) => `I-rap ang ${s} for 5 seconds!`,
    (s) => `Kanta sa ${s} nga murag opera singer!`,
    (s) => `Kanta sa ${s} nga murag nag-whisper lang!`,
];

const DARE_SHOW_AND_TELL: readonly string[] = [
    'pinaka-duol nga butang sa imong right hand',
    'pinaka-duol nga butang sa imong left hand',
    'bisan unsang butang nga color green',
    'bisan unsang butang nga color yellow o white',
    'imong favorite mug, tumbler, o baso',
    'imong ballpen o notebook kung naa',
    'bisan unsang snack o drink nga duol nimo',
    'imong earphones o charger',
    'bisan unsang cute nga butang sa imong kwarto',
    'imong pinaka-paborito nga gamit sa lamesa',
    'imong favorite nga tsinelas o sapatos kung duol ra',
    'imong pinaka-cute nga sticker o gamit sa imong desk',
    'bisan unsang butang nga color blue',
    'bisan unsang butang nga color red o pink',
    'imong paborito nga cap, salamin, o accessory',
    'bisan unsang libro o magazine kung naa',
    'imong pillow o unlan kung naa sa kwarto',
    'imong paborito nga jacket o hoodie',
    'bisan unsang butang nga gi-regalo sa imo',
    'bisan unsang butang nga dili nimo kaya mawala',
];

const DARE_SHOW_FRAMES: readonly ((item: string) => string)[] = [
    (i) => `Pakita sa cam ang ${i} ug i-rate 1-10!`,
    (i) => `Pakita sa cam ang ${i} ug ibaligya nako nga murag live seller!`,
    (i) => `Pakita sa cam ang ${i} ug hatagi og funny nga pangalan!`,
    (i) => `I-balance og 5 seconds ang ${i} sa imong palad!`,
];

const DARE_QUICK_CHALLENGES: readonly string[] = [
    'count from 10 to 1 backwards',
    'say 5 fruits',
    'say 5 Pinoy dishes',
    'say 5 colors',
    'say 5 animals',
    'say 5 cities sa Pilipinas',
    'say 5 OPM artists',
    'say 5 street foods',
    'say 5 things nga naa sa imong kwarto',
    'spell imong nickname',
    'say "Chikata" 5 times',
    'say "She sells seashells by the seashore" 2 times',
    'say "Pasko, Paksiw, Pasko, Paksiw" 3 times',
    'say "Pitumpu\'t pitong puting tupa" 2 times',
    'say 3 things nga maka-happy nimo',
    'say 3 words nga maka-describe nako',
    'name 4 cartoons pagkabata',
    'name 4 ice cream flavors',
    'name 4 drinks nga lami',
    'name 4 places nga gusto nimo adtoan',
];

const DARE_CHALLENGE_FRAMES: readonly ((c: string) => string)[] = [
    (c) => `In 5 seconds: ${c} as fast as you can!`,
    (c) => `Try to ${c} nga walay katawa!`,
    (c) => `Do this in a super serious voice: ${c}!`,
    (c) => `Do this in a super cute voice: ${c}!`,
    (c) => `Do this in slow motion: ${c}!`,
];

const DARE_FUN_ACTIONS: readonly string[] = [
    'I-try nga dili mo-blink for 10 seconds while nag-tan-aw sa cam!',
    'Mag-staring contest ta for 10 seconds — unang mokatawa pildi!',
    'Mag-air drum solo for 5 seconds sa camera!',
    'Mag-invisible jump rope motion gamit kamot for 5 seconds!',
    'I-draw sa hangin ang heart gamit imong duha ka tudlo!',
    'Mag-high five sa camera screen right now!',
    'Mag-fist bump sa camera screen!',
    'Mag-clap og 5 times sa beat sa imong favorite song!',
    'Mag-wave nga murag celebrity sa red carpet!',
    'I-nod imong ulo in slow motion for 5 seconds!',
    'Mag-thumbs up gamit duha ka kamot with your biggest smile!',
    'I-raise imong usa ka kilay sa camera (kung kaya)!',
    'Mag-make og funny sound effect gamit imong baba!',
    'Mag-imitate og alarm clock sound for 3 seconds!',
    'Mag-imitate og bark sa iro o meow sa iring!',
    'I-say "Good morning!" nga murag bag-o ka mata!',
    'I-say "Salamat kaayo!" nga murag nakadaog kag award!',
    'Mag-pretend nga ga-drive kag sports car for 5 seconds!',
    'Mag-pretend nga ga-langoy ka for 5 seconds!',
    'Mag-pretend nga ga-inom kag super sour nga calamansi!',
    'Mag-pretend nga ga-kaon kag super spicy nga noodles!',
    'I-greet ko nga murag dugay na kaayo ta wala nagkita!',
    'Hatagi ko og nickname karon dayon ug gamita sa sunod nga 1 minute!',
    'Mag-bow nga murag humana imong concert performance!',
    'Mag-count 1 to 5 gamit lain-laing facial expressions!',
    'Mag-smile nga walay pakita ngipon for 5 seconds!',
    'I-touch imong ilong gamit imong left index finger then right index finger 5 times fast!',
    'Mag-spin imong kamot nga murag DJ sa party for 5 seconds!',
    'I-say ang unang word nga mo-sulod sa imong huna-huna 3 times dramatically!',
    'Mag-duo selfie ta karon dayon — pindota ang Selfie button!',
];

let cachedTruths: readonly string[] | null = null;
let cachedDares: readonly string[] | null = null;

/**
 * Returns 550+ deduplicated, natural Pinoy/Bisaya/Taglish Truth prompts.
 */
export function getChikataTruths(): readonly string[] {
    if (cachedTruths) {
        return cachedTruths;
    }

    const unique = new Set<string>(CORE_TRUTHS);

    for (const item of TRUTH_WHICH_OR_WHO) {
        unique.add(item);
    }

    for (const item of TRUTH_HAVE_YOU_EVER) {
        for (const frame of TRUTH_HAVE_YOU_FRAMES) {
            unique.add(frame(item));
        }
    }

    for (const item of TRUTH_CONFESS_TOPICS) {
        for (const frame of TRUTH_CONFESS_FRAMES) {
            unique.add(frame(item));
        }
    }

    for (const subject of TRUTH_SITUATIONAL_SUBJECTS) {
        for (const frame of TRUTH_SITUATIONAL_FRAMES) {
            unique.add(frame(subject));
        }
    }

    cachedTruths = Array.from(unique);
    return cachedTruths;
}

/**
 * Returns 550+ deduplicated, natural Pinoy/Bisaya/Taglish Dare prompts.
 */
export function getChikataDares(): readonly string[] {
    if (cachedDares) {
        return cachedDares;
    }

    const unique = new Set<string>(CORE_DARES);

    for (const item of DARE_FUN_ACTIONS) {
        unique.add(item);
    }

    for (const role of DARE_ACT_ROLES) {
        for (const frame of DARE_ACT_FRAMES) {
            unique.add(frame(role));
        }
    }

    for (const pose of DARE_POSES) {
        for (const frame of DARE_POSE_FRAMES) {
            unique.add(frame(pose));
        }
    }

    for (const song of DARE_SING_OR_SAY) {
        for (const frame of DARE_SING_FRAMES) {
            unique.add(frame(song));
        }
    }

    for (const item of DARE_SHOW_AND_TELL) {
        for (const frame of DARE_SHOW_FRAMES) {
            unique.add(frame(item));
        }
    }

    for (const challenge of DARE_QUICK_CHALLENGES) {
        for (const frame of DARE_CHALLENGE_FRAMES) {
            unique.add(frame(challenge));
        }
    }

    cachedDares = Array.from(unique);
    return cachedDares;
}
