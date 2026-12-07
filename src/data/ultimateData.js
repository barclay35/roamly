// ============================================================================
// Roamly v35 — Ultimate Edition Data Catalogs:
// Emergency Vault, Smart Lounges, Fine-Dining Concierge, Luggage Solvers,
// 45-Min Serendipity Gems, Cultural Etiquette, Translated Chef Allergy Cards,
// & Extra Metadata for Pet, EV, Photography/Drone, and Dietary Add-Ons
// File: src/data/ultimateData.js
// ============================================================================

export const EMERGENCY_VAULT = {
  Edinburgh: {
    emergencyNumber: '999 (or 112)',
    nonEmergencyMedical: 'NHS 111 (Free 24/7 Medical Advice)',
    urgentCare: 'Royal Infirmary of Edinburgh (A&E) · 51 Little France Cres',
    pediatricCare:
      'Royal Hospital for Children & Young People · 50 Little France Cres',
    accessibleClinic:
      'Western General Hospital Minor Injuries (Step-Free Access)',
    pharmacy24h:
      'Boots Pharmacy Princes St & Superdrug Lothian Rd (Late Hours)',
    emergencyVet:
      'Vets Now 24/7 Pet Emergency · 10 Hutchison Crossway, Edinburgh',
    embassy:
      'US Consulate General Edinburgh · 3 Regent Terrace · +44 131 556 8315',
  },
  Inverness: {
    emergencyNumber: '999 (or 112)',
    nonEmergencyMedical: 'NHS 111 (Highland Out-of-Hours)',
    urgentCare: 'Raigmore Hospital (A&E) · Old Perth Rd, Inverness',
    pediatricCare: 'Raigmore Hospital Highland Children’s Unit (24/7)',
    accessibleClinic:
      'Raigmore Hospital Main Entrance (Level Drop-Off & Wheelchairs)',
    pharmacy24h:
      'Boots Inverness Retail Park (Open until 8 PM) & Tesco Extra Pharmacy',
    emergencyVet: 'Crown Vets 24h Emergency · 28 Argyle St, Inverness',
    embassy: 'US Consulate Edinburgh Emergency Line · +44 131 556 8315',
  },
  'Isle of Skye': {
    emergencyNumber: '999 (or 112 — Dial even on zero-bar SOS)',
    nonEmergencyMedical: 'NHS 111 · Broadford & Portree Community Clinics',
    urgentCare:
      'Bàgh a’ Mhuilinn / Broadford Hospital (24/7 Rural Urgent Care)',
    pediatricCare:
      'Portree Medical Centre & Broadford Hospital Urgent Assessment',
    accessibleClinic: 'Broadford Hospital New Step-Free Facility (Opened 2022)',
    pharmacy24h:
      'Portree Pharmacy (Wentworth St · Mon–Sat) & Broadford Pharmacy',
    emergencyVet: 'South & West Highland Vets (Portree / Broadford On-Call)',
    embassy: 'US Consulate Edinburgh 24/7 Citizen Line · +44 131 556 8315',
  },
};

