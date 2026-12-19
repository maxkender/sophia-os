/**
 * Les morceaux d'une bio autres que la phrase (08/12, docs/realisme-identites.md,
 * lot 4) : villes, études, centres d'intérêt, emojis. Les phrases restent dans
 * persona_bios.ts.
 *
 * Villes et études sont écrites dans la langue (et l'écriture) des bios de
 * chaque langue. À faire relire par un natif comme les phrases.
 */

/** Ville et drapeau, par langue des comptes. Drapeau null : la ville seule. */
export const VILLES: Readonly<Record<string, readonly (readonly [string, string | null])[]>> = {
  fr: [["Paris", "🇫🇷"], ["Lyon", "🇫🇷"], ["Marseille", "🇫🇷"], ["Lille", "🇫🇷"], ["Bordeaux", "🇫🇷"], ["Nantes", "🇫🇷"], ["Toulouse", "🇫🇷"], ["Strasbourg", "🇫🇷"], ["Rennes", "🇫🇷"], ["Montpellier", "🇫🇷"], ["Bruxelles", "🇧🇪"], ["Genève", "🇨🇭"]],
  en: [["London", "🇬🇧"], ["Manchester", "🇬🇧"], ["Leeds", "🇬🇧"], ["Brighton", "🇬🇧"], ["NYC", "🇺🇸"], ["LA", "🇺🇸"], ["Chicago", "🇺🇸"], ["Austin", "🇺🇸"], ["Boston", "🇺🇸"], ["Dublin", "🇮🇪"], ["Toronto", "🇨🇦"], ["Sydney", "🇦🇺"]],
  de: [["Berlin", "🇩🇪"], ["München", "🇩🇪"], ["Hamburg", "🇩🇪"], ["Köln", "🇩🇪"], ["Frankfurt", "🇩🇪"], ["Leipzig", "🇩🇪"], ["Stuttgart", "🇩🇪"], ["Düsseldorf", "🇩🇪"], ["Wien", "🇦🇹"], ["Zürich", "🇨🇭"]],
  it: [["Milano", "🇮🇹"], ["Roma", "🇮🇹"], ["Torino", "🇮🇹"], ["Napoli", "🇮🇹"], ["Bologna", "🇮🇹"], ["Firenze", "🇮🇹"], ["Verona", "🇮🇹"], ["Palermo", "🇮🇹"], ["Bari", "🇮🇹"], ["Genova", "🇮🇹"]],
  es: [["Madrid", "🇪🇸"], ["Barcelona", "🇪🇸"], ["Valencia", "🇪🇸"], ["Sevilla", "🇪🇸"], ["Bilbao", "🇪🇸"], ["Málaga", "🇪🇸"], ["Zaragoza", "🇪🇸"], ["Granada", "🇪🇸"]],
  "es-419": [["CDMX", "🇲🇽"], ["Guadalajara", "🇲🇽"], ["Monterrey", "🇲🇽"], ["Bogotá", "🇨🇴"], ["Medellín", "🇨🇴"], ["Buenos Aires", "🇦🇷"], ["Córdoba", "🇦🇷"], ["Lima", "🇵🇪"], ["Santiago", "🇨🇱"], ["Quito", "🇪🇨"]],
  pt: [["Lisboa", "🇵🇹"], ["Porto", "🇵🇹"], ["Braga", "🇵🇹"], ["Coimbra", "🇵🇹"], ["Faro", "🇵🇹"], ["Aveiro", "🇵🇹"]],
  "pt-BR": [["São Paulo", "🇧🇷"], ["Rio", "🇧🇷"], ["BH", "🇧🇷"], ["Curitiba", "🇧🇷"], ["Porto Alegre", "🇧🇷"], ["Recife", "🇧🇷"], ["Salvador", "🇧🇷"], ["Floripa", "🇧🇷"], ["Brasília", "🇧🇷"], ["Fortaleza", "🇧🇷"]],
  cs: [["Praha", "🇨🇿"], ["Brno", "🇨🇿"], ["Ostrava", "🇨🇿"], ["Plzeň", "🇨🇿"], ["Olomouc", "🇨🇿"], ["Liberec", "🇨🇿"]],
  nl: [["Amsterdam", "🇳🇱"], ["Rotterdam", "🇳🇱"], ["Utrecht", "🇳🇱"], ["Den Haag", "🇳🇱"], ["Eindhoven", "🇳🇱"], ["Groningen", "🇳🇱"], ["Antwerpen", "🇧🇪"], ["Gent", "🇧🇪"]],
  el: [["Αθήνα", "🇬🇷"], ["Θεσσαλονίκη", "🇬🇷"], ["Πάτρα", "🇬🇷"], ["Ηράκλειο", "🇬🇷"], ["Λάρισα", "🇬🇷"], ["Βόλος", "🇬🇷"], ["Λευκωσία", "🇨🇾"]],
  hu: [["Budapest", "🇭🇺"], ["Debrecen", "🇭🇺"], ["Szeged", "🇭🇺"], ["Pécs", "🇭🇺"], ["Győr", "🇭🇺"], ["Miskolc", "🇭🇺"]],
  pl: [["Warszawa", "🇵🇱"], ["Kraków", "🇵🇱"], ["Wrocław", "🇵🇱"], ["Gdańsk", "🇵🇱"], ["Poznań", "🇵🇱"], ["Łódź", "🇵🇱"]],
  ro: [["București", "🇷🇴"], ["Cluj", "🇷🇴"], ["Iași", "🇷🇴"], ["Timișoara", "🇷🇴"], ["Brașov", "🇷🇴"], ["Constanța", "🇷🇴"], ["Chișinău", "🇲🇩"]],
  sv: [["Stockholm", "🇸🇪"], ["Göteborg", "🇸🇪"], ["Malmö", "🇸🇪"], ["Uppsala", "🇸🇪"], ["Lund", "🇸🇪"], ["Umeå", "🇸🇪"]],
  tr: [["İstanbul", "🇹🇷"], ["Ankara", "🇹🇷"], ["İzmir", "🇹🇷"], ["Antalya", "🇹🇷"], ["Bursa", "🇹🇷"], ["Eskişehir", "🇹🇷"]],
  da: [["København", "🇩🇰"], ["Aarhus", "🇩🇰"], ["Odense", "🇩🇰"], ["Aalborg", "🇩🇰"]],
  no: [["Oslo", "🇳🇴"], ["Bergen", "🇳🇴"], ["Trondheim", "🇳🇴"], ["Stavanger", "🇳🇴"], ["Tromsø", "🇳🇴"]],
  ru: [["Москва", null], ["Санкт-Петербург", null], ["Казань", null], ["Новосибирск", null], ["Екатеринбург", null]],
  hr: [["Zagreb", "🇭🇷"], ["Split", "🇭🇷"], ["Rijeka", "🇭🇷"], ["Osijek", "🇭🇷"], ["Zadar", "🇭🇷"]],
  sl: [["Ljubljana", "🇸🇮"], ["Maribor", "🇸🇮"], ["Celje", "🇸🇮"], ["Koper", "🇸🇮"], ["Kranj", "🇸🇮"]],
  sk: [["Bratislava", "🇸🇰"], ["Košice", "🇸🇰"], ["Žilina", "🇸🇰"], ["Nitra", "🇸🇰"], ["Prešov", "🇸🇰"]],
  sr: [["Beograd", "🇷🇸"], ["Novi Sad", "🇷🇸"], ["Niš", "🇷🇸"], ["Kragujevac", "🇷🇸"], ["Subotica", "🇷🇸"]],
  ar: [["دبي", "🇦🇪"], ["الرياض", "🇸🇦"], ["القاهرة", "🇪🇬"], ["عمّان", "🇯🇴"], ["الدار البيضاء", "🇲🇦"], ["بيروت", "🇱🇧"]],
  he: [["תל אביב", "🇮🇱"], ["ירושלים", "🇮🇱"], ["חיפה", "🇮🇱"], ["באר שבע", "🇮🇱"]],
  fi: [["Helsinki", "🇫🇮"], ["Tampere", "🇫🇮"], ["Turku", "🇫🇮"], ["Oulu", "🇫🇮"], ["Espoo", "🇫🇮"]],
  et: [["Tallinn", "🇪🇪"], ["Tartu", "🇪🇪"], ["Pärnu", "🇪🇪"], ["Narva", "🇪🇪"]],
  bg: [["София", "🇧🇬"], ["Пловдив", "🇧🇬"], ["Варна", "🇧🇬"], ["Бургас", "🇧🇬"]],
  lt: [["Vilnius", "🇱🇹"], ["Kaunas", "🇱🇹"], ["Klaipėda", "🇱🇹"], ["Šiauliai", "🇱🇹"]],
  lv: [["Rīga", "🇱🇻"], ["Daugavpils", "🇱🇻"], ["Liepāja", "🇱🇻"], ["Jelgava", "🇱🇻"]],
  ja: [["東京", "🇯🇵"], ["大阪", "🇯🇵"], ["京都", "🇯🇵"], ["福岡", "🇯🇵"], ["札幌", "🇯🇵"]],
  ko: [["서울", "🇰🇷"], ["부산", "🇰🇷"], ["대구", "🇰🇷"], ["인천", "🇰🇷"]],
  "zh-TW": [["台北", "🇹🇼"], ["台中", "🇹🇼"], ["高雄", "🇹🇼"], ["台南", "🇹🇼"], ["新竹", "🇹🇼"], ["桃園", "🇹🇼"]],
};

