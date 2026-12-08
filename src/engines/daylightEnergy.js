// ============================================================================
// Roamly v35.6 — Real Astronomical Solar Engine (Sunrise, Sunset, Golden Hour,
// Blue Hour & Seasonal Aurora), Daily Energy Meter & Adaptive Rest Optimizer
// File: src/engines/daylightEnergy.js
// ============================================================================

import { VENUES_BY_ID, LOCATION_COORDS } from '../data/catalog';
import { toMins, fromMins, sortByStartMins } from '../utils/formatters';

/**
 * Estimates local UTC offset (in minutes) cleanly offline.
 * Handles UK BST (last Sun of March -> last Sun of October) accurately for
 * Scotland, and falls back to longitude timezone bands globally for v36!
 */
const estimateLocalTzOffsetMins = (lat, lng, dateObj) => {
  const isUK = lat >= 49.5 && lat <= 61.5 && lng >= -9.0 && lng <= 2.2;
  const year = dateObj.getUTCFullYear();
  const month = dateObj.getUTCMonth(); // 0..11

  if (isUK) {
    // Last Sunday of March & last Sunday of October
    const lastSunOfMonth = (m) => {
      const last = new Date(Date.UTC(year, m + 1, 0));
      last.setUTCDate(last.getUTCDate() - last.getUTCDay());
      return last;
    };
    const bstStart = lastSunOfMonth(2);
    const bstEnd = lastSunOfMonth(9);
    const inBST = dateObj >= bstStart && dateObj < bstEnd;
    return inBST ? 60 : 0;
  }

  // Global offline fallback for v36: standard longitude band + northern/southern summer DST heuristic
  const baseHours = Math.round(lng / 15);
  const northDST = lat > 23 && month >= 3 && month <= 9 ? 1 : 0;
  const southDST = lat < -23 && (month >= 9 || month <= 2) ? 1 : 0;
  return (baseHours + northDST + southDST) * 60;
};

/**
 * Computes exact astronomical Sunrise, Sunset, Golden Hour & Blue Hour minutes
 * from any (lat, lng, isoDate) offline using the NOAA Solar Equation.
 */