export const AIRPORT_LOUNGES = {
  edi: [
    {
      name: 'Plaza Premium Lounge (Gate 16)',
      partnerIds: ['chase_amex', 'prioritypass'],
      location: 'Airside Level 2 near Gate 16',
      perks:
        'Runway views, hot Scottish buffet, gin bar, quiet family seating & fast Wi-Fi',
      guestPolicy:
        'Amex Platinum / Priority Pass: Cardholder + 2 guests (check plan)',
    },
    {
      name: 'Aspire Lounge (Gate 4 & Gate 16)',
      partnerIds: ['prioritypass', 'united'],
      location: 'Airside near Gate 4 (and secondary lounge near Gate 16)',
      perks:
        'Hot breakfast rolls, single-malt tasting bar, showers & quiet work booths',
      guestPolicy:
        'Priority Pass & Star Alliance Gold (United Premier Gold on intl flights)',
    },
    {
      name: 'British Airways Lounge',
      partnerIds: ['ba'],
      location: 'Airside near Gate 5',
      perks: 'Champagne on request, Scottish shortbread & dedicated quiet zone',
      guestPolicy: 'BA Silver / Oneworld Sapphire + 1 guest',
    },
  ],
  gla: [
    {
      name: 'UpperDeck Lounge (Priority Pass)',
      partnerIds: ['prioritypass', 'chase_amex'],
      location: 'Main Departure Hall Upper Level',
      perks: 'Runway views, hot Scottish plates & bar',
      guestPolicy: 'Priority Pass / Amex Platinum',
    },
  ],
  inv: [
    {
      name: 'Aspire Lounge Inverness',
      partnerIds: ['prioritypass', 'ba'],
      location: 'Airside past Security',
      perks: 'Cozy Highland lounge with local biscuits, coffee & drinks',
      guestPolicy: 'Priority Pass & BA Silver',
    },
  ],
  lhr: [
    {
      name: 'Plaza Premium & BA Galleries T5',
      partnerIds: ['prioritypass', 'chase_amex', 'ba'],
      location: 'Terminal 5A South & North',
      perks: 'Full showers, dining buffet, champagne bar & sleep pods',
      guestPolicy: 'Matched to connected Amex / Priority Pass / BA Silver',
    },
  ],
  dub: [
    {
      name: '51st & Green US Preclearance Lounge',
      partnerIds: ['prioritypass', 'chase_amex', 'united'],
      location: 'Past US CBP Preclearance (T2)',
      perks:
        'Wait in comfort right at US departure gates with showers & hot meals',
      guestPolicy: 'Priority Pass / Star Alliance Business',
    },
  ],
};

export const DINING_CONCIERGE = {
  ed_witchery: {
    dressCode: 'Smart Casual (Jacket Suggested)',
    deposit: '£50/person card guarantee (48h cancellation cutoff)',
    pairing:
      'Cellar Sommelier Wine Flight (+£65) or Vintage Scotch Flight (+£55)',
    allergyNote:
      'Full allergen kitchen; note shellfish/nut restrictions 48h prior.',
  },
  ed_scran: {
    dressCode: 'Smart Casual / Relaxed Gastropub',
    deposit: 'Card hold required for groups 4+ (24h cutoff)',
    pairing: 'Local Scottish Craft Ale & Whisky Pairing (+£28)',
    allergyNote: 'Dedicated gluten-free fryer & pescatarian daily specials.',
  },
  ed_dishoom: {
    dressCode: 'Casual Chic',
    deposit: 'No deposit (walk-ins welcome at lunch; reserve dinner 14d ahead)',
    pairing: 'House Chai & Bombay Cocktail Flight (+£24)',
    allergyNote:
      'Separate Vegan, Dairy-Free & Gluten-Free menus printed on request.',
  },
  inv_mustard: {
    dressCode: 'Smart Casual',
    deposit: '£15/person deposit on weekends (24h cutoff)',
    pairing: 'Highland Gin & Regional Wine Flight (+£35)',
    allergyNote:
      'Clearly labeled allergen menu; great vegetarian & gluten-free mains.',
  },
  skye_chimneys: {
    dressCode: 'Smart / Elevated Island Dining',
    deposit: '£60/person deposit at booking (72h cancellation cutoff)',
    pairing:
      'Hebridean Tasting Wine Pairing (+£85) or Rare Malt Pairing (+£95)',
    allergyNote:
      'Tasting menu adapts smoothly for pescatarian & gluten-free with 72h notice.',
  },
  skye_seumas: {
    dressCode: 'Relaxed Highland Pub (Hiking Boots Welcome)',
    deposit: 'No deposit required',
    pairing:
      '400+ Single Malts — ask bartender for an Island Peat Flight (+£26)',
    allergyNote:
      'Hearty soup & pub classics; confirm gluten-free options at bar.',
  },
};

