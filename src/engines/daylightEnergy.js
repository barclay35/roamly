// ============================================================================
// Roamly v34 — Golden Hour, Aurora, Daily Energy Meter & Modular Rest
// Optimizer (Supports Standard, Infant Add-On & Accessibility/Senior Add-On)
// File: src/engines/daylightEnergy.js
// ============================================================================

import { VENUES_BY_ID } from '../data/catalog';
import { toMins, fromMins, sortByStartMins } from '../utils/formatters';

/**
 * Computes Sunrise, Sunset, Golden Hour windows, Northern Lights / Dark-Sky
 * guidance, and flags any outdoor stops running past sunset.
 */
export const computeDaylightInfo = (day) => {
  const isNorth = day.city === 'Isle of Skye' || day.city === 'Inverness';
  const sunriseMins = isNorth ? 4 * 60 + 28 : 4 * 60 + 36;
  const sunsetMins = isNorth ? 22 * 60 + 18 : 21 * 60 + 58;
  const eveningGoldenStart = sunsetMins - 65;
  const morningGoldenEnd = sunriseMins + 65;
  const daylightHours = ((sunsetMins - sunriseMins) / 60).toFixed(1);
  const clearSky = (day.weather?.rainChance ?? 30) < 40;

  const lateOutdoorStops = (day.stops || []).filter((stop) => {
    if (stop.skipped || stop.anchor) return false;
    const v = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
    if (!v || v.indoor) return false;
    const endMins =
      toMins(stop.startTime) + (stop.durationMins || v.durationMins || 60);
    return endMins > sunsetMins - 15;
  });

  return {
    sunriseMins,
    sunsetMins,
    morningGoldenEnd,
    eveningGoldenStart,
    daylightHours,
    kpIndex: isNorth ? (clearSky ? '4.2' : '3.1') : '2.4',
    auroraStatus:
      isNorth && clearSky
        ? 'High Dark-Sky Window'
        : isNorth
        ? 'Cloud-Filtered Aurora'
        : 'Bright Summer Twilight',
    auroraNote: isNorth
      ? 'Long Highland twilight: Golden Hour peaks after 9:00 PM. Best stargazing north of Portree after 11:30 PM.'
      : 'Nearly 17.5 hours of June daylight — ideal for late scenic walks up Calton Hill or Dean Village.',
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

  // Calibrate for Accessibility / Senior Mobility Add-On
  const maxWalkKm = Number(mobility?.maxWalkKm) || 2.5;
  const overWalkCap = mobilityOn && walkingKm > maxWalkKm;
  if (overWalkCap) {
    score -= Math.round((walkingKm - maxWalkKm) * 7);
  }
  if (mobilityOn && mobilityFlags.length > 0) {
    score -= mobilityFlags.length * 10;
  }

  // Calibrate for protected rest/nap blocks
  if ((infantOn || mobilityOn) && !hasRestWindow && activeStops.length >= 3) {
    score -= 10;
  }
  if (hasRestWindow) score += 12;

  score = Math.max(20, Math.min(96, score));
  const tier =
    score >= 70
      ? 'Relaxed Pace'
      : score >= 48
      ? 'Balanced Pace'
      : 'High Burnout Risk';
  const tone = score >= 70 ? 'emerald' : score >= 48 ? 'amber' : 'rose';

  let tip =
    'Comfortable pacing with breathing room for spontaneous cafés or viewpoints.';
  if (mobilityOn && mobilityFlags.length > 0) {
    tip = `${mobilityFlags.length} stop(s) have challenging terrain (${mobilityFlags[0].name}) — use 1-click Accessible Swap on the card or pin a seated rest break.`;
  } else if (overWalkCap) {
    tip = `Estimated ${walkingKm.toFixed(
      1
    )} km walking exceeds your ${maxWalkKm} km low-impact cap — consider taxi hops or pinning a rest block.`;
  } else if (infantOn && !hasRestWindow) {
    tip = `Pin a protected ${infant.name} nap block to prevent afternoon overtiredness.`;
  } else if (score < 48) {
    tip =
      'Heavy walking & transit load — consider pinning a midday recharge break or shifting one stop to a lighter day.';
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
  let note =
    'Protected recharge block — Domino rescheduler automatically works around this.';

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
    note =
      'Protected infant nap block — route optimizer and Domino rescheduler work around this.';
  } else if (mobilityOn) {
    startTimeStr = careAddOns.mobility.restTime || '14:00';
    durationMins = Number(careAddOns.mobility.restDurationMins) || 60;
    anchorKind = 'rest';
    title = `${careAddOns.mobility.label}: Protected Seated Rest`;
    note =
      'Low-impact recovery break (hotel lounge or seated café) protected from schedule shifts.';
  }

  const restStart = toMins(startTimeStr);
  const restEnd = restStart + durationMins;

  const existing = day.stops.find(
    (s) => s.anchor === 'nap' || s.anchor === 'rest'
  );
  const restStop = existing
    ? {
        ...existing,
        anchor: anchorKind,
        title,
        startTime: fromMins(restStart),
        durationMins,
        note,
      }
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

// Backward-compatible alias
export const optimizeStopsAroundNap = optimizeStopsAroundRest;
