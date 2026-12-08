// ============================================================================
// Roamly v35.6 — Scheduling, Transit Gaps, Guardrails, Domino, Rain,
// Self-Contained City & Custom-Hotel Coords, Destination Pack Adapter,
// AI Trip Loop & Daily Stop Route Optimizers, Packing & Research Q+A
// File: src/engines/scheduleEngine.js
// ============================================================================

import {
  toMins,
  fromMins,
  formatTime12,
  formatDateShort,
  addDaysISO,
  sortByStartMins,
  haversineMiles,
} from '../utils/formatters';
import {
  VENUES,
  VENUES_BY_ID,
  LOCATION_COORDS,
} from '../data/catalog';
import { VENUE_EXTRA_META } from '../data/ultimateData';
import {
  getDestinationPack,
  getRegionProfile,
  getHotelById,
} from '../data/destinationPacks';
import { TRANSPORT_HUBS } from '../data/hubs';

/**
 * Checks a single stop against operating hours, last admission, and booking lead times.
 */
export const evaluateGuardrails = (stop, venue, dayDate, tripStartDate) => {
  if (!venue) return [];
  const warnings = [];
  const start = toMins(stop.startTime);
  const end = start + (stop.durationMins || venue.durationMins || 60);

  if (typeof venue.openMins === 'number' && start < venue.openMins) {
    warnings.push({
      type: 'hours',
      text: `Opens at ${formatTime12(fromMins(venue.openMins))} (scheduled ${formatTime12(
        stop.startTime
      )})`,
      fixTime: fromMins(venue.openMins),
    });
  }

  if (typeof venue.lastEntryMins === 'number' && start > venue.lastEntryMins) {
    warnings.push({
      type: 'hours',
      text: `Past last admission (${formatTime12(fromMins(venue.lastEntryMins))})`,
      fixTime: fromMins(Math.max(venue.openMins || 540, venue.lastEntryMins - 60)),
    });
  } else if (typeof venue.closeMins === 'number' && end > venue.closeMins) {
    warnings.push({
      type: 'hours',
      text: `Closes at ${formatTime12(fromMins(venue.closeMins))}`,
      fixTime: fromMins(
        Math.max(venue.openMins || 540, venue.closeMins - (stop.durationMins || 60))
      ),
    });
  }

  if (venue.leadTimeDays >= 14) {
    const bookBy = addDaysISO(dayDate || tripStartDate, -venue.leadTimeDays);
    warnings.push({
      type: 'leadtime',
      text: `Book ${venue.leadTimeDays}d ahead (by ${formatDateShort(bookBy)})`,
    });
  }

  return warnings;
};

/**
 * Finds the best unused Step-Free / Accessible alternative in the same city for a stop.
 */
export const findAccessibleAlternative = (day, currentVenueId, state = null) => {
  const pack = getDestinationPack(state?.destinationId || 'scotland');
  const usedIds = new Set((day.stops || []).map((s) => s.venueId).filter(Boolean));
  const cur = VENUES_BY_ID[currentVenueId];
  const candidates = (pack.venues || VENUES).filter(
    (v) => v.city === day.city && v.stepFree && v.id !== currentVenueId && !usedIds.has(v.id)
  );
  return (
    candidates.find((v) => cur && v.category === cur.category) ||
    candidates.find((v) => v.category !== 'Dining') ||
    candidates[0] ||
    null
  );
};

/**
 * Resolves coordinates for any city object using self-contained `coords` first.
 */
const getCityCoord = (cityObj, state = null) => {
  if (
    cityObj?.coords &&
    typeof cityObj.coords.lat === 'number' &&
    typeof cityObj.coords.lng === 'number'
  ) {
    return cityObj.coords;
  }
  const hotel = getHotelById(cityObj?.hotelId, state || {});
  if (
    hotel?.coords &&
    typeof hotel.coords.lat === 'number' &&
    typeof hotel.coords.lng === 'number'
  ) {
    return hotel.coords;
  }
  const key = cityObj?.city || cityObj?.name;
  return (
    LOCATION_COORDS[key] ||
    LOCATION_COORDS[cityObj?.hotelId] ||
    LOCATION_COORDS.Edinburgh
  );
};

/**
 * Resolves coordinates and a Google Maps query for any itinerary stop.
 * Honors `stop.customCoords`, Custom Hotels/Airbnbs, self-contained city coords,
 * and `regionProfile.countryName`.
 */
export const getStopLocationMeta = (stop, day, state) => {
  const region = getRegionProfile(state);
  const countrySuffix = region.countryName ? `, ${region.countryName}` : '';
  const cityObj = (state?.cities || []).find((c) => c.id === day?.cityId);
  const cityFallbackCoord = getCityCoord(cityObj || { name: day?.city }, state);

  if (
    stop.customCoords &&
    typeof stop.customCoords.lat === 'number' &&
    typeof stop.customCoords.lng === 'number'
  ) {
    return {
      query: `${stop.title || day.city}, ${stop.areaLabel || day.city}${countrySuffix}`,
      coords: stop.customCoords,
    };
  }

  if (stop.venueId && VENUES_BY_ID[stop.venueId]) {
    const v = VENUES_BY_ID[stop.venueId];
    return {
      query: `${v.name}, ${v.city}${countrySuffix}`,
      coords: LOCATION_COORDS[v.id] || cityFallbackCoord,
    };
  }
  if (stop.anchor === 'arrival') {
    const hub =
      TRANSPORT_HUBS.find((h) => h.id === state?.arrivalHub?.hubId) || TRANSPORT_HUBS[0];
    return {
      query: `${hub.name}, ${hub.city}`,
      coords: LOCATION_COORDS[hub.id] || region.defaultCoords || LOCATION_COORDS.edi,
    };
  }
  if (stop.anchor === 'departure') {
    const hub =
      TRANSPORT_HUBS.find((h) => h.id === state?.departureHub?.hubId) || TRANSPORT_HUBS[0];
    return {
      query: `${hub.name}, ${hub.city}`,
      coords: LOCATION_COORDS[hub.id] || region.defaultCoords || LOCATION_COORDS.edi,
    };
  }
  if (
    stop.anchor === 'luggage' ||
    stop.anchor === 'checkin' ||
    stop.anchor === 'nap' ||
    stop.anchor === 'rest'
  ) {
    const hotel = getHotelById(cityObj?.hotelId, state);
    const hotelCoord =
      (hotel?.coords &&
        typeof hotel.coords.lat === 'number' &&
        typeof hotel.coords.lng === 'number' &&
        hotel.coords) ||
      (hotel?.id && LOCATION_COORDS[hotel.id]) ||
      cityFallbackCoord;
    return {
      query: hotel
        ? `${hotel.name}, ${hotel.city || day.city}${countrySuffix}`
        : `${day.city}${countrySuffix}`,
      coords: hotelCoord,
    };
  }
  return {
    query: `${stop.title || day.city}, ${day.city}${countrySuffix}`,
    coords: cityFallbackCoord,
  };
};

