// ============================================================================
// Roamly v35.9 — Vercel Serverless External Booking Parser & Flight Lookup
// Endpoint: POST /api/parse-booking
// Supports: { mode: 'text', rawText } OR { mode: 'flight', flightNumber, date }
// File: api/parse-booking.js
// ============================================================================

const detectProvider = (text) => {
    const rules = [
      ['United Airlines', /\bunited\b|\bua\s?\d{2,4}\b/i],
      ['British Airways', /british airways|\bba\s?\d{2,4}\b/i],
      ['Delta Air Lines', /\bdelta\b|\bdl\s?\d{2,4}\b/i],
      ['American Airlines', /american airlines|\baa\s?\d{2,4}\b/i],
      ['ScotRail / LNER', /scotrail|lner|trainline/i],
      ['Airbnb', /airbnb/i],
      ['Booking.com', /booking\.com/i],
      ['Expedia / Hotels.com', /expedia|hotels\.com/i],
      ['OpenTable', /opentable/i],
      ['Resy', /\bresy\b/i],
      ['Viator / GetYourGuide', /viator|getyourguide/i],
      ['Enterprise / Hertz / Avis', /enterprise|hertz|avis|arnold clark/i],
    ];
    return rules.find(([, rx]) => rx.test(text))?.[0] || 'External Booking';
  };
  
  const parseRawConfirmationText = (rawText = '') => {
    const text = String(rawText || '').trim();
    const provider = detectProvider(text);
  
    const codeMatch =
      text.match(/(?:confirmation|confirm|booking|ref(?:erence)?|pnr|locator|code)\s*(?:#|:|no\.?)?\s*([A-Z0-9-]{5,12})/i) ||
      text.match(/\b([A-Z]{2,3}-[A-Z0-9]{3,6}|[A-Z0-9]{6})\b/);
    const confirmationRef = codeMatch ? codeMatch[1].toUpperCase() : '';
  
    const dateMatch =
      text.match(/\b(202[5-9]-\d{2}-\d{2})\b/) ||
      text.match(/\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+202[5-9])\b/i);
    let date = '';
    if (dateMatch) {
      const parsed = new Date(dateMatch[1]);
      if (!Number.isNaN(parsed.getTime())) {
        date = parsed.toISOString().slice(0, 10);
      }
    }
  
    let time = '10:00';
    const t12 = text.match(/\b(\d{1,2}):(\d{2})\s?(AM|PM)\b/i);
    const t24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (t12) {
      let h = parseInt(t12[1], 10);
      const ap = t12[3].toUpperCase();
      if (ap === 'PM' && h < 12) h += 12;
      if (ap === 'AM' && h === 12) h = 0;
      time = `${String(h).padStart(2, '0')}:${t12[2]}`;
    } else if (t24) {
      time = `${String(parseInt(t24[1], 10)).padStart(2, '0')}:${t24[2]}`;
    }
  
    const priceMatch = text.match(/([$£€])\s?(\d{1,5}(?:,\d{3})*(?:\.\d{2})?)/);
    let costUSD = 0;
    if (priceMatch) {
      const num = parseFloat(priceMatch[2].replace(/,/g, '')) || 0;
      costUSD =
        priceMatch[1] === '£'
          ? Math.round(num * 1.27)
          : priceMatch[1] === '€'
          ? Math.round(num * 1.09)
          : Math.round(num);
    }
  
    const cancelMatch = text.match(
      /(?:free cancellation|cancel(?:lation)?\s+(?:before|by|until))\s*[:\-]?\s*([A-Za-z0-9,\s-]{6,24})/i
    );
    let freeCancelBy = '';
    if (cancelMatch) {
      const d = new Date(cancelMatch[1].trim());
      if (!Number.isNaN(d.getTime())) freeCancelBy = d.toISOString().slice(0, 10);
    }
  
    let category = 'Sightseeing';
    if (/flight|airline|boarding|terminal|gate|\b[A-Z]{2}\s?\d{2,4}\b/i.test(text)) category = 'Transit';
    else if (/hotel|check-in|night|suite|airbnb|lodge|resort/i.test(text)) category = 'Hotel';
    else if (/dinner|lunch|table|restaurant|opentable|resy/i.test(text)) category = 'Dining';
    else if (/train|rail|ferry|car rental|pickup|chauffeur/i.test(text)) category = 'Transit';
    else if (/tour|ticket|museum|castle|distillery/i.test(text)) category = 'Tour';
  
    const firstLine =
      text
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length >= 4 && !/^confirmation|^booking|^ref|^subject/i.test(l)) ||
      `${provider} Reservation`;
  
    return {
      title: firstLine.slice(0, 72),
      provider,
      category,
      confirmationRef,
      date,
      time,
      durationMins: category === 'Hotel' ? 60 : 90,
      costUSD,
      freeCancelBy,
      location: '',
      notes: `Imported from ${provider}${confirmationRef ? ` (Ref: ${confirmationRef})` : ''}`,
    };
  };
  
  export default async function handler(req, res) {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  
    try {
      const { mode = 'text', rawText = '', flightNumber = '', date = '' } = req.body || {};
  
      if (mode === 'flight') {
        const cleanFlight = String(flightNumber || '').trim().toUpperCase().replace(/\s+/g, '');
        if (!cleanFlight) {
          return res.status(400).json({ error: 'Flight number is required (e.g., UA36 or BA1432).' });
        }
  
        // Optional live AeroDataBox lookup if AERODATABOX_API_KEY is configured in Vercel
        const apiKey = process.env.AERODATABOX_API_KEY;
        if (apiKey && date) {
          try {
            const url = `https://aerodatabox.p.rapidapi.com/flights/number/${encodeURIComponent(cleanFlight)}/${encodeURIComponent(date)}`;
            const r = await fetch(url, {
              headers: {
                'X-RapidAPI-Key': apiKey,
                'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com',
              },
            });
            if (r.ok) {
              const list = await r.json();
              const f = Array.isArray(list) ? list[0] : list;
              if (f?.departure && f?.arrival) {
                return res.status(200).json({
                  source: 'aerodatabox_live',
                  booking: {
                    title: `${f.airline?.name || cleanFlight} ${cleanFlight} (${f.departure.airport?.iata || ''} → ${f.arrival.airport?.iata || ''})`,
                    provider: f.airline?.name || 'Airline',
                    category: 'Transit',
                    confirmationRef: '',
                    date,
                    time: (f.departure.scheduledTime?.local || '').slice(11, 16) || '09:00',
                    durationMins: 120,
                    costUSD: 0,
                    freeCancelBy: '',
                    location: `${f.departure.airport?.name || ''} Terminal ${f.departure.terminal || 'TBD'}`,
                    notes: `Arrives ${f.arrival.airport?.iata || ''} at ${(f.arrival.scheduledTime?.local || '').slice(11, 16) || 'TBD'} · Gate ${f.departure.gate || 'TBD'}`,
                  },
                });
              }
            }
          } catch {
            // Fall through gracefully to structured template
          }
        }
  
        // Built-in smart fallback when no external flight API key is set
        const airlineCode = cleanFlight.slice(0, 2);
        const airlineMap = {
          UA: 'United Airlines',
          BA: 'British Airways',
          DL: 'Delta Air Lines',
          AA: 'American Airlines',
          VS: 'Virgin Atlantic',
          EI: 'Aer Lingus',
          LH: 'Lufthansa',
          AF: 'Air France',
        };
        const airlineName = airlineMap[airlineCode] || 'Commercial Flight';
  
        return res.status(200).json({
          source: 'smart_fallback',
          booking: {
            title: `${airlineName} ${cleanFlight}`,
            provider: airlineName,
            category: 'Transit',
            confirmationRef: '',
            date: date || new Date().toISOString().slice(0, 10),
            time: '09:00',
            durationMins: 120,
            costUSD: 0,
            freeCancelBy: '',
            location: 'Airport Terminal (Verify Gate)',
            notes: `Flight ${cleanFlight} imported. Confirm terminal & boarding time on airline app.`,
          },
        });
      }
  
      const booking = parseRawConfirmationText(rawText);
      return res.status(200).json({ source: 'server_parser', booking });
    } catch (err) {
      return res.status(500).json({ error: 'Could not parse booking.' });
    }
  }
  