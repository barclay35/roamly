// ============================================================================
// Roamly v35.9 — 100% Offline Client-Side Booking Parsers
// • IATA BCBP Boarding Pass Barcode Decoder (QR / Aztec / PDF417 string)
// • .ics Calendar Invite File Parser
// • Offline Fallback Confirmation Text Parser
// File: src/utils/bookingParsers.js
// ============================================================================

/**
 * Decodes a standard IATA Bar Coded Boarding Pass (BCBP) string offline.
 * Example: "M1SMITH/ALEX          EABC123 EWREDIUA 0036 163Y014A0024 100"
 */
export const parseIataBcbpBarcode = (raw = '') => {
    const str = String(raw || '').trim();
    if (!str.startsWith('M') || str.length < 48) {
      return null;
    }
  
    try {
      const passengerRaw = str.slice(2, 22).trim();
      const [last, first] = passengerRaw.split('/');
      const passengerName = first ? `${first.trim()} ${last.trim()}` : passengerRaw;
  
      const pnr = str.slice(23, 30).trim();
      const origin = str.slice(30, 33).trim().toUpperCase();
      const destination = str.slice(33, 36).trim().toUpperCase();
      const carrier = str.slice(36, 39).trim().toUpperCase();
      const flightNum = str.slice(39, 44).trim().replace(/^0+/, '');
      const julianDay = parseInt(str.slice(44, 47).trim(), 10);
      const cabin = str.slice(47, 48).trim();
      const seat = str.slice(48, 52).trim().replace(/^0+/, '');
  
      let dateIso = '';
      if (julianDay >= 1 && julianDay <= 366) {
        const now = new Date();
        const d = new Date(Date.UTC(now.getUTCFullYear(), 0, julianDay));
        dateIso = d.toISOString().slice(0, 10);
      }
  
      return {
        title: `Flight ${carrier} ${flightNum} (${origin} → ${destination})`,
        provider: `${carrier} Airlines`,
        category: 'Transit',
        confirmationRef: pnr,
        date: dateIso,
        time: '09:00',
        durationMins: 120,
        costUSD: 0,
        freeCancelBy: '',
        location: `${origin} Airport → ${destination} Airport`,
        notes: `Passenger: ${passengerName} · Seat ${seat || 'TBD'} · Cabin ${cabin || 'Y'} (Decoded offline via IATA BCBP)`,
      };
    } catch {
      return null;
    }
  };
  
  /**
   * Parses an uploaded .ics calendar file into an array of Roamly booking objects.
   */
  export const parseIcsFileText = (icsText = '') => {
    const unfolded = String(icsText || '').replace(/\r?\n[ \t]/g, '');
    const events = unfolded.split('BEGIN:VEVENT').slice(1);
    const results = [];
  
    const parseIcsDate = (val = '') => {
      const m = val.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
      if (!m) return { date: '', time: '10:00' };
      return {
        date: `${m[1]}-${m[2]}-${m[3]}`,
        time: m[4] && m[5] ? `${m[4]}:${m[5]}` : '10:00',
      };
    };
  
    events.forEach((block) => {
      const getField = (name) => {
        const rx = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, 'mi');
        const match = block.match(rx);
        return match ? match[1].replace(/\\n/g, ' ').replace(/\\,/g, ',').trim() : '';
      };
  
      const summary = getField('SUMMARY');
      if (!summary) return;
      const dtStart = parseIcsDate(getField('DTSTART'));
      const location = getField('LOCATION');
      const description = getField('DESCRIPTION');
  
      const refMatch = `${summary} ${description}`.match(/\b([A-Z0-9]{6}|[A-Z]{2,3}-[A-Z0-9]{4,6})\b/);
      let category = 'Sightseeing';
      if (/flight|air|edi|lhr|ewr|jfk/i.test(summary)) category = 'Transit';
      else if (/hotel|check-in|airbnb|lodge/i.test(summary)) category = 'Hotel';
      else if (/dinner|lunch|table|restaurant/i.test(summary)) category = 'Dining';
  
      results.push({
        title: summary.slice(0, 72),
        provider: 'Calendar Invite (.ics)',
        category,
        confirmationRef: refMatch ? refMatch[1] : '',
        date: dtStart.date,
        time: dtStart.time,
        durationMins: 90,
        costUSD: 0,
        freeCancelBy: '',
        location,
        notes: description.slice(0, 180) || 'Imported from .ics calendar invite',
      });
    });
  
    return results;
  };
  
  /**
   * Local fallback text parser when offline (mirrors /api/parse-booking.js).
   */
  export const parseBookingTextOffline = (rawText = '') => {
    const text = String(rawText || '').trim();
    const codeMatch =
      text.match(/(?:confirmation|confirm|booking|ref(?:erence)?|pnr|code)\s*(?:#|:)?\s*([A-Z0-9-]{5,12})/i) ||
      text.match(/\b([A-Z0-9]{6})\b/);
    const confirmationRef = codeMatch ? codeMatch[1].toUpperCase() : '';
    const firstLine =
      text
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length >= 4) || 'Imported Reservation';
  
    let category = 'Sightseeing';
    if (/flight|airline|boarding/i.test(text)) category = 'Transit';
    else if (/hotel|airbnb|check-in|lodge/i.test(text)) category = 'Hotel';
    else if (/dinner|lunch|restaurant|opentable|resy/i.test(text)) category = 'Dining';
  
    return {
      title: firstLine.slice(0, 72),
      provider: 'Offline Import',
      category,
      confirmationRef,
      date: '',
      time: '10:00',
      durationMins: 90,
      costUSD: 0,
      freeCancelBy: '',
      location: '',
      notes: text.slice(0, 160),
    };
  };