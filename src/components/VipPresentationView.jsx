// ============================================================================
// Roamly v35.8 — Editorial "VIP Presentation Mode" Digital Travel Book
// Serene, read-only luxury presentation for white-glove clients & hosted guests
// (zero edit clutter, FBO/Chauffeur cards, Driver Address Cards, Dress Codes,
// 1-tap Directions, Concierge Email, SMS Day Summary & Luxury Lookbook PDF)
// File: src/components/VipPresentationView.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  Plane,
  Car,
  Hotel,
  MapPin,
  Phone,
  Mail,
  Navigation,
  Printer,
  Copy,
  Check,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  Sliders,
  MessageCircle,
  Clock,
  Award,
} from 'lucide-react';
import {
  formatTime12,
  formatDateShort,
  sortByStartMins,
} from '../utils/formatters';
import { VENUES_BY_ID } from '../data/catalog';
import { DINING_CONCIERGE } from '../data/ultimateData';
import {
  getHotelById,
  getAllHotels,
  getRegionProfile,
} from '../data/destinationPacks';
import { HUBS_BY_ID, TRANSPORT_HUBS } from '../data/hubs';
import {
  matchWalletToStop,
  openLuxuryLookbookPdf,
  buildTextTodaysPlan,
} from '../utils/exportAndParsers';