/**
 * Computes transit mode, duration, distance, and impossible-gap alerts between two stops.
 */
export const computeInterStopTransit = (stopA, stopB, day, state) => {
  if (!stopA || !stopB || stopA.skipped || stopB.skipped) return null;

  const endA = toMins(stopA.startTime) + (stopA.durationMins || 60);
  const startB = toMins(stopB.startTime);
  const availableMins = startB - endA;
  const mobilityOn = Boolean(state.careAddOns?.mobility?.enabled);

  if (stopA.anchor === 'arrival' && stopB.anchor === 'luggage') {
    const transferM = Number(state.arrivalHub.transferMins) || 30;
    const isImpossible = availableMins < 0;
    return {
      mode: 'transfer',
      mins: transferM,
      distanceMiles: 7.8,
      label: `Airport transfer included (${transferM}m Tram / Uber)`,
      availableMins,
      isImpossible,
      recommendedStartTime: fromMins(endA + 10),
      mapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
        getStopLocationMeta(stopA, day, state).query
      )}&destination=${encodeURIComponent(
        getStopLocationMeta(stopB, day, state).query
      )}&travelmode=transit`,
      showUber: true,
    };
  }

  const locA = getStopLocationMeta(stopA, day, state);
  const locB = getStopLocationMeta(stopB, day, state);
  const straightMiles = haversineMiles(locA.coords, locB.coords);
  const routeMiles = Number(Math.max(0.05, straightMiles * 1.25).toFixed(1));
  const walkThreshold = mobilityOn ? 0.45 : 1.25;

  let mode = 'walk';
  let mins = 5;
  if (straightMiles < 0.06) {
    mode = 'walk';
    mins = mobilityOn ? 5 : 3;
  } else if (
    routeMiles <= walkThreshold &&
    day.city !== 'Isle of Skye' &&
    stopB.anchor !== 'departure'
  ) {
    mode = 'walk';
    const paceMph = mobilityOn ? 1.9 : 2.6;
    mins = Math.max(4, Math.round((routeMiles / paceMph) * 60));
  } else {
    mode = 'drive';
    const avgMph = day.city === 'Edinburgh' ? 19 : 36;
    mins = Math.max(8, Math.round((routeMiles / avgMph) * 60) + 4);
  }

  const isImpossible = availableMins < mins;
  const recommendedStartMins = Math.ceil((endA + mins + 5) / 5) * 5;

  return {
    mode,
    mins,
    distanceMiles: routeMiles,
    label:
      mode === 'walk'
        ? `${mins} min ${mobilityOn ? 'gentle walk' : 'walk'} · ${routeMiles} mi`
        : `${mins} min ${mobilityOn ? 'car / taxi' : 'drive'} · ${routeMiles} mi`,
    availableMins,
    isImpossible,
    recommendedStartTime: fromMins(Math.min(22 * 60 + 45, recommendedStartMins)),
    mapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      locA.query
    )}&destination=${encodeURIComponent(locB.query)}&travelmode=${
      mode === 'walk' ? 'walking' : 'driving'
    }`,
    showUber: mode === 'drive' || mobilityOn || routeMiles >= 0.9,
  };
};

// ============================================================================
// AI ROUTE OPTIMIZER #1 — MULTI-CITY TRIP LOOP OPTIMIZER
// ============================================================================
const computeTripLoopMiles = (overnightCities, startCoord, endCoord, state) => {
  if (!overnightCities.length) return 0;
  let total = 0;
  let prev = startCoord;
  overnightCities.forEach((c) => {
    const pt = getCityCoord(c, state);
    total += haversineMiles(prev, pt) * 1.28;
    prev = pt;
  });
  total += haversineMiles(prev, endCoord) * 1.28;
  return Math.round(total);
};

const buildPermutations = (arr) => {
  if (arr.length <= 1) return [arr];
  const out = [];
  for (let i = 0; i < arr.length; i += 1) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    buildPermutations(rest).forEach((perm) => out.push([arr[i], ...perm]));
  }
  return out;
};