/** Des études, comme on les écrit dans une bio (sans accord au genre). */
export const ETUDES: Readonly<Record<string, readonly string[]>> = {
  fr: ["psycho", "droit", "médecine", "archi", "éco-gestion", "design", "bio", "lettres"],
  en: ["psych student", "law student", "med student", "architecture student", "econ student", "design student", "bio major", "uni"],
  de: ["Psychologie", "Jura", "Medizin", "Architektur", "BWL", "Design", "Informatik"],
  it: ["psicologia", "giurisprudenza", "medicina", "architettura", "economia", "design", "ingegneria"],
  es: ["psicología", "derecho", "medicina", "arquitectura", "ADE", "diseño", "biología"],
  "es-419": ["psicología", "derecho", "medicina", "arquitectura", "economía", "diseño", "ingeniería"],
  pt: ["psicologia", "direito", "medicina", "arquitetura", "economia", "design", "engenharia"],
  "pt-BR": ["psicologia", "direito", "medicina", "arquitetura", "administração", "design", "engenharia"],
  cs: ["psychologie", "práva", "medicína", "architektura", "ekonomie", "design", "informatika"],
  nl: ["psychologie", "rechten", "geneeskunde", "bouwkunde", "economie", "design", "informatica"],
  el: ["ψυχολογία", "νομική", "ιατρική", "αρχιτεκτονική", "οικονομικά", "πληροφορική"],
  hu: ["pszichológia", "jog", "orvostudomány", "építészet", "közgáz", "design", "informatika"],
  pl: ["psychologia", "prawo", "medycyna", "architektura", "ekonomia", "design", "informatyka"],
  ro: ["psihologie", "drept", "medicină", "arhitectură", "economie", "design", "informatică"],
  sv: ["psykologi", "juridik", "medicin", "arkitektur", "ekonomi", "design"],
  tr: ["psikoloji", "hukuk", "tıp", "mimarlık", "iktisat", "tasarım"],
  da: ["psykologi", "jura", "medicin", "arkitektur", "økonomi", "design"],
  no: ["psykologi", "juss", "medisin", "arkitektur", "økonomi", "design"],
  ru: ["психология", "юрфак", "медицина", "архитектура", "экономика", "дизайн"],
  hr: ["psihologija", "pravo", "medicina", "arhitektura", "ekonomija", "dizajn"],
  sl: ["psihologija", "pravo", "medicina", "arhitektura", "ekonomija", "oblikovanje"],
  sk: ["psychológia", "právo", "medicína", "architektúra", "ekonómia", "dizajn"],
  sr: ["psihologija", "pravo", "medicina", "arhitektura", "ekonomija", "dizajn"],
  ar: ["علم النفس", "قانون", "طب", "هندسة معمارية", "اقتصاد", "تصميم"],
  he: ["פסיכולוגיה", "משפטים", "רפואה", "אדריכלות", "כלכלה", "עיצוב"],
  fi: ["psykologia", "oikis", "lääkis", "arkkitehtuuri", "kauppis", "muotoilu"],
  et: ["psühholoogia", "õigus", "meditsiin", "arhitektuur", "majandus", "disain"],
  bg: ["психология", "право", "медицина", "архитектура", "икономика", "дизайн"],
  lt: ["psichologija", "teisė", "medicina", "architektūra", "ekonomika", "dizainas"],
  lv: ["psiholoģija", "tiesības", "medicīna", "arhitektūra", "ekonomika", "dizains"],
  ja: ["心理学", "法学部", "医学部", "建築", "経済学部", "デザイン"],
  ko: ["심리학", "법학", "의대", "건축", "경제학", "디자인"],
  "zh-TW": ["心理系", "法律系", "醫學系", "建築系", "經濟系", "設計系"],
};

