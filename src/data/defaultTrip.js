// ============================================================================
// Roamly v35.8 — Clean Slate, 3 Starter Trip Templates, Sample Demo,
// First-Time Flyer Guide, Hidden-Fee Watchlist, Host Mode, FBO/Chauffeur &
// White-Glove Protection Defaults
// File: src/data/defaultTrip.js
// ============================================================================

import { INFANT_PRESETS, MOBILITY_PRESETS } from './catalog';
import { EXTRA_ADDON_DEFAULTS } from './ultimateData';
import { SCOTLAND_REGION_PROFILE } from './destinationPacks';
import { buildPartnersCatalog } from './partners';
import { addDaysISO } from '../utils/formatters';

export const createDefaultCareAddOns = () => ({
  mobility: {
    enabled: false,
    label: 'Senior / Mobility Care',
    preset: 'lowImpact',
    wheelchairNeeded: false,
    avoidStairsCobbles: true,
    maxWalkKm: 2.5,
    restTime: '14:00',
    restDurationMins: 60,
    assistanceNotes: MOBILITY_PRESETS.lowImpact.assistanceNotes,
  },
  infant: {
    enabled: false,
    name: 'Baby Leo',
    preset: 'crawler',
    ageMonths: 11,
    napTime: '13:00',
    napDurationMins: 90,
    gearNotes: INFANT_PRESETS.crawler.gearNotes,
  },
  pet: { ...EXTRA_ADDON_DEFAULTS.pet },
  dietary: { ...EXTRA_ADDON_DEFAULTS.dietary },
  ev: { ...EXTRA_ADDON_DEFAULTS.ev },
  photo: { ...EXTRA_ADDON_DEFAULTS.photo },
});

export const createDefaultVipProtection = () => ({
  medevacProvider: '',
  medevacMemberId: '',
  medevacHotline: '',
  cardConciergeName: '',
  cardConciergePhone: '',
  advisorName: '',
  advisorContact: '',
});

// Casual Traveler Guide #1: First-Time / Nervous Flyer Anxiety-Reducer
export const FIRST_TIME_FLYER_GUIDE = [
  {
    id: 'ftf_1',
    timing: '30 Days Before',
    title: 'Check Passport & Digital Entry Permit',
    tip: 'Make sure your passport has at least 6 months left after your return date, and apply for the UK ETA on the official UK ETA phone app (takes ~10 mins).',
  },
  {
    id: 'ftf_2',
    timing: '7 Days Before',
    title: 'Avoid $100+ Phone Roaming Surprise Bills',
    tip: 'Call your carrier to check international day-pass rates ($10–$12/day) OR install a $12 travel eSIM app (Airalo/Holafly) before leaving home so maps work the moment you land.',
  },
  {
    id: 'ftf_3',
    timing: '24 Hours Before',
    title: 'Pack Liquids & Meds Stress-Free',
    tip: 'Keep prescription meds, passport, and phone charger in the small backpack that goes under your seat. Keep carry-on shampoos/creams in travel-size 3.4oz (100ml) bottles.',
  },
  {
    id: 'ftf_4',
    timing: 'Airport Day',
    title: 'Arrive 3 Hours Early for International Flights',
    tip: 'Check in on your airline app 24 hours ahead. At the airport, follow overhead signs to "Baggage Drop" then "Security." You never need to guess—staff happily point the way.',
  },
  {
    id: 'ftf_5',
    timing: 'When You Land',
    title: 'Tap-to-Pay Everything (No Cash Hunting Needed)',
    tip: 'At Edinburgh Airport, follow signs for "Arrivals" and "Border Control." Outside the terminal, you can simply tap Apple Pay, Google Pay, or any contactless credit card on trams, taxis, and cafés!',
  },
];

// Casual Traveler Guide #2: Hidden Costs Watchlist (for Budget Tab)
export const HIDDEN_COSTS_WATCHLIST = [
  {
    title: 'Foreign Credit Card Fees (3%)',
    tip: 'Use a card with "No Foreign Transaction Fees" and always choose to pay in local GBP (£) on card machines—never USD.',
  },
  {
    title: 'Airport Parking & Transfers',
    tip: 'Long-term parking at your home airport can add $120–$200. Compare Uber/dropoff vs. pre-booked off-site parking.',
  },
  {
    title: 'Phone Roaming & Travel Insurance',
    tip: 'Budget ~$15–$40 for an eSIM data plan and verify if your credit card already covers rental car insurance and flight delays.',
  },
  {
    title: 'Automatic Restaurant Service Charges',
    tip: 'Many UK restaurants already add a 12.5% discretionary Service Charge to the bill—check before tipping twice!',
  },
];