export const optimizeTripRouteOrder = (state) => {
  const allCities = state.cities || [];
  const overnight = allCities.filter((c) => (Number(c.nights) || 0) > 0);
  const finales = allCities.filter((c) => (Number(c.nights) || 0) === 0);

  const arrCoord =
    LOCATION_COORDS[state.arrivalHub?.hubId] || LOCATION_COORDS.edi;
  const depCoord =
    LOCATION_COORDS[state.departureHub?.hubId] || LOCATION_COORDS.edi;

  const beforeMiles = computeTripLoopMiles(overnight, arrCoord, depCoord, state);

  if (overnight.length <= 2) {
    return {
      nextCities: allCities,
      nextDays: state.days,
      beforeMiles,
      afterMiles: beforeMiles,
      savedMiles: 0,
      savedMins: 0,
      changed: false,
      routeNames: overnight.map((c) => c.city || c.name),
    };
  }

  const arrHub = TRANSPORT_HUBS.find((h) => h.id === state.arrivalHub?.hubId);
  const firstMatchesArrival =
    arrHub &&
    (overnight[0].city || overnight[0].name).toLowerCase() ===
      arrHub.city.toLowerCase();

  let bestOrder = [...overnight];
  let bestMiles = beforeMiles;

  const evalPool = (fixedPrefix, freeCities) => {
    if (freeCities.length <= 7) {
      const perms = buildPermutations(freeCities);
      perms.forEach((p) => {
        const candidate = [...fixedPrefix, ...p];
        const dist = computeTripLoopMiles(candidate, arrCoord, depCoord, state);
        if (dist < bestMiles) {
          bestMiles = dist;
          bestOrder = candidate;
        }
      });
    } else {
      const remaining = [...freeCities];
      const built = [...fixedPrefix];
      let curCoord = built.length
        ? getCityCoord(built[built.length - 1], state)
        : arrCoord;
      while (remaining.length) {
        let bestIdx = 0;
        let minD = Infinity;
        remaining.forEach((c, idx) => {
          const d = haversineMiles(curCoord, getCityCoord(c, state));
          if (d < minD) {
            minD = d;
            bestIdx = idx;
          }
        });
        const [picked] = remaining.splice(bestIdx, 1);
        built.push(picked);
        curCoord = getCityCoord(picked, state);
      }
      const dist = computeTripLoopMiles(built, arrCoord, depCoord, state);
      if (dist < bestMiles) {
        bestMiles = dist;
        bestOrder = built;
      }
    }
  };

  if (firstMatchesArrival) {
    evalPool([overnight[0]], overnight.slice(1));
  } else {
    evalPool([], overnight);
  }

  const nextCities = [...bestOrder, ...finales];
  const orderChanged = nextCities.some((c, i) => c.id !== allCities[i]?.id);

  const orderedDays = [];
  nextCities.forEach((c) => {
    (state.days || []).forEach((d) => {
      if (d.cityId === c.id) orderedDays.push(d);
    });
  });
  (state.days || []).forEach((d) => {
    if (!orderedDays.some((od) => od.id === d.id)) orderedDays.push(d);
  });

  const nextDays = orderedDays.map((d, idx) => ({
    ...d,
    dayNum: idx + 1,
    date: addDaysISO(state.startDate, idx),
  }));

  const savedMiles = Math.max(0, beforeMiles - bestMiles);
  const savedMins = Math.round((savedMiles / 42) * 60);

  return {
    nextCities,
    nextDays,
    beforeMiles,
    afterMiles: bestMiles,
    savedMiles,
    savedMins,
    changed: orderChanged && savedMiles > 0,
    routeNames: bestOrder.map((c) => c.city || c.name),
  };
};

// ============================================================================
// AI ROUTE OPTIMIZER #2 — DAILY ITINERARY STOP OPTIMIZER
// ============================================================================
const measureDayRouteMetrics = (stops, day, state) => {
  const active = sortByStartMins((stops || []).filter((s) => !s.skipped));
  let totalMiles = 0;
  let totalTransitMins = 0;
  let conflicts = 0;

  for (let i = 0; i < active.length; i += 1) {
    const s = active[i];
    const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
    const guards = evaluateGuardrails(s, v, day.date, state.startDate);
    if (guards.some((g) => g.type === 'hours')) conflicts += 1;

    if (i < active.length - 1) {
      const tr = computeInterStopTransit(s, active[i + 1], day, state);
      if (tr) {
        totalMiles += tr.distanceMiles || 0;
        totalTransitMins += tr.mins || 0;
        if (tr.isImpossible) conflicts += 1;
      }
    }
  }

  return {
    totalMiles: Number(totalMiles.toFixed(1)),
    totalTransitMins,
    conflicts,
  };
};