export const computeSolarTimes = (lat = 55.951, lng = -3.194, isoDate = '2027-06-12') => {
  const safeDate = new Date(`${isoDate || '2027-06-12'}T12:00:00Z`);
  const d = Number.isNaN(safeDate.getTime())
    ? new Date('2027-06-12T12:00:00Z')
    : safeDate;

  const startOfYear = new Date(Date.UTC(d.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.max(
    1,
    Math.min(366, Math.floor((d.getTime() - startOfYear.getTime()) / 86400000))
  );

  // Fractional year in radians
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination angle (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = (lat * Math.PI) / 180;
  const zenithRad = (90.833 * Math.PI) / 180;
  const rawCosHa =
    Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) -
    Math.tan(latRad) * Math.tan(decl);

  const clampedCosHa = Math.max(-0.998, Math.min(0.998, rawCosHa));
  const haDeg = (Math.acos(clampedCosHa) * 180) / Math.PI;

  const tzOffsetMins = estimateLocalTzOffsetMins(lat, lng, d);

  const sunriseRaw = 720 - 4 * (lng + haDeg) - eqTime + tzOffsetMins;
  const sunsetRaw = 720 - 4 * (lng - haDeg) - eqTime + tzOffsetMins;

  const sunriseMins = Math.max(30, Math.min(12 * 60, Math.round(sunriseRaw)));
  const sunsetMins = Math.max(sunriseMins + 60, Math.min(23 * 60 + 45, Math.round(sunsetRaw)));

  const goldenSpan = Math.abs(lat) >= 54 ? 65 : 50;
  const blueSpan = Math.abs(lat) >= 54 ? 42 : 30;

  return {
    sunriseMins,
    sunsetMins,
    morningGoldenEnd: Math.min(sunsetMins, sunriseMins + goldenSpan),
    eveningGoldenStart: Math.max(sunriseMins, sunsetMins - goldenSpan),
    eveningBlueEnd: Math.min(23 * 60 + 55, sunsetMins + blueSpan),
    daylightHours: ((sunsetMins - sunriseMins) / 60).toFixed(1),
    monthIndex: d.getUTCMonth(),
  };
};

/**
 * Resolves coordinates for a day from city self-contained coords or catalog fallback.
 */
const resolveDayCoords = (day, state = null) => {
  if (
    day?.coords &&
    typeof day.coords.lat === 'number' &&
    typeof day.coords.lng === 'number'
  ) {
    return day.coords;
  }
  const cityObj = state?.cities?.find((c) => c.id === day?.cityId);
  if (
    cityObj?.coords &&
    typeof cityObj.coords.lat === 'number' &&
    typeof cityObj.coords.lng === 'number'
  ) {
    return cityObj.coords;
  }
  return LOCATION_COORDS[day?.city] || LOCATION_COORDS.Edinburgh;
};

/**
 * Computes real Sunrise, Sunset, Golden Hour, Blue Hour, seasonal Aurora / Dark-Sky
 * guidance, and flags any outdoor stops running past sunset for ANY month & location.
 */
export const computeDaylightInfo = (day, state = null) => {
  const coord = resolveDayCoords(day, state);
  const solar = computeSolarTimes(coord.lat, coord.lng, day?.date);

  const isHighLat = Math.abs(coord.lat) >= 56.8; // Highlands / Isle of Skye / Inverness
  const clearSky = (day?.weather?.rainChance ?? 30) < 40;
  const isDarkSeason = solar.monthIndex <= 2 || solar.monthIndex >= 9; // Oct–Mar

  let kpIndex = '2.4';
  let auroraStatus = 'Bright Summer Twilight';
  let auroraNote = `About ${solar.daylightHours} hrs of daylight — Golden Hour lights up scenic viewpoints cleanly before sunset.`;

  if (isDarkSeason && isHighLat) {
    kpIndex = clearSky ? '4.8' : '3.4';
    auroraStatus = clearSky ? 'Prime Aurora Season!' : 'Dark Skies (Cloud-Filtered)';
    auroraNote = `True dark Highland skies after sunset (${solar.daylightHours}h daylight) — prime season for Northern Lights looking North!`;
  } else if (isDarkSeason) {
    kpIndex = clearSky ? '3.5' : '2.6';
    auroraStatus = clearSky ? 'Crisp Stargazing Window' : 'Early Evening Dusk';
    auroraNote = `Shorter winter daylight (${solar.daylightHours}h) — schedule outdoor walks and viewpoints earlier before sunset.`;
  } else if (isHighLat) {
    kpIndex = clearSky ? '3.9' : '2.8';
    auroraStatus = clearSky ? 'Highland Long Twilight' : 'Cloud-Filtered Dusk';
    auroraNote = `Long northern daylight (${solar.daylightHours}h) — late Golden Hour & Blue Hour stretch well into the evening!`;
  }

  const lateOutdoorStops = (day?.stops || []).filter((stop) => {
    if (stop.skipped || stop.anchor) return false;
    const v = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
    if (!v || v.indoor) return false;
    const endMins = toMins(stop.startTime) + (stop.durationMins || v.durationMins || 60);
    return endMins > solar.sunsetMins - 15;
  });

  return {
    sunriseMins: solar.sunriseMins,
    sunsetMins: solar.sunsetMins,
    morningGoldenEnd: solar.morningGoldenEnd,
    eveningGoldenStart: solar.eveningGoldenStart,
    eveningBlueEnd: solar.eveningBlueEnd,
    daylightHours: solar.daylightHours,
    kpIndex,
    auroraStatus,
    auroraNote,
    lateOutdoorStops,
  };
};

/**
 * Calculates a 0–100 Daily Pacing & Energy Score dynamically calibrated
 * to whichever optional Care Add-Ons (Infant / Accessibility & Senior) are active.
 */
export const computeDayEnergy = (day, careAddOns = {}, drivingLeg = null) => {
  const infant = careAddOns?.infant;
  const mobility = careAddOns?.mobility;
  const infantOn = Boolean(infant?.enabled);
  const mobilityOn = Boolean(mobility?.enabled);

  const activeStops = (day.stops || []).filter((s) => !s.skipped && !s.anchor);
  const hasRestWindow = (day.stops || []).some(
    (s) => s.anchor === 'nap' || s.anchor === 'rest'
  );

  let walkingKm = 1.2;
  const mobilityFlags = [];

  activeStops.forEach((s) => {
    const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
    if (v?.category === 'Nature') walkingKm += v.stepFree ? 1.8 : 4.4;
    else if (v?.category === 'Sightseeing') walkingKm += 2.0;
    else walkingKm += 0.8;

    if (mobilityOn && v) {
      if (mobility.wheelchairNeeded && !v.stepFree) {
        mobilityFlags.push({ stopId: s.id, name: v.name, terrain: v.terrain });
      } else if (mobility.avoidStairsCobbles && v.terrain?.includes('Steep')) {
        mobilityFlags.push({ stopId: s.id, name: v.name, terrain: v.terrain });
      }
    }
  });

  const drivingMins = drivingLeg ? 185 : day.city === 'Isle of Skye' ? 75 : 20;
  let score =
    100 -
    activeStops.length * 8 -
    Math.round(walkingKm * 2.5) -
    Math.round(drivingMins / 18);

  const maxWalkKm = Number(mobility?.maxWalkKm) || 2.5;
  const overWalkCap = mobilityOn && walkingKm > maxWalkKm;
  if (overWalkCap) {
    score -= Math.round((walkingKm - maxWalkKm) * 7);
  }
  if (mobilityOn && mobilityFlags.length > 0) {
    score -= mobilityFlags.length * 10;
  }

  if ((infantOn || mobilityOn) && !hasRestWindow && activeStops.length >= 3) {
    score -= 10;
  }
  if (hasRestWindow) score += 12;

  score = Math.max(20, Math.min(96, score));
  const tier =
    score >= 70 ? 'Relaxed Pace' : score >= 48 ? 'Balanced Pace' : 'High Burnout Risk';
  const tone = score >= 70 ? 'emerald' : score >= 48 ? 'amber' : 'rose';

  let tip = 'Comfortable pacing with breathing room for spontaneous cafés or viewpoints.';
  if (mobilityOn && mobilityFlags.length > 0) {
    tip = `${mobilityFlags.length} stop(s) have challenging terrain (${mobilityFlags[0].name}) — use 1-click Accessible Swap on the card or pin a seated rest break.`;
  } else if (overWalkCap) {
    tip = `Estimated ${walkingKm.toFixed(1)} km walking exceeds your ${maxWalkKm} km low-impact cap — consider taxi hops or pinning a rest block.`;
  } else if (infantOn && !hasRestWindow) {
    tip = `Pin a protected ${infant.name} nap block to prevent afternoon overtiredness.`;
  } else if (score < 48) {
    tip = 'Heavy walking & transit load — consider pinning a midday recharge break or shifting one stop to a lighter day.';
  }

  return {
    score,
    tier,
    tone,
    walkingKm: Number(walkingKm.toFixed(1)),
    drivingMins,
    activeStops: activeStops.length,
    hasRestWindow,
    mobilityFlags,
    overWalkCap,
    tip,
  };
};

/**
 * Pins a protected midday Rest Window (Baby Nap, Mobility Seated Rest, or Standard Recharge)
 * and cleanly arranges surrounding non-anchor stops so nothing overlaps.
 */
export const optimizeStopsAroundRest = (day, careAddOns = {}) => {
  const infantOn = Boolean(careAddOns?.infant?.enabled);
  const mobilityOn = Boolean(careAddOns?.mobility?.enabled);

  let startTimeStr = '13:30';
  let durationMins = 60;
  let anchorKind = 'rest';
  let title = 'Protected Midday Rest & Recharge';
  let note = 'Protected recharge block — Domino rescheduler automatically works around this.';

  if (infantOn && mobilityOn) {
    startTimeStr = careAddOns.infant.napTime || '13:00';
    durationMins = Math.max(
      Number(careAddOns.infant.napDurationMins) || 90,
      Number(careAddOns.mobility.restDurationMins) || 60
    );
    anchorKind = 'nap';
    title = `${careAddOns.infant.name} Nap & ${careAddOns.mobility.label} Rest Window`;
    note =
      'Protected hotel/seated rest window supporting both nap rhythm and low-impact mobility pacing.';
  } else if (infantOn) {
    startTimeStr = careAddOns.infant.napTime || '13:00';
    durationMins = Number(careAddOns.infant.napDurationMins) || 90;
    anchorKind = 'nap';
    title = `${careAddOns.infant.name} Protected Nap Window`;
    note = 'Protected infant nap block — route optimizer and Domino rescheduler work around this.';
  } else if (mobilityOn) {
    startTimeStr = careAddOns.mobility.restTime || '14:00';
    durationMins = Number(careAddOns.mobility.restDurationMins) || 60;
    anchorKind = 'rest';
    title = `${careAddOns.mobility.label}: Protected Seated Rest`;
    note = 'Low-impact recovery break (hotel lounge or seated café) protected from schedule shifts.';
  }

  const restStart = toMins(startTimeStr);
  const restEnd = restStart + durationMins;

  const existing = day.stops.find((s) => s.anchor === 'nap' || s.anchor === 'rest');
  const restStop = existing
    ? { ...existing, anchor: anchorKind, title, startTime: fromMins(restStart), durationMins, note }
    : {
        id: `s_rest_${day.id}`,
        anchor: anchorKind,
        title,
        startTime: fromMins(restStart),
        durationMins,
        costUSD: 0,
        note,
      };

  let adjustedCount = 0;
  const otherStops = sortByStartMins(
    day.stops.filter((s) => s.anchor !== 'nap' && s.anchor !== 'rest')
  ).map((stop) => {
    if (stop.anchor || stop.skipped) return stop;
    const start = toMins(stop.startTime);
    const dur = stop.durationMins || 60;
    const end = start + dur;

    if (start < restEnd && end > restStart) {
      adjustedCount += 1;
      return { ...stop, startTime: fromMins(restEnd + 15) };
    }
    return stop;
  });

  const sorted = sortByStartMins([...otherStops, restStop]);
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.anchor || curr.skipped || prev.skipped) continue;
    const prevEnd = toMins(prev.startTime) + (prev.durationMins || 60);
    if (toMins(curr.startTime) < prevEnd + 15) {
      sorted[i] = { ...curr, startTime: fromMins(prevEnd + 15) };
      adjustedCount += 1;
    }
  }

  return { nextStops: sortByStartMins(sorted), adjustedCount };
};

export const optimizeStopsAroundNap = optimizeStopsAroundRest;