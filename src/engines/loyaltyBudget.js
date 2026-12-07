// ============================================================================
// Roamly v33 — Points vs. Cash Optimizer, Budget Engine & Expense Settlement
// File: src/engines/loyaltyBudget.js
// ============================================================================

import { HOTELS_BY_ID, VENUES_BY_ID } from '../data/catalog';

/**
 * Evaluates a hotel's Cash vs. Points value, cents-per-point (¢/pt) rating,
 * connected loyalty status, and redemption verdict.
 */
export const computeHotelLoyalty = (hotel, nights, connectedMap = {}) => {
  const safeNights = Math.max(1, Number(nights) || 1);
  const totalCash = (hotel?.nightlyUSD || 0) * safeNights;
  const totalPoints = (hotel?.pointsPerNight || 0) * safeNights;
  const cpp =
    totalPoints > 0 ? Number(((totalCash * 100) / totalPoints).toFixed(2)) : 0;
  const isConnected = Boolean(connectedMap[hotel?.partnerId]);
  const verdict =
    cpp >= 0.85
      ? 'Great Points Value'
      : cpp >= 0.65
      ? 'Balanced Value'
      : 'Pay Cash & Earn';

  return {
    totalCash,
    totalPoints,
    cpp,
    isConnected,
    verdict,
    perkValueUSD: hotel?.perkValueUSD || 0,
  };
};

/**
 * Computes full Estimated vs. Actual trip budget across lodging (Cash vs. Points),
 * activities, dining (accurately splitting Divide & Conquer parallel tracks),
 * confirmed wallet transport items, and unlocked elite/FHR perks.
 */
export const computeTripBudget = (state) => {
  const adults = Math.max(1, (state.travelers || []).length);
  const connectedMap = Object.fromEntries(
    (state.partners || []).map((p) => [p.id, Boolean(p.connected)])
  );

  // 1. Lodging Cash, Points & Elite Perks
  let lodgingCashUSD = 0;
  let totalPointsBurned = 0;
  let totalPerkValueUSD = 0;
  let cashSavedByPointsUSD = 0;

  const hotelBreakdowns = (state.cities || [])
    .filter((c) => (Number(c.nights) || 0) > 0)
    .map((cityObj) => {
      const hotel = HOTELS_BY_ID[cityObj.hotelId];
      if (!hotel) return null;
      const metrics = computeHotelLoyalty(hotel, cityObj.nights, connectedMap);
      const usingPoints = cityObj.payMode === 'points';

      if (usingPoints) {
        totalPointsBurned += metrics.totalPoints;
        cashSavedByPointsUSD += metrics.totalCash;
      } else {
        lodgingCashUSD += metrics.totalCash;
      }
      totalPerkValueUSD += metrics.perkValueUSD;

      return {
        cityId: cityObj.id,
        cityName: cityObj.name,
        nights: cityObj.nights,
        payMode: cityObj.payMode || 'cash',
        hotel,
        ...metrics,
      };
    })
    .filter(Boolean);

  // 2. Per-Day Estimated vs. Actual Spend
  let estActivitiesUSD = 0;
  let estDiningUSD = 0;

  const dayRows = (state.days || []).map((day) => {
    let dayEst = 0;
    (day.stops || []).forEach((stop) => {
      if (stop.skipped) return;
      const venue = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
      const unitCost =
        typeof stop.costUSD === 'number' ? stop.costUSD : venue?.costUSD || 0;

      if (stop.parallelTrack) {
        const primaryAdults = Math.max(
          1,
          (stop.parallelTrack.primaryTravelers || []).filter(
            (id) => id !== 'infant'
          ).length
        );
        const secondaryAdults = Math.max(
          0,
          (stop.parallelTrack.secondaryTravelers || []).filter(
            (id) => id !== 'infant'
          ).length
        );
        const primaryTotal = unitCost * primaryAdults;
        const secondaryTotal =
          (stop.parallelTrack.secondaryCostUSD || 0) * secondaryAdults;
        dayEst += primaryTotal + secondaryTotal;
        estActivitiesUSD += primaryTotal;
        estDiningUSD += secondaryTotal;
      } else {
        const stopTotal = unitCost * adults;
        dayEst += stopTotal;
        if (venue?.category === 'Dining') estDiningUSD += stopTotal;
        else estActivitiesUSD += stopTotal;
      }
    });

    const dayActual = (state.expenses || [])
      .filter((ex) => ex.dayId === day.id)
      .reduce((sum, ex) => sum + (Number(ex.amountUSD) || 0), 0);

    return {
      dayId: day.id,
      dayNum: day.dayNum,
      city: day.city,
      estimatedUSD: dayEst,
      actualUSD: dayActual,
      varianceUSD: dayActual - dayEst,
    };
  });

  // 3. Flights & Car Rental (from Wallet)
  const transportWalletUSD = (state.wallet || [])
    .filter(
      (w) =>
        w.title.toLowerCase().includes('united') ||
        w.title.toLowerCase().includes('flight') ||
        w.title.toLowerCase().includes('volvo') ||
        w.title.toLowerCase().includes('car') ||
        w.title.toLowerCase().includes('transfer')
    )
    .reduce((sum, w) => sum + (Number(w.costUSD) || 0), 0);

  const totalEstimatedCashUSD =
    lodgingCashUSD + estActivitiesUSD + estDiningUSD + transportWalletUSD;

  const totalActualLoggedUSD = (state.expenses || []).reduce(
    (sum, ex) => sum + (Number(ex.amountUSD) || 0),
    0
  );

  return {
    adults,
    lodgingCashUSD,
    estActivitiesUSD,
    estDiningUSD,
    transportWalletUSD,
    totalEstimatedCashUSD,
    perAdultEstimatedUSD: Math.round(totalEstimatedCashUSD / adults),
    totalPointsBurned,
    cashSavedByPointsUSD,
    totalPerkValueUSD,
    totalActualLoggedUSD,
    dayRows,
    hotelBreakdowns,
  };
};