export const optimizeDayRoute = (day, state) => {
  const originalStops = sortByStartMins(day.stops || []);
  const before = measureDayRouteMetrics(originalStops, day, state);

  const skippedStops = originalStops.filter((s) => s.skipped);
  const activeStops = originalStops.filter((s) => !s.skipped);

  const isEveningDinner = (s) => {
    const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
    return !s.anchor && v?.category === 'Dining' && toMins(s.startTime) >= 17 * 60 + 30;
  };

  const fixedStops = sortByStartMins(
    activeStops.filter((s) => Boolean(s.anchor) || isEveningDinner(s))
  );
  const flexStops = activeStops.filter((s) => !s.anchor && !isEveningDinner(s));

  if (flexStops.length === 0) {
    return {
      nextStops: originalStops,
      beforeMiles: before.totalMiles,
      afterMiles: before.totalMiles,
      savedMiles: 0,
      savedMins: 0,
      fixedConflictsCount: 0,
      changed: false,
    };
  }

  const cityObj = (state.cities || []).find((c) => c.id === day.cityId);
  const baseHotel = getHotelById(cityObj?.hotelId, state);
  let startOriginCoord =
    (baseHotel?.coords &&
      typeof baseHotel.coords.lat === 'number' &&
      baseHotel.coords) ||
    (baseHotel && LOCATION_COORDS[baseHotel.id]) ||
    getCityCoord(cityObj || { name: day.city }, state);

  const morningAnchor = fixedStops.find(
    (s) => s.anchor === 'luggage' || s.anchor === 'arrival'
  );
  if (morningAnchor) {
    startOriginCoord = getStopLocationMeta(morningAnchor, day, state).coords;
  }

  const pool = [...flexStops];
  const orderedFlex = [];
  let curCoord = startOriginCoord;

  const calcFlexPathMiles = (seq) => {
    let dist = 0;
    let prev = startOriginCoord;
    seq.forEach((s) => {
      const pt = getStopLocationMeta(s, day, state).coords;
      dist += haversineMiles(prev, pt);
      prev = pt;
    });
    const endFixed = fixedStops[fixedStops.length - 1];
    if (endFixed) {
      dist += haversineMiles(prev, getStopLocationMeta(endFixed, day, state).coords) * 0.5;
    }
    return dist;
  };

  if (pool.length <= 6) {
    let bestSeq = [...pool];
    let bestDist = Infinity;
    const perms = buildPermutations(pool);
    perms.forEach((seq) => {
      const firstVenue = seq[0]?.venueId ? VENUES_BY_ID[seq[0].venueId] : null;
      const lunchPenalty =
        seq.length >= 2 &&
        firstVenue?.category === 'Dining' &&
        !firstVenue.tags?.includes('Coffee')
          ? 0.45
          : 0;
      const d = calcFlexPathMiles(seq) + lunchPenalty;
      if (d < bestDist) {
        bestDist = d;
        bestSeq = seq;
      }
    });
    orderedFlex.push(...bestSeq);
  } else {
    while (pool.length) {
      let bestIdx = 0;
      let bestD = Infinity;
      pool.forEach((s, idx) => {
        const pt = getStopLocationMeta(s, day, state).coords;
        const d = haversineMiles(curCoord, pt);
        if (d < bestD) {
          bestD = d;
          bestIdx = idx;
        }
      });
      const [picked] = pool.splice(bestIdx, 1);
      orderedFlex.push(picked);
      curCoord = getStopLocationMeta(picked, day, state).coords;
    }
  }

  const earliestFlexOrig = Math.min(...flexStops.map((s) => toMins(s.startTime)));
  let cursor = Math.max(9 * 60, Math.min(10 * 60 + 30, earliestFlexOrig));

  const earlyAnchors = fixedStops.filter(
    (s) => s.anchor === 'arrival' || s.anchor === 'luggage'
  );
  if (earlyAnchors.length > 0) {
    const lastEarly = earlyAnchors[earlyAnchors.length - 1];
    cursor = Math.max(
      cursor,
      toMins(lastEarly.startTime) + (lastEarly.durationMins || 30) + 15
    );
  }

  const blockingFixed = fixedStops.filter(
    (s) =>
      s.anchor === 'nap' ||
      s.anchor === 'rest' ||
      s.anchor === 'checkin' ||
      s.anchor === 'departure'
  );

  const scheduledFlex = [];
  let prevPlaced = earlyAnchors[earlyAnchors.length - 1] || null;

  orderedFlex.forEach((stop) => {
    const venue = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
    const dur = stop.durationMins || venue?.durationMins || 75;

    if (prevPlaced) {
      const tr = computeInterStopTransit(
        { ...prevPlaced, startTime: prevPlaced.startTime },
        { ...stop, startTime: fromMins(cursor) },
        day,
        state
      );
      if (tr) {
        const prevEnd = toMins(prevPlaced.startTime) + (prevPlaced.durationMins || 60);
        cursor = Math.max(cursor, prevEnd + tr.mins + 10);
      }
    }

    if (typeof venue?.openMins === 'number' && cursor < venue.openMins) {
      cursor = venue.openMins;
    }

    cursor = Math.ceil(cursor / 5) * 5;

    for (let pass = 0; pass < 3; pass += 1) {
      const collision = blockingFixed.find((blk) => {
        if (blk.anchor === 'departure') return false;
        const bStart = toMins(blk.startTime);
        const bEnd = bStart + (blk.durationMins || 60);
        return cursor < bEnd && cursor + dur > bStart;
      });
      if (collision) {
        cursor =
          Math.ceil(
            (toMins(collision.startTime) + (collision.durationMins || 60) + 15) / 5
          ) * 5;
      } else {
        break;
      }
    }

    const depAnchor = blockingFixed.find((b) => b.anchor === 'departure');
    if (depAnchor) {
      const depStart = toMins(depAnchor.startTime);
      if (cursor + dur > depStart - 15) {
        cursor = Math.max(9 * 60, depStart - dur - 20);
      }
    }

    const placed = { ...stop, startTime: fromMins(cursor) };
    scheduledFlex.push(placed);
    prevPlaced = placed;
    cursor += dur + 15;
  });

  const nextStops = sortByStartMins([...fixedStops, ...scheduledFlex, ...skippedStops]);
  const after = measureDayRouteMetrics(nextStops, day, state);

  const savedMiles = Number(Math.max(0, before.totalMiles - after.totalMiles).toFixed(1));
  const savedMins = Math.max(0, before.totalTransitMins - after.totalTransitMins);
  const fixedConflictsCount = Math.max(0, before.conflicts - after.conflicts);
  const changed = nextStops.some(
    (s, i) =>
      s.id !== originalStops[i]?.id || s.startTime !== originalStops[i]?.startTime
  );

  return {
    nextStops,
    beforeMiles: before.totalMiles,
    afterMiles: after.totalMiles,
    savedMiles,
    savedMins,
    fixedConflictsCount,
    changed,
  };
};

/**
 * Live "Domino Rescheduler": ripples downstream stop times while protecting anchors & rests.
 */
export const computeDominoRipple = (day, fromStopIndex, deltaMins) => {
  const sorted = sortByStartMins(day.stops);
  const risks = [];
  let shiftedCount = 0;

  const departureAnchor = sorted.find((s) => s.anchor === 'departure');
  const restAnchor = sorted.find((s) => s.anchor === 'nap' || s.anchor === 'rest');

  const nextStops = sorted.map((stop, idx) => {
    if (idx < fromStopIndex || stop.skipped) return stop;
    if (stop.anchor === 'departure' || stop.anchor === 'nap' || stop.anchor === 'rest') {
      return stop;
    }

    const newStart = toMins(stop.startTime) + deltaMins;
    const newEnd = newStart + (stop.durationMins || 60);
    shiftedCount += 1;

    const venue = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
    const stopName = venue?.name || stop.title || 'Stop';

    if (departureAnchor) {
      const depStart = toMins(departureAnchor.startTime);
      if (newEnd > depStart - 15) {
        risks.push({
          severity: 'high',
          stopId: stop.id,
          message: `"${stopName}" now runs until ${formatTime12(
            fromMins(newEnd)
          )}, colliding with your ${formatTime12(departureAnchor.startTime)} Departure Check-In.`,
          action: 'trim_for_departure',
        });
      }
    }

    if (restAnchor) {
      const restStart = toMins(restAnchor.startTime);
      const restEnd = restStart + (restAnchor.durationMins || 60);
      if (newStart < restEnd && newEnd > restStart) {
        risks.push({
          severity: 'medium',
          stopId: stop.id,
          message: `"${stopName}" overlaps your pinned Rest/Nap window (${formatTime12(
            restAnchor.startTime
          )}).`,
          action: 'push_after_nap',
        });
      }
    }

    if (venue?.closeMins && newEnd > venue.closeMins) {
      risks.push({
        severity: 'medium',
        stopId: stop.id,
        message: `"${stopName}" would end past ${formatTime12(fromMins(venue.closeMins))} closing.`,
        action: 'shorten_stop',
      });
    }

    return { ...stop, startTime: fromMins(newStart) };
  });

  return { nextStops: sortByStartMins(nextStops), risks, shiftedCount };
};