export const LUGGAGE_SOLVERS = [
  {
    id: 'lug_balmoral',
    city: 'Edinburgh',
    title: 'Hotel Bell-Desk Hold (The Balmoral)',
    type: 'Complimentary Concierge',
    costUSD: 0,
    hours: '24/7 Bell Desk',
    detail:
      'Free secured luggage & stroller storage after 11 AM checkout until your 3 PM EDI departure.',
  },
  {
    id: 'lug_waverley',
    city: 'Edinburgh',
    title: 'Waverley Station Left Luggage (Platform 2)',
    type: 'Station Locker / Staffed',
    costUSD: 16,
    hours: '7:00 AM – 10:00 PM',
    detail:
      'Ideal if arriving/departing by rail or strolling Old Town bag-free (~£12.50/bag).',
  },
  {
    id: 'lug_bounce',
    city: 'Edinburgh',
    title: 'Bounce / Stasher Princes St Drop Points',
    type: 'Instant App Storage',
    costUSD: 9,
    hours: '8:00 AM – 9:00 PM',
    detail:
      'Insured bag storage ($10k protection) 3 mins from the Airport Tram stop.',
  },
  {
    id: 'lug_forward',
    city: 'Highlands Loop',
    title: 'White-Glove Hotel-to-Hotel Bag Forwarding',
    type: 'Luxury Concierge',
    costUSD: 85,
    hours: 'Same-Day / Next-Day Door-to-Door',
    detail:
      'Send large suitcases straight from Edinburgh to Skye or EDI Airport so your SUV trunk stays light.',
  },
];

export const SERENDIPITY_GEMS = {
  Edinburgh: [
    {
      id: 'ser_ed_1',
      name: 'Circus Lane Hidden Cobble Alley',
      category: 'Photo Gem',
      walkMins: 6,
      durationMins: 25,
      costUSD: 0,
      note: 'Ivy-draped mews cottages in Stockbridge — one of Edinburgh’s prettiest 20-min detours.',
    },
    {
      id: 'ser_ed_2',
      name: 'The Milkman Espresso Bar (Cockburn St)',
      category: 'Coffee',
      walkMins: 4,
      durationMins: 30,
      costUSD: 9,
      note: 'Tiny stone-walled specialty coffee gem right off the Royal Mile.',
    },
    {
      id: 'ser_ed_3',
      name: 'Writers’ Museum Courtyard (Lady Stair’s Close)',
      category: 'Hidden History',
      walkMins: 5,
      durationMins: 35,
      costUSD: 0,
      note: 'Free storybook courtyard tucked steps from Castlehill celebrating Burns & Scott.',
    },
    {
      id: 'ser_ed_4',
      name: 'Calton Hill Nelson Monument Overlook',
      category: 'Scenic Bench',
      walkMins: 8,
      durationMins: 40,
      costUSD: 0,
      note: 'Effortless 5-min paved climb for sweeping sunset views over Princes St & the Castle.',
    },
  ],
  Inverness: [
    {
      id: 'ser_inv_1',
      name: 'Ness Islands Suspension Footbridges',
      category: 'Gentle Walk',
      walkMins: 7,
      durationMins: 35,
      costUSD: 0,
      note: 'Flat, tree-lined river islands connected by Victorian footbridges — peaceful & step-free.',
    },
    {
      id: 'ser_inv_2',
      name: 'Xoko Bakehouse & Specialty Coffee',
      category: 'Coffee',
      walkMins: 4,
      durationMins: 30,
      costUSD: 11,
      note: 'Warm cardamom buns and craft espresso on Bridge Street.',
    },
    {
      id: 'ser_inv_3',
      name: 'Inverness Botanic Gardens Glasshouse',
      category: 'Rain-Safe Gem',
      walkMins: 10,
      durationMins: 40,
      costUSD: 0,
      note: 'Free tropical cactus glasshouse, level paths & calm garden café.',
    },
  ],
  'Isle of Skye': [
    {
      id: 'ser_skye_1',
      name: 'Sligachan Old Stone Bridge & Cuillin Bench',
      category: 'Photo Gem',
      walkMins: 3,
      durationMins: 25,
      costUSD: 0,
      note: 'Iconic Highland mountain reflection right beside the car park — dip your face in the water for eternal youth!',
    },
    {
      id: 'ser_skye_2',
      name: 'Caora Dhubh Coffee Roasters (Carbost)',
      category: 'Coffee',
      walkMins: 2,
      durationMins: 25,
      costUSD: 8,
      note: 'Cozy black-sheep roastery steps from Talisker Distillery on Loch Harport.',
    },
    {
      id: 'ser_skye_3',
      name: 'Portree Apothecary Tower Viewpoint (The Lump)',
      category: 'Scenic Walk',
      walkMins: 6,
      durationMins: 35,
      costUSD: 0,
      note: 'Short woodland path overlooking Portree’s pastel harbor houses.',
    },
  ],
};

