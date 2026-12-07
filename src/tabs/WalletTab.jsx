// ============================================================================
// Roamly v35 — Bookings & Confirmation Wallet Tab
// Upgraded with "Magic Paste" Confirmation Importer (auto-parses emails & links
// straight to Itinerary!) + 1-Click Offline Emergency Vault & JSON Backup
// File: src/tabs/WalletTab.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  Wallet,
  Copy,
  Check,
  Plus,
  Trash2,
  Download,
  ShieldCheck,
  Sparkles,
  CalendarPlus,
  ShieldAlert,
  ClipboardPaste,
} from 'lucide-react';
import { formatMoney, formatTime12 } from '../utils/formatters';
import { parseMagicConfirmation } from '../utils/exportAndParsers';

const SAMPLE_MAGIC_EMAILS = [
  {
    label: 'Try Sample: OpenTable Dinner',
    text: `The Witchery by the Castle — Secret Garden Table\nProvider: OpenTable VIP\nConfirmation: OT-8842W\nTime: 6:30 PM\nDeposit Hold: £100`,
  },
  {
    label: 'Try Sample: Skye Boat Charter',
    text: `Private Hebridean Wildlife Boat Charter (Portree)\nProvider: GetYourGuide\nBooking Reference: GYG-5519K\nDeparture: 10:30 AM\nTotal Paid: $320`,
  },
];