/**
 * 1-Click Rain-Safe Plan B: swaps outdoor sightseeing/nature stops indoors.
 */
export const buildRainSafeDay = (day, state = null) => {
  const pack = getDestinationPack(state?.destinationId || 'scotland');
  const usedIds = new Set(day.stops.map((s) => s.venueId).filter(Boolean));
  const indoorPool = (pack.venues || VENUES).filter(
    (v) => v.city === day.city && v.indoor && v.category !== 'Dining' && !usedIds.has(v.id)
  );

  let poolIdx = 0;
  let swappedCount = 0;
  const swapNames = [];

  const nextStops = day.stops.map((stop) => {
    if (stop.anchor || !stop.venueId) return stop;
    const cur = VENUES_BY_ID[stop.venueId];
    if (!cur || cur.indoor || cur.category === 'Dining') return stop;
    const replacement = indoorPool[poolIdx];
    if (!replacement) return stop;

    poolIdx += 1;
    swappedCount += 1;
    swapNames.push(`${cur.name} → ${replacement.name}`);
    return {
      ...stop,
      venueId: replacement.id,
      durationMins: replacement.durationMins,
      rainSwappedFrom: cur.name,
    };
  });

  return { nextStops, swappedCount, swapNames };
};

/**
 * 1-Click Day-1 Jet-Lag Gentle Plan tailored to active Care Add-Ons & Custom Stays.
 */
export const buildJetLagDay1 = (day, arrivalHub, hotel, careAddOns = {}) => {
  const hub = TRANSPORT_HUBS.find((h) => h.id === arrivalHub.hubId) || TRANSPORT_HUBS[0];
  const landMins = toMins(arrivalHub.landingTime || '08:15');
  const arrivalDur =
    (Number(arrivalHub.customsMins) || 45) + (Number(arrivalHub.transferMins) || 30);
  const luggageStart = fromMins(landMins + arrivalDur + 10);
  const coffeeStart = fromMins(landMins + arrivalDur + 45);
  const gentleWalkStart = fromMins(landMins + arrivalDur + 105);
  const lunchStart = fromMins(
    Math.min(
      toMins(arrivalHub.hotelCheckInTime || '15:00') - 95,
      landMins + arrivalDur + 195
    )
  );
  const checkInTime = arrivalHub.hotelCheckInTime || '15:00';
  const hotelName = hotel?.name || 'Your Day-1 Hotel';

  const extraCheckInNotes = [];
  if (careAddOns?.infant?.enabled) {
    extraCheckInNotes.push(`confirm crib setup for ${careAddOns.infant.name}`);
  }
  if (careAddOns?.mobility?.enabled) {
    extraCheckInNotes.push('confirm step-free room & bell-desk luggage delivery');
  }
  if (careAddOns?.pet?.enabled) {
    extraCheckInNotes.push(`set up pet bed & water bowl for ${careAddOns.pet.petName}`);
  }

  const gentleStops = [
    {
      id: 's_arr',
      anchor: 'arrival',
      title: `Arrive ${hub.name} (${hub.code}) · ${arrivalHub.carrierRef || 'Inbound'}`,
      startTime: arrivalHub.landingTime || '08:15',
      durationMins: arrivalDur,
      costUSD: 0,
      note: `Border & baggage (${arrivalHub.customsMins}m) + City transfer (${arrivalHub.transferMins}m).`,
    },
    {
      id: 's_lug',
      anchor: 'luggage',
      title: `Bell-Desk Luggage Drop at ${hotelName}`,
      startTime: luggageStart,
      durationMins: 25,
      costUSD: 0,
      note: `Store luggage ahead of ${formatTime12(checkInTime)} room check-in.`,
    },
    { id: 's_jl_coffee', venueId: 'ed_cairngorm', startTime: coffeeStart, durationMins: 45 },
    { id: 's_jl_gallery', venueId: 'ed_gallery', startTime: gentleWalkStart, durationMins: 75 },
    { id: 's_jl_lunch', venueId: 'ed_dishoom', startTime: lunchStart, durationMins: 75 },
    {
      id: 's_chk',
      anchor: 'checkin',
      title: `Hotel Check-In & Jet-Lag Reset (${hotelName})`,
      startTime: checkInTime,
      durationMins: 105,
      costUSD: 0,
      note:
        extraCheckInNotes.length > 0
          ? `Unpack, ${extraCheckInNotes.join(' & ')}, and rest before dinner.`
          : 'Unpack, shower, and rest before an easy evening dinner.',
    },
    { id: 's_jl_dinner', venueId: 'ed_witchery', startTime: '18:30', durationMins: 105 },
  ];

  return sortByStartMins(gentleStops);
};

/**
 * Context-aware Discover & Add Stops engine scoring unused venues across all 6 Add-Ons.
 */