export const DESTINATION_ETIQUETTE = [
  {
    id: 'et_driving',
    title: 'Single-Track Roads & "Passing Places"',
    badge: 'Driving Rule',
    tip: 'On Isle of Skye, diamond "Passing Place" signs let two cars squeeze past. Pull into a bay on your LEFT—or stop opposite one on your RIGHT (never cross onto the right shoulder). Let faster locals overtake from behind, and never park in a passing place.',
  },
  {
    id: 'et_tipping',
    title: 'UK & Scotland Tipping Etiquette',
    badge: 'Tipping',
    tip: '10–12.5% is customary for seated table service—always check your bill first, as many Edinburgh restaurants add an optional 12.5% Service Charge. No tipping needed at pub counters or coffee shops; round up £1–£2 for black cabs.',
  },
  {
    id: 'et_contactless',
    title: 'Tap-to-Pay & Cashless Readiness',
    badge: 'Payments',
    tip: 'Nearly 99% of Scotland (including Edinburgh Trams, buses, cafés & Skye farm stands) accepts Apple Pay / Google Pay / contactless cards. Use a zero-FX credit card and always choose to pay in GBP (£), never USD.',
  },
  {
    id: 'et_pubs',
    title: 'Pub Ordering & Highland Hospitality',
    badge: 'Culture',
    tip: 'In traditional pubs, order food & drinks at the bar with your table number (unless a host seats you). Dogs are warmly welcomed in most Scottish pubs, and saying "Cheers!" works for both thank you and goodbye.',
  },
  {
    id: 'et_drones',
    title: 'UK CAA Drone & Historic Scotland Rules',
    badge: 'Drone Law',
    tip: 'UK requires an Operator ID + Flyer ID for drones >250g. Historic Environment Scotland strictly prohibits drone takeoffs/landings on castle grounds (Edinburgh Castle, Urquhart, Eilean Donan) without prior written permit.',
  },
];