export default function VipPresentationView({
  state,
  hideCosts = false,
  isViewerOnly = false,
  onExitVipMode,
  onOpenConciergeEmail,
  onOpenEmergencyVault,
}) {
  const [selectedDayId, setSelectedDayId] = useState(state.days?.[0]?.id || 'd1');
  const [copiedId, setCopiedId] = useState(null);

  const region = getRegionProfile(state);
  const arr = state.arrivalHub || {};
  const dep = state.departureHub || {};
  const arrHub = HUBS_BY_ID[arr.hubId] || TRANSPORT_HUBS[0];
  const depHub = HUBS_BY_ID[dep.hubId] || TRANSPORT_HUBS[0];
  const vip = state.vipProtection || {};
  const effectiveHideCosts = Boolean(hideCosts || state.hostHideCosts);

  const activeDay =
    (state.days || []).find((d) => d.id === selectedDayId) || state.days?.[0];

  const handleCopy = (id, text) => {
    try {
      navigator.clipboard?.writeText(text);
    } catch (_err) {
      // ignore restricted clipboard
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  const handleDownloadLookbook = () => {
    const mergedHotels = Object.fromEntries(
      getAllHotels(state).map((h) => [h.id, h])
    );
    openLuxuryLookbookPdf(state, VENUES_BY_ID, mergedHotels, {
      hideCosts: effectiveHideCosts,
    });
  };

  const overnightCities = (state.cities || []).filter((c) => (Number(c.nights) || 0) > 0);
  const activeStops = sortByStartMins(
    (activeDay?.stops || []).filter((s) => !s.skipped)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* 1. EDITORIAL COVER HERO */}
      <div className="rounded-3xl bg-gradient-to-br from-[#16322B] via-[#1E443B] to-[#122822] text-[#FAF8F4] p-6 sm:p-10 shadow-xl border border-emerald-900/40 space-y-5 text-center relative overflow-hidden">
        <div className="text-[10px] font-extrabold tracking-[0.26em] uppercase text-amber-300">
          ROAMLY · BESPOKE TRAVEL DOSSIER
        </div>
        <h1 className="text-2xl sm:text-4xl font-serif font-normal tracking-tight">
          {state.tripTitle}
        </h1>
        <div className="text-xs sm:text-sm text-emerald-100/90 font-medium">
          {formatDateShort(state.startDate)} · {(state.days || []).length} Days · Prepared for{' '}
          {(state.travelers || []).map((t) => t.name).join(' · ') || 'Our Guests'}
        </div>

        {state.celebrationNote && (
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 border border-amber-300/40 text-amber-200 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{state.celebrationNote}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={handleDownloadLookbook}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-[#16322B] text-xs font-extrabold shadow-sm"
          >
            <Printer className="h-3.5 w-3.5" />
            Luxury Lookbook PDF
          </button>
          <button
            type="button"
            onClick={onOpenEmergencyVault}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-rose-300" />
            Concierge & Safety Vault
          </button>
          {!isViewerOnly && onExitVipMode && (
            <button
              type="button"
              onClick={onExitVipMode}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-emerald-100 text-xs font-bold"
            >
              <Sliders className="h-3.5 w-3.5" />
              Return to Planner
            </button>
          )}
        </div>

        {effectiveHideCosts && (
          <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/80">
            Host Mode Active · Pricing & Budget Details Privately Hidden
          </div>
        )}
      </div>

      {/* 2. AVIATION, FBO, CHAUFFEUR & VIP ARRIVAL DOSSIER */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Inbound & Chauffeur Card */}
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-[#C85A32]">
            <Plane className="h-3.5 w-3.5" />
            <span>{arr.isPrivateAviation ? 'Private Aviation Arrival (FBO)' : 'Inbound Arrival'}</span>
          </div>
          <div>
            <div className="text-base font-serif font-bold text-[#16322B]">
              {arr.isPrivateAviation && arr.fboName
                ? arr.fboName
                : `${arrHub.name} (${arrHub.code})`}
            </div>
            <div className="text-xs text-[#6B726E] mt-0.5">
              {arr.isPrivateAviation && arr.tailNumber
                ? `Tail ${arr.tailNumber} · Ramp Arrival ${formatTime12(arr.landingTime)}`
                : `${arr.carrierRef || 'Inbound Flight'} · Lands ${formatTime12(arr.landingTime)}`}
            </div>
          </div>

          {arr.vipGreeter && (
            <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-3 py-2 text-xs text-amber-950">
              <strong>VIP Airport Greeter:</strong> {arr.vipGreeter}
            </div>
          )}

          {arr.chauffeurName && (
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3 space-y-1 text-xs">
              <div className="font-extrabold text-[#16322B] flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-[#C85A32]" />
                <span>Chauffeur: {arr.chauffeurName}</span>
              </div>
              {arr.chauffeurVehicle && (
                <div className="text-[#6B726E]">Vehicle: {arr.chauffeurVehicle}</div>
              )}
              {arr.signName && (
                <div className="text-[#6B726E]">
                  Meet-and-Greet Sign: <strong>"{arr.signName}"</strong>
                </div>
              )}
              {arr.chauffeurPhone && (
                <a
                  href={`tel:${arr.chauffeurPhone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1 text-emerald-800 font-extrabold pt-0.5 hover:underline"
                >
                  <Phone className="h-3 w-3" /> {arr.chauffeurPhone}
                </a>
              )}
            </div>
          )}
        </div>

        {/* Outbound & White-Glove Contacts Card */}
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-[#C85A32]">
            <Award className="h-3.5 w-3.5" />
            <span>Departure & Direct Concierge Lines</span>
          </div>
          <div>
            <div className="text-base font-serif font-bold text-[#16322B]">
              {dep.isPrivateAviation && dep.fboName
                ? dep.fboName
                : `${depHub.name} (${depHub.code})`}
            </div>
            <div className="text-xs text-[#6B726E] mt-0.5">
              {dep.isPrivateAviation && dep.tailNumber
                ? `Tail ${dep.tailNumber} · Wheels Up ${formatTime12(dep.departureTime)}`
                : `${dep.carrierRef || 'Outbound Flight'} · Departs ${formatTime12(dep.departureTime)}`}
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3 space-y-1.5 text-xs">
            {vip.advisorName ? (
              <div>
                <span className="text-[#6B726E]">Travel Advisor:</span>{' '}
                <strong className="text-[#16322B]">
                  {vip.advisorName} ({vip.advisorContact})
                </strong>
              </div>
            ) : null}
            {vip.cardConciergeName ? (
              <div>
                <span className="text-[#6B726E]">Card Concierge:</span>{' '}
                <strong className="text-[#16322B]">
                  {vip.cardConciergeName} · {vip.cardConciergePhone}
                </strong>
              </div>
            ) : null}
            {vip.medevacProvider ? (
              <div>
                <span className="text-[#6B726E]">Medevac:</span>{' '}
                <strong className="text-[#16322B]">
                  {vip.medevacProvider} ({vip.medevacHotline})
                </strong>
              </div>
            ) : null}
            {!vip.advisorName && !vip.cardConciergeName && !vip.medevacProvider && (
              <div className="text-[#6B726E]">
                Local Emergency: <strong>{region.emergencyNumber}</strong> · Medical Advice:{' '}
                <strong>{region.medicalAdviceLine}</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. ACCOMMODATIONS & DRIVER ADDRESS CARDS */}
      <div className="space-y-3">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#C85A32] px-1">
          Accommodations & Driver Address Cards
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {overnightCities.map((c) => {
            const hotel = getHotelById(c.hotelId, state);
            if (!hotel) return null;
            const addrQuery = `${hotel.name}, ${hotel.neighborhood}, ${hotel.city || c.name}, ${region.countryName}`;
            return (
              <div
                key={c.id}
                className="rounded-2xl bg-white border border-[#E7E1D6] p-5 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#C85A32]">
                    {c.name} · {c.nights} Night{c.nights > 1 ? 's' : ''}
                  </div>
                  <div className="text-lg font-serif font-bold text-[#16322B]">{hotel.name}</div>
                  <div className="text-xs text-[#6B726E]">
                    {hotel.neighborhood}, {hotel.city || c.name}
                  </div>
                  {(hotel.elitePerks || []).length > 0 && (
                    <div className="text-[11px] text-emerald-800 font-semibold pt-1">
                      Included Privileges: {hotel.elitePerks.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E7E1D6]">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      addrQuery
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#16322B] text-white text-[11px] font-extrabold"
                  >
                    <Navigation className="h-3 w-3 text-amber-300" />
                    Driver Map Pin
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                  {onOpenConciergeEmail && (
                    <button
                      type="button"
                      onClick={() => onOpenConciergeEmail(c.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
                    >
                      <Mail className="h-3 w-3 text-[#C85A32]" />
                      Email Concierge
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. EDITORIAL DAY-BY-DAY NARRATIVE TIMELINE */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#C85A32]">
            Daily Itinerary
          </div>
          {activeDay && (
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  `sms_${activeDay.id}`,
                  buildTextTodaysPlan(activeDay, state, VENUES_BY_ID)
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
            >
              {copiedId === `sms_${activeDay.id}` ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" /> Copied Day {activeDay.dayNum} Text!
                </>
              ) : (
                <>
                  <MessageCircle className="h-3 w-3 text-[#C85A32]" /> Text Day {activeDay.dayNum}{' '}
                  Plan
                </>
              )}
            </button>
          )}
        </div>

        {/* Serene Day Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(state.days || []).map((d) => {
            const active = d.id === activeDay?.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDayId(d.id)}
                className={`shrink-0 px-4 py-2.5 rounded-2xl border text-left transition ${
                  active
                    ? 'bg-[#16322B] text-white border-[#16322B] shadow-sm'
                    : 'bg-white text-[#16322B] border-[#E7E1D6] hover:border-[#16322B]'
                }`}
              >
                <div className="text-xs font-extrabold">Day {d.dayNum}</div>
                <div
                  className={`text-[11px] ${
                    active ? 'text-emerald-200' : 'text-[#6B726E]'
                  }`}
                >
                  {d.city} · {formatDateShort(d.date)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Day Editorial Card */}
        {activeDay && (
          <div className="rounded-3xl bg-white border border-[#E7E1D6] p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b-2 border-[#16322B]">
              <div>
                <div className="text-[10px] font-extrabold tracking-[0.2em] uppercase text-[#C85A32]">
                  Day {activeDay.dayNum}
                </div>
                <h2 className="text-2xl font-serif font-normal text-[#16322B] mt-0.5">
                  {activeDay.city}
                </h2>
              </div>
              <div className="text-xs font-bold text-[#6B726E]">
                {formatDateShort(activeDay.date)} · {activeDay.weather?.tempF || 60}°F
              </div>
            </div>

            {activeStops.length === 0 ? (
              <p className="text-sm font-serif italic text-[#6B726E] py-4 text-center">
                An unhurried day at your own pace in {activeDay.city}.
              </p>
            ) : (
              <div className="divide-y divide-dashed divide-[#E7E1D6]">
                {activeStops.map((s) => {
                  const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
                  const dining = v ? DINING_CONCIERGE[v.id] : null;
                  const pass = matchWalletToStop(s, state.wallet, VENUES_BY_ID);
                  const title = v?.name || s.title;
                  return (
                    <div
                      key={s.id}
                      className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5"
                    >
                      <div className="sm:w-24 shrink-0 inline-flex items-center gap-1 text-xs font-extrabold text-[#C85A32] pt-0.5">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{formatTime12(s.startTime)}</span>
                      </div>

                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-serif font-bold text-[#16322B]">
                            {title}
                          </h3>
                          {pass && (
                            <button
                              type="button"
                              onClick={() => handleCopy(s.id, pass.code)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-300 text-emerald-950 font-mono text-[10px] font-extrabold"
                            >
                              {copiedId === s.id ? (
                                <>
                                  <Check className="h-2.5 w-2.5" /> Copied
                                </>
                              ) : (
                                <>
                                  REF {pass.code} <Copy className="h-2.5 w-2.5" />
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-[#525B56] leading-relaxed">
                          {v?.neighborhood ? `${v.neighborhood} · ` : ''}
                          {s.note || v?.note}
                        </p>

                        {dining && (
                          <div className="inline-block rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] text-amber-950">
                            <strong>Dress Code:</strong> {dining.dressCode} ·{' '}
                            <strong>Pairing:</strong> {dining.pairing}
                          </div>
                        )}
                      </div>

                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${title}, ${activeDay.city}, ${region.countryName}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 self-start inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-[11px] font-bold text-[#16322B]"
                      >
                        <MapPin className="h-3 w-3 text-[#C85A32]" />
                        Directions
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}