export const buildDaySuggestions = (day, travelers, careAddOns = {}, destinationId = 'scotland') => {
  const pack = getDestinationPack(destinationId);
  const infantOn = Boolean(careAddOns?.infant?.enabled);
  const mobilityOn = Boolean(careAddOns?.mobility?.enabled);
  const petOn = Boolean(careAddOns?.pet?.enabled);
  const photoOn = Boolean(careAddOns?.photo?.enabled);

  const usedIds = new Set(day.stops.map((s) => s.venueId).filter(Boolean));
  const sorted = sortByStartMins(day.stops.filter((s) => !s.skipped));
  const gaps = [];

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const endA = toMins(sorted[i].startTime) + (sorted[i].durationMins || 60);
    const startB = toMins(sorted[i + 1].startTime);
    if (startB - endA >= 65) {
      gaps.push({ start: fromMins(endA + 15), durationMins: startB - endA - 20 });
    }
  }

  const hasLunch = sorted.some((s) => {
    const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
    const m = toMins(s.startTime);
    return v?.category === 'Dining' && m >= 11 * 60 + 30 && m <= 14 * 60 + 30;
  });

  const hasDinner = sorted.some((s) => {
    const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
    const m = toMins(s.startTime);
    return v?.category === 'Dining' && m >= 17 * 60 + 30;
  });

  const groupInterests = new Set(
    travelers.flatMap((t) => [...(t.interests || []), ...(t.foodGenres || [])])
  );
  const isRainy = day.weather.rainChance >= 50;

  const suggestions = (pack.venues || VENUES)
    .filter((v) => v.city === day.city && !usedIds.has(v.id))
    .map((v) => {
      const extra = (pack.venueExtraMeta || VENUE_EXTRA_META)[v.id] || {};
      let score = 68;
      const reasons = [];
      const matchedInterests = (v.tags || []).filter((t) => groupInterests.has(t));

      if (matchedInterests.length > 0) {
        score += matchedInterests.length * 7;
        reasons.push(`Matches ${matchedInterests.slice(0, 2).join(' & ')}`);
      }
      if (isRainy && v.indoor) {
        score += 12;
        reasons.push('Rain-Safe Indoor');
      }
      if (infantOn && v.babyFriendly) {
        score += 8;
        reasons.push(`${careAddOns.infant.name} Friendly`);
      }
      if (mobilityOn) {
        if (v.stepFree) {
          score += 14;
          reasons.push(`Step-Free (${v.terrain})`);
        } else if (v.terrain?.includes('Steep')) {
          score -= 18;
          reasons.push('Challenging Terrain');
        }
      }
      if (petOn) {
        if (extra.petFriendly) {
          score += 10;
          reasons.push(`Dog-Friendly (${careAddOns.pet.petName})`);
        } else {
          score -= 12;
        }
      }
      if (photoOn && extra.droneAllowed) {
        score += 8;
        reasons.push('Drone-Permitted (UK CAA)');
      }

      let suggestedTime = gaps[0]?.start || (sorted.length === 0 ? '10:00' : '15:30');
      if (v.category === 'Dining' && !hasLunch) {
        suggestedTime = '12:30';
        score += 10;
        reasons.push('Fills Open Lunch Slot');
      } else if (v.category === 'Dining' && !hasDinner) {
        suggestedTime = '18:30';
        score += 10;
        reasons.push('Fills Open Dinner Slot');
      } else if (gaps[0]) {
        reasons.push(`Fits ${formatTime12(gaps[0].start)} Gap`);
      }

      return {
        venue: v,
        matchScore: Math.max(35, Math.min(99, score)),
        reasons,
        suggestedTime,
      };
    });

  return {
    gaps,
    missingLunch: !hasLunch,
    missingDinner: !hasDinner,
    suggestions: suggestions.sort((a, b) => b.matchScore - a.matchScore),
  };
};

/**
 * Auto-generates Smart Packing List & Pre-Trip Countdown across ALL 6 Optional Plug-In Add-Ons
 * using `regionProfile` for entry documents & country names!
 */
