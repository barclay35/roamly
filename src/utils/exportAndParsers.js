// ============================================================================
// Roamly v35.8 — Exporters (.ics Calendar, Editorial Luxury Lookbook PDF,
// Concierge Pre-Trip Email Dossier, "Text Today's Plan" SMS Summary, Offline
// HTML Emergency + Medevac Vault), Magic Paste Parser, UK261 & Tip/FX Engine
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
import { DINING_CONCIERGE } from '../data/ultimateData';

export const downloadTextFile = (filename, content, mimeType = 'text/plain;charset=utf-8') => {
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

  const words = haystack
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['with', 'from', 'that', 'stop', 'city', 'tour'].includes(w));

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
 * Generates a super clean, emoji-formatted SMS / WhatsApp summary of a day's plan
 * so casual travelers can text family or friends in 1 tap!
 */
export const buildTextTodaysPlan = (day, state, venuesById = {}) => {
  if (!day) return '';
  const stops = sortByStartMins((day.stops || []).filter((s) => !s.skipped));
  const lines = [
    `🧭 ${state.tripTitle} — Day ${day.dayNum} (${day.city})`,
    `📅 ${formatDateShort(day.date)} · ⛅ ${day.weather?.tempF || 60}°F (${day.weather?.rainChance || 20}% rain)`,
    '',
  ];

  if (stops.length === 0) {
    lines.push('✨ Open & relaxed exploration day!');
  } else {
    stops.forEach((s) => {
      const v = s.venueId ? venuesById[s.venueId] : null;
      const name = v?.name || s.title || 'Stop';
      const pass = matchWalletToStop(s, state.wallet, venuesById);
      const icon =
        s.anchor === 'arrival' || s.anchor === 'departure'
          ? '✈️'
          : s.anchor === 'checkin' || s.anchor === 'luggage'
          ? '🏨'
          : v?.category === 'Dining'
          ? '🍽️'
          : '📍';
      lines.push(
        `${icon} ${formatTime12(s.startTime)} — ${name}${pass ? ` (Ref: ${pass.code})` : ''}`
      );
    });
  }

  lines.push('', 'Sent via Roamly Travel Co-Pilot');
  return lines.join('\n');
};

/**
 * Generates a white-glove, ready-to-send Hotel Concierge Pre-Trip Email Dossier
 * pre-filled with arrival time, guest names, dietary/allergy requirements,
 * accessibility/infant/pet requests, celebration note & chauffeur coordination.
 */
