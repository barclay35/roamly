// ============================================================================
// Roamly v35.8 — Ultimate Co-Pilot & White-Glove Concierge Modals:
// 1. Offline Safety, Medical, Private Insurance & Medevac/Card Concierge Vault
// 2. Translated Full-Screen Chef Allergy Card (Dark-Mode Safe High Contrast)
// 3. Flight Delay & Passenger Rights Shield (UK261 / EU261 / US DOT)
// 4. Pocket Currency & Local Tipping Calculator (8 Global Currencies)
// 5. "We Have 45 Free Mins" Serendipity Gem Picker
// 6. Post-Trip Memory Journal & Shareable "Roamly Trip Wrapped" (Host-Mode Aware)
// File: src/modals/UltimateCoPilotModals.jsx
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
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
  Lock,
} from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  formatMoney,
  formatDateShort,
} from '../utils/formatters';
import { VENUES_BY_ID } from '../data/catalog';
import { CHEF_ALLERGY_TRANSLATIONS } from '../data/ultimateData';
import {
  getDestinationPack,
  getRegionProfile,
  getAllHotels,
} from '../data/destinationPacks';
import {
  downloadOfflineEmergencyHtml,
  evaluateFlightDelayRights,
  computeTipAndFx,
} from '../utils/exportAndParsers';
import { computeTripBudget } from '../engines/loyaltyBudget';
import { ModalShell } from '../components/UiPrimitives';