export const buildSmartPackingAndCountdown = (state) => {
  const region = getRegionProfile(state);
  const care = state.careAddOns || {};
  const infantOn = Boolean(care.infant?.enabled);
  const mobilityOn = Boolean(care.mobility?.enabled);
  const petOn = Boolean(care.pet?.enabled);
  const dietaryOn = Boolean(care.dietary?.enabled);
  const evOn = Boolean(care.ev?.enabled);
  const photoOn = Boolean(care.photo?.enabled);

  const hasSkye = state.days.some((d) => d.city === 'Isle of Skye');
  const hasRain = state.days.some((d) => d.weather.rainChance >= 50);
  const hasHike = state.days.some((d) =>
    d.stops.some((s) => VENUES_BY_ID[s.venueId]?.tags?.includes('Hiking'))
  );
  const hasFineDining = state.days.some((d) =>
    d.stops.some((s) => VENUES_BY_ID[s.venueId]?.tags?.includes('Fine Dining'))
  );

  const packingItems = [
    {
      id: 'pk_passports',
      cat: 'Docs & Tech',
      label: 'Passports (valid 6+ mos) & printed hotel/car codes',
      reason: 'International travel',
    },
    {
      id: 'pk_eta',
      cat: 'Docs & Tech',
      label: `${region.entryDocName} confirmation & digital travel authorization`,
      reason: `Mandatory for ${region.countryName} entry`,
    },
    {
      id: 'pk_adapters',
      cat: 'Docs & Tech',
      label: '2x UK Type G Power Adapters + USB-C multi-charger',
      reason: 'UK 3-pin sockets',
    },
    {
      id: 'pk_esim',
      cat: 'Docs & Tech',
      label: 'Activate travel eSIM (Airalo / Holafly) + Offline Emergency HTML Sheet',
      reason: 'Rural cell dead zones',
    },
    {
      id: 'pk_license',
      cat: 'Docs & Tech',
      label: "Driver's License & zero-FX credit card for car rental",
      reason: `${region.countryName} road trip`,
    },
  ];

  if (hasRain) {
    packingItems.push(
      {
        id: 'pk_rainjacket',
        cat: 'Weather & Trail',
        label: 'Packable waterproof shell jackets (hooded)',
        reason: `Rain forecast on ${region.countryName} days`,
      },
      {
        id: 'pk_umbrella',
        cat: 'Weather & Trail',
        label: 'Windproof compact travel umbrella + dry-bag pouch',
        reason: 'Coastal & Highland gusts',
      }
    );
  }
  if (hasHike || hasSkye) {
    packingItems.push(
      {
        id: 'pk_boots',
        cat: 'Weather & Trail',
        label: 'Waterproof supportive walking/hiking shoes & merino socks',
        reason: 'Highlands & Isle of Skye',
      },
      {
        id: 'pk_midge',
        cat: 'Weather & Trail',
        label: 'Smidge insect repellent (Highland midge protection)',
        reason: 'Isle of Skye in summer',
      }
    );
  }
  if (hasFineDining) {
    packingItems.push({
      id: 'pk_dining',
      cat: 'Apparel',
      label: 'Smart-casual evening outfits & closed-toe shoes',
      reason: 'Upscale dining reservations',
    });
  }

  if (mobilityOn) {
    const mobLabel = care.mobility.label || 'Mobility Care';
    packingItems.push(
      {
        id: 'pk_mob_meds',
        cat: `${mobLabel} Add-On`,
        label: 'Carry-on prescription meds (original bottles) + physician summary',
        reason: 'Never pack critical meds in checked bags',
      },
      {
        id: 'pk_mob_aid',
        cat: `${mobLabel} Add-On`,
        label: care.mobility.wheelchairNeeded
          ? 'Mobility aid gate-check tag, battery spec sheet & tire repair kit'
          : 'Foldable walking cane / trekking pole & slip-resistant shoes',
        reason: 'Damp stone & uneven paths',
      },
      {
        id: 'pk_mob_badge',
        cat: `${mobLabel} Add-On`,
        label: 'Disabled Parking Placard / Blue Badge + travel insurance hotline',
        reason: 'Priority accessible parking bays',
      }
    );
  }

  if (infantOn) {
    const babyName = care.infant.name || 'Baby';
    packingItems.push(
      {
        id: 'pk_baby_seat',
        cat: `${babyName} Care Add-On`,
        label: 'Confirm ISOFIX rear-facing car seat with rental agency',
        reason: 'Road trip safety',
      },
      {
        id: 'pk_baby_carrier',
        cat: `${babyName} Care Add-On`,
        label: 'Ergonomic baby carrier + travel stroller rain cover',
        reason: 'Historic cobbles & castle steps',
      },
      {
        id: 'pk_baby_sleep',
        cat: `${babyName} Care Add-On`,
        label: 'Portable sound machine, sleep sack & feeding kit',
        reason: `Smooth ${formatTime12(care.infant.napTime)} hotel naps`,
      }
    );
  }

  if (petOn) {
    const pName = care.pet.petName || 'Pet';
    packingItems.push(
      {
        id: 'pk_pet_docs',
        cat: `Pet Travel Add-On (${pName})`,
        label: 'Pet microchip certificate, rabies vaccination & UK Animal Health Certificate',
        reason: 'Border & hotel check-in',
      },
      {
        id: 'pk_pet_lead',
        cat: `Pet Travel Add-On (${pName})`,
        label: 'Short non-retractable lead (mandatory near Highland sheep), collapsible bowl & towel',
        reason: 'Trails & dog-friendly pubs',
      }
    );
  }

  if (dietaryOn) {
    packingItems.push(
      {
        id: 'pk_diet_meds',
        cat: 'Dietary & Allergy Add-On',
        label: '2x EpiPens / antihistamines + safe travel snacks in carry-on',
        reason: `Active profile: ${(care.dietary.allergies || []).join(', ')}`,
      },
      {
        id: 'pk_diet_card',
        cat: 'Dietary & Allergy Add-On',
        label: 'Save offline screenshot of Roamly Translated Chef Allergy Card',
        reason: 'Zero-signal rural dining',
      }
    );
  }

  if (evOn) {
    packingItems.push(
      {
        id: 'pk_ev_apps',
        cat: 'EV Road-Trip Add-On',
        label: 'Install ChargePlace Scotland, Ionity & Electroverse RFID card before departure',
        reason: 'Highlands & Skye rapid chargers',
      },
      {
        id: 'pk_ev_cable',
        cat: 'EV Road-Trip Add-On',
        label: 'Verify Type 2 destination cable is inside rental EV trunk at pickup',
        reason: 'Overnight hotel charging',
      }
    );
  }

  if (photoOn) {
    packingItems.push(
      {
        id: 'pk_photo_kit',
        cat: 'Photography & Drone Add-On',
        label: 'Rain sleeve for camera, microfiber cloths, ND filter & travel tripod',
        reason: 'Showers & long-exposure waterfalls',
      },
      {
        id: 'pk_photo_drone',
        cat: 'Photography & Drone Add-On',
        label: 'UK CAA Operator ID sticker + Flyer ID PDF & spare LiPo fire-safe battery bag',
        reason: 'Drone compliance & airport security',
      }
    );
  }

  (state.customPackingItems || []).forEach((item) => {
    packingItems.push({
      id: item.id,
      cat: 'Custom Items',
      label: item.label,
      reason: 'Added by you',
    });
  });

  const countdownItems = [
    {
      id: 'cd_eta',
      leadDays: 30,
      dueDate: addDaysISO(state.startDate, -30),
      title: `Apply for ${region.entryDocName} for all travelers`,
      category: 'Entry Requirement',
      urgent: true,
    },
    {
      id: 'cd_car',
      leadDays: 45,
      dueDate: addDaysISO(state.startDate, -45),
      title: evOn
        ? `Confirm ${care.ev.vehicleModel || 'EV SUV'} + Type 2 Cable at arrival hub`
        : infantOn
        ? 'Lock Automatic SUV + Rear-Facing Infant Car Seat'
        : mobilityOn && care.mobility.wheelchairNeeded
        ? 'Confirm Accessible / Large-Trunk Automatic SUV for Mobility Aid'
        : 'Lock Automatic Hybrid SUV Rental',
      category: 'Car Rental',
      urgent: false,
    },
  ];

  if (mobilityOn) {
    countdownItems.push(
      {
        id: 'cd_mob_hotel',
        leadDays: 30,
        dueDate: addDaysISO(state.startDate, -30),
        title: 'Confirm step-free ground-floor / lift rooms & roll-in showers with hotels',
        category: 'Accessibility Add-On',
        urgent: true,
      },
      {
        id: 'cd_mob_airport',
        leadDays: 7,
        dueDate: addDaysISO(state.startDate, -7),
        title: 'Pre-book Airline & Airport Special Assistance (minimum 48h prior)',
        category: 'Accessibility Add-On',
        urgent: true,
      }
    );
  }

  if (petOn) {
    countdownItems.push({
      id: 'cd_pet_ahc',
      leadDays: 10,
      dueDate: addDaysISO(state.startDate, -10),
      title: `Vet appointment for ${care.pet.petName}'s UK Animal Health Certificate & tapeworm check`,
      category: 'Pet Travel Add-On',
      urgent: true,
    });
  }

  if (photoOn && care.photo.hasDrone) {
    countdownItems.push({
      id: 'cd_drone_caa',
      leadDays: 14,
      dueDate: addDaysISO(state.startDate, -14),
      title: 'Register UK CAA Drone Operator ID & Flyer ID online (£11.13)',
      category: 'Photo & Drone Add-On',
      urgent: false,
    });
  }

  const seenVenues = new Set();
  state.days.forEach((day) => {
    day.stops.forEach((stop) => {
      const v = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
      if (v && v.leadTimeDays >= 14 && !seenVenues.has(v.id)) {
        seenVenues.add(v.id);
        countdownItems.push({
          id: `cd_${v.id}`,
          leadDays: v.leadTimeDays,
          dueDate: addDaysISO(day.date || state.startDate, -v.leadTimeDays),
          title: `Reserve ${v.name} (Day ${day.dayNum})`,
          category: v.category,
          urgent: v.leadTimeDays >= 30,
        });
      }
    });
  });

  countdownItems.sort((a, b) => b.leadDays - a.leadDays);
  return { packingItems, countdownItems };
};

