// ============================================================================
// Roamly v35 — Exporters (.ics Calendar, Printable Trip Sheet, Offline HTML
// Emergency Pocket Sheet), Magic Paste Confirmation Parser, UK261/EU261 Delay
// Rights Calculator, Pocket Tip/FX Engine & Wallet Auto-Linker
// File: src/utils/exportAndParsers.js
// ============================================================================

import {
  FX_RATES,
  FX_SYMBOLS,
  toMins,
  fromMins,
  formatTime12,
  formatDateShort,
  sortByStartMins,
} from './formatters';

/**
 * Triggers a clean browser file download for .ics, .html, or .json files.
 */
export const downloadTextFile = (
  filename,
  content,
  mimeType = 'text/plain;charset=utf-8'
) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 500);
};

/**
 * Matches a Bookings Wallet pass to an itinerary stop automatically so confirmation
 * codes appear right on the itinerary card!
 */
export const matchWalletToStop = (stop, wallet = [], venuesById = {}) => {
  if (!stop || !wallet.length) return null;
  const venue = stop.venueId ? venuesById[stop.venueId] : null;
  const haystack = `${venue?.name || ''} ${stop.title || ''}`.toLowerCase();

  if (stop.anchor === 'arrival' || stop.anchor === 'departure') {
    return (
      wallet.find(
        (w) =>
          w.title.toLowerCase().includes('ua ') ||
          w.title.toLowerCase().includes('united') ||
          w.title.toLowerCase().includes('flight') ||
          w.title.toLowerCase().includes('edi')
      ) || null
    );
  }
  if (stop.anchor === 'checkin' || stop.anchor === 'luggage') {
    return (
      wallet.find(
        (w) =>
          w.title.toLowerCase().includes('balmoral') ||
          w.title.toLowerCase().includes('hotel') ||
          w.title.toLowerCase().includes('lodge')
      ) || null
    );
  }

  // Match by meaningful words (>= 4 chars) in venue/stop title
  const words = haystack
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 4 &&
        !['with', 'from', 'that', 'stop', 'city', 'tour'].includes(w)
    );

  for (const pass of wallet) {
    const pTitle = pass.title.toLowerCase();
    const hits = words.filter((w) => pTitle.includes(w));
    if (hits.length >= 2 || (hits.length === 1 && hits[0].length >= 7)) {
      return pass;
    }
  }
  return null;
};

/**
 * Generates a real RFC-5545 `.ics` calendar file compatible with Apple Calendar,
 * Google Calendar & Outlook containing every itinerary stop & confirmation code.
 */
