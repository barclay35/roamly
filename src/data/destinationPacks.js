// ============================================================================
// Roamly v35.6 — Destination Pack Adapter & Region Profile Schema
// Wraps Scotland catalogs behind a clean getDestinationPack() interface so
// v36 Global Multi-Trip can drop in new countries without rewriting tabs!
// File: src/data/destinationPacks.js
// ============================================================================

import {
    HOTELS,
    VENUES,
    DRIVING_LEGS,
    TOURS_CATALOG,
    LOCATION_COORDS,
  } from './catalog';
  import {
    EMERGENCY_VAULT,
    AIRPORT_LOUNGES,
    DINING_CONCIERGE,
    LUGGAGE_SOLVERS,
    SERENDIPITY_GEMS,
    DESTINATION_ETIQUETTE,
    VENUE_EXTRA_META,
    HOTEL_EXTRA_META,
    EV_LEG_RANGE,
  } from './ultimateData';
  
  export const SCOTLAND_REGION_PROFILE = {
    destinationId: 'scotland',
    countryName: 'Scotland',
    localCurrency: 'GBP',
    entryDocName: 'UK ETA',
    entryDocHint: 'Apply via the official UK ETA app at least 3–4 weeks before departure.',
    emergencyNumber: '999 (or 112)',
    medicalAdviceLine: 'NHS 111',
    drivingSide: 'Left',
    tippingNorm: '10–12.5% discretionary (check for Service Charge on bill)',
    tippingProTip:
      'Always check the bottom of your restaurant bill for an optional 12.5% Service Charge before adding a tip—and always tap Pay in GBP (£) on card terminals to skip poor USD conversion markups!',
    delayRightsDefault: 'UK261',
    defaultCity: 'Edinburgh',
    defaultHubId: 'edi',
    defaultCoords: { lat: 55.951, lng: -3.194 },
  };
  
  export const DESTINATION_PACKS = {
    scotland: {
      id: 'scotland',
      label: 'Scotland Highlands & Isles',
      regionProfile: SCOTLAND_REGION_PROFILE,
      hotels: HOTELS,
      venues: VENUES,
      drivingLegs: DRIVING_LEGS,
      tours: TOURS_CATALOG,
      locationCoords: LOCATION_COORDS,
      emergencyVault: EMERGENCY_VAULT,
      airportLounges: AIRPORT_LOUNGES,
      diningConcierge: DINING_CONCIERGE,
      luggageSolvers: LUGGAGE_SOLVERS,
      serendipityGems: SERENDIPITY_GEMS,
      etiquette: DESTINATION_ETIQUETTE,
      venueExtraMeta: VENUE_EXTRA_META,
      hotelExtraMeta: HOTEL_EXTRA_META,
      evLegRange: EV_LEG_RANGE,
    },
  };
  
  /**
   * Returns the active Destination Pack (defaults cleanly to Scotland while
   * keeping tabs and engines 100% ready for v36 multi-country packs).
   */
  export const getDestinationPack = (destinationId = 'scotland') =>
    DESTINATION_PACKS[destinationId] || DESTINATION_PACKS.scotland;
  
  /**
   * Resolves the active region profile from trip state with clean Scotland fallback.
   */
  export const getRegionProfile = (state = {}) => {
    const pack = getDestinationPack(state?.destinationId || 'scotland');
    return {
      ...pack.regionProfile,
      ...(state?.regionProfile || {}),
    };
  };
  
  /**
   * Merges built-in destination hotels with user-created Custom Stays / Airbnbs.
   */
  export const getAllHotels = (state = {}) => {
    const pack = getDestinationPack(state?.destinationId || 'scotland');
    const custom = Array.isArray(state?.customHotels) ? state.customHotels : [];
    return [...custom, ...pack.hotels];
  };
  
  /**
   * Looks up any hotel by ID across both user Custom Stays / Airbnbs and the catalog.
   */
  export const getHotelById = (hotelId, state = {}) => {
    if (!hotelId) return null;
    const custom = Array.isArray(state?.customHotels) ? state.customHotels : [];
    const foundCustom = custom.find((h) => h.id === hotelId);
    if (foundCustom) return foundCustom;
    const pack = getDestinationPack(state?.destinationId || 'scotland');
    return pack.hotels.find((h) => h.id === hotelId) || null;
  };