export const CHEF_ALLERGY_TRANSLATIONS = {
  en: {
    label: 'English (UK/US)',
    flag: '🇬🇧',
    header: 'IMPORTANT FOOD ALLERGY & DIETARY CARD',
    body: 'I have a serious dietary restriction / allergy. Please ensure my meal does not contain, and is not prepared with utensils or oil that touched:',
    thanks: 'Thank you very much for keeping me safe!',
    items: {
      'No Restrictions': 'No severe allergies noted',
      Vegetarian: 'No Meat, Poultry, or Fish',
      Pescatarian: 'No Meat or Poultry (Fish & Seafood OK)',
      'Gluten-Free': 'No Wheat, Barley, Rye, or Gluten (Celiac-Safe)',
      'Dairy-Free': 'No Milk, Butter, Cream, or Cheese',
      'Nut Allergy': 'SEVERE PEANUT & TREE NUT ALLERGY (No Nut Oils)',
      Shellfish: 'SEVERE SHELLFISH ALLERGY (No Crab, Lobster, Prawns, Oysters)',
    },
  },
  fr: {
    label: 'Français',
    flag: '🇫🇷',
    header: 'CARTE D’ALLERGIE ALIMENTAIRE IMPORTANTE',
    body: 'J’ai une allergie ou restriction alimentaire sérieuse. Merci de vous assurer que mon plat ne contient pas et n’a pas été en contact avec :',
    thanks: 'Merci beaucoup pour votre aide !',
    items: {
      'No Restrictions': 'Aucune allergie sévère',
      Vegetarian: 'Sans viande, volaille ni poisson',
      Pescatarian:
        'Sans viande ni volaille (poisson et fruits de mer autorisés)',
      'Gluten-Free': 'Sans gluten (pas de blé, orge ni seigle)',
      'Dairy-Free':
        'Sans produits laitiers (pas de lait, beurre, crème ni fromage)',
      'Nut Allergy': 'ALLERGIE GRAVE AUX ARACHIDES ET FRUITS À COQUE',
      Shellfish: 'ALLERGIE GRAVE AUX CRUSTACÉS ET MOLLUSQUES',
    },
  },
  it: {
    label: 'Italiano',
    flag: '🇮🇹',
    header: 'SCHEDA IMPORTANTE PER ALLERGIE ALIMENTARI',
    body: 'Ho una seria allergia o restrizione alimentare. Per favore assicuratevi che il mio piatto non contenga e non tocchi:',
    thanks: 'Grazie mille per la vostra attenzione!',
    items: {
      'No Restrictions': 'Nessuna allergia grave',
      Vegetarian: 'Senza carne, pollame o pesce',
      Pescatarian: 'Senza carne o pollame (pesce e frutti di mare ammessi)',
      'Gluten-Free': 'Senza glutine (niente grano, orzo o segale)',
      'Dairy-Free': 'Senza latticini (niente latte, burro, panna o formaggio)',
      'Nut Allergy': 'GRAVE ALLERGIA A ARACHIDI E FRUTTA A GUSCIO',
      Shellfish: 'GRAVE ALLERGIA A CROSTACEI E MOLLUSCHI',
    },
  },
  es: {
    label: 'Español',
    flag: '🇪🇸',
    header: 'TARJETA IMPORTANTE DE ALERGIA ALIMENTARIA',
    body: 'Tengo una alergia o restricción alimentaria grave. Por favor asegúrese de que mi comida no contenga ni tenga contacto con:',
    thanks: '¡Muchas gracias por cuidarme!',
    items: {
      'No Restrictions': 'Sin alergias graves',
      Vegetarian: 'Sin carne, aves ni pescado',
      Pescatarian: 'Sin carne ni aves (pescado y mariscos sí)',
      'Gluten-Free': 'Sin gluten (sin trigo, cebada ni centeno)',
      'Dairy-Free': 'Sin lácteos (sin leche, mantequilla, crema ni queso)',
      'Nut Allergy': 'ALERGIA GRAVE A CACAHUETES Y FRUTOS SECOS',
      Shellfish: 'ALERGIA GRAVE A MARISCOS Y CRUSTÁCEOS',
    },
  },
  ja: {
    label: '日本語',
    flag: '🇯🇵',
    header: '食物アレルギー・食事制限カード',
    body: '私には重要な食物アレルギーまたは食事制限があります。以下の食材を含まず、調理器具や油の共有もないようお願いいたします：',
    thanks: 'ご配慮いただき本当にありがとうございます！',
    items: {
      'No Restrictions': '重度のアレルギーなし',
      Vegetarian: '肉類・魚介類不可（ベジタリアン）',
      Pescatarian: '肉類不可（魚介類は食べられます）',
      'Gluten-Free': 'グルテンフリー（小麦・大麦・ライ麦不可）',
      'Dairy-Free': '乳製品不可（牛乳・バター・チーズ・生クリーム）',
      'Nut Allergy': '重度のナッツ・ピーナッツアレルギー（ナッツ油も不可）',
      Shellfish: '重度の甲殻類・貝類アレルギー（エビ・カニ・牡蠣不可）',
    },
  },
};