export const generateTripICS = (state, venuesById = {}) => {
  const escapeICS = (str = '') =>
    String(str)
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');

  const toICSDateTime = (isoDate, hhmm) => {
    const cleanDate = String(isoDate || '2027-06-12').replace(/-/g, '');
    const [h, m] = String(hhmm || '09:00').split(':');
    return `${cleanDate}T${String(h).padStart(2, '0')}${String(m).padStart(
      2,
      '0'
    )}00`;
  };

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Roamly v35//Travel Co-Pilot//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeICS(state.tripTitle)}`,
  ];

  (state.days || []).forEach((day) => {
    sortByStartMins(day.stops || []).forEach((stop) => {
      if (stop.skipped) return;
      const venue = stop.venueId ? venuesById[stop.venueId] : null;
      const summary = venue?.name || stop.title || 'Roamly Stop';
      const endTime = fromMins(
        toMins(stop.startTime) + (stop.durationMins || 60)
      );
      const matchedPass = matchWalletToStop(stop, state.wallet, venuesById);
      const descParts = [
        stop.note || venue?.note || '',
        matchedPass
          ? `Confirmation: ${matchedPass.code} (${matchedPass.provider})`
          : '',
        stop.parallelTrack
          ? `Parallel Track B: ${stop.parallelTrack.secondaryTitle}`
          : '',
      ].filter(Boolean);

      lines.push(
        'BEGIN:VEVENT',
        `UID:${stop.id}-${day.id}@roamly.app`,
        `DTSTART:${toICSDateTime(day.date, stop.startTime)}`,
        `DTEND:${toICSDateTime(day.date, endTime)}`,
        `SUMMARY:${escapeICS(summary)}`,
        `LOCATION:${escapeICS(
          `${venue?.neighborhood ? `${venue.neighborhood}, ` : ''}${
            day.city
          }, Scotland`
        )}`,
        `DESCRIPTION:${escapeICS(descParts.join(' | '))}`,
        'END:VEVENT'
      );
    });
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
};

/**
 * Opens a crisp print-formatted Trip Sheet in a new tab (for Print or Save as PDF).
 */
export const openPrintableTripSheet = (
  state,
  venuesById = {},
  hotelsById = {}
) => {
  const daysHtml = (state.days || [])
    .map((d) => {
      const stopsHtml = sortByStartMins(d.stops || [])
        .filter((s) => !s.skipped)
        .map((s) => {
          const v = s.venueId ? venuesById[s.venueId] : null;
          const pass = matchWalletToStop(s, state.wallet, venuesById);
          return `
            <div class="stop">
              <div class="time">${formatTime12(s.startTime)}</div>
              <div class="details">
                <strong>${v?.name || s.title}</strong>
                ${pass ? `<span class="badge">Conf: ${pass.code}</span>` : ''}
                <div class="note">${s.note || v?.note || ''}</div>
              </div>
            </div>`;
        })
        .join('');
      return `
        <section class="day">
          <h2>Day ${d.dayNum} — ${d.city} (${formatDateShort(d.date)}) · ${
        d.weather.tempF
      }°F</h2>
          ${stopsHtml}
        </section>`;
    })
    .join('');

  const walletHtml = (state.wallet || [])
    .map(
      (w) =>
        `<li><strong>${w.title}</strong> — <code>${w.code}</code> (${w.provider} · ${w.status})</li>`
    )
    .join('');

  const hotelsHtml = (state.cities || [])
    .filter((c) => c.nights > 0)
    .map((c) => {
      const h = hotelsById[c.hotelId];
      return h
        ? `<li><strong>${c.name} (${c.nights} nt):</strong> ${h.name} — ${h.neighborhood}</li>`
        : '';
    })
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${state.tripTitle} — Printable Trip Sheet</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #16322B; max-width: 820px; margin: 28px auto; padding: 0 20px; line-height: 1.45; }
    h1 { margin: 0 0 4px; font-size: 24px; }
    .sub { color: #555; font-size: 13px; margin-bottom: 20px; }
    .box { background: #FAF8F4; border: 1px solid #DDD6C8; border-radius: 10px; padding: 12px 16px; margin-bottom: 18px; }
    .day { margin-bottom: 18px; page-break-inside: avoid; }
    .day h2 { font-size: 15px; background: #16322B; color: #fff; padding: 6px 12px; border-radius: 6px; margin: 0 0 8px; }
    .stop { display: flex; gap: 12px; padding: 6px 0; border-bottom: 1px dashed #E2DDD2; font-size: 13px; }
    .time { width: 82px; font-weight: 700; flex-shrink: 0; color: #C85A32; }
    .note { color: #555; font-size: 12px; margin-top: 2px; }
    .badge { display: inline-block; background: #E6F4EA; color: #137333; padding: 1px 6px; border-radius: 4px; font-size: 11px; margin-left: 6px; font-family: monospace; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:14px;">
    <button onclick="window.print()" style="padding:8px 14px;background:#16322B;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
  </div>
  <h1>${state.tripTitle}</h1>
  <div class="sub">Starts ${formatDateShort(state.startDate)} · ${
    state.days.length
  } Days · Travelers: ${state.travelers.map((t) => t.name).join(', ')}</div>
  <div class="box"><strong>Hotels:</strong><ul style="margin:6px 0 0;padding-left:18px;font-size:13px;">${hotelsHtml}</ul></div>
  <div class="box"><strong>Confirmation Codes:</strong><ul style="margin:6px 0 0;padding-left:18px;font-size:13px;">${walletHtml}</ul></div>
  ${daysHtml}
</body>
</html>`;

  const w = window.open('', '_blank');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  } else {
    downloadTextFile(
      'roamly-trip-sheet.html',
      html,
      'text/html;charset=utf-8'
    );
  }
};

/**
 * Downloads a zero-internet Offline Emergency & Confirmation Pocket Sheet (.html)
 * that opens cleanly in Safari/Chrome even in Highland cell dead zones.
 */
export const downloadOfflineEmergencyHtml = (
  state,
  hotelsById = {},
  emergencyVault = {}
) => {
  const ins = state.insuranceInfo || {};
  const care = state.careAddOns || {};

  const vaultBlocks = Object.entries(emergencyVault)
    .map(
      ([city, info]) => `
      <div class="card">
        <h3>${city} Medical & Emergency</h3>
        <p><strong>Emergency:</strong> ${
          info.emergencyNumber
        } · <strong>Medical Advice:</strong> ${info.nonEmergencyMedical}</p>
        <p><strong>Urgent Care (A&E):</strong> ${info.urgentCare}</p>
        ${
          care.infant?.enabled
            ? `<p><strong>Pediatric Care:</strong> ${info.pediatricCare}</p>`
            : ''
        }
        ${
          care.mobility?.enabled
            ? `<p><strong>Accessible Clinic:</strong> ${info.accessibleClinic}</p>`
            : ''
        }
        ${
          care.pet?.enabled
            ? `<p><strong>24/7 Emergency Vet:</strong> ${info.emergencyVet}</p>`
            : ''
        }
        <p><strong>Pharmacy:</strong> ${info.pharmacy24h}</p>
        <p><strong>Embassy / Consulate:</strong> ${info.embassy}</p>
      </div>`
    )
    .join('');

  const walletRows = (state.wallet || [])
    .map(
      (w) =>
        `<li><strong>${w.title}</strong>: <code>${w.code}</code> (${w.provider})</li>`
    )
    .join('');

  const hotelRows = (state.cities || [])
    .filter((c) => c.nights > 0)
    .map((c) => {
      const h = hotelsById[c.hotelId];
      return h
        ? `<li><strong>${c.name}:</strong> ${h.name} (${h.neighborhood})</li>`
        : '';
    })
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OFFLINE Emergency Vault — ${state.tripTitle}</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #FAF8F4; color: #16322B; max-width: 720px; margin: 16px auto; padding: 0 14px; }
    .banner { background: #991B1B; color: #fff; padding: 14px; border-radius: 12px; margin-bottom: 14px; }
    .card { background: #fff; border: 1px solid #DDD6C8; border-radius: 12px; padding: 12px 14px; margin-bottom: 12px; font-size: 13px; }
    h1, h3 { margin: 0 0 6px; }
    p { margin: 4px 0; }
    code { background: #F2EFE8; padding: 2px 6px; border-radius: 4px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="banner">
    <h1 style="font-size:18px;">OFFLINE EMERGENCY & TRAVEL POCKET SHEET</h1>
    <div style="font-size:12px;">${
      state.tripTitle
    } · Works with ZERO cell signal</div>
  </div>
  <div class="card">
    <h3>Travel Insurance & Medical Notes</h3>
    <p><strong>Provider:</strong> ${
      ins.provider || 'Not entered'
    } · <strong>Policy #:</strong> <code>${ins.policyNumber || 'N/A'}</code></p>
    <p><strong>24/7 Assistance Hotline:</strong> ${ins.hotline || 'N/A'}</p>
    <p><strong>Emergency Contact:</strong> ${ins.emergencyContact || 'N/A'}</p>
    <p><strong>Medical / Allergy Notes:</strong> ${
      ins.medicalNotes || 'None listed'
    }</p>
  </div>
  <div class="card">
    <h3>Confirmations & Hotels</h3>
    <ul style="padding-left:18px;margin:4px 0;">${walletRows}</ul>
    <hr style="border:none;border-top:1px dashed #DDD6C8;margin:8px 0;" />
    <ul style="padding-left:18px;margin:4px 0;">${hotelRows}</ul>
  </div>
  ${vaultBlocks}
</body>
</html>`;

  downloadTextFile(
    'roamly-offline-emergency-vault.html',
    html,
    'text/html;charset=utf-8'
  );
};

/**
 * "Magic Paste" Confirmation Importer: extracts provider, confirmation code,
 * title, price, time, and suggested day from raw pasted confirmation email text.
 */
export const parseMagicConfirmation = (rawText = '') => {
  const text = String(rawText || '').trim();
  if (!text) return null;

  // Detect provider
  const providers = [
    ['OpenTable', /opentable/i],
    ['Resy', /\bresy\b/i],
    ['United Airlines', /united|ua\s?\d+/i],
    ['British Airways', /british airways|\bba\s?\d+/i],
    ['Delta Air Lines', /delta/i],
    ['Booking.com', /booking\.com/i],
    ['Airbnb', /airbnb/i],
    ['Chase / Amex FHR', /chase|amex|fine hotels/i],
    ['Arnold Clark', /arnold clark/i],
    ['Enterprise', /enterprise/i],
    ['GetYourGuide', /getyourguide/i],
    ['Viator', /viator/i],
    ['ScotRail / Trainline', /scotrail|trainline/i],
  ];
  const matchedProvider =
    providers.find(([, rx]) => rx.test(text))?.[0] || 'Imported Confirmation';

  // Extract confirmation code (e.g., Confirmation: ABC123, Ref # XY-8821)
  const codeMatch =
    text.match(
      /(?:confirmation|confirm|booking|ref(?:erence)?|record locator|code|pnr)\s*(?:#|:|number|no\.?)?\s*([A-Z0-9-]{4,12})/i
    ) || text.match(/\b([A-Z]{2,3}-[A-Z0-9]{3,6}|[A-Z0-9]{6})\b/);
  const code = codeMatch
    ? codeMatch[1].toUpperCase()
    : `IMP-${Math.floor(1000 + Math.random() * 9000)}`;

  // Extract price (USD / GBP / EUR)
  const priceMatch = text.match(/([$£€])\s?(\d{1,4}(?:,\d{3})*(?:\.\d{2})?)/);
  let costUSD = 0;
  if (priceMatch) {
    const rawNum = parseFloat(priceMatch[2].replace(/,/g, '')) || 0;
    if (priceMatch[1] === '£') costUSD = Math.round(rawNum / FX_RATES.GBP);
    else if (priceMatch[1] === '€') costUSD = Math.round(rawNum / FX_RATES.EUR);
    else costUSD = Math.round(rawNum);
  }

  // Extract time (e.g., 7:30 PM or 19:30)
  let startTime = '18:30';
  const time12 = text.match(/\b(\d{1,2}):(\d{2})\s?(AM|PM)\b/i);
  const time24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (time12) {
    let h = parseInt(time12[1], 10);
    const m = parseInt(time12[2], 10);
    const ap = time12[3].toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    startTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  } else if (time24) {
    startTime = `${String(parseInt(time24[1], 10)).padStart(2, '0')}:${
      time24[2]
    }`;
  }

  // Extract title from first meaningful line
  const firstLine =
    text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 4 && !/^confirmation|^booking|^ref/i.test(l)) ||
    `${matchedProvider} Reservation`;

  // Guess category
  let category = 'Reservation';
  if (/flight|airline|ewr|edi|boarding/i.test(text)) category = 'Flight';
  else if (/hotel|check-in|night|suite|lodge/i.test(text)) category = 'Hotel';
  else if (/table|dinner|lunch|restaurant|opentable|resy/i.test(text))
    category = 'Dining';
  else if (/car|suv|rental|pickup/i.test(text)) category = 'Car Rental';

  return {
    title: firstLine.slice(0, 64),
    provider: matchedProvider,
    code,
    costUSD,
    startTime,
    category,
    status: 'Confirmed',
  };
};

/**
 * Flight Delay & Passenger Rights Shield (UK261 / EU261 / US DOT)
 */
export const evaluateFlightDelayRights = ({
  region = 'UK261',
  delayHours = 3.5,
  distanceKm = 5200,
  extraordinary = false,
  passengers = 2,
}) => {
  const hrs = Number(delayHours) || 0;
  const dist = Number(distanceKm) || 0;
  const pax = Math.max(1, Number(passengers) || 1);

  if (region === 'USDOT') {
    const significant = hrs >= 3;
    return {
      eligibleCash: false,
      perPassengerLabel: '$0 Statutory Cash (US DOT)',
      totalLabel: significant
        ? 'Full Cash Refund Right if You Cancel'
        : 'Monitor Delay',
      dutyOfCare: significant
        ? 'US DOT guarantees an automatic full cash refund if your flight is delayed 3h+ (domestic) or 6h+ (intl) and you choose not to travel. Check your credit card Trip Delay Insurance (Chase Sapphire / Amex Platinum often reimburse $500/ticket after 6h!).'
        : 'Under 3 hours: request meal vouchers from gate agent if carrier-caused.',
      steps: [
        'Screenshot the airline app showing delay reason & updated arrival time.',
        'Ask gate agent if the delay is controllable (mechanical/crew) for meal & hotel vouchers.',
        'Keep every food/taxi receipt for Chase/Amex Trip Delay Protection claims.',
      ],
    };
  }

  const currency = region === 'UK261' ? '£' : '€';
  let perPax = 0;
  if (!extraordinary && hrs >= 3) {
    if (dist <= 1500) perPax = region === 'UK261' ? 220 : 250;
    else if (dist <= 3500) perPax = region === 'UK261' ? 350 : 400;
    else
      perPax =
        hrs >= 4
          ? region === 'UK261'
            ? 520
            : 600
          : region === 'UK261'
          ? 260
          : 300;
  }

  const dutyOfCareTriggered =
    (dist <= 1500 && hrs >= 2) || (dist <= 3500 && hrs >= 3) || hrs >= 4;

  return {
    eligibleCash: perPax > 0,
    perPassengerLabel: `${currency}${perPax} / passenger`,
    totalLabel:
      perPax > 0
        ? `${currency}${(perPax * pax).toLocaleString()} Total (${pax} pax)`
        : extraordinary
        ? 'Exempt (Extraordinary Weather/ATC) — Duty of Care STILL Applies!'
        : 'Under 3h Arrival Delay Threshold',
    dutyOfCare: dutyOfCareTriggered
      ? 'Duty of Care ACTIVATED: Airline MUST provide free meals/refreshments, 2 phone calls/Wi-Fi, and overnight hotel + airport transfer if delayed overnight—even for weather!'
      : 'Duty of Care triggers at 2h (short-haul), 3h (medium-haul), or 4h (long-haul).',
    steps: [
      'Record exact time the aircraft doors open at the destination gate (legally determines delay length).',
      'Ask airline staff in writing for the official delay cause.',
      'Save itemized meal/coffee receipts (alcohol excluded) if vouchers are not issued.',
      `Submit a formal ${region} claim directly on the airline portal (do not pay third-party claim brokers 30%).`,
    ],
  };
};

/**
 * Pocket Currency & Local Tipping Calculator
 */
export const computeTipAndFx = ({
  amount = 65,
  fromCurrency = 'GBP',
  toCurrency = 'USD',
  tipPct = 10,
  splitWays = 2,
}) => {
  const raw = Math.max(0, Number(amount) || 0);
  const tipAmount = raw * ((Number(tipPct) || 0) / 100);
  const totalSource = raw + tipAmount;

  const usdValue = totalSource / (FX_RATES[fromCurrency] || 1);
  const convertedTotal = usdValue * (FX_RATES[toCurrency] || 1);
  const perPersonSource = totalSource / Math.max(1, Number(splitWays) || 1);
  const perPersonTarget = convertedTotal / Math.max(1, Number(splitWays) || 1);

  return {
    fromSym: FX_SYMBOLS[fromCurrency] || '£',
    toSym: FX_SYMBOLS[toCurrency] || '$',
    tipAmount: Number(tipAmount.toFixed(2)),
    totalSource: Number(totalSource.toFixed(2)),
    convertedTotal: Number(convertedTotal.toFixed(2)),
    perPersonSource: Number(perPersonSource.toFixed(2)),
    perPersonTarget: Number(perPersonTarget.toFixed(2)),
  };
};
