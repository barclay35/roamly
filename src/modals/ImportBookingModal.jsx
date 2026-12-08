// ============================================================================
// Roamly v35.9 — Unified External Booking Importer Modal
// 4 Ingestion Methods:
//   1. Paste Confirmation Email / Text (uses /api/parse-booking + offline fallback)
//   2. Boarding Pass Barcode (100% offline IATA BCBP decoder)
//   3. Upload .ics Calendar File (100% offline parser)
//   4. Flight # + Date Lookup
// Includes editable review card & Free Cancellation Cutoff for 48h Watchdog!
// File: src/modals/ImportBookingModal.jsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  QrCode,
  Calendar,
  Plane,
  Sparkles,
  Check,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import {
  parseIataBcbpBarcode,
  parseIcsFileText,
  parseBookingTextOffline,
} from '../utils/bookingParsers';

export default function ImportBookingModal({
  isOpen,
  onClose,
  days = [],
  defaultDayIndex = 0,
  onConfirmImport,
}) {
  const [tab, setTab] = useState('paste'); // 'paste' | 'barcode' | 'ics' | 'flight'
  const [rawText, setRawText] = useState('');
  const [barcodeText, setBarcodeText] = useState('');
  const [flightNum, setFlightNum] = useState('');
  const [flightDate, setFlightDate] = useState(days[defaultDayIndex]?.date || '2027-06-12');
  const [targetDayIdx, setTargetDayIdx] = useState(defaultDayIndex);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setDraft(null);
      setTargetDayIdx(defaultDayIndex);
      if (days[defaultDayIndex]?.date) setFlightDate(days[defaultDayIndex].date);
    }
  }, [isOpen, defaultDayIndex, days]);

  if (!isOpen) return null;

  const handleParseText = async () => {
    if (!rawText.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/parse-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'text', rawText }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.booking) {
          setDraft(data.booking);
          return;
        }
      }
      setDraft(parseBookingTextOffline(rawText));
    } catch {
      setDraft(parseBookingTextOffline(rawText));
    } finally {
      setBusy(false);
    }
  };

  const handleDecodeBarcode = () => {
    setError('');
    const decoded = parseIataBcbpBarcode(barcodeText);
    if (!decoded) {
      setError('Could not read IATA BCBP barcode string. Paste a valid string starting with "M1...".');
      return;
    }
    setDraft(decoded);
  };

  const handleIcsUpload = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseIcsFileText(String(reader.result || ''));
      if (!parsed.length) {
        setError('No calendar events found in that .ics file.');
        return;
      }
      setDraft(parsed[0]);
    };
    reader.readAsText(file);
  };

  const handleFlightLookup = async () => {
    if (!flightNum.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/parse-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'flight', flightNumber: flightNum, date: flightDate }),
      });
      const data = await res.json();
      if (!res.ok || !data?.booking) {
        setError(data?.error || 'Could not look up that flight.');
        return;
      }
      setDraft(data.booking);
    } catch {
      setError('Network unavailable — switch to Paste or Barcode tab for offline import.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!draft?.title?.trim()) return;
    onConfirmImport?.(draft, targetDayIdx);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import External Booking"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6DEC8] dark:border-slate-800 bg-[#F7F2E8] dark:bg-slate-900 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#1F2E28] dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#C85A32]" />
              Import External Booking
            </h2>
            <p className="text-xs text-[#5C6B64] dark:text-slate-400">
              Bring in flights, hotels, trains, or tours already booked on any outside site.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-black/5 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Method Tabs */}
        <div className="flex flex-wrap gap-1.5 px-6 pt-4">
          {[
            { id: 'paste', label: 'Paste Confirmation', icon: FileText },
            { id: 'flight', label: 'Flight # Lookup', icon: Plane },
            { id: 'barcode', label: 'Boarding Pass', icon: QrCode },
            { id: 'ics', label: 'Upload .ics', icon: Calendar },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border min-h-[38px] transition ${
                  active
                    ? 'bg-[#1E5647] text-white border-[#1E5647]'
                    : 'bg-[#FDFBF7] dark:bg-slate-800 text-[#1F2E28] dark:text-slate-200 border-[#E6DEC8] dark:border-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Input Area per Tab */}
          {!draft && tab === 'paste' && (
            <div className="space-y-3">
              <textarea
                rows={5}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste any confirmation email or receipt (Airline, Airbnb, Booking.com, OpenTable, ScotRail, Viator)..."
                className="w-full p-3 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
              />
              <button
                type="button"
                disabled={busy || !rawText.trim()}
                onClick={handleParseText}
                className="px-4 py-2.5 rounded-xl bg-[#1E5647] hover:opacity-90 text-white text-xs font-extrabold disabled:opacity-40 min-h-[42px]"
              >
                {busy ? 'Extracting Booking Details...' : 'Extract Booking Details →'}
              </button>
            </div>
          )}

          {!draft && tab === 'flight' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 font-bold">
                  <span>Flight Number</span>
                  <input
                    type="text"
                    value={flightNum}
                    onChange={(e) => setFlightNum(e.target.value.toUpperCase())}
                    placeholder="e.g., UA36 or BA1432"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 font-mono uppercase"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>Departure Date</span>
                  <input
                    type="date"
                    value={flightDate}
                    onChange={(e) => setFlightDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800"
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={busy || !flightNum.trim()}
                onClick={handleFlightLookup}
                className="px-4 py-2.5 rounded-xl bg-[#1E5647] text-white text-xs font-extrabold disabled:opacity-40 min-h-[42px]"
              >
                {busy ? 'Looking Up Flight...' : 'Look Up Flight →'}
              </button>
            </div>
          )}

          {!draft && tab === 'barcode' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C6B64] dark:text-slate-400">
                100% offline &amp; private: paste the decoded IATA BCBP string from any boarding pass QR/Aztec barcode.
              </p>
              <textarea
                rows={3}
                value={barcodeText}
                onChange={(e) => setBarcodeText(e.target.value)}
                placeholder="M1SMITH/ALEX          EABC123 EWREDIUA 0036 163Y014A0024 100"
                className="w-full p-3 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 font-mono text-xs"
              />
              <button
                type="button"
                disabled={!barcodeText.trim()}
                onClick={handleDecodeBarcode}
                className="px-4 py-2.5 rounded-xl bg-[#1E5647] text-white text-xs font-extrabold disabled:opacity-40 min-h-[42px]"
              >
                Decode Boarding Pass Offline →
              </button>
            </div>
          )}

          {!draft && tab === 'ics' && (
            <div className="p-6 rounded-2xl border-2 border-dashed border-[#E6DEC8] dark:border-slate-700 text-center space-y-3">
              <Upload className="h-7 w-7 text-[#C85A32] mx-auto" />
              <div className="text-xs font-bold">
                Upload a `.ics` calendar file attached to any flight, hotel, or restaurant email
              </div>
              <input
                type="file"
                accept=".ics,text/calendar"
                onChange={handleIcsUpload}
                className="text-xs mx-auto block"
              />
            </div>
          )}

          {/* Editable Review Card Before Saving */}
          {draft && (
            <form onSubmit={handleSave} className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                  ✓ Extracted! Review &amp; Confirm:
                </span>
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="text-xs font-bold text-[#C85A32] hover:underline"
                >
                  Start Over
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="sm:col-span-2 space-y-1 font-bold">
                  <span>Reservation Title</span>
                  <input
                    type="text"
                    required
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800"
                  />
                </label>

                <label className="space-y-1 font-bold">
                  <span>Assign to Trip Day</span>
                  <select
                    value={targetDayIdx}
                    onChange={(e) => setTargetDayIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800"
                  >
                    {days.map((d, idx) => (
                      <option key={d.id || idx} value={idx}>
                        Day {d.dayNum || idx + 1} — {d.city} ({d.date})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 font-bold">
                  <span>Start Time</span>
                  <input
                    type="time"
                    value={draft.time || '10:00'}
                    onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800"
                  />
                </label>

                <label className="space-y-1 font-bold">
                  <span>Confirmation Code</span>
                  <input
                    type="text"
                    value={draft.confirmationRef || ''}
                    onChange={(e) => setDraft({ ...draft, confirmationRef: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 font-mono uppercase"
                  />
                </label>

                <label className="space-y-1 font-bold">
                  <span>Free Cancellation By (48h Watchdog)</span>
                  <input
                    type="date"
                    value={draft.freeCancelBy || ''}
                    onChange={(e) => setDraft({ ...draft, freeCancelBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 text-xs font-bold min-h-[42px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#C85A32] hover:opacity-90 text-white text-xs font-extrabold min-h-[42px]"
                >
                  <Check className="h-4 w-4" />
                  Add to Itinerary &amp; Wallet
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}