/**
 * Calculates traveler balances from the Actual Spend Ledger and returns
 * the minimal list of "Who Owes Whom" settlement transfers.
 */
export const computeExpenseSettlement = (
  expenses = [],
  travelers = [],
  settledTransfers = {}
) => {
  const list =
    travelers.length > 0 ? travelers : [{ id: 't_alex', name: 'Alex' }];
  const paidMap = Object.fromEntries(list.map((t) => [t.id, 0]));
  const shareMap = Object.fromEntries(list.map((t) => [t.id, 0]));

  expenses.forEach((ex) => {
    const amt = Number(ex.amountUSD) || 0;
    if (amt <= 0) return;
    const payer = paidMap[ex.paidBy] !== undefined ? ex.paidBy : list[0].id;
    paidMap[payer] += amt;

    if (ex.splitMode === 'personal') {
      shareMap[payer] += amt;
    } else {
      const equalShare = amt / list.length;
      list.forEach((t) => {
        shareMap[t.id] += equalShare;
      });
    }
  });

  const balances = list.map((t) => ({
    id: t.id,
    name: t.name,
    paidUSD: Math.round(paidMap[t.id] * 100) / 100,
    shareUSD: Math.round(shareMap[t.id] * 100) / 100,
    netUSD: Math.round((paidMap[t.id] - shareMap[t.id]) * 100) / 100,
  }));

  // Greedy minimal settlement algorithm
  const debtors = balances
    .filter((b) => b.netUSD < -0.5)
    .map((b) => ({ ...b, rem: Math.abs(b.netUSD) }))
    .sort((a, b) => b.rem - a.rem);

  const creditors = balances
    .filter((b) => b.netUSD > 0.5)
    .map((b) => ({ ...b, rem: b.netUSD }))
    .sort((a, b) => b.rem - a.rem);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].rem, creditors[j].rem);
    if (pay >= 0.5) {
      const id = `${debtors[i].id}_to_${creditors[j].id}`;
      transfers.push({
        id,
        fromId: debtors[i].id,
        fromName: debtors[i].name,
        toId: creditors[j].id,
        toName: creditors[j].name,
        amountUSD: Math.round(pay * 100) / 100,
        settled: Boolean(settledTransfers[id]),
      });
    }
    debtors[i].rem -= pay;
    creditors[j].rem -= pay;
    if (debtors[i].rem < 0.5) i += 1;
    if (creditors[j].rem < 0.5) j += 1;
  }

  return { balances, transfers };
};