export default function WalletTab({ state, highlightedWalletId, actions }) {
  const [copiedId, setCopiedId] = useState(null);
  const [magicOpen, setMagicOpen] = useState(false);
  const [magicRaw, setMagicRaw] = useState('');
  const [magicPreview, setMagicPreview] = useState(null);
  const [magicTargetDayId, setMagicTargetDayId] = useState('none');

  const [draft, setDraft] = useState({
    title: '',
    provider: '',
    code: '',
    status: 'Confirmed',
    costUSD: '',
  });

  const totalConfirmedUSD = (state.wallet || []).reduce(
    (sum, item) => sum + (Number(item.costUSD) || 0),
    0
  );

  const handleCopy = (id, code) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch (_err) {
      // clipboard unavailable in restricted iframe
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  const handleAddBooking = (e) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.code.trim()) return;
    actions.addWalletItem({
      title: draft.title.trim(),
      provider: draft.provider.trim() || 'Direct Booking',
      code: draft.code.trim().toUpperCase(),
      status: draft.status,
      costUSD: parseFloat(draft.costUSD) || 0,
    });
    setDraft({
      title: '',
      provider: '',
      code: '',
      status: 'Confirmed',
      costUSD: '',
    });
  };

  const handleParseMagic = (rawText) => {
    setMagicRaw(rawText);
    const parsed = parseMagicConfirmation(rawText);
    setMagicPreview(parsed);
  };

  const handleConfirmMagicImport = () => {
    if (!magicPreview) return;
    actions.importMagicBooking(
      magicPreview,
      magicTargetDayId === 'none' ? null : magicTargetDayId
    );
    setMagicRaw('');
    setMagicPreview(null);
    setMagicTargetDayId('none');
    setMagicOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* 1. HEADER SUMMARY & QUICK UTILITIES */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#C85A32]" />
            <span>Bookings & Confirmation Wallet</span>
          </h3>
          <p className="text-xs text-[#6B726E] mt-0.5">
            {(state.wallet || []).length} stored passes ·{' '}
            <strong>{formatMoney(totalConfirmedUSD, state.currency)}</strong>{' '}
            confirmed value. Codes auto-link right onto matching{' '}
            <strong>Itinerary</strong> cards!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMagicOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition ${
              magicOpen
                ? 'bg-[#C85A32] text-white border-[#C85A32]'
                : 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {magicOpen ? 'Close Magic Paste' : 'Magic Paste Email'}
          </button>
          <button
            type="button"
            onClick={actions.openEmergencyVault}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-extrabold hover:bg-rose-100"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Offline SOS Vault
          </button>
          <button
            type="button"
            onClick={actions.openBackupModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            <Download className="h-3.5 w-3.5" />
            Backup JSON
          </button>
        </div>
      </div>

      {/* 2. "MAGIC PASTE" CONFIRMATION IMPORTER PANEL */}
      {magicOpen && (
        <div className="rounded-2xl bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/50 border-2 border-amber-300 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-[#16322B] flex items-center gap-1.5">
                <ClipboardPaste className="h-4 w-4 text-[#C85A32]" />
                <span>Magic Paste Confirmation Importer</span>
              </h4>
              <p className="text-xs text-[#6B726E]">
                Paste raw booking confirmation text from OpenTable, United,
                Booking.com, or GetYourGuide—Roamly extracts the code, price,
                provider & time automatically.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_MAGIC_EMAILS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => handleParseMagic(sample.text)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:border-[#16322B] text-[11px] font-bold text-[#16322B]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={4}
            value={magicRaw}
            onChange={(e) => handleParseMagic(e.target.value)}
            placeholder="Paste confirmation email snippet here (e.g., Reservation at The Witchery, Confirmation # OT-8842W, 6:30 PM, £100)..."
            className="w-full p-3 rounded-xl border border-[#E7E1D6] bg-white text-xs font-medium text-[#16322B] focus:outline-none focus:border-[#16322B]"
          />

          {magicPreview && (
            <div className="rounded-xl bg-white border border-emerald-300 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-emerald-900">
                  ✓ Parsed Confirmation Preview ({magicPreview.category})
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-950 font-mono text-xs font-extrabold">
                  {magicPreview.code}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <label className="sm:col-span-2 font-bold text-[#6B726E] space-y-1">
                  <span>Title</span>
                  <input
                    type="text"
                    value={magicPreview.title}
                    onChange={(e) =>
                      setMagicPreview({
                        ...magicPreview,
                        title: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] font-bold text-[#16322B]"
                  />
                </label>
                <label className="font-bold text-[#6B726E] space-y-1">
                  <span>Provider</span>
                  <input
                    type="text"
                    value={magicPreview.provider}
                    onChange={(e) =>
                      setMagicPreview({
                        ...magicPreview,
                        provider: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] font-bold text-[#16322B]"
                  />
                </label>
                <label className="font-bold text-[#6B726E] space-y-1">
                  <span>Est. Cost (USD)</span>
                  <input
                    type="number"
                    min="0"
                    value={magicPreview.costUSD}
                    onChange={(e) =>
                      setMagicPreview({
                        ...magicPreview,
                        costUSD: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] font-bold text-[#16322B]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7E1D6]">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#16322B]">
                  <CalendarPlus className="h-4 w-4 text-[#C85A32]" />
                  <span>
                    Also add to Itinerary (
                    {formatTime12(magicPreview.startTime)}):
                  </span>
                  <select
                    value={magicTargetDayId}
                    onChange={(e) => setMagicTargetDayId(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
                  >
                    <option value="none">Wallet Only (Don't add stop)</option>
                    {state.days.map((d) => (
                      <option key={d.id} value={d.id}>
                        Add to Day {d.dayNum} ({d.city})
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={handleConfirmMagicImport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Save Parsed Booking
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. MANUAL QUICK-ADD CONFIRMATION FORM */}
      <form
        onSubmit={handleAddBooking}
        className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm grid grid-cols-1 sm:grid-cols-6 gap-2"
      >
        <input
          type="text"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          placeholder="Booking name (e.g., Talisker Tasting Room)"
          className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-semibold text-[#16322B]"
        />
        <input
          type="text"
          value={draft.provider}
          onChange={(e) => setDraft({ ...draft, provider: e.target.value })}
          placeholder="Provider (e.g., OpenTable)"
          className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-semibold text-[#16322B]"
        />
        <input
          type="text"
          value={draft.code}
          onChange={(e) => setDraft({ ...draft, code: e.target.value })}
          placeholder="Confirmation Code"
          className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-extrabold uppercase text-[#16322B]"
        />
        <input
          type="number"
          min="0"
          value={draft.costUSD}
          onChange={(e) => setDraft({ ...draft, costUSD: e.target.value })}
          placeholder="Cost (USD)"
          className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
        >
          <Plus className="h-3.5 w-3.5" /> Add Pass
        </button>
      </form>

      {/* 4. WALLET PASS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {(state.wallet || []).map((item) => {
          const isHighlighted = highlightedWalletId === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 shadow-sm flex flex-col justify-between gap-3 transition ${
                isHighlighted
                  ? 'ring-2 ring-[#C85A32] bg-amber-50/50 border-[#C85A32]'
                  : 'bg-white border-[#E7E1D6]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase">
                    <ShieldCheck className="h-3 w-3" />
                    {item.status}
                  </span>
                  <h4 className="text-sm font-extrabold text-[#16322B] mt-1.5">
                    {item.title}
                  </h4>
                  <div className="text-xs text-[#6B726E]">{item.provider}</div>
                </div>
                <button
                  type="button"
                  onClick={() => actions.deleteWalletItem(item.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  title="Remove from Wallet"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-dashed border-[#E7E1D6]">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] font-mono text-xs font-extrabold text-[#16322B]">
                    {item.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.code)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E7E1D6] bg-white hover:bg-[#FAF8F4] text-[11px] font-bold text-[#16322B]"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>

                <span className="text-xs font-extrabold text-[#16322B]">
                  {item.costUSD > 0
                    ? formatMoney(item.costUSD, state.currency)
                    : 'Points / Included'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