// 3 Instant Starter Trip Templates for Casual Travelers (Eliminates Blank-Page Syndrome!)
export const STARTER_TRIP_TEMPLATES = [
  {
    id: 'classic_highlights',
    title: 'Classic 5-Day Scotland Highlights',
    badge: 'Most Popular',
    days: 5,
    pace: 'Balanced',
    desc: 'Edinburgh Castle & Old Town → Inverness & Loch Ness → Isle of Skye icons with comfortable pacing.',
  },
  {
    id: 'relaxed_slow',
    title: 'Relaxed 4-Day Slow-Pace Escape',
    badge: 'Stress-Free',
    days: 4,
    pace: 'Relaxed',
    desc: 'Late mornings, cozy cafés, scenic gardens, galleries & iconic dining in Edinburgh + Inverness—zero rushed hikes.',
  },
  {
    id: 'family_friendly',
    title: 'Family & Step-Free 5-Day Loop',
    badge: 'All-Ages',
    days: 5,
    pace: 'Gentle',
    desc: 'Paved step-free museums, Loch Ness boat cruise, Dunvegan Gardens, and relaxed stops great for kids or grandparents.',
  },
];

export const createBlankScotlandState = (user = null, userProfile = null) => {
  const startDate = '2027-06-12';
  const ownerName = userProfile?.name || user?.displayName || 'Lead Traveler';
  const firstName = ownerName.split(' ')[0];

  return {
    tripTitle:
      ownerName !== 'Lead Traveler'
        ? `${firstName}'s Scotland Trip`
        : 'My Scotland Trip',
    startDate,
    destinationId: 'scotland',
    countryContext: 'Scotland',
    regionProfile: { ...SCOTLAND_REGION_PROFILE },
    currency: 'USD',
    budgetCapUSD: 4500,
    hostHideCosts: false,
    celebrationNote: '',
    isCleanSlate: true,
    customHotels: [],
    arrivalHub: {
      hubId: 'edi',
      landingTime: '09:00',
      customsMins: 45,
      transferMins: 30,
      hotelCheckInTime: '15:00',
      carrierRef: 'Inbound Flight to EDI',
      isPrivateAviation: false,
      fboName: '',
      tailNumber: '',
      chauffeurName: '',
      chauffeurPhone: '',
      chauffeurVehicle: '',
      signName: '',
      vipGreeter: '',
    },
    departureHub: {
      hubId: 'edi',
      departureTime: '17:00',
      checkInBufferMins: 150,
      carrierRef: 'Outbound Flight from EDI',
      isPrivateAviation: false,
      fboName: '',
      tailNumber: '',
      chauffeurName: '',
      chauffeurPhone: '',
      chauffeurVehicle: '',
    },
    cities: [
      {
        id: 'c_ed1',
        name: 'Edinburgh',
        nights: 2,
        hotelId: 'h_balmoral',
        payMode: 'cash',
        coords: { lat: 55.951, lng: -3.194 },
      },
      {
        id: 'c_ed_dep',
        name: 'Edinburgh (Departure Finale)',
        city: 'Edinburgh',
        nights: 0,
        hotelId: 'h_balmoral',
        payMode: 'cash',
        coords: { lat: 55.951, lng: -3.194 },
      },
    ],
    travelers: [
      {
        id: user?.uid ? `t_${user.uid.slice(0, 8)}` : 't_owner',
        uid: user?.uid || null,
        email: user?.email || '',
        photoURL: user?.photoURL || '',
        name: ownerName,
        role: 'Lead Planner',
        pace: userProfile?.pace || 'Balanced',
        rhythm: userProfile?.rhythm || 'Mid-Morning',
        budgetTier: userProfile?.budgetTier || 'Upscale',
        interests:
          userProfile?.interests?.length
            ? userProfile.interests
            : ['History', 'Views', 'Foodie'],
        foodGenres:
          userProfile?.foodGenres?.length
            ? userProfile.foodGenres
            : ['Scottish', 'Coffee'],
        dietary:
          userProfile?.dietary?.length
            ? userProfile.dietary
            : ['No Restrictions'],
        styleSummary:
          userProfile?.styleSummary ||
          'Customizing this Scotland itinerary from a clean slate.',
        passportExpiry: '',
        ktn: '',
        seatPref: userProfile?.seatPref || 'Window',
        etaStatus: 'Not Applied',
      },
    ],
    careAddOns: createDefaultCareAddOns(),
    insuranceInfo: {
      provider: '',
      policyNumber: '',
      hotline: '',
      emergencyContact: '',
      medicalNotes: '',
    },
    vipProtection: createDefaultVipProtection(),
    stopStatuses: {},
    memories: {},
    delayLogs: [],
    activityLog: [
      {
        id: `act_init_${Date.now()}`,
        at: new Date().toISOString(),
        by: ownerName,
        text: 'Started a clean Scotland itinerary',
      },
    ],
    days: [
      {
        id: 'd1',
        dayNum: 1,
        date: startDate,
        cityId: 'c_ed1',
        city: 'Edinburgh',
        weather: { condition: 'partly', tempF: 61, rainChance: 25 },
        stops: [
          {
            id: 's_arr',
            anchor: 'arrival',
            title: 'Arrive Edinburgh Airport (EDI)',
            startTime: '09:00',
            durationMins: 75,
            costUSD: 0,
            note: 'Border control & baggage (45m) + city transfer (30m). Edit arrival details on Trip tab.',
          },
          {
            id: 's_chk',
            anchor: 'checkin',
            title: 'Hotel Check-In (The Balmoral)',
            startTime: '15:00',
            durationMins: 60,
            costUSD: 0,
            note: 'Check in, drop bags & refresh. Tap "Add & Discover" or try a 1-Click Starter Template!',
          },
        ],
      },
      {
        id: 'd2',
        dayNum: 2,
        date: addDaysISO(startDate, 1),
        cityId: 'c_ed1',
        city: 'Edinburgh',
        weather: { condition: 'partly', tempF: 60, rainChance: 30 },
        stops: [],
      },
      {
        id: 'd3',
        dayNum: 3,
        date: addDaysISO(startDate, 2),
        cityId: 'c_ed_dep',
        city: 'Edinburgh',
        weather: { condition: 'partly', tempF: 60, rainChance: 25 },
        stops: [
          {
            id: 's_dep',
            anchor: 'departure',
            title: 'Departure Check-In: Edinburgh Airport (EDI)',
            startTime: '14:30',
            durationMins: 150,
            costUSD: 0,
            note: 'Arrive 2.5h before your international departure.',
          },
        ],
      },
    ],
    partners: buildPartnersCatalog().map((p) => ({
      ...p,
      connected: false,
      handle: '',
    })),
    wallet: [],
    expenses: [],
    settledTransfers: {},
    packingChecked: {},
    packingBags: {},
    countdownChecked: {},
    customPackingItems: [],
  };
};

