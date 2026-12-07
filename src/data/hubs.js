// ============================================================================
// Roamly v33 — Arrival & Departure Airports / Rail Hubs Catalog
// File: src/data/hubs.js
// ============================================================================

export const TRANSPORT_HUBS = [
  {
    id: 'edi',
    code: 'EDI',
    name: 'Edinburgh Airport',
    city: 'Edinburgh',
    mode: 'Flight',
    checkInBufferMins: 150,
    customsMins: 45,
    transferMins: 30,
    baggageCarousels: 'Intl Carousels 1–5 · Stroller/Oversize Belt 6',
    customsNotes:
      'UK eGates for US/UK/EU adult passports. Traveling with Baby Leo: use the staffed Family Assistance lane directly left of eGates (avg 8–12 min). UK ETA required prior to boarding.',
    terminalZones: [
      {
        id: 'gates',
        label: 'Intl Arrival Gates (1–16)',
        walk: '4–7 min walk',
        desc: 'Follow purple Arrivals signs down the moving walkways to UK Border Control.',
      },
      {
        id: 'border',
        label: 'UK Border & Family Lane',
        walk: '8–14 min wait',
        desc: 'Adults 10+ use eGates; families with infants use the left staffed Family Assistance lane.',
      },
      {
        id: 'baggage',
        label: 'Baggage Hall (Belts 1–6)',
        walk: '12–20 min wait',
        desc: 'Transatlantic flights typically drop on Carousels 2–4. Gate-checked strollers & car seats arrive at Oversize Belt 6.',
      },
      {
        id: 'plaza',
        label: 'Arrivals Hall & Baby Care',
        walk: '2 min walk',
        desc: 'Boots Pharmacy, M&S Food, currency/ATMs, and quiet nursing/changing suite immediately past Customs exit.',
      },
      {
        id: 'ground',
        label: 'Tram, Bus, Rideshare & Rental',
        walk: '3–6 min walk',
        desc: 'Edinburgh Tram stop is straight ahead outside the plaza. Uber pickup is in Multi-Storey Ground Floor Zone C; Rental Car Centre is a covered 5-min walkway.',
      },
    ],
    transitOptions: [
      {
        name: 'Edinburgh Tram → Princes St / Balmoral',
        mins: 32,
        costUSD: 19,
        detail:
          'Step-free for strollers · Runs every 7 mins directly outside Arrivals Plaza.',
      },
      {
        name: 'Uber / Black Cab → Old Town Hotel',
        mins: 26,
        costUSD: 44,
        detail:
          'Pickup at Multi-Storey Ground Floor Zone C (Uber) or Taxi Rank outside Gate 2.',
      },
      {
        name: 'Airlink 100 Express Bus',
        mins: 30,
        costUSD: 14,
        detail:
          '24/7 double-decker express to Waverley Bridge with luggage racks.',
      },
    ],
    facilities: [
      {
        name: 'Family Baby Changing & Feeding Rooms',
        loc: 'Baggage Hall (by Belt 5) & Arrivals Plaza East',
        note: 'Warm water dispenser, changing mats, stroller space.',
      },
      {
        name: 'Boots Pharmacy & Travel Essentials',
        loc: 'Arrivals Plaza',
        note: 'Formula, nappies, UK Type G adapters, rain ponchos.',
      },
      {
        name: 'Left Luggage & SIM / eSIM Kiosk',
        loc: 'Main Concourse near Check-In D',
        note: 'Bag hold £12/day · Physical UK SIMs or activate Airalo eSIM on free airport Wi-Fi.',
      },
    ],
  },
  {
    id: 'gla',
    code: 'GLA',
    name: 'Glasgow Airport',
    city: 'Glasgow',
    mode: 'Flight',
    checkInBufferMins: 150,
    customsMins: 40,
    transferMins: 25,
    baggageCarousels: 'Intl Carousels 1–4 · Oversize Gate B',
    customsNotes:
      'Staffed Family Assistance lane next to UK eGates. Fast-track available.',
    terminalZones: [
      {
        id: 'gates',
        label: 'International Pier',
        walk: '5 min walk',
        desc: 'Short single-level walk to Border Control.',
      },
      {
        id: 'border',
        label: 'UK Border Control',
        walk: '10 min wait',
        desc: 'eGates & Family Lane clearly marked.',
      },
      {
        id: 'baggage',
        label: 'Baggage Reclaim',
        walk: '15 min wait',
        desc: 'Carousels 1–4; strollers at Oversize Gate B.',
      },
      {
        id: 'plaza',
        label: 'Arrivals Concourse',
        walk: '2 min walk',
        desc: 'Boots, WHSmith, cafés & family restrooms.',
      },
      {
        id: 'ground',
        label: 'Glasgow Airport Express & Uber',
        walk: '3 min walk',
        desc: 'Bus 500 at Stance 1; Uber pickup in Short Stay Car Park 2.',
      },
    ],
    transitOptions: [
      {
        name: 'Glasgow Airport Express 500',
        mins: 18,
        costUSD: 16,
        detail: 'Every 10 mins to Queen Street & George Square.',
      },
      {
        name: 'Uber / Taxi → City Centre',
        mins: 20,
        costUSD: 38,
        detail: 'Pickup right outside main terminal.',
      },
    ],
    facilities: [
      {
        name: 'Baby Care Suite',
        loc: 'Arrivals Hall West',
        note: 'Step-free family toilet and feeding chair.',
      },
      {
        name: 'Car Rental Village',
        loc: 'Covered walkway, 4 mins',
        note: 'Enterprise, Hertz, Avis, Arnold Clark.',
      },
    ],
  },
  {
    id: 'inv',
    code: 'INV',
    name: 'Inverness Airport',
    city: 'Inverness',
    mode: 'Flight',
    checkInBufferMins: 105,
    customsMins: 20,
    transferMins: 20,
    baggageCarousels: 'Single Compact Hall · Belts 1–2',
    customsNotes:
      'Small Highland terminal — fast 10-minute exit from gate to curb.',
    terminalZones: [
      {
        id: 'gates',
        label: 'Gates 1–6',
        walk: '2 min walk',
        desc: 'Ground-level tarmac or short covered corridor.',
      },
      {
        id: 'baggage',
        label: 'Baggage Claim',
        walk: '8 min wait',
        desc: 'Single bright baggage hall.',
      },
      {
        id: 'ground',
        label: 'Rail Link & Car Hire',
        walk: '3 min walk',
        desc: 'Inverness Airport Rail Station (5 min shuttle) & car rentals across the forecourt.',
      },
    ],
    transitOptions: [
      {
        name: 'ScotRail Airport Station → Inverness',
        mins: 14,
        costUSD: 9,
        detail: 'Hourly trains directly to Inverness city center.',
      },
      {
        name: 'Taxi / Car Rental',
        mins: 18,
        costUSD: 32,
        detail: 'Immediate pickup outside Arrivals.',
      },
    ],
    facilities: [
      {
        name: 'Family Restrooms & Café',
        loc: 'Main Concourse',
        note: 'Compact, quiet, stroller friendly.',
      },
    ],
  },
  {
    id: 'waverley',
    code: 'EDB',
    name: 'Edinburgh Waverley Station',
    city: 'Edinburgh',
    mode: 'Rail',
    checkInBufferMins: 40,
    customsMins: 0,
    transferMins: 10,
    baggageCarousels:
      'No baggage claim — step-free lifts at Princes St & Market St exits',
    customsNotes:
      'Arrive 30–40 mins before LNER/Avanti departure; left luggage available on Platform 2.',
    terminalZones: [
      {
        id: 'gates',
        label: 'Platforms 1–20',
        walk: '3 min walk',
        desc: 'Wide concourse; watch live departure boards 15 mins prior.',
      },
      {
        id: 'ground',
        label: 'Princes St Lifts & Taxi Rank',
        walk: '4 min walk',
        desc: 'Use the glass elevator to Princes St for strollers.',
      },
    ],
    transitOptions: [
      {
        name: 'Walk to Balmoral / Old Town',
        mins: 4,
        costUSD: 0,
        detail: 'Directly adjacent to The Balmoral Hotel.',
      },
    ],
    facilities: [
      {
        name: 'Excess Baggage Left Luggage',
        loc: 'Platform 2',
        note: 'Open 7 AM – 10 PM daily.',
      },
    ],
  },
  {
    id: 'lhr',
    code: 'LHR',
    name: 'London Heathrow (T5)',
    city: 'London',
    mode: 'Flight',
    checkInBufferMins: 180,
    customsMins: 55,
    transferMins: 35,
    baggageCarousels: 'T5 Carousels 1–11 · Family Oversize Belt',
    customsNotes:
      'Allow extra buffer for transit train between T5B/C satellites and main terminal.',
    terminalZones: [
      {
        id: 'gates',
        label: 'T5A / T5B / T5C Transit',
        walk: '10 min transit',
        desc: 'Take the underground transit shuttle to T5A Arrivals.',
      },
      {
        id: 'baggage',
        label: 'T5 Baggage Hall',
        walk: '20 min wait',
        desc: '11 carousels; strollers delivered near Carousel 1.',
      },
      {
        id: 'ground',
        label: 'Heathrow Express / Elizabeth Line',
        walk: '5 min walk',
        desc: 'Step-free lifts down to rail platforms.',
      },
    ],
    transitOptions: [
      {
        name: 'Heathrow Express → Paddington',
        mins: 15,
        costUSD: 32,
        detail: 'Every 15 mins.',
      },
    ],
    facilities: [
      {
        name: 'Family Lounges & Boots',
        loc: 'T5 Arrivals',
        note: 'Full baby essentials.',
      },
    ],
  },
  {
    id: 'dub',
    code: 'DUB',
    name: 'Dublin Airport (US Preclearance)',
    city: 'Dublin',
    mode: 'Flight',
    checkInBufferMins: 195,
    customsMins: 40,
    transferMins: 30,
    baggageCarousels: 'T2 Carousels 1–6',
    customsNotes:
      'Clear US Customs & Immigration in Dublin before boarding US-bound flights — allow 3+ hours.',
    terminalZones: [
      {
        id: 'border',
        label: 'US CBP Preclearance (T2)',
        walk: '35 min process',
        desc: 'Global Entry kiosks available; arrive 3h+ prior.',
      },
    ],
    transitOptions: [
      {
        name: 'Dublin Express Bus',
        mins: 30,
        costUSD: 14,
        detail: 'Direct to city center.',
      },
    ],
    facilities: [
      {
        name: '51st & Green US Preclearance Lounge',
        loc: 'Past US Customs',
        note: 'Showers, hot meals & Priority Pass.',
      },
    ],
  },
];

export const HUBS_BY_ID = Object.fromEntries(
  TRANSPORT_HUBS.map((h) => [h.id, h])
);
