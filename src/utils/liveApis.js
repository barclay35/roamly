// ============================================================================
// Roamly v35.8 — Live Global FX (8 Currencies via Frankfurter ECB),
// Coordinate-Aware Open-Meteo Weather, ZERO-PII Shareable URLs (with Host Mode
// Cost Hiding!), Scottish Phrasebook, Passport Guard & Trip Health Diagnostics
// File: src/utils/liveApis.js
// ============================================================================

import {
  FX_RATES,
  formatDateShort,
  sortByStartMins,
} from './formatters';
import { VENUES_BY_ID, LOCATION_COORDS } from '../data/catalog';
import { getRegionProfile } from '../data/destinationPacks';
import {
  evaluateGuardrails,
  computeInterStopTransit,
  buildSmartPackingAndCountdown,
} from '../engines/scheduleEngine';
import { computeTripBudget } from '../engines/loyaltyBudget';
import { stripPiiForSharedTrip } from './cloudSync';

// ----------------------------------------------------------------------------
// 1. CURATED SCOTLAND CITIES FOR "+ ADD DESTINATION CITY" BUILDER
// ----------------------------------------------------------------------------
export const SCOTLAND_ADDABLE_CITIES = [
  {
    name: 'Inverness',
    coords: { lat: 57.4778, lng: -4.2247 },
    defaultHotelId: 'h_nesswalk',
    starterStop: {
      venueId: 'inv_culloden',
      startTime: '13:00',
      durationMins: 105,
    },
  },
  {
    name: 'Isle of Skye',
    coords: { lat: 57.4125, lng: -6.196 },
    defaultHotelId: 'h_kinloch',
    starterStop: {
      venueId: 'skye_storr',
      startTime: '10:30',
      durationMins: 135,
    },
  },
  {
    name: 'Glasgow',
    coords: { lat: 55.8642, lng: -4.2518 },
    defaultHotelId: 'h_kimpton',
    starterStop: {
      title: 'Kelvingrove Art Gallery & Finnieston Dining',
      startTime: '11:00',
      durationMins: 120,
      costUSD: 35,
      note: 'Red sandstone museum (free entry) followed by Glasgow’s top seafood & pub neighborhood.',
    },
  },
  {
    name: 'Glencoe',
    coords: { lat: 56.6826, lng: -5.1023 },
    defaultHotelId: 'h_nesswalk',
    starterStop: {
      title: 'Glencoe Lochan Trail & Clachaig Inn',
      startTime: '11:00',
      durationMins: 105,
      costUSD: 28,
      note: 'Calm reflective mountain loch loop + legendary Highland climbers’ pub lunch.',
    },
  },
  {
    name: 'Oban',
    coords: { lat: 56.4152, lng: -5.471 },
    defaultHotelId: 'h_kinloch',
    starterStop: {
      title: 'Oban Distillery & Harbour Seafood Shack',
      startTime: '12:00',
      durationMins: 105,
      costUSD: 40,
      note: 'Gateway to the Isles: fresh scallop rolls on the pier + 1794 coastal single malt.',
    },
  },
  {
    name: 'St Andrews',
    coords: { lat: 56.3398, lng: -2.7967 },
    defaultHotelId: 'h_balmoral',
    starterStop: {
      title: 'Old Course Swilcan Bridge & Cathedral Ruins',
      startTime: '10:30',
      durationMins: 120,
      costUSD: 18,
      note: 'Walk the historic coastal links, medieval cathedral ruins, and West Sands beach.',
    },
  },
  {
    name: 'Fort William',
    coords: { lat: 56.8198, lng: -5.1052 },
    defaultHotelId: 'h_nesswalk',
    starterStop: {
      title: 'Glenfinnan Viaduct Steam Train Overlook',
      startTime: '10:15',
      durationMins: 90,
      costUSD: 10,
      note: 'Watch the Jacobite Steam Train cross the iconic 21-arch Highland viaduct (10:45 AM pass).',
    },
  },
  {
    name: 'Stirling',
    coords: { lat: 56.1165, lng: -3.9369 },
    defaultHotelId: 'h_balmoral',
    starterStop: {
      title: 'Stirling Castle & Wallace Monument Views',
      startTime: '10:00',
      durationMins: 120,
      costUSD: 24,
      note: 'Renaissance royal palace perched atop volcanic rock overlooking the Forth valley.',
    },
  },
];