// Extra metadata powering Pet, EV, Photography/Drone & Dietary Add-Ons per venue
export const VENUE_EXTRA_META = {
  ed_castle: {
    petFriendly: false,
    petNote: 'Assistance dogs only inside castle grounds.',
    photoTip:
      'Best morning angle from Grassmarket / Vennel Steps looking NE; shoot before 10 AM crowds.',
    droneAllowed: false,
    droneNote:
      'STRICT NO-FLY ZONE (Historic Environment Scotland + Central Edinburgh airspace).',
    allergens: [],
  },
  ed_museum: {
    petFriendly: false,
    petNote: 'Assistance dogs only indoors.',
    photoTip:
      'Grand Gallery sunlit symmetry from Level 3 balcony + Rooftop Terrace Castle shot.',
    droneAllowed: false,
    droneNote: 'Indoor heritage site — no drones.',
    allergens: [],
  },
  ed_royal_mile: {
    petFriendly: true,
    petNote:
      'Dog-friendly stroll; many closes & outdoor cafés put out water bowls.',
    photoTip:
      'Stand on Victoria Terrace upper railing for the iconic curved pastel street frame.',
    droneAllowed: false,
    droneNote: 'Congested city center — drones not permitted.',
    allergens: [],
  },
  ed_arthur_seat: {
    petFriendly: true,
    petNote: 'Great dog hike on lead near cliffs and wildlife.',
    photoTip:
      'Sunset / Blue Hour (9:15–10:15 PM) lights up the Old Town skyline facing West.',
    droneAllowed: false,
    droneNote:
      'Holyrood Park is Historic Environment Scotland land — drone takeoff banned without permit.',
    allergens: [],
  },
  ed_scotch: {
    petFriendly: false,
    petNote: 'Food/drink attraction — assistance dogs only.',
    photoTip:
      'Amber-lit vault of 3,384 whisky bottles — low-light fast lens recommended.',
    droneAllowed: false,
    droneNote: 'Indoor venue.',
    allergens: ['Barley / Gluten trace in tasting'],
  },
  ed_witchery: {
    petFriendly: false,
    petNote: 'Fine dining room — no pets.',
    photoTip: 'Candlelit oak paneling — no flash photography.',
    droneAllowed: false,
    droneNote: 'Indoor dining.',
    allergens: ['Shellfish', 'Dairy', 'Gluten'],
  },
  ed_dishoom: {
    petFriendly: true,
    petNote: 'Dog-friendly on ground-floor café terrace.',
    photoTip: 'Warm art-deco lighting inside St Andrew Square.',
    droneAllowed: false,
    droneNote: 'Indoor dining.',
    allergens: ['Dairy', 'Nuts (in select dishes — separate allergy menu)'],
  },
  ed_dean_village: {
    petFriendly: true,
    petNote:
      'Paved riverside Water of Leith walkway is a local dog-walker paradise!',
    photoTip:
      'Classic bridge shot of Well Court facing West; softest light in early morning or Golden Hour.',
    droneAllowed: false,
    droneNote: 'Residential conservation area — avoid drones.',
    allergens: [],
  },
  ed_gallery: {
    petFriendly: false,
    petNote: 'Assistance dogs only.',
    photoTip:
      'Neoclassical columns framed against Edinburgh Castle from Princes St Gardens.',
    droneAllowed: false,
    droneNote: 'Indoor art gallery.',
    allergens: [],
  },
  ed_scran: {
    petFriendly: true,
    petNote: 'Very dog-friendly pub tables (mention your pup when booking!).',
    photoTip: 'Cozy Scottish gastropub ambiance.',
    droneAllowed: false,
    droneNote: 'Indoor dining.',
    allergens: ['Gluten', 'Dairy', 'Shellfish'],
  },
  ed_cairngorm: {
    petFriendly: true,
    petNote: 'Pups welcome inside with dog biscuits at the counter.',
    photoTip: 'Bright Nordic window light for coffee flat-lays.',
    droneAllowed: false,
    droneNote: 'Indoor café.',
    allergens: ['Dairy', 'Gluten'],
  },
  ed_botanic: {
    petFriendly: false,
    petNote: 'Assistance dogs only inside Royal Botanic Garden.',
    photoTip:
      'Rock Garden & skyline bench looking South toward Edinburgh Castle.',
    droneAllowed: false,
    droneNote: 'No drones over Botanic Gardens.',
    allergens: [],
  },
  inv_lochness: {
    petFriendly: true,
    petNote:
      'Well-behaved dogs welcome on Loch Ness cruise outdoor decks & Castle grounds on lead.',
    photoTip:
      'Shoot Urquhart Castle tower from the boat bow with low afternoon sun.',
    droneAllowed: false,
    droneNote: 'Urquhart Castle is Historic Scotland no-drone land.',
    allergens: [],
  },
  inv_culloden: {
    petFriendly: true,
    petNote:
      'Dogs on short leads welcome across the outdoor moorland trails (not inside museum).',
    photoTip:
      'Atmospheric misty moor & Clan Fraser stone facing West in Golden Hour.',
    droneAllowed: false,
    droneNote:
      'War grave memorial site — drones strictly prohibited out of respect.',
    allergens: [],
  },
  inv_mustard: {
    petFriendly: false,
    petNote: 'Indoor restaurant — assistance dogs only.',
    photoTip: 'River Ness footbridge view right outside at dusk.',
    droneAllowed: false,
    droneNote: 'Indoor dining.',
    allergens: ['Dairy', 'Gluten', 'Shellfish'],
  },
  inv_leakeys: {
    petFriendly: true,
    petNote: 'Calm leashed dogs often allowed inside — check at the door.',
    photoTip: 'Stained-glass window behind towering spiral bookcases.',
    droneAllowed: false,
    droneNote: 'Indoor historic church.',
    allergens: [],
  },
  inv_museum: {
    petFriendly: false,
    petNote: 'Assistance dogs only.',
    photoTip: 'Castle Wynd viewpoint just outside.',
    droneAllowed: false,
    droneNote: 'Indoor museum.',
    allergens: [],
  },
  inv_hootananny: {
    petFriendly: true,
    petNote: 'Dog-friendly daytime pub seating.',
    photoTip: 'Warm amber stage light during live folk sessions.',
    droneAllowed: false,
    droneNote: 'Indoor pub.',
    allergens: ['Gluten', 'Dairy'],
  },
  skye_storr: {
    petFriendly: true,
    petNote:
      'Dog-friendly trail (keep on lead — grazing sheep along Trotternish Ridge!).',
    photoTip:
      'Sunrise (4:30 AM) hits the basalt spires head-on; tripod essential for wind gusts.',
    droneAllowed: true,
    droneNote:
      'Permitted under UK CAA Open Category (stay >50m from hikers & away from nesting eagles).',
    allergens: [],
  },
  skye_talisker: {
    petFriendly: true,
    petNote:
      'Dogs welcome in outdoor Loch Harport courtyard (not inside stillhouse).',
    photoTip:
      'Whitewashed distillery gable reflecting across Loch Harport at high tide.',
    droneAllowed: false,
    droneNote: 'Active industrial distillery — no drones over site.',
    allergens: ['Barley / Gluten'],
  },
  skye_birch: {
    petFriendly: true,
    petNote: 'Dog-friendly Portree Harbour pier & outdoor café benches.',
    photoTip:
      'Shoot pastel harbour row from the Bosville Terrace overlook at Golden Hour.',
    droneAllowed: false,
    droneNote: 'Portree town & harbour congested — avoid drone flights.',
    allergens: ['Dairy', 'Gluten', 'Nuts'],
  },
  skye_dunvegan: {
    petFriendly: true,
    petNote:
      'Leashed dogs warmly welcome throughout Dunvegan Gardens & Boat Trips (not castle interior).',
    photoTip:
      'Loch Dunvegan seal-spotting boat angle looking back at the castle battlements.',
    droneAllowed: false,
    droneNote:
      'Private estate — drone flight requires written MacLeod Estate permission.',
    allergens: [],
  },
  skye_chimneys: {
    petFriendly: false,
    petNote: 'Fine-dining croft house — no pets.',
    photoTip: 'Whitewashed stone cottage against Loch Dunvegan twilight.',
    droneAllowed: false,
    droneNote: 'Private restaurant.',
    allergens: ['Shellfish', 'Dairy', 'Fish'],
  },
  skye_seumas: {
    petFriendly: true,
    petNote:
      'Super dog-friendly Highland bar with water bowls & fireside spots!',
    photoTip:
      'Walk 3 mins to Sligachan Old Bridge for Blue Hour Cuillin peaks reflection.',
    droneAllowed: true,
    droneNote:
      'Allowed over open glen away from hotel, road & crowds (UK CAA rules apply).',
    allergens: ['Gluten', 'Dairy'],
  },
  skye_fairypools: {
    petFriendly: true,
    petNote: 'Great dog walk on lead (sheep graze freely along Glenbrittle!).',
    photoTip:
      'Bring an ND filter & tripod for silky waterfall cascades with Black Cuillin peaks behind.',
    droneAllowed: true,
    droneNote:
      'Allowed away from crowds (<120m altitude, maintain visual line of sight).',
    allergens: [],
  },
  skye_oyster: {
    petFriendly: true,
    petNote: 'Outdoor hillside picnic tables — pups very welcome!',
    photoTip: 'Sweeping Loch Harport view from the wooden deck.',
    droneAllowed: false,
    droneNote: 'Private farm & parking area.',
    allergens: ['Shellfish', 'Fish'],
  },
  skye_museum_isles: {
    petFriendly: true,
    petNote:
      'Leashed dogs welcome across the 40-acre woodland gardens & castle ruins.',
    photoTip:
      'Romantic ivy-covered Armadale Castle ruins framed against Sound of Sleat.',
    droneAllowed: false,
    droneNote: 'Clan Donald Estate policy restricts drones without permission.',
    allergens: [],
  },
};