export const buildConciergeEmailBundle = (
  state,
  hotel,
  cityObj,
  extra = {}
) => {
  const travelers = (state.travelers || []).map((t) => t.name).join(', ') || 'Our Party';
  const cityDays = (state.days || []).filter((d) => d.cityId === cityObj?.id);
  const checkInDate = cityDays[0]?.date ? formatDateShort(cityDays[0].date) : formatDateShort(state.startDate);
  const nights = cityObj?.nights || 1;
  const care = state.careAddOns || {};

  const dietaryList = Array.from(
    new Set([
      ...(care.dietary?.enabled ? care.dietary.allergies || [] : []),
      ...(state.travelers || []).flatMap((t) =>
        (t.dietary || []).filter((d) => d !== 'No Restrictions')
      ),
    ])
  );

  const requests = [];
  if (extra.celebrationNote || state.celebrationNote) {
    requests.push(`• Occasion: ${extra.celebrationNote || state.celebrationNote}`);
  }
  if (dietaryList.length > 0) {
    requests.push(`• Dietary & Allergy Notes: ${dietaryList.join(', ')}`);
  }
  if (care.mobility?.enabled) {
    requests.push(
      `• Accessibility / Mobility: ${
        care.mobility.wheelchairNeeded
          ? 'Step-free / roll-in shower suite and bell-desk luggage assistance requested.'
          : 'Ground-floor or elevator-adjacent quiet room preferred.'
      }`
    );
  }
  if (care.infant?.enabled) {
    requests.push(
      `• Infant Setup (${care.infant.name}, ${care.infant.ageMonths}m): Complimentary wooden crib / cot and quiet room for ${formatTime12(care.infant.napTime)} naps.`
    );
  }
  if (care.pet?.enabled) {
    requests.push(
      `• Pet Arrival (${care.pet.petName}, ${care.pet.petType}): Dog-friendly room setup (bed & water bowl).`
    );
  }
  if (care.ev?.enabled) {
    requests.push(
      `• Overnight EV Charging: Please reserve an EV charging bay (${care.ev.vehicleModel || 'EV'}).`
    );
  }
  if (state.arrivalHub?.chauffeurName) {
    requests.push(
      `• Private Transfer / Chauffeur: Arriving with ${state.arrivalHub.chauffeurName}${
        state.arrivalHub.chauffeurVehicle ? ` (${state.arrivalHub.chauffeurVehicle})` : ''
      }.`
    );
  }
  if (extra.customNotes) {
    requests.push(`• Additional Notes: ${extra.customNotes}`);
  }

  const subject = `Pre-Arrival Concierge Dossier — ${travelers} (${checkInDate}, ${nights} Night${nights > 1 ? 's' : ''})`;
  const bodyLines = [
    `Dear Concierge Team at ${hotel?.name || 'the Hotel'},`,
    '',
    `We are looking forward to our upcoming ${nights}-night stay arriving ${checkInDate} under ${travelers}.`,
    `• Estimated Arrival / Check-In: ${formatTime12(state.arrivalHub?.hotelCheckInTime || '15:00')}`,
    extra.confirmationCode ? `• Reservation Reference: ${extra.confirmationCode}` : null,
    '',
    requests.length > 0 ? 'Guest Preferences & Special Requests:' : null,
    ...requests,
    '',
    'Could you kindly confirm receipt of these preferences and let us know if we may arrange any dining reservations or local transfers ahead of arrival?',
    '',
    'Warm regards,',
    travelers,
  ].filter((line) => line !== null);

  const body = bodyLines.join('\n');
  const mailtoUrl = `mailto:${encodeURIComponent(extra.conciergeEmail || '')}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  return { subject, body, mailtoUrl };
};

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
    return `${cleanDate}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
  };

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Roamly v35.8//Travel Co-Pilot//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeICS(state.tripTitle)}`,
  ];

  (state.days || []).forEach((day) => {
    sortByStartMins(day.stops || []).forEach((stop) => {
      if (stop.skipped) return;
      const venue = stop.venueId ? venuesById[stop.venueId] : null;
      const summary = venue?.name || stop.title || 'Roamly Stop';
      const endTime = fromMins(toMins(stop.startTime) + (stop.durationMins || 60));
      const matchedPass = matchWalletToStop(stop, state.wallet, venuesById);
      const descParts = [
        stop.note || venue?.note || '',
        matchedPass ? `Confirmation: ${matchedPass.code} (${matchedPass.provider})` : '',
        stop.parallelTrack ? `Parallel Track B: ${stop.parallelTrack.secondaryTitle}` : '',
      ].filter(Boolean);

      lines.push(
        'BEGIN:VEVENT',
        `UID:${stop.id}-${day.id}@roamly.app`,
        `DTSTART:${toICSDateTime(day.date, stop.startTime)}`,
        `DTEND:${toICSDateTime(day.date, endTime)}`,
        `SUMMARY:${escapeICS(summary)}`,
        `LOCATION:${escapeICS(`${venue?.neighborhood ? `${venue.neighborhood}, ` : ''}${day.city}, ${state.countryContext || 'Scotland'}`)}`,
        `DESCRIPTION:${escapeICS(descParts.join(' | '))}`,
        'END:VEVENT'
      );
    });
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
};

/**
 * Opens a magazine-grade Editorial "Luxury Lookbook" PDF print view
 * with Cover Page, Driver Address Cards, Chauffeur/FBO Dossier, Dress Codes,
 * Confirmation Codes & Host Mode (automatically hides all prices when enabled!).
 */
export const openLuxuryLookbookPdf = (
  state,
  venuesById = {},
  hotelsById = {},
  opts = {}
) => {
  const hideCosts = Boolean(opts.hideCosts || state.hostHideCosts);
  const travelers = (state.travelers || []).map((t) => t.name).join(' · ');
  const arr = state.arrivalHub || {};
  const dep = state.departureHub || {};
  const vip = state.vipProtection || {};

  const hotelCardsHtml = (state.cities || [])
    .filter((c) => c.nights > 0)
    .map((c) => {
      const h = hotelsById[c.hotelId];
      if (!h) return '';
      return `
        <div class="driver-card">
          <div class="eyebrow">${c.name} · ${c.nights} Night${c.nights > 1 ? 's' : ''}</div>
          <div class="serif-title">${h.name}</div>
          <div class="muted">${h.neighborhood}, ${h.city || c.name}, ${state.countryContext || 'Scotland'}</div>
          ${h.elitePerks?.length ? `<div class="perk">Included Privileges: ${h.elitePerks.join(' · ')}</div>` : ''}
        </div>`;
    })
    .join('');

  const vipLogisticsRows = [
    arr.isPrivateAviation && arr.fboName
      ? `<li><strong>Private Aviation (Inbound):</strong> ${arr.fboName}${arr.tailNumber ? ` · Tail ${arr.tailNumber}` : ''} · Ramp ${formatTime12(arr.landingTime)}</li>`
      : `<li><strong>Arrival:</strong> ${arr.carrierRef || 'Inbound Flight'} · Lands ${formatTime12(arr.landingTime)}</li>`,
    arr.chauffeurName
      ? `<li><strong>Chauffeur & Transfer:</strong> ${arr.chauffeurName}${arr.chauffeurPhone ? ` (${arr.chauffeurPhone})` : ''}${arr.chauffeurVehicle ? ` · ${arr.chauffeurVehicle}` : ''}${arr.signName ? ` · Sign: "${arr.signName}"` : ''}</li>`
      : null,
    arr.vipGreeter
      ? `<li><strong>VIP Airport Greeter / Fast-Track:</strong> ${arr.vipGreeter}</li>`
      : null,
    dep.isPrivateAviation && dep.fboName
      ? `<li><strong>Private Aviation (Outbound):</strong> ${dep.fboName}${dep.tailNumber ? ` · Tail ${dep.tailNumber}` : ''} · Departs ${formatTime12(dep.departureTime)}</li>`
      : `<li><strong>Departure:</strong> ${dep.carrierRef || 'Outbound Flight'} · Departs ${formatTime12(dep.departureTime)}</li>`,
  ]
    .filter(Boolean)
    .join('');

  const daysHtml = (state.days || [])
    .map((d) => {
      const stopsHtml = sortByStartMins(d.stops || [])
        .filter((s) => !s.skipped)
        .map((s) => {
          const v = s.venueId ? venuesById[s.venueId] : null;
          const dining = v ? DINING_CONCIERGE[v.id] : null;
          const pass = matchWalletToStop(s, state.wallet, venuesById);
          return `
            <div class="editorial-stop">
              <div class="time-col">${formatTime12(s.startTime)}</div>
              <div class="body-col">
                <div class="stop-name">
                  ${v?.name || s.title}
                  ${pass ? `<span class="ref-pill">REF ${pass.code}</span>` : ''}
                </div>
                <div class="stop-note">${s.note || v?.note || ''}</div>
                ${
                  dining
                    ? `<div class="dress-line"><strong>Dress Code:</strong> ${dining.dressCode} · <strong>Pairing:</strong> ${dining.pairing}</div>`
                    : ''
                }
              </div>
            </div>`;
        })
        .join('');

      return `
        <section class="day-section">
          <div class="day-header">
            <div>
              <span class="day-kicker">DAY ${d.dayNum}</span>
              <h2>${d.city}</h2>
            </div>
            <div class="day-date">${formatDateShort(d.date)} · ${d.weather?.tempF || 60}°F</div>
          </div>
          ${stopsHtml || '<div class="muted" style="padding:12px 0;">Open leisure day at your pace.</div>'}
        </section>`;
    })
    .join('');

  const walletHtml = (state.wallet || [])
    .map(
      (w) =>
        `<tr><td><strong>${w.title}</strong></td><td>${w.provider}</td><td><code>${w.code}</code></td>${
          hideCosts ? '' : `<td style="text-align:right;">${w.costUSD > 0 ? `$${w.costUSD.toLocaleString()}` : 'Included'}</td>`
        }</tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${state.tripTitle} — Editorial Travel Lookbook</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Georgia, "Times New Roman", serif; color: #16322B; background: #FAF8F4; margin: 0; padding: 0; }
    .toolbar { position: sticky; top: 0; background: #16322B; color: #fff; padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; font-family: -apple-system, sans-serif; z-index: 10; }
    .toolbar button { background: #FCD34D; color: #16322B; border: none; padding: 8px 16px; border-radius: 999px; font-weight: 800; cursor: pointer; font-size: 12px; }
    .page { max-width: 820px; margin: 28px auto; background: #fff; border: 1px solid #E5DEC9; border-radius: 16px; overflow: hidden; box-shadow: 0 12px 32px rgba(22,50,43,0.08); }
    .cover { background: linear-gradient(135deg, #16322B 0%, #234A40 100%); color: #FAF8F4; padding: 54px 44px; text-align: center; }
    .cover .brand { font-family: -apple-system, sans-serif; letter-spacing: 0.25em; font-size: 11px; text-transform: uppercase; color: #FCD34D; font-weight: 700; }
    .cover h1 { font-size: 36px; margin: 14px 0 8px; font-weight: 400; letter-spacing: -0.01em; }
    .cover .meta { font-family: -apple-system, sans-serif; font-size: 13px; color: #D1E7DF; }
    .cover .occasion { display: inline-block; margin-top: 16px; padding: 6px 16px; border-radius: 999px; border: 1px solid rgba(252,211,77,0.5); color: #FCD34D; font-family: -apple-system, sans-serif; font-size: 12px; font-weight: 600; }
    .content { padding: 34px 42px; }
    .section-title { font-family: -apple-system, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #C85A32; margin: 26px 0 12px; border-bottom: 1px solid #ECE6D9; padding-bottom: 6px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }
    .driver-card { background: #FAF8F4; border: 1px solid #E5DEC9; border-radius: 12px; padding: 14px 16px; }
    .eyebrow { font-family: -apple-system, sans-serif; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #C85A32; letter-spacing: 0.08em; }
    .serif-title { font-size: 17px; font-weight: 700; margin: 4px 0; color: #16322B; }
    .muted { font-family: -apple-system, sans-serif; font-size: 12px; color: #5C6661; }
    .perk { font-family: -apple-system, sans-serif; font-size: 11px; color: #166534; margin-top: 6px; font-weight: 600; }
    .vip-list { font-family: -apple-system, sans-serif; font-size: 13px; line-height: 1.65; margin: 0; padding-left: 18px; }
    .day-section { margin-top: 26px; page-break-inside: avoid; }
    .day-header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #16322B; padding-bottom: 6px; margin-bottom: 12px; }
    .day-kicker { font-family: -apple-system, sans-serif; font-size: 10px; font-weight: 800; letter-spacing: 0.14em; color: #C85A32; display: block; }
    .day-header h2 { margin: 2px 0 0; font-size: 22px; font-weight: 400; }
    .day-date { font-family: -apple-system, sans-serif; font-size: 12px; font-weight: 700; color: #5C6661; }
    .editorial-stop { display: flex; gap: 18px; padding: 10px 0; border-bottom: 1px dashed #E5DEC9; }
    .time-col { width: 84px; flex-shrink: 0; font-family: -apple-system, sans-serif; font-size: 12px; font-weight: 800; color: #C85A32; padding-top: 2px; }
    .stop-name { font-size: 15px; font-weight: 700; color: #16322B; }
    .ref-pill { font-family: monospace; font-size: 10px; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; padding: 1px 6px; border-radius: 4px; margin-left: 6px; vertical-align: middle; }
    .stop-note { font-family: -apple-system, sans-serif; font-size: 12px; color: #525B56; margin-top: 3px; line-height: 1.5; }
    .dress-line { font-family: -apple-system, sans-serif; font-size: 11px; color: #7C2D12; background: #FFF7ED; padding: 4px 8px; border-radius: 6px; margin-top: 5px; display: inline-block; }
    table { width: 100%; border-collapse: collapse; font-family: -apple-system, sans-serif; font-size: 12px; }
    th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #ECE6D9; }
    code { background: #FAF8F4; padding: 2px 6px; border-radius: 4px; font-weight: 700; }
    .footer { text-align: center; padding: 20px; font-family: -apple-system, sans-serif; font-size: 11px; color: #78827D; border-top: 1px solid #ECE6D9; }
    @media print { .toolbar { display: none; } body { background: #fff; } .page { border: none; box-shadow: none; margin: 0; max-width: 100%; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>Roamly Editorial Lookbook</strong> ${hideCosts ? '· Host Mode (Prices Hidden)' : ''}</span>
    <button onclick="window.print()">Print / Save Luxury PDF</button>
  </div>
  <div class="page">
    <div class="cover">
      <div class="brand">ROAMLY · BESPOKE TRAVEL DOSSIER</div>
      <h1>${state.tripTitle}</h1>
      <div class="meta">${formatDateShort(state.startDate)} · ${state.days.length} Days · Prepared for ${travelers}</div>
      ${state.celebrationNote ? `<div class="occasion">✨ ${state.celebrationNote}</div>` : ''}
    </div>

    <div class="content">
      <div class="section-title">Accommodations & Driver Address Cards</div>
      <div class="grid">${hotelCardsHtml}</div>

      <div class="section-title">Aviation, Chauffeur & VIP Arrivals</div>
      <ul class="vip-list">${vipLogisticsRows}</ul>

      ${
        vip.advisorName || vip.cardConciergeName || vip.medevacProvider
          ? `<div class="section-title">White-Glove Protection & Concierge Contacts</div>
             <ul class="vip-list">
               ${vip.advisorName ? `<li><strong>Private Travel Advisor:</strong> ${vip.advisorName} (${vip.advisorContact || ''})</li>` : ''}
               ${vip.cardConciergeName ? `<li><strong>Card Concierge Line:</strong> ${vip.cardConciergeName} — ${vip.cardConciergePhone || ''}</li>` : ''}
               ${vip.medevacProvider ? `<li><strong>Medical Evacuation:</strong> ${vip.medevacProvider} (Member: ${vip.medevacMemberId || 'On file'} · ${vip.medevacHotline || ''})</li>` : ''}
             </ul>`
          : ''
      }

      ${daysHtml}

      ${
        (state.wallet || []).length > 0
          ? `<div class="section-title">Reservation Reference Directory</div>
             <table>
               <thead><tr><th>Reservation</th><th>Provider</th><th>Reference</th>${hideCosts ? '' : '<th style="text-align:right;">Amount</th>'}</tr></thead>
               <tbody>${walletHtml}</tbody>
             </table>`
          : ''
      }
    </div>
    <div class="footer">Crafted with Roamly Travel Co-Pilot · © ${new Date().getFullYear()} Roamly</div>
  </div>
</body>
</html>`;

  const w = window.open('', '_blank');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  } else {
    downloadTextFile('roamly-luxury-lookbook.html', html, 'text/html;charset=utf-8');
  }
};

// Keep backward-compatible alias for Print Sheet calls
export const openPrintableTripSheet = openLuxuryLookbookPdf;

/**
 * Downloads a zero-internet Offline Emergency, Medevac & Confirmation Pocket Sheet (.html).
 */
export const downloadOfflineEmergencyHtml = (state, hotelsById = {}, emergencyVault = {}) => {
  const ins = state.insuranceInfo || {};
  const vip = state.vipProtection || {};
  const care = state.careAddOns || {};

  const vaultBlocks = Object.entries(emergencyVault)
    .map(
      ([city, info]) => `
      <div class="card">
        <h3>${city} Medical & Emergency</h3>
        <p><strong>Emergency:</strong> ${info.emergencyNumber} · <strong>Medical Advice:</strong> ${info.nonEmergencyMedical}</p>
        <p><strong>Urgent Care (A&E):</strong> ${info.urgentCare}</p>
        ${care.infant?.enabled ? `<p><strong>Pediatric Care:</strong> ${info.pediatricCare}</p>` : ''}
        ${care.mobility?.enabled ? `<p><strong>Accessible Clinic:</strong> ${info.accessibleClinic}</p>` : ''}
        ${care.pet?.enabled ? `<p><strong>24/7 Emergency Vet:</strong> ${info.emergencyVet}</p>` : ''}
        <p><strong>Pharmacy:</strong> ${info.pharmacy24h}</p>
        <p><strong>Embassy / Consulate:</strong> ${info.embassy}</p>
      </div>`
    )
    .join('');

  const walletRows = (state.wallet || [])
    .map((w) => `<li><strong>${w.title}</strong>: <code>${w.code}</code> (${w.provider})</li>`)
    .join('');

  const hotelRows = (state.cities || [])
    .filter((c) => c.nights > 0)
    .map((c) => {
      const h = hotelsById[c.hotelId];
      return h ? `<li><strong>${c.name}:</strong> ${h.name} (${h.neighborhood})</li>` : '';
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
    <h1 style="font-size:18px;">OFFLINE EMERGENCY, MEDEVAC & TRAVEL POCKET SHEET</h1>
    <div style="font-size:12px;">${state.tripTitle} · Works with ZERO cell signal</div>
  </div>
  <div class="card">
    <h3>Travel Insurance & Medical Notes (Private)</h3>
    <p><strong>Provider:</strong> ${ins.provider || 'Not entered'} · <strong>Policy #:</strong> <code>${ins.policyNumber || 'N/A'}</code></p>
    <p><strong>24/7 Assistance Hotline:</strong> ${ins.hotline || 'N/A'}</p>
    <p><strong>Emergency Contact:</strong> ${ins.emergencyContact || 'N/A'}</p>
    <p><strong>Medical / Allergy Notes:</strong> ${ins.medicalNotes || 'None listed'}</p>
  </div>
  ${
    vip.medevacProvider || vip.cardConciergeName || vip.advisorName
      ? `<div class="card">
          <h3>White-Glove Protection & Concierge</h3>
          ${vip.medevacProvider ? `<p><strong>Medevac:</strong> ${vip.medevacProvider} · ID: <code>${vip.medevacMemberId || 'N/A'}</code> · Hotline: ${vip.medevacHotline || 'N/A'}</p>` : ''}
          ${vip.cardConciergeName ? `<p><strong>Card Concierge:</strong> ${vip.cardConciergeName} · ${vip.cardConciergePhone || 'N/A'}</p>` : ''}
          ${vip.advisorName ? `<p><strong>Private Travel Advisor:</strong> ${vip.advisorName} · ${vip.advisorContact || 'N/A'}</p>` : ''}
        </div>`
      : ''
  }
  <div class="card">
    <h3>Confirmations & Hotels</h3>
    <ul style="padding-left:18px;margin:4px 0;">${walletRows}</ul>
    <hr style="border:none;border-top:1px dashed #DDD6C8;margin:8px 0;" />
    <ul style="padding-left:18px;margin:4px 0;">${hotelRows}</ul>
  </div>
  ${vaultBlocks}
</body>
</html>`;

  downloadTextFile('roamly-offline-emergency-vault.html', html, 'text/html;charset=utf-8');
};

export const parseMagicConfirmation = (rawText = '') => {
  const text = String(rawText || '').trim();
  if (!text) return null;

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

  const codeMatch =
    text.match(
      /(?:confirmation|confirm|booking|ref(?:erence)?|record locator|code|pnr)\s*(?:#|:|number|no\.?)?\s*([A-Z0-9-]{4,12})/i
    ) || text.match(/\b([A-Z]{2,3}-[A-Z0-9]{3,6}|[A-Z0-9]{6})\b/);
  const code = codeMatch
    ? codeMatch[1].toUpperCase()
    : `IMP-${Math.floor(1000 + Math.random() * 9000)}`;

  const priceMatch = text.match(/([$£€])\s?(\d{1,4}(?:,\d{3})*(?:\.\d{2})?)/);
  let costUSD = 0;
  if (priceMatch) {
    const rawNum = parseFloat(priceMatch[2].replace(/,/g, '')) || 0;
    if (priceMatch[1] === '£') costUSD = Math.round(rawNum / FX_RATES.GBP);
    else if (priceMatch[1] === '€') costUSD = Math.round(rawNum / FX_RATES.EUR);
    else costUSD = Math.round(rawNum);
  }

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
    startTime = `${String(parseInt(time24[1], 10)).padStart(2, '0')}:${time24[2]}`;
  }

  const firstLine =
    text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 4 && !/^confirmation|^booking|^ref/i.test(l)) ||
    `${matchedProvider} Reservation`;

  let category = 'Reservation';
  if (/flight|airline|ewr|edi|boarding/i.test(text)) category = 'Flight';
  else if (/hotel|check-in|night|suite|lodge/i.test(text)) category = 'Hotel';
  else if (/table|dinner|lunch|restaurant|opentable|resy/i.test(text)) category = 'Dining';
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
      totalLabel: significant ? 'Full Cash Refund Right if You Cancel' : 'Monitor Delay',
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
    else perPax = hrs >= 4 ? (region === 'UK261' ? 520 : 600) : region === 'UK261' ? 260 : 300;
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