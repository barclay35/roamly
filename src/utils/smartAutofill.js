// ============================================================================
// Roamly v35.9 — AI-Ranked Typeahead Autofill Engine for Activities & Lodging
// Filters and scores relevant stops & hotels in real time as the user types,
// factoring in active city, Portable Traveler Profile DNA, and rain forecasts.
// File: src/utils/smartAutofill.js
// ============================================================================

import { VENUES, HOTELS } from '../data/catalog';
import { getAllHotels } from '../data/destinationPacks';

/**
 * Returns top AI-ranked Activity / Stop suggestions as the user types.
 */
export const getSmartActivitySuggestions = ({
  query = '',
  city = '',
  profile = null,
  weather = null,
  limit = 6,
} = {}) => {
  const q = String(query || '').trim().toLowerCase();
  const cityLower = String(city || '').trim().toLowerCase();
  const interests = (profile?.interests || []).map((i) => i.toLowerCase());
  const foodGenres = (profile?.foodGenres || []).map((f) => f.toLowerCase());
  const isRainy = (Number(weather?.rainChance) || 0) >= 50 || weather?.condition === 'rain';

  const scored = (VENUES || [])
    .map((v) => {
      const haystack = `${v.name} ${v.city} ${v.category} ${v.neighborhood || ''} ${(v.tags || []).join(' ')} ${v.note || ''}`.toLowerCase();
      if (q && !haystack.includes(q)) return null;

      let score = 50;
      const reasons = [];

      if (cityLower && (v.city || '').toLowerCase() === cityLower) {
        score += 35;
        reasons.push(`In ${v.city}`);
      }
      if (q && v.name.toLowerCase().startsWith(q)) {
        score += 25;
      }

      // Match Portable Traveler Profile interests & food genres
      const matchedInterest = interests.find((tag) =>
        tag.split(/\s+/).some((w) => w.length > 3 && haystack.includes(w))
      );
      if (matchedInterest) {
        score += 18;
        reasons.push('Matches your profile');
      }

      const matchedFood = foodGenres.find((fg) =>
        fg.split(/\s+/).some((w) => w.length > 3 && haystack.includes(w))
      );
      if (matchedFood && v.category === 'Dining') {
        score += 15;
        reasons.push('Dining match');
      }

      if (isRainy && v.indoor) {
        score += 14;
        reasons.push('Rain-safe indoor');
      }

      return {
        id: v.id,
        title: v.name,
        city: v.city,
        category: v.category || 'Sightseeing',
        location: `${v.neighborhood ? `${v.neighborhood}, ` : ''}${v.city}`,
        durationMins: v.durationMins || 90,
        costUSD: v.costUSD || 0,
        notes: v.note || '',
        indoor: Boolean(v.indoor),
        score,
        reasons: reasons.slice(0, 2),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
};

/**
 * Returns top AI-ranked Hotel / Lodging suggestions as the user types.
 */
export const getSmartHotelSuggestions = ({
  query = '',
  city = '',
  profile = null,
  state = {},
  limit = 6,
} = {}) => {
  const q = String(query || '').trim().toLowerCase();
  const cityLower = String(city || '').trim().toLowerCase();
  const tier = String(profile?.budgetTier || 'midrange').toLowerCase();
  const pool = getAllHotels(state) || HOTELS || [];

  const scored = pool
    .map((h) => {
      const haystack = `${h.name} ${h.city || ''} ${h.neighborhood || ''} ${h.loyaltyProgram || ''}`.toLowerCase();
      if (q && !haystack.includes(q)) return null;

      let score = 50;
      const reasons = [];

      if (cityLower && (h.city || '').toLowerCase() === cityLower) {
        score += 35;
        reasons.push(`In ${h.city}`);
      }
      if (q && h.name.toLowerCase().startsWith(q)) {
        score += 25;
      }
      if ((tier === 'luxury' || tier === 'upscale') && (h.nightlyUSD || 0) >= 350) {
        score += 15;
        reasons.push('Matches your comfort tier');
      } else if (tier === 'value' && (h.nightlyUSD || 0) > 0 && h.nightlyUSD <= 280) {
        score += 15;
        reasons.push('Smart value');
      }
      if (h.pointsPerNight > 0) {
        reasons.push(`${h.pointsPerNight.toLocaleString()} pts/nt`);
      }

      return {
        ...h,
        score,
        reasons: reasons.slice(0, 2),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
};
