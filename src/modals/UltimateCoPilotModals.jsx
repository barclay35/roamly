// ============================================================================
// Roamly v35 — Ultimate Co-Pilot & Luxury Concierge Modals (6 Modals):
// 1. Offline Safety, Medical & Emergency Vault
// 2. Translated Full-Screen Chef Allergy Card
// 3. Flight Delay & Passenger Rights Shield (UK261 / EU261 / US DOT)
// 4. Pocket Currency & Local Tipping Calculator
// 5. "We Have 45 Free Mins" Serendipity Gem Picker
// 6. Post-Trip Memory Journal & Shareable "Trip Wrapped" Recap Card
// File: src/modals/UltimateCoPilotModals.jsx
// ============================================================================

import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Download,
  Phone,
  Baby,
  Accessibility,
  Heart,
  Globe,
  Plane,
  Clock,
  CheckCircle2,
  Calculator,
  Sparkles,
  Plus,
  Award,
  Star,
  Copy,
  Check,
  Printer,
  AlertTriangle,
} from 'lucide-react';
import {
  formatMoney,
  formatTime12,
  formatDateShort,
} from '../utils/formatters';
import { HOTELS_BY_ID, VENUES_BY_ID } from '../data/catalog';
import {
  EMERGENCY_VAULT,
  SERENDIPITY_GEMS,
  CHEF_ALLERGY_TRANSLATIONS,
} from '../data/ultimateData';
import {
  downloadOfflineEmergencyHtml,
  evaluateFlightDelayRights,
  computeTipAndFx,
} from '../utils/exportAndParsers';
import { computeTripBudget } from '../engines/loyaltyBudget';
import { ModalShell } from '../components/UiPrimitives';