/** Centres d'intérêt, en emojis (les mêmes dans toutes les langues). */
export const EMOJIS_INTERETS: readonly string[] = [
  "📚", "🎧", "☕", "🎾", "🏐", "⚽", "🏀", "🎨", "📷", "🎬", "🎮", "🎹", "🎸", "🏃", "🚴", "🏊",
  "🌿", "🌊", "⛰️", "🍜", "🍣", "🍕", "🧁", "🍓", "🥐", "🍵", "🐶", "🐱", "🌸", "🎤", "🛹", "🏄",
  "✈️", "📝", "♟️", "🪴", "🧶", "🍳", "🥑", "🍋", "🏋️", "🎻", "📖", "🧸", "💻", "🍿", "🧋", "🥾",
  "⛷️", "🎯", "🐎", "🎭", "🧩", "🌍", "🛼", "🎣",
];

/** Emojis de décoration (une bio d'emojis seuls, ou un emoji en fin de ligne). */
export const EMOJIS_DECO: readonly string[] = [
  "✨", "🤍", "🖤", "💫", "🌙", "☁️", "🫶", "🌷", "🦋", "🍒", "🎀", "💌", "⭐", "🔥", "💛", "💙",
  "🤎", "✌️", "🫧", "🌈", "🪐", "🧿", "🍀", "☀️", "🌻", "💭", "🕊️", "🐚",
];