SCOTLAND_ADDABLE_CITIES.forEach((c) => {
  if (!LOCATION_COORDS[c.name]) {
    LOCATION_COORDS[c.name] = c.coords;
  }
});

// ----------------------------------------------------------------------------
// 2. LIVE GLOBAL EXCHANGE RATES (8 Major Currencies via Frankfurter ECB API)
// ----------------------------------------------------------------------------
const FX_SYMBOLS_QUERY = 'GBP,EUR,CAD,AUD,JPY,CHF,MXN';

export const fetchLiveFxRates = async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://api.frankfurter.app/latest?from=USD&to=${FX_SYMBOLS_QUERY}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) throw new Error('FX request failed');
    const data = await res.json();
    const rates = data?.rates || {};
    let updatedCount = 0;

    ['GBP', 'EUR', 'CAD', 'AUD', 'JPY', 'CHF', 'MXN'].forEach((code) => {
      const val = Number(rates[code]);
      if (val > 0) {
        FX_RATES[code] = code === 'JPY' ? Number(val.toFixed(2)) : Number(val.toFixed(4));
        updatedCount += 1;
      }
    });

    if (updatedCount > 0) {
      return {
        live: true,
        rates: { ...FX_RATES },
        date: data.date || new Date().toISOString().slice(0, 10),
        source: 'Frankfurter ECB Live',
      };
    }
    throw new Error('Unexpected FX payload');
  } catch (_err) {
    clearTimeout(timer);
    return {
      live: false,
      rates: { ...FX_RATES },
      date: 'Built-in baseline',
      source: 'Offline Baseline',
    };
  }
};

// ----------------------------------------------------------------------------
// 3. LIVE WEATHER & SUNRISE/SUNSET SYNC (Open-Meteo API — Self-Contained Geo)
// ----------------------------------------------------------------------------
const mapWmoToCondition = (code, rainChance) => {
  if (rainChance >= 50 || (code >= 51 && code <= 99)) return 'rain';
  if (code === 0 || code === 1) return 'sunny';
  return 'partly';
};

