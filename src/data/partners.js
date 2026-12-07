// ============================================================================
// Roamly v33 — 55 Connected Third-Party Travel Sites & Loyalty Accounts
// File: src/data/partners.js
// ============================================================================

export const PARTNER_CATEGORIES = [
  'All',
  'Airlines',
  'Hotels',
  'Dining',
  'Car Rentals',
  'Transit',
  'Tours & Perks',
];

export const buildPartnersCatalog = () => {
  const specs = [
    // Airlines (11)
    ['united', 'United MileagePlus', 'Airlines', 'Premier Gold', true, 'alex@roamly.io'],
    ['delta', 'Delta SkyMiles', 'Airlines', 'Platinum Medallion', false, ''],
    ['aa', 'American AAdvantage', 'Airlines', 'Gold', false, ''],
    ['ba', 'British Airways Executive Club', 'Airlines', 'Silver', true, 'alex.ba@roamly.io'],
    ['southwest', 'Southwest Rapid Rewards', 'Airlines', 'A-List', false, ''],
    ['alaska', 'Alaska Mileage Plan', 'Airlines', 'MVP', false, ''],
    ['jetblue', 'JetBlue TrueBlue', 'Airlines', 'Mosaic 1', false, ''],
    ['lufthansa', 'Lufthansa Miles & More', 'Airlines', 'Frequent Traveller', false, ''],
    ['afklm', 'Air France / KLM Flying Blue', 'Airlines', 'Silver', false, ''],
    ['aircanada', 'Air Canada Aeroplan', 'Airlines', '50K', false, ''],
    ['aerlingus', 'Aer Lingus AerClub', 'Airlines', 'Green', false, ''],

    // Hotels & Stays (10)
    ['marriott', 'Marriott Bonvoy', 'Hotels', 'Platinum Elite', true, 'alex@roamly.io'],
    ['hilton', 'Hilton Honors', 'Hotels', 'Gold', true, 'jordan@roamly.io'],
    ['ihg', 'IHG One Rewards', 'Hotels', 'Diamond Elite', true, 'alex@roamly.io'],
    ['hyatt', 'World of Hyatt', 'Hotels', 'Explorist', false, ''],
    ['airbnb', 'Airbnb', 'Hotels', 'Verified Guest', false, ''],
    ['vrbo', 'Vrbo', 'Hotels', 'One Key Silver', false, ''],
    ['booking', 'Booking.com', 'Hotels', 'Genius Level 3', true, 'alex@roamly.io'],
    ['expedia', 'Expedia One Key', 'Hotels', 'Gold', false, ''],
    ['hotelscom', 'Hotels.com', 'Hotels', 'Silver', false, ''],
    ['accor', 'Accor Live Limitless (ALL)', 'Hotels', 'Classic', false, ''],

    // Food & Dining (8)
    ['opentable', 'OpenTable', 'Dining', 'VIP Diner', true, 'alex@roamly.io'],
    ['resy', 'Resy', 'Dining', 'Global Dining Access', true, 'jordan@roamly.io'],
    ['tock', 'Tock', 'Dining', 'Member', false, ''],
    ['sevenrooms', 'SevenRooms', 'Dining', 'VIP', false, ''],
    ['thefork', 'TheFork', 'Dining', 'Yums Member', false, ''],
    ['yelp', 'Yelp Reservations', 'Dining', 'Elite', false, ''],
    ['ubereats', 'Uber Eats', 'Dining', 'Uber One', true, 'alex@roamly.io'],
    ['deliveroo', 'Deliveroo / DoorDash', 'Dining', 'Plus', false, ''],

    // Car Rentals (8)
    ['enterprise', 'Enterprise Plus', 'Car Rentals', 'Platinum', true, 'alex@roamly.io'],
    ['hertz', 'Hertz Gold Plus Rewards', 'Car Rentals', "President's Circle", false, ''],
    ['avis', 'Avis Preferred', 'Car Rentals', 'Preferred Plus', false, ''],
    ['national', 'National Emerald Club', 'Car Rentals', 'Executive', false, ''],
    ['budget', 'Budget Fastbreak', 'Car Rentals', 'Fastbreak', false, ''],
    ['sixt', 'SIXT', 'Car Rentals', 'Platinum', false, ''],
    ['turo', 'Turo', 'Car Rentals', 'Verified Driver', false, ''],
    ['arnoldclark', 'Arnold Clark Car & Van', 'Car Rentals', 'Scotland Direct', true, 'alex@roamly.io'],

    // Rideshare, Rail & Ferries (7)
    ['uber', 'Uber', 'Transit', 'Uber One', true, 'alex@roamly.io'],
    ['lyft', 'Lyft', 'Transit', 'Lyft Pink', false, ''],
    ['bolt', 'Bolt', 'Transit', 'Member', false, ''],
    ['trainline', 'Trainline', 'Transit', 'UK Railcard Linked', true, 'alex@roamly.io'],
    ['scotrail', 'ScotRail', 'Transit', 'Smartcard', false, ''],
    ['eurail', 'Eurail / Rail Europe', 'Transit', 'Pass Holder', false, ''],
    ['northlink', 'NorthLink / CalMac Ferries', 'Transit', 'Island Account', false, ''],

    // Tours & Perks (11)
    ['gyg', 'GetYourGuide', 'Tours & Perks', 'Verified', true, 'alex@roamly.io'],
    ['viator', 'Viator', 'Tours & Perks', 'Rewards', false, ''],
    ['tripadvisor', 'TripAdvisor', 'Tours & Perks', 'Contributor', false, ''],
    ['klook', 'Klook', 'Tours & Perks', 'Gold', false, ''],
    ['airbnbexp', 'Airbnb Experiences', 'Tours & Perks', 'Member', false, ''],
    ['google', 'Google Maps & Calendar', 'Tours & Perks', 'Synced', true, 'alex@roamly.io'],
    ['apple', 'Apple Maps & Wallet', 'Tours & Perks', 'Pass Sync', false, ''],
    ['tripit', 'TripIt Pro', 'Tours & Perks', 'Pro', false, ''],
    ['prioritypass', 'Priority Pass', 'Tours & Perks', 'Unlimited Lounges', true, 'alex@roamly.io'],
    ['alltrails', 'AllTrails+', 'Tours & Perks', 'Offline Maps', true, 'jordan@roamly.io'],
    ['chase_amex', 'Chase / Amex Travel (FHR)', 'Tours & Perks', 'Reserve / Platinum', true, 'alex@roamly.io'],
  ];

  return specs.map(([id, name, category, tier, connected, handle]) => ({
    id,
    name,
    category,
    tier,
    connected,
    handle,
  }));
};