// ----------------------------------------------------------------------------
// 1. OFFLINE SAFETY, MEDICAL & WHITE-GLOVE MEDEVAC / CONCIERGE VAULT
// ----------------------------------------------------------------------------
export function EmergencyVaultModal({
  open,
  onClose,
  state,
  onUpdateInsurance,
  onUpdateVipProtection,
}) {
  const pack = getDestinationPack(state?.destinationId || 'scotland');
  const region = getRegionProfile(state);
  const vaultKeys = Object.keys(pack.emergencyVault || {});
  const [selectedCity, setSelectedCity] = useState(vaultKeys[0] || region.defaultCity);
  const [editingIns, setEditingIns] = useState(false);
  const [editingVip, setEditingVip] = useState(false);

  const care = state.careAddOns || {};
  const ins = state.insuranceInfo || {};
  const vip = state.vipProtection || {};
  const cityInfo =
    pack.emergencyVault?.[selectedCity] ||
    pack.emergencyVault?.[vaultKeys[0]] ||
    {};

  const handleDownloadOffline = () => {
    const mergedHotelsById = Object.fromEntries(
      getAllHotels(state).map((h) => [h.id, h])
    );
    downloadOfflineEmergencyHtml(state, mergedHotelsById, pack.emergencyVault);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Offline Safety, Medical & White-Glove Protection Vault"
      subtitle={`Zero-signal protection for ${region.countryName} · Personal policy & medevac data stays strictly private`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-rose-900 text-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-200">
              <ShieldAlert className="h-4 w-4" />
              <span>
                {region.countryName} Emergency: {region.emergencyNumber} · Medical:{' '}
                {region.medicalAdviceLine}
              </span>
            </div>
            <p className="text-xs text-rose-100/90 mt-1">
              Download your self-contained Offline HTML Pocket Sheet before rural drives—works in
              Safari/Chrome with zero cell signal.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadOffline}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-950 text-xs font-extrabold hover:bg-rose-50 shadow-sm shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download Offline Sheet (.html)
          </button>
        </div>

        {/* Privacy Assurance Strip */}
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 flex items-center gap-2 text-[11px] font-bold text-emerald-950">
          <Lock className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
          <span>
            Private Vault: Insurance, Medevac & Card Concierge details save strictly to your
            personal account and are never copied into shared group trips or share links.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {vaultKeys.map((city) => (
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

        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2.5 text-xs">
          <div className="font-extrabold text-sm text-[#16322B]">
            {selectedCity} Urgent Care, Pharmacy & Embassy
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6]">
              <div className="text-[10px] font-extrabold uppercase text-rose-700">
                Nearest Urgent Care (A&E)
              </div>
              <div className="font-bold text-[#16322B] mt-0.5">{cityInfo.urgentCare}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6]">
              <div className="text-[10px] font-extrabold uppercase text-emerald-700">
                Late / 24h Pharmacy
              </div>
              <div className="font-bold text-[#16322B] mt-0.5">{cityInfo.pharmacy24h}</div>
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
              <strong>Embassy / Consulate:</strong> {cityInfo.embassy}
            </span>
          </div>
        </div>

        {/* WHITE-GLOVE PROTECTION CARD (MEDEVAC, CARD CONCIERGE & PRIVATE ADVISOR) */}
        <div className="rounded-2xl bg-amber-50/40 border border-amber-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#16322B] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#C85A32]" />
              White-Glove Medevac, Card Concierge & Advisor Lines
            </span>
            <button
              type="button"
              onClick={() => setEditingVip((v) => !v)}
              className="text-xs font-extrabold text-[#C85A32] hover:underline"
            >
              {editingVip ? 'Done' : 'Edit VIP Lines'}
            </button>
          </div>

          {editingVip ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Medevac Provider (Medjet / Global Rescue)</span>
                <input
                  type="text"
                  value={vip.medevacProvider || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ medevacProvider: e.target.value })
                  }
                  placeholder="e.g., MedjetHorizon"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Medevac Member ID</span>
                <input
                  type="text"
                  value={vip.medevacMemberId || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ medevacMemberId: e.target.value })
                  }
                  placeholder="e.g., MJ-448219"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white font-mono text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Medevac 24/7 Global Ops Line</span>
                <input
                  type="text"
                  value={vip.medevacHotline || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ medevacHotline: e.target.value })
                  }
                  placeholder="e.g., +1-205-595-6626"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Credit Card Concierge (Amex / Chase)</span>
                <input
                  type="text"
                  value={vip.cardConciergeName || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ cardConciergeName: e.target.value })
                  }
                  placeholder="e.g., Amex Centurion / Platinum"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Card Concierge Direct Phone</span>
                <input
                  type="text"
                  value={vip.cardConciergePhone || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ cardConciergePhone: e.target.value })
                  }
                  placeholder="e.g., +1-800-525-3355"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Private Travel Advisor Name</span>
                <input
                  type="text"
                  value={vip.advisorName || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ advisorName: e.target.value })
                  }
                  placeholder="e.g., Highland Bespoke Desk"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 font-bold text-[#6B726E]">
                <span>Private Advisor 24/7 WhatsApp / Email</span>
                <input
                  type="text"
                  value={vip.advisorContact || ''}
                  onChange={(e) =>
                    onUpdateVipProtection?.({ advisorContact: e.target.value })
                  }
                  placeholder="e.g., +44 7700 900123 · concierge@agency.com"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#6B726E]">Medevac:</span>{' '}
                <strong>
                  {vip.medevacProvider
                    ? `${vip.medevacProvider} (${vip.medevacMemberId || 'On file'})`
                    : 'Not entered'}
                </strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Medevac Hotline:</span>{' '}
                <strong>{vip.medevacHotline || 'Not entered'}</strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Card Concierge:</span>{' '}
                <strong>
                  {vip.cardConciergeName
                    ? `${vip.cardConciergeName} · ${vip.cardConciergePhone || ''}`
                    : 'Not entered'}
                </strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Private Advisor:</span>{' '}
                <strong>
                  {vip.advisorName
                    ? `${vip.advisorName} (${vip.advisorContact || ''})`
                    : 'Not entered'}
                </strong>
              </div>
            </div>
          )}
        </div>

        {/* Standard Travel Insurance & Home Contact Card */}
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
                  onChange={(e) => onUpdateInsurance({ provider: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>Policy Number</span>
                <input
                  type="text"
                  value={ins.policyNumber || ''}
                  onChange={(e) => onUpdateInsurance({ policyNumber: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B] font-mono"
                />
              </label>
              <label className="space-y-1 font-bold text-[#6B726E]">
                <span>24/7 Assistance Hotline</span>
                <input
                  type="text"
                  value={ins.hotline || ''}
                  onChange={(e) => onUpdateInsurance({ hotline: e.target.value })}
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
                  onChange={(e) => onUpdateInsurance({ medicalNotes: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#6B726E]">Provider:</span>{' '}
                <strong>{ins.provider || 'Not entered'}</strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Policy #:</span>{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#FAF8F4] font-bold">
                  {ins.policyNumber || 'N/A'}
                </code>
              </div>
              <div>
                <span className="text-[#6B726E]">24/7 Hotline:</span>{' '}
                <strong>{ins.hotline || 'Not entered'}</strong>
              </div>
              <div>
                <span className="text-[#6B726E]">Home Contact:</span>{' '}
                <strong>{ins.emergencyContact || 'Not entered'}</strong>
              </div>
              <div className="sm:col-span-2 text-[#6B726E]">
                Notes:{' '}
                <strong className="text-[#16322B]">{ins.medicalNotes || 'None listed'}</strong>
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
export function ChefAllergyCardModal({ open, onClose, state, onChangeLanguage }) {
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

        <div className="rp-keep-light rounded-2xl bg-white border-4 border-rose-600 p-5 sm:p-6 shadow-md space-y-4">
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
  const regionProfile = getRegionProfile(state);
  const [region, setRegion] = useState(regionProfile.delayRightsDefault || 'UK261');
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
              <option value={900}>Short-Haul (&lt;1,500 km · e.g., EDI–LHR)</option>
              <option value={2400}>Medium-Haul (1,500–3,500 km)</option>
              <option value={5200}>Long-Haul (&gt;3,500 km · e.g., EWR–EDI)</option>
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
              Airline claims "Extraordinary Circumstances" (Severe weather / ATC strike)
            </span>
          </label>
        </div>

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
              <div className="text-xl font-black text-[#16322B]">{verdict.totalLabel}</div>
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
                  <strong>{log.region}</strong> · +{log.delayHours}h · {log.totalLabel}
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
// 4. POCKET CURRENCY & LOCAL TIPPING CALCULATOR (8 Global Currencies + Region)
// ----------------------------------------------------------------------------
export function TipFxModal({ open, onClose, state }) {
  const region = getRegionProfile(state);
  const localCur = region.localCurrency || 'GBP';
  const homeCur =
    state.currency === localCur ? (localCur === 'USD' ? 'GBP' : 'USD') : state.currency || 'USD';

  const [amount, setAmount] = useState('78');
  const [fromCurrency, setFromCurrency] = useState(localCur);
  const [toCurrency, setToCurrency] = useState(homeCur);
  const [tipPct, setTipPct] = useState(10);
  const [splitWays, setSplitWays] = useState(Math.max(1, (state.travelers || []).length));

  useEffect(() => {
    if (open) {
      setFromCurrency(localCur);
      setToCurrency(homeCur);
    }
  }, [open, localCur, homeCur]);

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
      subtitle={`Live ECB conversion across 8 global currencies with ${region.countryName} tipping etiquette`}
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
                className="w-full px-2 py-2.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="font-bold text-[#6B726E]">
              Tip % ({region.countryName}: {region.tippingNorm})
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
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-bold text-[#6B726E]">
              <span>Split Ways</span>
              <input
                type="number"
                min="1"
                max="12"
                value={splitWays}
                onChange={(e) => setSplitWays(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-extrabold text-[#16322B]"
              />
            </label>
          </div>
        </div>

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
          <strong>{region.countryName} Pro Tip:</strong> {region.tippingProTip}
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 5. "WE HAVE 45 FREE MINS" SERENDIPITY GEM PICKER MODAL
// ----------------------------------------------------------------------------
export function SerendipityModal({ open, onClose, day, state, currency, onAddGem }) {
  if (!day) return null;
  const pack = getDestinationPack(state?.destinationId || 'scotland');
  const region = getRegionProfile(state);
  const gems =
    pack.serendipityGems?.[day.city] ||
    pack.serendipityGems?.[region.defaultCity] ||
    [];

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
                  <Clock className="h-3 w-3" /> {gem.walkMins}m away · {gem.durationMins}m visit
                </span>
                {!state?.hostHideCosts && (
                  <span className="text-[11px] font-extrabold text-emerald-800">
                    {gem.costUSD > 0 ? formatMoney(gem.costUSD, currency) : 'Free'}
                  </span>
                )}
              </div>
              <h4 className="text-sm font-extrabold text-[#16322B]">{gem.name}</h4>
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
// 6. POST-TRIP MEMORY JOURNAL & SHAREABLE "ROAMLY TRIP WRAPPED" (Host-Mode Aware)
// ----------------------------------------------------------------------------
export function TripWrappedModal({ open, onClose, state, hideCosts = false }) {
  const [copied, setCopied] = useState(false);
  const budget = useMemo(() => computeTripBudget(state), [state]);
  const region = getRegionProfile(state);
  const effectiveHideCosts = Boolean(hideCosts || state.hostHideCosts);

  const stats = useMemo(() => {
    const citiesCount = (state.cities || []).filter((c) => c.nights > 0).length;
    const totalStops = (state.days || []).reduce(
      (sum, d) => sum + (d.stops || []).filter((s) => !s.skipped && !s.anchor).length,
      0
    );
    const memoriesList = Object.entries(state.memories || {})
      .map(([stopId, mem]) => {
        let title = 'Memorable Stop';
        let city = region.countryName;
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
      milesDriven: citiesCount > 1 ? 487 : 45,
      memoriesList,
    };
  }, [state, region.countryName]);

  const handleCopyRecap = () => {
    const topMem = stats.memoriesList[0];
    const lines = [
      `✨ ${state.tripTitle} — Roamly Trip Wrapped`,
      `📅 ${state.days.length} Days · ${stats.citiesCount} Regions · ~${stats.milesDriven} mi · ${stats.totalStops} stops`,
      !effectiveHideCosts
        ? `🏆 Points Redeemed: ${budget.totalPointsBurned.toLocaleString()} pts (saved ${formatMoney(
            budget.cashSavedByPointsUSD,
            state.currency
          )} + ${formatMoney(budget.totalPerkValueUSD, state.currency)} perks)`
        : null,
      topMem ? `⭐ Top Memory: ${topMem.title} — "${topMem.note}"` : null,
    ].filter(Boolean);
    try {
      navigator.clipboard?.writeText(lines.join('\n'));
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
        <div className="rounded-2xl bg-gradient-to-br from-[#16322B] via-[#1E473D] to-[#C85A32] text-white p-5 sm:p-6 shadow-lg space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold uppercase tracking-wider">
                <Sparkles className="h-3 w-3 text-amber-300" />
                Roamly Trip Wrapped
              </div>
              <h3 className="text-xl sm:text-2xl font-black mt-2">{state.tripTitle}</h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                {formatDateShort(state.startDate)} ·{' '}
                {(state.travelers || []).map((t) => t.name).join(' & ')}
              </p>
            </div>
            <Award className="h-9 w-9 text-amber-300 shrink-0" />
          </div>

          <div
            className={`grid grid-cols-2 ${
              effectiveHideCosts ? 'sm:grid-cols-2' : 'sm:grid-cols-4'
            } gap-2.5`}
          >
            <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
              <div className="text-[10px] uppercase font-bold text-emerald-200">Est. Miles</div>
              <div className="text-lg font-black">{stats.milesDriven} mi</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
              <div className="text-[10px] uppercase font-bold text-emerald-200">Stops Planned</div>
              <div className="text-lg font-black">{stats.totalStops}</div>
            </div>
            {!effectiveHideCosts && (
              <>
                <div className="rounded-xl bg-white/10 backdrop-blur-xs p-3">
                  <div className="text-[10px] uppercase font-bold text-emerald-200">Cash Saved</div>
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
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2.5">
          <div className="text-xs font-extrabold text-[#16322B]">
            Top-Rated Memories & Highlights ({stats.memoriesList.length})
          </div>
          {stats.memoriesList.length === 0 ? (
            <p className="text-xs text-[#6B726E]">
              Rate any stop inside your Itinerary tab (open Controls → Memory Journal) to fill your
              Trip Wrapped card!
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
                      <span className="font-semibold text-[#6B726E]">· {m.city}</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: m.rating || 5 }).map((_, i) => (
                        <Star key={i} className="h-3 w-3 fill-amber-400" />
                      ))}
                    </span>
                  </div>
                  {m.note && <p className="text-xs text-[#6B726E] italic">"{m.note}"</p>}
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
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied Shareable Summary!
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