// ----------------------------------------------------------------------------
// 1. OFFLINE SAFETY, MEDICAL & EMERGENCY VAULT MODAL
// ----------------------------------------------------------------------------
export function EmergencyVaultModal({
  open,
  onClose,
  state,
  onUpdateInsurance,
}) {
  const [selectedCity, setSelectedCity] = useState('Edinburgh');
  const [editingIns, setEditingIns] = useState(false);

  const care = state.careAddOns || {};
  const ins = state.insuranceInfo || {};
  const cityInfo = EMERGENCY_VAULT[selectedCity] || EMERGENCY_VAULT.Edinburgh;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Offline Safety, Medical & Emergency Vault"
      subtitle="Zero-signal protection for the Scottish Highlands & Isle of Skye"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Top SOS Banner + Offline Pocket Sheet Download */}
        <div className="rounded-2xl bg-rose-900 text-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-200">
              <ShieldAlert className="h-4 w-4" />
              <span>UK Emergency: 999 or 112 · Medical Advice: NHS 111</span>
            </div>
            <p className="text-xs text-rose-100/90 mt-1">
              Download your self-contained Offline HTML Pocket Sheet before
              driving north of Inverness—works in Safari/Chrome with zero cell
              signal.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadOfflineEmergencyHtml(state, HOTELS_BY_ID, EMERGENCY_VAULT)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-950 text-xs font-extrabold hover:bg-rose-50 shadow-sm shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download Offline Sheet (.html)
          </button>
        </div>

        {/* City Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.keys(EMERGENCY_VAULT).map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                selectedCity === city
                  ? 'bg-[#16322B] text-white border-[#16322B]'
                  : 'bg-white text-[#16322B] border-[#E7E1D6]'
              }`}
            >
              {city}
            </button>
          ))}
        </div>

        {/* City Medical & Care Pins */}
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2.5 text-xs">
          <div className="font-extrabold text-sm text-[#16322B]">
            {selectedCity} Urgent Care, Pharmacy & Embassy
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6]">
              <div className="text-[10px] font-extrabold uppercase text-rose-700">
                Nearest Urgent Care (A&E)
              </div>
              <div className="font-bold text-[#16322B] mt-0.5">
                {cityInfo.urgentCare}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6]">
              <div className="text-[10px] font-extrabold uppercase text-emerald-700">
                Late / 24h Pharmacy
              </div>
              <div className="font-bold text-[#16322B] mt-0.5">
                {cityInfo.pharmacy24h}
              </div>
            </div>
          </div>

          {care.infant?.enabled && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2">
              <Baby className="h-4 w-4 text-[#C85A32] shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-amber-950">
                  Pediatric Urgent Care ({care.infant.name} Add-On):
                </div>
                <div className="text-amber-900">{cityInfo.pediatricCare}</div>
              </div>
            </div>
          )}

          {care.mobility?.enabled && (
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2">
              <Accessibility className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-sky-950">
                  Step-Free Accessible Clinic ({care.mobility.label}):
                </div>
                <div className="text-sky-900">{cityInfo.accessibleClinic}</div>
              </div>
            </div>
          )}

          {care.pet?.enabled && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2">
              <Heart className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-emerald-950">
                  24/7 Emergency Vet ({care.pet.petName}):
                </div>
                <div className="text-emerald-900">{cityInfo.emergencyVet}</div>
              </div>
            </div>
          )}

          <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 text-[#16322B] shrink-0" />
            <span className="text-[#16322B]">
              <strong>US Consulate / Embassy:</strong> {cityInfo.embassy}
            </span>
          </div>
        </div>

        {/* Editable Travel Insurance & Medical Quick Card */}
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#16322B]">
              Travel Insurance & Emergency Contact Card
            </span>
            <button
              type="button"
              onClick={() => setEditingIns((e) => !e)}
              className="text-xs font-extrabold text-[#C85A32] hover:underline"
            >
              {editingIns ? 'Done' : 'Edit Policy Details'}
            </button>
          </div>

          {editingIns ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Insurance Provider</span>
                <input
                  type="text"
                  value={ins.provider || ''}
                  onChange={(e) =>
                    onUpdateInsurance({ provider: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Policy Number</span>
                <input
                  type="text"
                  value={ins.policyNumber || ''}
                  onChange={(e) =>
                    onUpdateInsurance({ policyNumber: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B] font-mono"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>24/7 Assistance Hotline</span>
                <input
                  type="text"
                  value={ins.hotline || ''}
                  onChange={(e) =>
                    onUpdateInsurance({ hotline: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Home Emergency Contact</span>
                <input
                  type="text"
                  value={ins.emergencyContact || ''}
                  onChange={(e) =>
                    onUpdateInsurance({ emergencyContact: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 font-bold text-[#6B726E]">
                <span>Medical / Allergy Notes</span>
                <input
                  type="text"
                  value={ins.medicalNotes || ''}
                  onChange={(e) =>
                    onUpdateInsurance({ medicalNotes: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#6B726E]">Provider:</span>{' '}
                <strong>{ins.provider}</strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Policy #:</span>{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#FAF8F4] font-bold">
                  {ins.policyNumber}
                </code>
              </div>
              <div>
                <span className="text-[#6B726E]">24/7 Hotline:</span>{' '}
                <strong>{ins.hotline}</strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Home Contact:</span>{' '}
                <strong>{ins.emergencyContact}</strong>
              </div>
              <div className="sm:col-span-2 text-[#6B726E]">
                Notes:{' '}
                <strong className="text-[#16322B]">{ins.medicalNotes}</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 2. TRANSLATED FULL-SCREEN CHEF ALLERGY CARD MODAL
// ----------------------------------------------------------------------------
export function ChefAllergyCardModal({
  open,
  onClose,
  state,
  onChangeLanguage,
}) {
  const dietary = state.careAddOns?.dietary || {
    allergies: ['Pescatarian'],
    language: 'en',
  };
  const [lang, setLang] = useState(dietary.language || 'en');

  const activeAllergies = useMemo(() => {
    const set = new Set(dietary.allergies || []);
    (state.travelers || []).forEach((t) => {
      (t.dietary || []).forEach((d) => {
        if (d !== 'No Restrictions') set.add(d);
      });
    });
    return set.size > 0 ? Array.from(set) : ['No Restrictions'];
  }, [dietary.allergies, state.travelers]);

  const pack = CHEF_ALLERGY_TRANSLATIONS[lang] || CHEF_ALLERGY_TRANSLATIONS.en;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Translated Chef Allergy & Dietary Card"
      subtitle="Show this high-contrast card directly to your server or chef anywhere in the world."
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Language Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Globe className="h-4 w-4 text-[#C85A32]" />
          {Object.entries(CHEF_ALLERGY_TRANSLATIONS).map(([code, entry]) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setLang(code);
                if (onChangeLanguage) onChangeLanguage(code);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                lang === code
                  ? 'bg-[#16322B] text-white border-[#16322B]'
                  : 'bg-white text-[#16322B] border-[#E7E1D6]'
              }`}
            >
              {entry.flag} {entry.label}
            </button>
          ))}
        </div>

        {/* High-Contrast Chef Display Card */}
        <div className="rounded-2xl bg-white border-4 border-rose-600 p-5 sm:p-6 shadow-md space-y-4">
          <div className="flex items-center gap-2 text-rose-700 font-black text-base sm:text-lg tracking-tight">
            <AlertTriangle className="h-6 w-6 shrink-0" />
            <span>{pack.header}</span>
          </div>

          <p className="text-sm sm:text-base font-semibold text-[#16322B] leading-relaxed">
            {pack.body}
          </p>

          <div className="space-y-2">
            {activeAllergies.map((item) => (
              <div
                key={item}
                className="px-4 py-3 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-950 font-black text-sm sm:text-base"
              >
                • {pack.items[item] || item}
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-rose-100 text-sm font-extrabold text-[#16322B]">
            {pack.thanks}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 3. FLIGHT DELAY & PASSENGER RIGHTS SHIELD (UK261 / EU261 / US DOT)
// ----------------------------------------------------------------------------
export function FlightDelayShieldModal({
  open,
  onClose,
  state,
  onLogDelayAndRipple,
}) {
  const [region, setRegion] = useState('UK261');
  const [delayHours, setDelayHours] = useState(3.5);
  const [distanceKm, setDistanceKm] = useState(5200);
  const [extraordinary, setExtraordinary] = useState(false);

  const passengers = Math.max(1, (state.travelers || []).length);
  const verdict = useMemo(
    () =>
      evaluateFlightDelayRights({
        region,
        delayHours,
        distanceKm,
        extraordinary,
        passengers,
      }),
    [region, delayHours, distanceKm, extraordinary, passengers]
  );

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Flight Delay & Passenger Rights Shield"
      subtitle="Instant UK261 / EU261 / US DOT compensation calculator, proof logger & Day-1 Arrival ripple"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Inputs */}
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1 font-bold text-[#6B726E]">
            <span>Jurisdiction</span>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
            >
              <option value="UK261">UK261 (UK Departures / UK Carriers)</option>
              <option value="EU261">EU261 (EU Departures / EU Carriers)</option>
              <option value="USDOT">US DOT (US Domestic / Refunds)</option>
            </select>
          </label>
          <label className="space-y-1 font-bold text-[#6B726E]">
            <span>Arrival Delay (Hours)</span>
            <input
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={delayHours}
              onChange={(e) => setDelayHours(Number(e.target.value) || 0)}
              className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
            />
          </label>
          <label className="space-y-1 font-bold text-[#6B726E]">
            <span>Flight Distance (km)</span>
            <select
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
            >
              <option value={900}>
                Short-Haul (&lt;1,500 km · e.g., EDI–LHR)
              </option>
              <option value={2400}>Medium-Haul (1,500–3,500 km)</option>
              <option value={5200}>
                Long-Haul (&gt;3,500 km · e.g., EWR–EDI)
              </option>
            </select>
          </label>

          <label className="sm:col-span-3 inline-flex items-center gap-2 font-bold text-[#16322B] cursor-pointer">
            <input
              type="checkbox"
              checked={extraordinary}
              onChange={(e) => setExtraordinary(e.target.checked)}
              className="accent-[#C85A32]"
            />
            <span>
              Airline claims "Extraordinary Circumstances" (Severe weather / ATC
              strike)
            </span>
          </label>
        </div>

        {/* Verdict Card */}
        <div
          className={`rounded-2xl border p-4 space-y-2.5 ${
            verdict.eligibleCash
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-amber-50 border-amber-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-extrabold uppercase text-[#6B726E]">
                Estimated Statutory Compensation ({region})
              </div>
              <div className="text-xl font-black text-[#16322B]">
                {verdict.totalLabel}
              </div>
              <div className="text-xs font-bold text-emerald-900">
                {verdict.perPassengerLabel}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onLogDelayAndRipple({
                  region,
                  delayHours,
                  totalLabel: verdict.totalLabel,
                  timestamp: new Date().toLocaleString(),
                });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm"
            >
              <Plane className="h-3.5 w-3.5" />
              Log Proof & Ripple Day 1 (+{Math.round(delayHours * 60)}m)
            </button>
          </div>

          <div className="rounded-xl bg-white/85 border border-black/5 p-3 text-xs text-[#16322B]">
            <strong>Duty of Care & Card Coverage:</strong> {verdict.dutyOfCare}
          </div>

          <ul className="space-y-1 text-xs text-[#16322B]">
            {verdict.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Saved Timestamp Logs */}
        {(state.delayLogs || []).length > 0 && (
          <div className="rounded-xl bg-white border border-[#E7E1D6] p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-[#16322B]">
              Timestamped Delay Claim Logs ({state.delayLogs.length})
            </div>
            {state.delayLogs.map((log) => (
              <div
                key={log.id}
                className="text-[11px] text-[#6B726E] flex items-center justify-between border-t border-[#E7E1D6] pt-1.5"
              >
                <span>
                  <strong>{log.region}</strong> · +{log.delayHours}h ·{' '}
                  {log.totalLabel}
                </span>
                <span className="font-mono">{log.timestamp}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 4. POCKET CURRENCY & LOCAL TIPPING CALCULATOR MODAL
// ----------------------------------------------------------------------------
export function TipFxModal({ open, onClose, state }) {
  const [amount, setAmount] = useState('78');
  const [fromCurrency, setFromCurrency] = useState('GBP');
  const [toCurrency, setToCurrency] = useState(
    state.currency === 'GBP' ? 'USD' : state.currency || 'USD'
  );
  const [tipPct, setTipPct] = useState(10);
  const [splitWays, setSplitWays] = useState(
    Math.max(1, (state.travelers || []).length)
  );

  const calc = useMemo(
    () =>
      computeTipAndFx({
        amount: parseFloat(amount) || 0,
        fromCurrency,
        toCurrency,
        tipPct,
        splitWays,
      }),
    [amount, fromCurrency, toCurrency, tipPct, splitWays]
  );

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Pocket Currency & Local Tipping Calculator"
      subtitle="Instant GBP / EUR / USD conversion with UK Service Charge etiquette"
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-2 space-y-1 font-bold text-[#6B726E]">
              <span>Bill Amount</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-base font-extrabold text-[#16322B]"
              />
            </label>
            <label className="space-y-1 font-bold text-[#6B726E]">
              <span>Paid In</span>
              <select
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
              >
                <option value="GBP">GBP (£)</option>
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>

          {/* Tip Presets */}
          <div className="space-y-1.5">
            <div className="font-bold text-[#6B726E]">
              Tip % (UK Norm: 0% Pub · 10–12.5% Table)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[0, 10, 12.5, 15, 18, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setTipPct(pct)}
                  className={`px-2.5 py-1.5 rounded-xl font-extrabold border ${
                    tipPct === pct
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-[#FAF8F4] text-[#16322B] border-[#E7E1D6]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 font-bold text-[#6B726E]">
              <span>Convert To</span>
              <select
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
              >
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </label>
            <label className="space-y-1 font-bold text-[#6B726E]">
              <span>Split Ways</span>
              <input
                type="number"
                min="1"
                max="12"
                value={splitWays}
                onChange={(e) =>
                  setSplitWays(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
              />
            </label>
          </div>
        </div>

        {/* Live Result Card */}
        <div className="rounded-2xl bg-[#16322B] text-white p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-emerald-200 font-bold">
            <span className="inline-flex items-center gap-1">
              <Calculator className="h-3.5 w-3.5" /> Total with {tipPct}% Tip
            </span>
            <span>
              Tip: {calc.fromSym}
              {calc.tipAmount}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black">
              {calc.fromSym}
              {calc.totalSource}
            </div>
            <div className="text-lg font-extrabold text-amber-300">
              ≈ {calc.toSym}
              {calc.convertedTotal} {toCurrency}
            </div>
          </div>
          {splitWays > 1 && (
            <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs font-bold text-emerald-100">
              <span>Each ({splitWays} people):</span>
              <span>
                {calc.fromSym}
                {calc.perPersonSource} ({calc.toSym}
                {calc.perPersonTarget})
              </span>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-950 font-semibold">
          <strong>Scotland Pro Tip:</strong> Always check the bottom of your
          restaurant bill for an optional <strong>12.5% Service Charge</strong>{' '}
          before adding a tip—and always tap <strong>Pay in GBP (£)</strong> on
          card terminals to skip poor USD conversion markups!
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 5. "WE HAVE 45 FREE MINS" SERENDIPITY GEM PICKER MODAL
// ----------------------------------------------------------------------------
export function SerendipityModal({ open, onClose, day, currency, onAddGem }) {
  if (!day) return null;
  const gems = SERENDIPITY_GEMS[day.city] || SERENDIPITY_GEMS.Edinburgh;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`✨ We Have 45 Free Mins in ${day.city}`}
      subtitle="Hyper-local hidden gems within 3–10 minutes that fit neatly without disrupting your next booking."
      maxWidth="max-w-xl"
    >
      <div className="space-y-3">
        {gems.map((gem) => (
          <div
            key={gem.id}
            className="rounded-2xl bg-white border border-[#E7E1D6] p-4 flex flex-wrap items-start justify-between gap-3 shadow-xs"
          >
            <div className="space-y-1 flex-1 min-w-[200px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-extrabold uppercase">
                  {gem.category}
                </span>
                <span className="text-[11px] font-bold text-[#6B726E] inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {gem.walkMins}m away ·{' '}
                  {gem.durationMins}m visit
                </span>
                <span className="text-[11px] font-extrabold text-emerald-800">
                  {gem.costUSD > 0
                    ? formatMoney(gem.costUSD, currency)
                    : 'Free'}
                </span>
              </div>
              <h4 className="text-sm font-extrabold text-[#16322B]">
                {gem.name}
              </h4>
              <p className="text-xs text-[#6B726E]">{gem.note}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onAddGem(day.id, gem);
                onClose();
              }}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
            >
              <Plus className="h-3.5 w-3.5" />
              Drop Into Day {day.dayNum}
            </button>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 6. POST-TRIP MEMORY JOURNAL & SHAREABLE "TRIP WRAPPED" RECAP CARD
// ----------------------------------------------------------------------------
export function TripWrappedModal({ open, onClose, state }) {
  const [copied, setCopied] = useState(false);
  const budget = useMemo(() => computeTripBudget(state), [state]);

  const stats = useMemo(() => {
    const citiesCount = (state.cities || []).filter((c) => c.nights > 0).length;
    const totalStops = (state.days || []).reduce(
      (sum, d) =>
        sum + (d.stops || []).filter((s) => !s.skipped && !s.anchor).length,
      0
    );
    const memoriesList = Object.entries(state.memories || {})
      .map(([stopId, mem]) => {
        let title = 'Memorable Stop';
        let city = 'Scotland';
        for (const d of state.days || []) {
          const found = (d.stops || []).find((s) => s.id === stopId);
          if (found) {
            title = VENUES_BY_ID[found.venueId]?.name || found.title || title;
            city = d.city;
            break;
          }
        }
        return { stopId, title, city, ...mem };
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));

    return {
      citiesCount,
      totalStops,
      milesDriven: 487,
      memoriesList,
    };
  }, [state]);

  const handleCopyRecap = () => {
    const topMem = stats.memoriesList[0];
    const summary = `✨ ${state.tripTitle} — Roamly Wrapped\n📅 ${
      state.days.length
    } Days · ${stats.citiesCount} Regions · ~${stats.milesDriven} mi driven · ${
      stats.totalStops
    } curated stops\n🏆 Points Redeemed: ${budget.totalPointsBurned.toLocaleString()} pts (saved ${formatMoney(
      budget.cashSavedByPointsUSD,
      state.currency
    )} + ${formatMoney(budget.totalPerkValueUSD, state.currency)} perks)\n${
      topMem ? `⭐ Top Memory: ${topMem.title} — "${topMem.note}"` : ''
    }`;
    try {
      navigator.clipboard?.writeText(summary);
    } catch (_err) {
      // ignore restricted clipboard
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Roamly Trip Wrapped & Memory Journal"
      subtitle="Your shareable end-of-trip highlights, ratings & savings recap"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Shareable Gradient Hero Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#16322B] via-[#1E473D] to-[#C85A32] text-white p-5 sm:p-6 shadow-lg space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold uppercase tracking-wider">
                <Sparkles className="h-3 w-3 text-amber-300" />
                Roamly Trip Wrapped
              </div>
              <h3 className="text-xl sm:text-2xl font-black mt-2">
                {state.tripTitle}
              </h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                {formatDateShort(state.startDate)} ·{' '}
                {(state.travelers || []).map((t) => t.name).join(' & ')}
              </p>
            </div>
            <Award className="h-9 w-9 text-amber-300 shrink-0" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
              <div className="text-[10px] uppercase font-bold text-emerald-200">
                Miles Driven
              </div>
              <div className="text-lg font-black">{stats.milesDriven} mi</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
              <div className="text-[10px] uppercase font-bold text-emerald-200">
                Stops Explored
              </div>
              <div className="text-lg font-black">{stats.totalStops}</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
              <div className="text-[10px] uppercase font-bold text-emerald-200">
                Cash Saved
              </div>
              <div className="text-lg font-black">
                {formatMoney(
                  budget.cashSavedByPointsUSD + budget.totalPerkValueUSD,
                  state.currency
                )}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
              <div className="text-[10px] uppercase font-bold text-emerald-200">
                Est. Cash Total
              </div>
              <div className="text-lg font-black">
                {formatMoney(budget.totalEstimatedCashUSD, state.currency)}
              </div>
            </div>
          </div>
        </div>

        {/* Saved Memory Journal Entries */}
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2.5">
          <div className="text-xs font-extrabold text-[#16322B]">
            Top-Rated Memories & Highlights ({stats.memoriesList.length})
          </div>
          {stats.memoriesList.length === 0 ? (
            <p className="text-xs text-[#6B726E]">
              Rate any stop inside your Itinerary tab (open Controls → Memory
              Journal) to fill your Trip Wrapped card!
            </p>
          ) : (
            <div className="space-y-2">
              {stats.memoriesList.map((m) => (
                <div
                  key={m.stopId}
                  className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#16322B]">
                      {m.title}{' '}
                      <span className="font-semibold text-[#6B726E]">
                        · {m.city}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: m.rating || 5 }).map((_, i) => (
                        <Star key={i} className="h-3 w-3 fill-amber-400" />
                      ))}
                    </span>
                  </div>
                  {m.note && (
                    <p className="text-xs text-[#6B726E] italic">"{m.note}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-extrabold text-[#16322B]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Recap
          </button>
          <button
            type="button"
            onClick={handleCopyRecap}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                Shareable Summary!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy Shareable Recap
              </>
            )}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