/**
 * Generates any of the 3 Instant Starter Trip Templates personalized with the
 * user's Portable Traveler Profile (zero demo clutter!).
 */
export const createStarterTemplateState = (templateId, user = null, userProfile = null) => {
  const base = createBlankScotlandState(user, userProfile);
  const startDate = base.startDate;

  if (templateId === 'relaxed_slow') {
    return {
      ...base,
      tripTitle: 'Relaxed 4-Day Scotland Escape',
      isCleanSlate: false,
      cities: [
        {
          id: 'c_ed1',
          name: 'Edinburgh',
          nights: 2,
          hotelId: 'h_balmoral',
          payMode: 'cash',
          coords: { lat: 55.951, lng: -3.194 },
        },
        {
          id: 'c_inv',
          name: 'Inverness',
          nights: 1,
          hotelId: 'h_nesswalk',
          payMode: 'cash',
          coords: { lat: 57.4778, lng: -4.2247 },
        },
        {
          id: 'c_ed_dep',
          name: 'Edinburgh (Departure Finale)',
          city: 'Edinburgh',
          nights: 0,
          hotelId: 'h_balmoral',
          payMode: 'cash',
          coords: { lat: 55.951, lng: -3.194 },
        },
      ],
      days: [
        {
          id: 'd1',
          dayNum: 1,
          date: startDate,
          cityId: 'c_ed1',
          city: 'Edinburgh',
          weather: { condition: 'partly', tempF: 61, rainChance: 20 },
          stops: [
            base.days[0].stops[0],
            { id: 's_r1', venueId: 'ed_cairngorm', startTime: '11:00', durationMins: 60 },
            { id: 's_r2', venueId: 'ed_dean_village', startTime: '12:30', durationMins: 90 },
            base.days[0].stops[1],
            { id: 's_r3', venueId: 'ed_witchery', startTime: '18:30', durationMins: 105 },
          ],
        },
        {
          id: 'd2',
          dayNum: 2,
          date: addDaysISO(startDate, 1),
          cityId: 'c_ed1',
          city: 'Edinburgh',
          weather: { condition: 'sunny', tempF: 63, rainChance: 15 },
          stops: [
            { id: 's_r4', venueId: 'ed_gallery', startTime: '10:30', durationMins: 90 },
            { id: 's_r5', venueId: 'ed_dishoom', startTime: '12:45', durationMins: 75 },
            { id: 's_r6', venueId: 'ed_botanic', startTime: '14:45', durationMins: 90 },
            { id: 's_r7', venueId: 'ed_scran', startTime: '18:30', durationMins: 90 },
          ],
        },
        {
          id: 'd3',
          dayNum: 3,
          date: addDaysISO(startDate, 2),
          cityId: 'c_inv',
          city: 'Inverness',
          weather: { condition: 'sunny', tempF: 64, rainChance: 15 },
          stops: [
            { id: 's_r8', venueId: 'inv_leakeys', startTime: '14:00', durationMins: 75 },
            { id: 's_r9', venueId: 'inv_mustard', startTime: '18:30', durationMins: 90 },
          ],
        },
        {
          id: 'd4',
          dayNum: 4,
          date: addDaysISO(startDate, 3),
          cityId: 'c_ed_dep',
          city: 'Edinburgh',
          weather: { condition: 'partly', tempF: 60, rainChance: 25 },
          stops: [base.days[2].stops[0]],
        },
      ],
    };
  }

  if (templateId === 'family_friendly') {
    return {
      ...base,
      tripTitle: 'Family & All-Ages 5-Day Scotland Loop',
      isCleanSlate: false,
      cities: [
        {
          id: 'c_ed1',
          name: 'Edinburgh',
          nights: 2,
          hotelId: 'h_kimpton',
          payMode: 'cash',
          coords: { lat: 55.951, lng: -3.194 },
        },
        {
          id: 'c_inv',
          name: 'Inverness',
          nights: 1,
          hotelId: 'h_kingsmills',
          payMode: 'cash',
          coords: { lat: 57.4778, lng: -4.2247 },
        },
        {
          id: 'c_skye',
          name: 'Isle of Skye',
          nights: 1,
          hotelId: 'h_cuillin',
          payMode: 'cash',
          coords: { lat: 57.4125, lng: -6.196 },
        },
        {
          id: 'c_ed_dep',
          name: 'Edinburgh (Departure Finale)',
          city: 'Edinburgh',
          nights: 0,
          hotelId: 'h_kimpton',
          payMode: 'cash',
          coords: { lat: 55.951, lng: -3.194 },
        },
      ],
      days: [
        {
          id: 'd1',
          dayNum: 1,
          date: startDate,
          cityId: 'c_ed1',
          city: 'Edinburgh',
          weather: { condition: 'partly', tempF: 61, rainChance: 25 },
          stops: [
            base.days[0].stops[0],
            { id: 's_f1', venueId: 'ed_dishoom', startTime: '12:30', durationMins: 75 },
            { ...base.days[0].stops[1], title: 'Hotel Check-In (Kimpton Charlotte Square)' },
            { id: 's_f2', venueId: 'ed_scran', startTime: '18:00', durationMins: 90 },
          ],
        },
        {
          id: 'd2',
          dayNum: 2,
          date: addDaysISO(startDate, 1),
          cityId: 'c_ed1',
          city: 'Edinburgh',
          weather: { condition: 'partly', tempF: 60, rainChance: 30 },
          stops: [
            { id: 's_f3', venueId: 'ed_museum', startTime: '10:00', durationMins: 120 },
            { id: 's_f4', venueId: 'ed_botanic', startTime: '14:00', durationMins: 90 },
          ],
        },
        {
          id: 'd3',
          dayNum: 3,
          date: addDaysISO(startDate, 2),
          cityId: 'c_inv',
          city: 'Inverness',
          weather: { condition: 'sunny', tempF: 63, rainChance: 20 },
          stops: [
            { id: 's_f5', venueId: 'inv_lochness', startTime: '13:30', durationMins: 135 },
            { id: 's_f6', venueId: 'inv_mustard', startTime: '18:00', durationMins: 90 },
          ],
        },
        {
          id: 'd4',
          dayNum: 4,
          date: addDaysISO(startDate, 3),
          cityId: 'c_skye',
          city: 'Isle of Skye',
          weather: { condition: 'partly', tempF: 58, rainChance: 35 },
          stops: [
            { id: 's_f7', venueId: 'skye_birch', startTime: '11:30', durationMins: 75 },
            { id: 's_f8', venueId: 'skye_museum_isles', startTime: '14:00', durationMins: 90 },
            { id: 's_f9', venueId: 'skye_seumas', startTime: '18:00', durationMins: 90 },
          ],
        },
        {
          id: 'd5',
          dayNum: 5,
          date: addDaysISO(startDate, 4),
          cityId: 'c_ed_dep',
          city: 'Edinburgh',
          weather: { condition: 'partly', tempF: 60, rainChance: 25 },
          stops: [base.days[2].stops[0]],
        },
      ],
    };
  }

  // Default: 'classic_highlights' (5 Days: Edinburgh -> Inverness -> Skye)
  return {
    ...base,
    tripTitle: 'Classic 5-Day Scotland Highlights',
    isCleanSlate: false,
    cities: [
      {
        id: 'c_ed1',
        name: 'Edinburgh',
        nights: 2,
        hotelId: 'h_balmoral',
        payMode: 'cash',
        coords: { lat: 55.951, lng: -3.194 },
      },
      {
        id: 'c_inv',
        name: 'Inverness',
        nights: 1,
        hotelId: 'h_nesswalk',
        payMode: 'cash',
        coords: { lat: 57.4778, lng: -4.2247 },
      },
      {
        id: 'c_skye',
        name: 'Isle of Skye',
        nights: 1,
        hotelId: 'h_kinloch',
        payMode: 'cash',
        coords: { lat: 57.4125, lng: -6.196 },
      },
      {
        id: 'c_ed_dep',
        name: 'Edinburgh (Departure Finale)',
        city: 'Edinburgh',
        nights: 0,
        hotelId: 'h_balmoral',
        payMode: 'cash',
        coords: { lat: 55.951, lng: -3.194 },
      },
    ],
    days: [
      {
        id: 'd1',
        dayNum: 1,
        date: startDate,
        cityId: 'c_ed1',
        city: 'Edinburgh',
        weather: { condition: 'partly', tempF: 61, rainChance: 25 },
        stops: [
          base.days[0].stops[0],
          { id: 's_c1', venueId: 'ed_cairngorm', startTime: '10:45', durationMins: 45 },
          { id: 's_c2', venueId: 'ed_royal_mile', startTime: '11:45', durationMins: 90 },
          base.days[0].stops[1],
          { id: 's_c3', venueId: 'ed_witchery', startTime: '18:30', durationMins: 105 },
        ],
      },
      {
        id: 'd2',
        dayNum: 2,
        date: addDaysISO(startDate, 1),
        cityId: 'c_ed1',
        city: 'Edinburgh',
        weather: { condition: 'partly', tempF: 60, rainChance: 35 },
        stops: [
          { id: 's_c4', venueId: 'ed_castle', startTime: '09:30', durationMins: 120 },
          { id: 's_c5', venueId: 'ed_scotch', startTime: '12:00', durationMins: 75 },
          { id: 's_c6', venueId: 'ed_museum', startTime: '14:15', durationMins: 105 },
          { id: 's_c7', venueId: 'ed_scran', startTime: '18:30', durationMins: 90 },
        ],
      },
      {
        id: 'd3',
        dayNum: 3,
        date: addDaysISO(startDate, 2),
        cityId: 'c_inv',
        city: 'Inverness',
        weather: { condition: 'sunny', tempF: 64, rainChance: 15 },
        stops: [
          { id: 's_c8', venueId: 'inv_culloden', startTime: '13:00', durationMins: 105 },
          { id: 's_c9', venueId: 'inv_leakeys', startTime: '15:30', durationMins: 60 },
          { id: 's_c10', venueId: 'inv_mustard', startTime: '18:30', durationMins: 90 },
        ],
      },
      {
        id: 'd4',
        dayNum: 4,
        date: addDaysISO(startDate, 3),
        cityId: 'c_skye',
        city: 'Isle of Skye',
        weather: { condition: 'partly', tempF: 58, rainChance: 40 },
        stops: [
          { id: 's_c11', venueId: 'skye_storr', startTime: '10:30', durationMins: 135 },
          { id: 's_c12', venueId: 'skye_birch', startTime: '13:30', durationMins: 75 },
          { id: 's_c13', venueId: 'skye_dunvegan', startTime: '15:15', durationMins: 105 },
          { id: 's_c14', venueId: 'skye_chimneys', startTime: '18:30', durationMins: 120 },
        ],
      },
      {
        id: 'd5',
        dayNum: 5,
        date: addDaysISO(startDate, 4),
        cityId: 'c_ed_dep',
        city: 'Edinburgh',
        weather: { condition: 'partly', tempF: 60, rainChance: 25 },
        stops: [base.days[2].stops[0]],
      },
    ],
  };
};