export const fetchLiveCityWeather = async (cityInputs = []) => {
  const uniqueMap = new Map();
  cityInputs.forEach((entry) => {
    if (!entry) return;
    if (typeof entry === 'string') {
      if (!uniqueMap.has(entry)) {
        uniqueMap.set(entry, LOCATION_COORDS[entry] || LOCATION_COORDS.Edinburgh);
      }
    } else if (entry.name) {
      const coord =
        (entry.coords &&
          typeof entry.coords.lat === 'number' &&
          typeof entry.coords.lng === 'number' &&
          entry.coords) ||
        LOCATION_COORDS[entry.name] ||
        LOCATION_COORDS.Edinburgh;
      if (!uniqueMap.has(entry.name)) {
        uniqueMap.set(entry.name, coord);
      }
    }
  });

  const results = {};
  let syncedCount = 0;

  await Promise.all(
    Array.from(uniqueMap.entries()).map(async ([city, coord]) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coord.lat}&longitude=${coord.lng}&daily=weathercode,temperature_2m_max,precipitation_probability_max,sunrise,sunset&temperature_unit=fahrenheit&timezone=auto&forecast_days=7`;
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error('Weather request failed');
        const data = await res.json();
        if (data?.daily?.temperature_2m_max?.length) {
          results[city] = data.daily.temperature_2m_max.map((temp, idx) => {
            const rainChance = Number(
              data.daily.precipitation_probability_max?.[idx] ?? 25
            );
            const code = Number(data.daily.weathercode?.[idx] ?? 2);
            const sunriseRaw = data.daily.sunrise?.[idx] || '';
            const sunsetRaw = data.daily.sunset?.[idx] || '';
            return {
              tempF: Math.round(temp),
              rainChance,
              condition: mapWmoToCondition(code, rainChance),
              sunriseHHMM: sunriseRaw.includes('T')
                ? sunriseRaw.split('T')[1].slice(0, 5)
                : null,
              sunsetHHMM: sunsetRaw.includes('T')
                ? sunsetRaw.split('T')[1].slice(0, 5)
                : null,
            };
          });
          syncedCount += 1;
        }
      } catch (_err) {
        clearTimeout(timer);
      }
    })
  );

  return {
    live: syncedCount > 0,
    syncedCount,
    totalCities: uniqueMap.size,
    byCity: results,
    syncedAt: new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
};

// ----------------------------------------------------------------------------
// 4. PRIVACY-HARDENED SHAREABLE TRIP URL (ZERO PII + HOST MODE SUPPORT!)
// ----------------------------------------------------------------------------
const utf8ToBase64Url = (str) => {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlToUtf8 = (b64) => {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
};

export const buildShareableTripUrl = (state, opts = {}) => {
  const piiSafe = stripPiiForSharedTrip(state);
  const hideCosts = Boolean(opts.hideCosts || state.hostHideCosts);

  const sanitizedWallet = (piiSafe.wallet || []).map((w) =>
    hideCosts ? { ...w, costUSD: 0 } : w
  );

  const compactSnapshot = {
    tripTitle: piiSafe.tripTitle,
    startDate: piiSafe.startDate,
    destinationId: piiSafe.destinationId || 'scotland',
    countryContext: piiSafe.countryContext || 'Scotland',
    regionProfile: piiSafe.regionProfile,
    currency: piiSafe.currency,
    hostHideCosts: hideCosts,
    celebrationNote: piiSafe.celebrationNote || '',
    budgetCapUSD: hideCosts ? 0 : piiSafe.budgetCapUSD,
    arrivalHub: piiSafe.arrivalHub,
    departureHub: piiSafe.departureHub,
    cities: piiSafe.cities,
    customHotels: (piiSafe.customHotels || []).map((h) =>
      hideCosts ? { ...h, nightlyUSD: 0 } : h
    ),
    travelers: piiSafe.travelers,
    careAddOns: piiSafe.careAddOns,
    days: (piiSafe.days || []).map((d) => ({
      ...d,
      stops: (d.stops || []).map((s) =>
        hideCosts ? { ...s, costUSD: undefined } : s
      ),
    })),
    wallet: sanitizedWallet,
    expenses: hideCosts ? [] : piiSafe.expenses,
    stopStatuses: piiSafe.stopStatuses,
    memories: piiSafe.memories,
  };

  const encoded = utf8ToBase64Url(JSON.stringify(compactSnapshot));
  const base = `${window.location.origin}${window.location.pathname}`;
  const query = opts.vipView ? '?view=vip' : '';
  return `${base}${query}#roamly=${encoded}`;
};

export const readSharedTripFromHash = () => {
  try {
    const hash = window.location.hash || '';
    let payload = '';
    if (hash.startsWith('#roamly=')) payload = hash.slice('#roamly='.length);
    else if (hash.startsWith('#roampilot=')) payload = hash.slice('#roampilot='.length);
    if (!payload) return null;
    const parsed = JSON.parse(base64UrlToUtf8(payload));
    if (parsed && Array.isArray(parsed.days) && Array.isArray(parsed.cities)) {
      return parsed;
    }
    return null;
  } catch (_err) {
    return null;
  }
};

// ----------------------------------------------------------------------------
// 5. OFFLINE LOCAL PRONUNCIATION & PHRASEBOOK AUDIO (Web Speech API)
// ----------------------------------------------------------------------------
export const SCOTTISH_PHRASEBOOK = [
  {
    id: 'ph_edinburgh',
    term: 'Edinburgh',
    phonetic: 'ED-in-bur-uh',
    speakText: 'Edinburrah',
    meaning: 'Scotland’s capital — never "Edin-berg"!',
  },
  {
    id: 'ph_sligachan',
    term: 'Sligachan',
    phonetic: 'SLIG-a-han',
    speakText: 'Sligahan',
    meaning: 'Iconic Cuillin bridge & whisky bar on Isle of Skye.',
  },
  {
    id: 'ph_ceilidh',
    term: 'Ceilidh',
    phonetic: 'KAY-lee',
    speakText: 'Kaylee',
    meaning: 'Lively traditional Scottish folk music & social dance.',
  },
  {
    id: 'ph_slainte',
    term: 'Slàinte Mhath!',
    phonetic: 'SLAN-juh vah',
    speakText: 'Slanja vah',
    meaning: '"Good health!" — the classic Scottish Gaelic whisky toast.',
  },
  {
    id: 'ph_eilean',
    term: 'Eilean Donan',
    phonetic: 'EL-en DOH-nan',
    speakText: 'Ellen Donan',
    meaning: 'Famous island castle on the road to Skye.',
  },
  {
    id: 'ph_quiraing',
    term: 'Quiraing',
    phonetic: 'kwir-ANG',
    speakText: 'Kwirang',
    meaning: 'Dramatic Trotternish Ridge landslip on northern Skye.',
  },
  {
    id: 'ph_cullen',
    term: 'Cullen Skink',
    phonetic: 'KUL-en skink',
    speakText: 'Cullen Skink',
    meaning: 'Rich, smoky Highland haddock, potato & cream soup.',
  },
  {
    id: 'ph_loch',
    term: 'Loch',
    phonetic: 'LOKH (soft back-of-throat h)',
    speakText: 'Loch',
    meaning: 'Scottish lake or sea inlet (e.g., Loch Ness).',
  },
  {
    id: 'ph_milngavie',
    term: 'Milngavie',
    phonetic: 'Mul-GUY',
    speakText: 'Mulguy',
    meaning: 'Classic Scottish pronunciation trap near Glasgow!',
  },
  {
    id: 'ph_braw',
    term: 'Aye / Wee / Braw',
    phonetic: 'EYE / WEE / BRAW',
    speakText: 'Eye, wee, braw',
    meaning: 'Yes / small or quick ("a wee dram") / wonderful or lovely.',
  },
];

export const speakPronunciation = (text) => {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices() || [];
    const ukVoice =
      voices.find((v) => v.lang === 'en-GB') ||
      voices.find((v) => v.lang?.startsWith('en'));
    if (ukVoice) utter.voice = ukVoice;
    utter.lang = 'en-GB';
    utter.rate = 0.88;
    window.speechSynthesis.speak(utter);
    return true;
  } catch (_err) {
    return false;
  }
};

