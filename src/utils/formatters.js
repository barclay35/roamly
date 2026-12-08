// ============================================================================
// Roamly v35.6 — Constants, Global FX Currency, Time, Relative Timestamps & Geo
// File: src/utils/formatters.js
// ============================================================================

export const STORAGE_KEY = 'roampilot_v33_state';

export const SUPPORTED_CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  { code: 'CHF', symbol: 'CHF ', label: 'CHF' },
  { code: 'MXN', symbol: 'MX$', label: 'MXN (MX$)' },
];

// Baseline rates relative to 1 USD (updated live via Frankfurter ECB API on launch)
export const FX_RATES = {
  USD: 1,
  GBP: 0.79,
  EUR: 0.92,
  CAD: 1.38,
  AUD: 1.53,
  JPY: 152,
  CHF: 0.88,
  MXN: 19.2,
};

export const FX_SYMBOLS = {
  USD: '$',
  GBP: '£',
  EUR: '€',
  CAD: 'C$',
  AUD: 'A$',
  JPY: '¥',
  CHF: 'CHF ',
  MXN: 'MX$',
};

/**
 * Formats a USD amount into the user's selected display currency.
 */
export const formatMoney = (usd, currency = 'USD') => {
  const rate = FX_RATES[currency] || 1;
  const val = (Number(usd) || 0) * rate;
  const sym = FX_SYMBOLS[currency] || '$';
  const rounded = currency === 'JPY' ? Math.round(val / 10) * 10 : Math.round(val);
  return `${sym}${rounded.toLocaleString()}`;
};

/**
 * Converts a 24-hour "HH:MM" time string into total minutes since midnight.
 */
export const toMins = (hhmm = '09:00') => {
  const [h, m] = String(hhmm).split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
};

/**
 * Converts total minutes since midnight back into a 24-hour "HH:MM" string.
 */
export const fromMins = (total) => {
  const clamped = Math.max(0, Math.min(23 * 60 + 55, Math.round(total)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Formats a 24-hour "HH:MM" string into readable 12-hour format (e.g., "9:30 AM").
 */
export const formatTime12 = (hhmm = '09:00') => {
  const [h24, m] = String(hhmm).split(':').map((n) => parseInt(n, 10) || 0);
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

/**
 * Formats an ISO date ("2027-06-12") into a short label ("Sat, Jun 12").
 */
export const formatDateShort = (isoDate = '2027-06-12') => {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
};

/**
 * Formats an ISO timestamp into a clean human-readable relative label ("just now", "2m ago", "3h ago").
 */
export const formatRelativeTime = (isoOrDate) => {
  if (!isoOrDate) return 'not synced yet';
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 15) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

/**
 * Shifts an ISO date string forward or backward by `delta` days.
 */
export const addDaysISO = (isoDate, delta) => {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
};

/**
 * Returns a new array of itinerary stops sorted chronologically by startTime.
 */
export const sortByStartMins = (stops = []) =>
  [...stops].sort((a, b) => toMins(a.startTime) - toMins(b.startTime));

/**
 * Calculates straight-line distance in miles between two { lat, lng } points.
 */
export const haversineMiles = (a, b) => {
  if (!a || !b) return 0.6;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sLat = Math.sin(dLat / 2);
  const sLng = Math.sin(dLng / 2);
  const h =
    sLat * sLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sLng * sLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};