export const createDemoScotlandState = () => ({
  tripTitle: 'Scotland Highlands & Skye (Demo)',
  startDate: '2027-06-12',
  destinationId: 'scotland',
  countryContext: 'Scotland',
  regionProfile: { ...SCOTLAND_REGION_PROFILE },
  currency: 'USD',
  budgetCapUSD: 5500,
  hostHideCosts: false,
  celebrationNote: 'Summer Highlands Escape',
  isCleanSlate: false,
  customHotels: [],
  arrivalHub: {
    hubId: 'edi',
    landingTime: '08:15',
    customsMins: 45,
    transferMins: 30,
    hotelCheckInTime: '15:00',
    carrierRef: 'UA 36 · EWR → EDI',
    isPrivateAviation: false,
    fboName: '',
    tailNumber: '',
    chauffeurName: 'Callum MacLeod (Highland Executive)',
    chauffeurPhone: '+44 131 555 0192',
    chauffeurVehicle: 'Mercedes V-Class Obsidian Black',
    signName: 'The Roamly Party',
    vipGreeter: 'EDI Fast-Track Arrivals Escort',
  },
  departureHub: {
    hubId: 'edi',
    departureTime: '17:30',
    checkInBufferMins: 150,
    carrierRef: 'UA 37 · EDI → EWR',
    isPrivateAviation: false,
    fboName: '',
    tailNumber: '',
    chauffeurName: '',
    chauffeurPhone: '',
    chauffeurVehicle: '',
  },
  cities: [
    {
      id: 'c_ed1',
      name: 'Edinburgh',
      nights: 2,
      hotelId: 'h_balmoral',
      payMode: 'points',
      coords: { lat: 55.951, lng: -3.194 },
    },
    {
      id: 'c_inv',
      name: 'Inverness',
      nights: 1,
      hotelId: 'h_nesswalk',
      payMode: 'cash',
      coords: { lat: 57.4778, lng: -4.2247 },
    },
    {
      id: 'c_skye',
      name: 'Isle of Skye',
      nights: 2,
      hotelId: 'h_kinloch',
      payMode: 'points',
      coords: { lat: 57.4125, lng: -6.196 },
    },
    {
      id: 'c_ed2',
      name: 'Edinburgh (Departure Finale)',
      city: 'Edinburgh',
      nights: 0,
      hotelId: 'h_balmoral',
      payMode: 'cash',
      coords: { lat: 55.951, lng: -3.194 },
    },
  ],
  travelers: [
    {
      id: 't_alex',
      uid: null,
      email: '',
      photoURL: '',
      name: 'Alex',
      role: 'Lead Planner',
      pace: 'Balanced',
      rhythm: 'Early Bird',
      budgetTier: 'Luxury',
      interests: ['History', 'Whisky', 'Hiking', 'Photography'],
      foodGenres: ['Scottish', 'Fine Dining', 'Pub'],
      dietary: ['No Restrictions'],
      styleSummary: 'Loves dramatic viewpoints, historic castles, and single-malt tastings.',
      passportExpiry: '2031-09-15',
      ktn: 'TT98412041',
      seatPref: 'Window',
      etaStatus: 'Approved',
    },
    {
      id: 't_jordan',
      uid: null,
      email: '',
      photoURL: '',
      name: 'Jordan',
      role: 'Co-Traveler',
      pace: 'Relaxed',
      rhythm: 'Mid-Morning',
      budgetTier: 'Upscale',
      interests: ['Foodie', 'Art', 'Gentle', 'Views', 'Seafood'],
      foodGenres: ['Coffee', 'Fine Dining', 'Seafood'],
      dietary: ['Pescatarian'],
      styleSummary: 'Prioritizes cozy cafés, seafood tasting menus, and scenic relaxed pacing.',
      passportExpiry: '2027-09-20',
      ktn: 'TT98412042',
      seatPref: 'Aisle',
      etaStatus: 'Pending',
    },
  ],
  careAddOns: createDefaultCareAddOns(),
  insuranceInfo: {
    provider: 'Chase Sapphire Reserve / Allianz Global',
    policyNumber: 'CSR-UK-884129',
    hotline: '+1-800-350-1362 (24/7 Intl Collect)',
    emergencyContact: 'Morgan (Home Contact) · +1-555-234-8910',
    medicalNotes: 'Jordan: Pescatarian · Keep zero-FX card & passport copies offline.',
  },
  vipProtection: {
    medevacProvider: 'MedjetHorizon',
    medevacMemberId: 'MJ-448219',
    medevacHotline: '+1-205-595-6626 (24/7 Global Ops)',
    cardConciergeName: 'Amex Platinum / Centurion Concierge',
    cardConciergePhone: '+1-800-525-3355',
    advisorName: 'Highland Bespoke Desk',
    advisorContact: 'concierge@roamly.app',
  },
  stopStatuses: {
    s_d1_4: 'needs_res',
    s_d2_1: 'booked',
    s_d4_2: 'needs_res',
    s_d4_3: 'booked',
  },
  memories: {
    s_d1_4: { rating: 5, note: 'Candlelit Scottish dinner felt like stepping into a storybook.' },
    s_d4_3: { rating: 5, note: 'Best Skye langoustines & Loch Dunvegan views of our lives.' },
  },
  delayLogs: [],
  activityLog: [
    {
      id: 'act_demo',
      at: new Date().toISOString(),
      by: 'Roamly Demo',
      text: 'Loaded sample Scotland Highlands & Skye demo trip',
    },
  ],
  days: [
    {
      id: 'd1',
      dayNum: 1,
      date: '2027-06-12',
      cityId: 'c_ed1',
      city: 'Edinburgh',
      weather: { condition: 'partly', tempF: 61, rainChance: 25 },
      stops: [
        {
          id: 's_arr',
          anchor: 'arrival',
          title: 'Arrive Edinburgh Airport (EDI) · UA 36',
          startTime: '08:15',
          durationMins: 75,
          costUSD: 0,
          note: 'Border control & baggage (45m) + Chauffeur / Tram transfer to Old Town (30m).',
        },
        {
          id: 's_lug',
          anchor: 'luggage',
          title: 'Bell-Desk Luggage Drop at The Balmoral',
          startTime: '09:45',
          durationMins: 25,
          costUSD: 0,
          note: 'Drop suitcases with concierge ahead of 3:00 PM room check-in.',
        },
        { id: 's_d1_1', venueId: 'ed_cairngorm', startTime: '10:30', durationMins: 45 },
        { id: 's_d1_2', venueId: 'ed_royal_mile', startTime: '11:30', durationMins: 90 },
        { id: 's_d1_3', venueId: 'ed_dishoom', startTime: '13:15', durationMins: 75 },
        {
          id: 's_chk',
          anchor: 'checkin',
          title: 'Hotel Check-In & Jet-Lag Reset (The Balmoral)',
          startTime: '15:00',
          durationMins: 90,
          costUSD: 0,
          note: 'Check into room, unpack, shower, and recharge before dinner.',
        },
        { id: 's_d1_4', venueId: 'ed_witchery', startTime: '18:30', durationMins: 105 },
      ],
    },
    {
      id: 'd2',
      dayNum: 2,
      date: '2027-06-13',
      cityId: 'c_ed1',
      city: 'Edinburgh',
      weather: { condition: 'rain', tempF: 57, rainChance: 75 },
      stops: [
        { id: 's_d2_1', venueId: 'ed_castle', startTime: '09:00', durationMins: 120 },
        { id: 's_d2_2', venueId: 'ed_scotch', startTime: '11:30', durationMins: 75 },
        { id: 's_d2_3', venueId: 'ed_arthur_seat', startTime: '14:15', durationMins: 120 },
        { id: 's_d2_4', venueId: 'ed_scran', startTime: '18:30', durationMins: 90 },
      ],
    },
    {
      id: 'd3',
      dayNum: 3,
      date: '2027-06-14',
      cityId: 'c_inv',
      city: 'Inverness',
      weather: { condition: 'sunny', tempF: 64, rainChance: 15 },
      stops: [
        { id: 's_d3_1', venueId: 'inv_culloden', startTime: '13:00', durationMins: 105 },
        { id: 's_d3_2', venueId: 'inv_leakeys', startTime: '15:30', durationMins: 60 },
        { id: 's_d3_3', venueId: 'inv_mustard', startTime: '18:30', durationMins: 90 },
      ],
    },
    {
      id: 'd4',
      dayNum: 4,
      date: '2027-06-15',
      cityId: 'c_skye',
      city: 'Isle of Skye',
      weather: { condition: 'rain', tempF: 55, rainChance: 70 },
      stops: [
        { id: 's_d4_1', venueId: 'skye_storr', startTime: '10:30', durationMins: 135 },
        {
          id: 's_d4_2',
          venueId: 'skye_talisker',
          startTime: '14:00',
          durationMins: 90,
          parallelTrack: {
            primaryTravelers: ['t_alex'],
            secondaryTravelers: ['t_jordan'],
            secondaryVenueId: 'skye_birch',
            secondaryTitle: 'Birch Café & Portree Harbour Stroll',
            secondaryNote:
              'Specialty coffee, warm scones & scenic harbour views while Alex visits Talisker.',
            secondaryCostUSD: 22,
          },
        },
        { id: 's_d4_3', venueId: 'skye_chimneys', startTime: '18:30', durationMins: 120 },
      ],
    },
    {
      id: 'd5',
      dayNum: 5,
      date: '2027-06-16',
      cityId: 'c_skye',
      city: 'Isle of Skye',
      weather: { condition: 'sunny', tempF: 62, rainChance: 20 },
      stops: [
        { id: 's_d5_1', venueId: 'skye_fairypools', startTime: '09:30', durationMins: 105 },
        { id: 's_d5_2', venueId: 'skye_oyster', startTime: '12:00', durationMins: 45 },
        { id: 's_d5_3', venueId: 'skye_dunvegan', startTime: '14:30', durationMins: 105 },
        { id: 's_d5_4', venueId: 'skye_seumas', startTime: '18:00', durationMins: 90 },
      ],
    },
    {
      id: 'd6',
      dayNum: 6,
      date: '2027-06-17',
      cityId: 'c_ed2',
      city: 'Edinburgh',
      weather: { condition: 'partly', tempF: 60, rainChance: 30 },
      stops: [
        { id: 's_d6_1', venueId: 'ed_dean_village', startTime: '13:15', durationMins: 75 },
        {
          id: 's_dep',
          anchor: 'departure',
          title: 'Departure Check-In: Edinburgh Airport (EDI) · UA 37',
          startTime: '15:00',
          durationMins: 150,
          costUSD: 0,
          note: 'Arrive by 3:00 PM for 5:30 PM international flight · Rental car return at EDI Terminal Forecourt.',
        },
      ],
    },
  ],
  partners: buildPartnersCatalog(),
  wallet: [
    {
      id: 'w_fl1',
      title: 'United UA 36 / UA 37 (EWR ↔ EDI)',
      provider: 'United MileagePlus',
      code: 'UA8K2M',
      status: 'Confirmed',
      costUSD: 1840,
    },
    {
      id: 'w_ht1',
      title: 'The Balmoral Edinburgh (2 Nights · FHR)',
      provider: 'Chase / Amex Travel',
      code: 'RF-99412',
      status: 'Points + Perks',
      costUSD: 0,
    },
    {
      id: 'w_car1',
      title: 'Volvo XC60 Automatic Hybrid SUV (EDI Pickup)',
      provider: 'Arnold Clark',
      code: 'AC-EDI-4410',
      status: 'Reserved',
      costUSD: 495,
    },
    {
      id: 'w_dn1',
      title: 'The Three Chimneys (Loch Dunvegan)',
      provider: 'OpenTable',
      code: 'OT-7721A',
      status: 'Confirmed',
      costUSD: 250,
    },
    {
      id: 'w_ed_castle',
      title: 'Edinburgh Castle & Crown Jewels Timed Entry',
      provider: 'Historic Scotland',
      code: 'HS-50492',
      status: 'Confirmed',
      costUSD: 56,
    },
  ],
  expenses: [
    {
      id: 'ex_1',
      dayId: 'd1',
      title: 'EDI Airport Tram Tickets',
      category: 'Transit',
      amountUSD: 24,
      paidBy: 't_alex',
      splitMode: 'equal',
    },
    {
      id: 'ex_2',
      dayId: 'd1',
      title: 'Cairngorm Coffee & Pastries',
      category: 'Dining',
      amountUSD: 28,
      paidBy: 't_jordan',
      splitMode: 'equal',
    },
    {
      id: 'ex_3',
      dayId: 'd2',
      title: 'Edinburgh Castle Timed Tickets',
      category: 'Activities',
      amountUSD: 56,
      paidBy: 't_alex',
      splitMode: 'equal',
    },
  ],
  settledTransfers: {},
  packingChecked: { pk_eta: true, pk_passports: true },
  packingBags: {},
  countdownChecked: { cd_eta: true },
  customPackingItems: [],
});

export const createInitialState = (user = null, userProfile = null) =>
  createBlankScotlandState(user, userProfile);