/**
 * Local intelligent Research Q+A assistant aware of all Roamly features & 6 Add-Ons.
 */
export const answerResearchQuestion = (query, state) => {
  const q = String(query || '').toLowerCase();
  const care = state.careAddOns || {};
  const region = getRegionProfile(state);

  if (q.includes('delay') || q.includes('uk261') || q.includes('eu261') || q.includes('refund') || q.includes('cancel')) {
    return 'Under UK261 / EU261, if your UK-bound or UK-departing flight arrives 3+ hours late for an airline-controllable reason, you may be owed £220–£520 per passenger—plus mandatory Duty of Care meals & hotel even for weather! Tap "Flight Delayed?" in the Co-Pilot button to calculate your exact claim and ripple Day 1 automatically.';
  }

  if (q.includes('drone') || q.includes('photo') || q.includes('camera') || q.includes('blue hour')) {
    return 'In Scotland, drones require a UK CAA Operator ID + Flyer ID. Historic Environment Scotland strictly bans drone takeoffs on castle grounds (Edinburgh Castle, Urquhart, Holyrood Park), while open Highland glens like Old Man of Storr and Sligachan allow responsible Open Category flights >50m from hikers. Enable the Photography & Drone Add-On in Group to see per-stop shooting angles & drone status!';
  }

  if (q.includes('ev') || q.includes('charg') || q.includes('electric') || q.includes('battery')) {
    return 'Driving an EV in the Highlands is smooth when you pre-plan rapid hubs: Pitlochry (150kW) on the A9 to Inverness, Kyle of Lochalsh (150kW) before crossing the Skye Bridge, and Tyndrum Ionity/Tesla (350kW) on the Glencoe return leg. Turn on the EV Road-Trip Add-On in Group to view live leg battery usage & hotel EV charger badges!';
  }

  if (q.includes('dog') || q.includes('pet') || q.includes('vet')) {
    return 'Scotland is wonderfully dog-friendly—most Highland pubs (like Seumas’ Bar & Scran & Scallie) and hotels (Kimpton Charlotte Square lets dogs stay free!) welcome pups. Keep dogs on short leads around Skye trails due to grazing sheep, and check the Offline Emergency Vault for 24/7 emergency vets per city.';
  }

  if (q.includes('allerg') || q.includes('diet') || q.includes('gluten') || q.includes('chef')) {
    return 'Edinburgh & Skye restaurants handle allergies exceptionally well (Dishoom even prints separate Vegan/GF/Dairy-Free menus). Open the Translated Chef Allergy Card from your Co-Pilot button or Group → Dietary Add-On to display a high-contrast allergen card in 5 languages!';
  }

  if (
    q.includes('wheelchair') ||
    q.includes('handicap') ||
    q.includes('elderly') ||
    q.includes('senior') ||
    q.includes('mobility') ||
    q.includes('accessible') ||
    q.includes('stairs')
  ) {
    return `Scotland is very workable for accessible & senior travel: 1) Book free Airline & EDI Airport Special Assistance 48h prior; 2) Edinburgh Tram, National Museum of Scotland, Scottish National Gallery, Culloden Battlefield, and Armadale Museum on Skye are 100% step-free; 3) At Edinburgh Castle, use the free Castle Mobility Shuttle from the Esplanade up to Crown Square. ${
      care.mobility?.enabled
        ? 'Your Accessibility & Senior Add-On is active — check Terrain Badges on every stop card for 1-click step-free swaps!'
        : 'Enable the Accessibility & Senior Mobility Add-On in Group for live Terrain Badges and 1-click accessible swaps.'
    }`;
  }

  if (q.includes('eta') || q.includes('passport') || q.includes('customs') || q.includes('visa')) {
    return `Every international traveler needs an approved ${region.entryDocName} before boarding. ${region.entryDocHint} For your trip starting ${formatDateShort(
      state.startDate
    )}, check the Group tab to verify 6-month passport validity for everyone.`;
  }

  if (q.includes('drive') || q.includes('skye') || q.includes('car') || q.includes('passing')) {
    return 'On Isle of Skye single-track roads, watch for diamond "Passing Place" signs: pull into a bay on your LEFT—or stop opposite one on your RIGHT (never cross onto the right shoulder). Let faster locals overtake from behind, and see the Cultural & Driving Etiquette Briefing on your Trip tab.';
  }

  if (q.includes('tip') || q.includes('currency') || q.includes('pound') || q.includes('cash')) {
    return `${region.tippingProTip} Open the Pocket Tip & FX Calculator anytime from your Co-Pilot menu!`;
  }

  if (q.includes('point') || q.includes('hotel') || q.includes('fhr') || q.includes('lounge') || q.includes('airbnb')) {
    return 'Compare Cash vs. Points inside Budget or Travel Hub → Hotels, or click "Swap Hotel" on any city to add your own Custom Airbnb / B&B / Boutique Stay! Your connected Priority Pass & Amex Platinum also unlock Plaza Premium (Gate 16) and Aspire Lounges at EDI.';
  }

  return `Great question for "${state.tripTitle}"! You have ${state.days.length} days starting ${formatDateShort(
    state.startDate
  )}. Try asking about UK261 flight delay rights, tipping & currency, EV charging on Skye, drone laws, wheelchair accessibility, dog-friendly pubs, or custom Airbnbs!`;
};