export const HOTEL_EXTRA_META = {
  h_balmoral: {
    petFriendly: true,
    petNote:
      'VIP Pet Program: plush dog bed, bowls & dog-walking concierge (£40/stay).',
    evCharging: true,
    evNote: 'Valet EV charging available on request at Princes St garage.',
  },
  h_kimpton: {
    petFriendly: true,
    petNote:
      'Signature Kimpton Pet-Friendly: dogs stay FREE with no size limit!',
    evCharging: false,
    evNote: 'Nearest fast EV chargers 4 mins away at Q-Park Omni.',
  },
  h_waldorf: {
    petFriendly: true,
    petNote: 'Pets welcome up to 34 kg with welcome treats (£50/stay).',
    evCharging: true,
    evNote: 'On-site valet EV destination chargers.',
  },
  h_nesswalk: {
    petFriendly: true,
    petNote:
      'Ground-floor Cedar Suites are dog-friendly with direct river-walk lawn access!',
    evCharging: true,
    evNote: 'Complimentary on-site EV destination chargers for guests.',
  },
  h_kingsmills: {
    petFriendly: true,
    petNote: 'Dedicated patio dog-friendly garden rooms (£25/night).',
    evCharging: true,
    evNote: '4x on-site EV charging bays in free guest car park.',
  },
  h_kinloch: {
    petFriendly: true,
    petNote:
      'Warmly dog-friendly Highland lodge with lochside walks right outside!',
    evCharging: true,
    evNote:
      'On-site 7kW overnight EV charger for guests (book bay at check-in).',
  },
  h_cuillin: {
    petFriendly: true,
    petNote:
      'Dog-friendly ground-floor rooms + 15 acres of private grounds to sniff.',
    evCharging: true,
    evNote: 'Dedicated EV chargers in hotel car park overlooking Portree Bay.',
  },
};