// ----------------------------------------------------------------------------
// 6. PASSPORT 6-MONTH VALIDITY GUARD & TRIP HEALTH DIAGNOSTICS
// ----------------------------------------------------------------------------
export const checkPassportValidity = (expiryIso, tripStartIso) => {
  if (!expiryIso) {
    return {
      status: 'missing',
      daysRemaining: null,
      message: 'Add passport expiration date for 6-month validity check',
    };
  }
  const exp = new Date(`${expiryIso}T12:00:00`);
  const start = new Date(`${tripStartIso || '2027-06-12'}T12:00:00`);
  if (Number.isNaN(exp.getTime()) || Number.isNaN(start.getTime())) {
    return { status: 'missing', daysRemaining: null, message: 'Invalid date' };
  }
  const diffDays = Math.round((exp.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    return {
      status: 'expired',
      daysRemaining: diffDays,
      message: `EXPIRED before trip (${formatDateShort(expiryIso)}) — renew immediately!`,
    };
  }
  if (diffDays < 180) {
    return {
      status: 'warn',
      daysRemaining: diffDays,
      message: `Expires within 6 months of trip (${diffDays}d validity left) — renew early!`,
    };
  }
  return {
    status: 'ok',
    daysRemaining: diffDays,
    message: `Valid (${Math.floor(diffDays / 30)} mos beyond departure)`,
  };
};

export const computeTripHealthAlerts = (state) => {
  const alerts = [];
  const region = getRegionProfile(state);

  (state.travelers || []).forEach((t) => {
    const passCheck = checkPassportValidity(t.passportExpiry, state.startDate);
    if (passCheck.status === 'expired' || passCheck.status === 'warn') {
      alerts.push({
        id: `hl_pass_${t.id}`,
        severity: 'high',
        category: 'Passport Guard',
        title: `${t.name}'s passport fails the 6-month rule`,
        detail: passCheck.message,
        target: { tab: 'group' },
      });
    }
    if (t.etaStatus && t.etaStatus !== 'Approved') {
      alerts.push({
        id: `hl_eta_${t.id}`,
        severity: 'medium',
        category: `${region.entryDocName} Entry`,
        title: `${t.name}: ${region.entryDocName} is "${t.etaStatus}"`,
        detail: region.entryDocHint,
        target: { tab: 'group' },
      });
    }
  });

  (state.days || []).forEach((day) => {
    const sorted = sortByStartMins((day.stops || []).filter((s) => !s.skipped));
    sorted.forEach((stop, idx) => {
      const venue = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
      const guardrails = evaluateGuardrails(stop, venue, day.date, state.startDate);
      guardrails
        .filter((g) => g.type === 'hours')
        .forEach((g, gIdx) => {
          alerts.push({
            id: `hl_hr_${stop.id}_${gIdx}`,
            severity: 'high',
            category: `Day ${day.dayNum} Hours`,
            title: `${venue?.name || stop.title}: ${g.text}`,
            detail: `Scheduled on Day ${day.dayNum} (${day.city}).`,
            fixAction: g.fixTime
              ? { type: 'fix_time', dayId: day.id, stopId: stop.id, time: g.fixTime }
              : null,
            target: { tab: 'itinerary', dayId: day.id, stopId: stop.id },
          });
        });

      const nextStop = sorted[idx + 1];
      if (nextStop) {
        const transit = computeInterStopTransit(stop, nextStop, day, state);
        if (transit?.isImpossible) {
          alerts.push({
            id: `hl_gap_${stop.id}_${nextStop.id}`,
            severity: 'high',
            category: `Day ${day.dayNum} Transit`,
            title: `Tight gap before "${
              VENUES_BY_ID[nextStop.venueId]?.name || nextStop.title
            }"`,
            detail: `Needs ${transit.mins}m (${transit.label}) but only ${transit.availableMins}m free.`,
            fixAction: {
              type: 'fix_time',
              dayId: day.id,
              stopId: nextStop.id,
              time: transit.recommendedStartTime,
            },
            target: { tab: 'itinerary', dayId: day.id, stopId: nextStop.id },
          });
        }
      }
    });
  });

  const { countdownItems } = buildSmartPackingAndCountdown(state);
  const urgentUnchecked = countdownItems.filter(
    (cd) => cd.urgent && !state.countdownChecked?.[cd.id]
  );
  urgentUnchecked.slice(0, 3).forEach((cd) => {
    alerts.push({
      id: `hl_cd_${cd.id}`,
      severity: 'medium',
      category: `T-${cd.leadDays}d Deadline`,
      title: cd.title,
      detail: `Target booking date: ${formatDateShort(cd.dueDate)} (${cd.category}).`,
      target: { tab: 'hub', hubSubTab: 'packing' },
    });
  });

  if (!state.hostHideCosts) {
    const cap = Number(state.budgetCapUSD) || 0;
    if (cap > 0) {
      const budget = computeTripBudget(state);
      if (budget.totalEstimatedCashUSD > cap) {
        alerts.push({
          id: 'hl_budget_cap',
          severity: 'medium',
          category: 'Budget Cap',
          title: 'Estimated trip exceeds your target budget cap',
          detail: `Estimated $${budget.totalEstimatedCashUSD.toLocaleString()} vs. target cap $${cap.toLocaleString()} — try burning points on a hotel!`,
          target: { tab: 'budget' },
        });
      }
    }
  }

  return alerts;
};