export const EV_LEG_RANGE = {
  leg_ed_inv: {
    miles: 157,
    estBatteryUsePct: 58,
    recommendedCharger: 'Pitlochry Rapid EV Hub (150kW · Mile 71)',
  },
  leg_inv_skye: {
    miles: 115,
    estBatteryUsePct: 44,
    recommendedCharger:
      'Kyle of Lochalsh Fast Chargers (150kW · Pre-Skye Bridge)',
  },
  leg_skye_ed: {
    miles: 215,
    estBatteryUsePct: 79,
    recommendedCharger:
      'Tyndrum Ionity / Tesla 350kW Ultra-Rapid (Mile 135 — Mandatory Top-Up)',
  },
};

export const EXTRA_ADDON_DEFAULTS = {
  pet: {
    enabled: false,
    petName: 'Finn',
    petType: 'Dog (Medium)',
    notes:
      'Requires dog-friendly pubs/hotels, sheep-safe lead on Skye trails & travel water bowl.',
  },
  dietary: {
    enabled: false,
    allergies: ['Pescatarian', 'Nut Allergy'],
    language: 'en',
    severity: 'Strict Kitchen Cross-Contact Check',
  },
  ev: {
    enabled: false,
    vehicleModel: 'Volvo XC60 / Polestar 2 EV',
    fullRangeMiles: 265,
    startBatteryPct: 92,
    plugType: 'UK CCS2 / Type 2',
  },
  photo: {
    enabled: false,
    hasDrone: true,
    cameraKit: 'Mirrorless + 16–35mm + ND Filter + Travel Tripod',
    blueHourAlert: true,
  },
};
