// ============================================================================
// Roamly v35.6 — Trip Overview Tab (Custom Airbnb/B&B Stays, Self-Contained
// City Coords, Destination Pack Adapter, AI Trip Loop Optimizer & Live Map)
// File: src/tabs/TripTab.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  Plane,
  Train,
  Hotel,
  MapPin,
  Car,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Sparkles,
  Edit3,
  Award,
  Baby,
  Accessibility,
  Heart,
  Clock,
  Landmark,
  Coffee,
  BatteryCharging,
  Mountain,
  CalendarDays,
  Map,
  Download,
  Printer,
  Luggage,
  BookOpen,
  ShieldAlert,
  Check,
  CheckCircle2,
  Star,
  Share2,
  Volume2,
  ArrowUp,
  ArrowDown,
  Trash2,
  Route,
  Undo2,
  X,
} from 'lucide-react';
import {
  formatMoney,
  formatTime12,
  formatDateShort,
  toMins,
  fromMins,
} from '../utils/formatters';
import { VENUES_BY_ID } from '../data/catalog';
import { HUBS_BY_ID, TRANSPORT_HUBS } from '../data/hubs';
import {
  getDestinationPack,
  getRegionProfile,
  getAllHotels,
  getHotelById,
} from '../data/destinationPacks';
import {
  SCOTLAND_ADDABLE_CITIES,
  SCOTTISH_PHRASEBOOK,
  speakPronunciation,
} from '../utils/liveApis';
import {
  generateTripICS,
  openPrintableTripSheet,
  downloadTextFile,
} from '../utils/exportAndParsers';
import { computeHotelLoyalty } from '../engines/loyaltyBudget';
import InteractiveMap from '../components/InteractiveMap';

const PIT_FILTERS = ['All', 'Castle', 'Viewpoint', 'EV', 'Coffee & Rest'];

export default function TripTab({ state, actions }) {
  const [expandedLegId, setExpandedLegId] = useState('leg_inv_skye');
  const [pitFilter, setPitFilter] = useState('All');
  const [showRouteMap, setShowRouteMap] = useState(true);
  const [editingMeta, setEditingMeta] = useState(false);
  const [showEtiquette, setShowEtiquette] = useState(false);
  const [showLuggage, setShowLuggage] = useState(false);
  const [showPhrasebook, setShowPhrasebook] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [showAddCity, setShowAddCity] = useState(false);
  const [customCityName, setCustomCityName] = useState('');
  const [customCityNights, setCustomCityNights] = useState(1);

  const pack = getDestinationPack(state.destinationId || 'scotland');
  const region = getRegionProfile(state);

  const care = state.careAddOns || {};
  const infantOn = Boolean(care.infant?.enabled);
  const mobilityOn = Boolean(care.mobility?.enabled);
  const petOn = Boolean(care.pet?.enabled);
  const evOn = Boolean(care.ev?.enabled);

  const connectedMap = Object.fromEntries(
    (state.partners || []).map((p) => [p.id, Boolean(p.connected)])
  );

  const arrivalHubInfo = HUBS_BY_ID[state.arrivalHub.hubId] || TRANSPORT_HUBS[0];
  const departureHubInfo = HUBS_BY_ID[state.departureHub.hubId] || TRANSPORT_HUBS[0];

  const checkInReadyTime = fromMins(
    toMins(state.departureHub.departureTime || '17:30') -
      (Number(state.departureHub.checkInBufferMins) || 150)
  );
  const arrivalClearTime = fromMins(
    toMins(state.arrivalHub.landingTime || '08:15') +
      (Number(state.arrivalHub.customsMins) || 45) +
      (Number(state.arrivalHub.transferMins) || 30)
  );

  const departureLounges = (
    pack.airportLounges?.[state.departureHub.hubId] ||
    pack.airportLounges?.edi ||
    []
  ).map((lounge) => ({
    ...lounge,
    unlocked: lounge.partnerIds.some((pid) => connectedMap[pid]),
  }));

  const overnightCitiesCount = (state.cities || []).filter((c) => c.nights > 0).length;

  const renderPitIcon = (type) => {
    if (type === 'Castle') return <Landmark className="h-3.5 w-3.5 text-[#C85A32]" />;
    if (type === 'EV') return <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />;
    if (type === 'Coffee & Rest') return <Coffee className="h-3.5 w-3.5 text-amber-600" />;
    return <Mountain className="h-3.5 w-3.5 text-sky-600" />;
  };

  const handleExportICS = () => {
    const ics = generateTripICS(state, VENUES_BY_ID);
    const slug = (state.tripTitle || 'roamly-trip')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug}.ics`, ics, 'text/calendar;charset=utf-8');
    actions.trackEvent?.('export_ics');
  };

  const handlePrintSheet = () => {
    const mergedHotelsById = Object.fromEntries(
      getAllHotels(state).map((h) => [h.id, h])
    );
    openPrintableTripSheet(state, VENUES_BY_ID, mergedHotelsById);
  };

  const handleSpeak = (phrase) => {
    setSpeakingId(phrase.id);
    speakPronunciation(phrase.speakText || phrase.term);
    setTimeout(() => setSpeakingId((cur) => (cur === phrase.id ? null : cur)), 1400);
  };

  const handleAddPresetCity = (preset) => {
    actions.addDestinationCity({
      name: preset.name,
      nights: 1,
      hotelId: preset.defaultHotelId || 'h_kimpton',
      coords: preset.coords || null,
      starterStop: preset.starterStop,
    });
    setShowAddCity(false);
  };

  const handleAddCustomCity = (e) => {
    e.preventDefault();
    const cleaned = customCityName.trim();
    if (!cleaned) return;
    actions.addDestinationCity({
      name: cleaned,
      nights: Math.max(1, Number(customCityNights) || 1),
      hotelId: 'h_kimpton',
      coords: region.defaultCoords || { lat: 55.951, lng: -3.194 },
      starterStop: {
        title: `Explore ${cleaned} Historic Centre & Local Dining`,
        startTime: '11:00',
        durationMins: 105,
        costUSD: 25,
        note: `Custom destination stop in ${cleaned}.`,
      },
    });
    setCustomCityName('');
    setCustomCityNights(1);
    setShowAddCity(false);
  };

  return (
    <div className="space-y-5">
      {/* 1. EDITABLE TRIP HERO & EXPORT / SHARE TOOLBAR */}
      <div className="rounded-2xl bg-gradient-to-r from-[#16322B] to-[#234A40] text-white p-5 shadow-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>
                {formatDateShort(state.startDate)} · {state.days.length} Days ·{' '}
                {state.travelers.length} Adult{state.travelers.length === 1 ? '' : 's'}
                {infantOn ? ` + ${care.infant.name}` : ''}
                {mobilityOn ? ` · ♿ ${care.mobility.label}` : ''}
                {petOn ? ` · 🐾 ${care.pet.petName}` : ''}
                {evOn ? ' · ⚡ EV Mode' : ''}
              </span>
            </div>

            {editingMeta ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={state.tripTitle}
                  onChange={(e) => actions.updateTripMeta({ tripTitle: e.target.value })}
                  className="px-3 py-1.5 rounded-xl bg-white text-[#16322B] text-sm font-extrabold min-w-[220px]"
                  placeholder="Trip Title"
                />
                <input
                  type="date"
                  value={state.startDate}
                  onChange={(e) => actions.updateTripMeta({ startDate: e.target.value })}
                  className="px-3 py-1.5 rounded-xl bg-white text-[#16322B] text-xs font-extrabold"
                />
                <button
                  type="button"
                  onClick={() => setEditingMeta(false)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold"
                >
                  Done ✓
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-extrabold">{state.tripTitle}</h2>
                <button
                  type="button"
                  onClick={() => setEditingMeta(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-emerald-100"
                  title="Edit trip title & start date"
                >
                  <Edit3 className="h-3 w-3" /> Edit Dates/Name
                </button>
              </div>
            )}

            <p className="text-xs sm:text-sm text-emerald-100/90">
              {(state.cities || []).map((c) => c.city || c.name).join(' → ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRouteMap((m) => !m)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                showRouteMap
                  ? 'bg-amber-400 text-[#16322B] border-amber-300'
                  : 'bg-white/15 hover:bg-white/25 text-white border-white/20'
              }`}
            >
              <Map className="h-3.5 w-3.5" />
              {showRouteMap ? 'Hide Map' : 'Live Map'}
            </button>

            <button
              type="button"
              onClick={() => actions.copyShareLink?.()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/40 text-white text-xs font-extrabold border border-emerald-300/40"
              title="Copy a live cloud invite or shareable trip link"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share Trip
            </button>

            <button
              type="button"
              onClick={handleExportICS}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-[#16322B] text-xs font-extrabold hover:bg-[#FAF8F4] shadow-sm"
            >
              <Download className="h-3.5 w-3.5 text-[#C85A32]" />
              .ICS Calendar
            </button>

            <button
              type="button"
              onClick={handlePrintSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>

            <button
              type="button"
              onClick={actions.openTripWrapped}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B44F2A] text-white text-xs font-extrabold shadow-sm"
            >
              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              Wrapped
            </button>
          </div>
        </div>
      </div>

      {/* 2. REAL ZOOMABLE ROUTE LOOP MAP */}
      {showRouteMap && (
        <InteractiveMap
          mode="route"
          state={state}
          onSelectPin={(cityId) => {
            const firstDay = state.days.find((d) => d.cityId === cityId);
            if (firstDay) actions.selectDayAndGoItinerary(firstDay.id);
          }}
        />
      )}

      {/* 3. DAY-1 ARRIVAL HUB ANCHOR + FLIGHT DELAY SHIELD */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              {arrivalHubInfo.mode === 'Rail' ? (
                <Train className="h-5 w-5 text-[#16322B]" />
              ) : (
                <Plane className="h-5 w-5 text-[#16322B]" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase">
                  Day 1 Arrival Anchor
                </span>
                <span className="text-xs font-bold text-[#6B726E]">
                  {state.arrivalHub.carrierRef}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-[#16322B] mt-1">
                {arrivalHubInfo.name} ({arrivalHubInfo.code})
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Lands <strong>{formatTime12(state.arrivalHub.landingTime)}</strong> · Customs (
                {state.arrivalHub.customsMins}m) + Transfer ({state.arrivalHub.transferMins}m) →
                City arrival ~<strong>{formatTime12(arrivalClearTime)}</strong> · Room Check-In{' '}
                <strong>{formatTime12(state.arrivalHub.hotelCheckInTime)}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={actions.openAirportNav}
              className="px-3 py-1.5 rounded-xl bg-[#16322B] text-white text-xs font-bold hover:bg-[#1E443B]"
            >
              Terminal Map & Baggage
            </button>
            <button
              type="button"
              onClick={actions.openFlightDelayShield}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-extrabold hover:bg-rose-100"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Flight Delayed? ({region.delayRightsDefault})
            </button>
            <button
              type="button"
              onClick={actions.applyJetLagDay1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Jet-Lag Day 1
            </button>
            <button
              type="button"
              onClick={() => actions.openHubEdit('arrival')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
          </div>
        </div>
      </div>

      {/* 4. DYNAMIC CITY ROUTE BUILDER HEADER + AI OPTIMIZE ROUTE + ADD CITY */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#16322B]">
            Route Cities & Stays ({overnightCitiesCount} Overnight Destinations ·{' '}
            {state.days.length} Days)
          </h3>
          <p className="text-[11px] text-[#6B726E]">
            Adjust nights, enter custom Airbnbs/B&Bs, reorder with ↑ / ↓, or let AI find the
            shortest loop.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => actions.optimizeTripRoute?.()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#C85A32] to-amber-600 hover:from-[#B54E2A] hover:to-amber-700 text-white text-xs font-extrabold shadow-sm"
            title="Find the mathematically shortest geographic driving loop from your arrival to departure hub"
          >
            <Route className="h-3.5 w-3.5" />
            <span>AI Optimize Route</span>
          </button>

          {actions.tripRouteUndo && (
            <button
              type="button"
              onClick={() => actions.undoTripRouteOptimize?.()}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-white hover:border-[#16322B] text-xs font-extrabold text-[#16322B]"
            >
              <Undo2 className="h-3.5 w-3.5 text-[#C85A32]" />
              Undo
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddCity((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            {showAddCity ? 'Close City Picker' : '+ Add Destination City'}
          </button>
        </div>
      </div>

      {/* AI TRIP ROUTE OPTIMIZATION RESULT BANNER */}
      {actions.tripRouteBanner && (
        <div
          className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs ${
            actions.tripRouteBanner.alreadyOptimal
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
            <CheckCircle2
              className={`h-4 w-4 shrink-0 mt-0.5 ${
                actions.tripRouteBanner.alreadyOptimal ? 'text-emerald-600' : 'text-[#C85A32]'
              }`}
            />
            <div className="space-y-0.5 text-xs">
              <div className="font-extrabold">
                {actions.tripRouteBanner.alreadyOptimal
                  ? `AI Route Check: Already Optimal (~${actions.tripRouteBanner.afterMiles} mi total loop)`
                  : `AI Optimized Trip Loop — Saved ${actions.tripRouteBanner.savedMiles} mi (~${actions.tripRouteBanner.savedMins} mins driving)!`}
              </div>
              <div className="text-[11px] opacity-90">
                {actions.tripRouteBanner.alreadyOptimal
                  ? `Current sequence (${actions.tripRouteBanner.routeNames.join(
                      ' → '
                    )}) is the shortest geographic loop between ${arrivalHubInfo.code} and ${
                      departureHubInfo.code
                    }.`
                  : `Shortened from ~${actions.tripRouteBanner.beforeMiles} mi → ~${
                      actions.tripRouteBanner.afterMiles
                    } mi (${actions.tripRouteBanner.routeNames.join(
                      ' → '
                    )}) and recalibrated all itinerary dates.`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions.tripRouteUndo && !actions.tripRouteBanner.alreadyOptimal && (
              <button
                type="button"
                onClick={() => actions.undoTripRouteOptimize?.()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-amber-300 hover:border-[#16322B] text-xs font-extrabold text-[#16322B]"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => actions.clearTripRouteBanner?.()}
              className="p-1.5 rounded-lg hover:bg-black/5 text-[#6B726E]"
              aria-label="Dismiss route optimization banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Expandable "+ Add Destination City" Panel */}
      {showAddCity && (
        <div className="rounded-2xl bg-white border-2 border-[#16322B]/30 p-4 shadow-sm space-y-3">
          <div className="text-xs font-extrabold text-[#16322B]">
            Quick-Add Curated Scotland Stops (auto-inserts a new Itinerary Day + Self-Contained
            Map Pin):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {SCOTLAND_ADDABLE_CITIES.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleAddPresetCity(preset)}
                className="text-left p-3 rounded-xl bg-[#FAF8F4] hover:bg-emerald-50/70 border border-[#E7E1D6] hover:border-[#16322B] transition space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#16322B]">{preset.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#16322B] text-white text-[10px] font-extrabold">
                    +1 Night
                  </span>
                </div>
                <p className="text-[11px] text-[#6B726E] line-clamp-2">
                  {preset.starterStop?.title || `Explore ${preset.name} highlights`}
                </p>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleAddCustomCity}
            className="pt-3 border-t border-[#E7E1D6] flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={customCityName}
              onChange={(e) => setCustomCityName(e.target.value)}
              placeholder="Or type any custom town (e.g., Pitlochry, Loch Lomond, Orkney)..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
            />
            <select
              value={customCityNights}
              onChange={(e) => setCustomCityNights(Number(e.target.value))}
              className="px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-extrabold text-[#16322B]"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} Night{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B24D29] text-white text-xs font-extrabold"
            >
              + Add Custom City
            </button>
          </form>
        </div>
      )}

      {/* 5. CITIES, DYNAMIC NIGHTS/REORDER, CUSTOM STAYS & PIT-STOP / EV RADAR */}
      <div className="space-y-4">
        {state.cities.map((cityObj, idx) => {
          const hotel = getHotelById(cityObj.hotelId, state);
          const hotelExtra = hotel ? pack.hotelExtraMeta?.[hotel.id] || hotel : null;
          const loyalty = hotel
            ? computeHotelLoyalty(hotel, cityObj.nights || 1, connectedMap)
            : null;
          const canUsePoints = Boolean(loyalty && loyalty.totalPoints > 0);
          const cityDays = state.days.filter((d) => d.cityId === cityObj.id);
          const nextLeg = (pack.drivingLegs || []).find(
            (leg) =>
              leg.fromCity === (cityObj.city || cityObj.name) &&
              idx < state.cities.length - 1
          );
          const isLegExpanded = nextLeg && expandedLegId === nextLeg.id;
          const evLeg = nextLeg ? pack.evLegRange?.[nextLeg.id] : null;
          const isDepartureFinale = cityObj.nights === 0;
          const canMoveUp = !isDepartureFinale && idx > 0;
          const canMoveDown =
            !isDepartureFinale &&
            idx < state.cities.length - 1 &&
            state.cities[idx + 1]?.nights > 0;

          return (
            <div key={cityObj.id} className="space-y-3">
              <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#16322B] text-white text-[11px] font-extrabold">
                        <MapPin className="h-3 w-3" />
                        Stop {idx + 1}: {cityObj.name}
                      </span>

                      {cityObj.nights > 0 ? (
                        <>
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E7E1D6] text-xs font-extrabold text-[#16322B]">
                            <button
                              type="button"
                              onClick={() => actions.adjustCityNights(cityObj.id, -1)}
                              disabled={cityObj.nights <= 1}
                              className="p-0.5 rounded hover:bg-[#E7E1D6] disabled:opacity-35"
                              title="Remove 1 night"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-1">
                              {cityObj.nights} Night{cityObj.nights > 1 ? 's' : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => actions.adjustCityNights(cityObj.id, 1)}
                              className="p-0.5 rounded hover:bg-[#E7E1D6]"
                              title="Add 1 night"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={!canMoveUp}
                              onClick={() => actions.reorderCity?.(cityObj.id, 'up')}
                              className="p-1 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-[#16322B] disabled:opacity-30"
                              title="Move destination earlier in route"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={!canMoveDown}
                              onClick={() => actions.reorderCity?.(cityObj.id, 'down')}
                              className="p-1 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-[#16322B] disabled:opacity-30"
                              title="Move destination later in route"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            {overnightCitiesCount > 1 && idx > 0 && (
                              <button
                                type="button"
                                onClick={() => actions.removeCity?.(cityObj.id)}
                                className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                title="Remove destination from route"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <span className="text-xs font-bold text-[#6B726E]">
                          Departure Day Finale
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {cityDays.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => actions.selectDayAndGoItinerary(d.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] hover:bg-[#EFECE4] border border-[#E7E1D6] text-xs font-bold text-[#16322B]"
                        >
                          Day {d.dayNum} ({formatDateShort(d.date)}) · {d.stops.length} stops →
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Hotel / Custom Airbnb & Loyalty Value Card */}
                {cityObj.nights > 0 && hotel && loyalty && (
                  <div className="mt-4 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Hotel className="h-4 w-4 text-[#C85A32]" />
                        <span className="text-sm font-extrabold text-[#16322B]">
                          {hotel.name}
                        </span>
                        {hotel.isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-extrabold">
                            Custom Stay · {hotel.loyaltyProgram}
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-[#6B726E]">
                          · {hotel.neighborhood} · ★ {hotel.rating || 4.8}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#E7E1D6] font-bold text-[#16322B]">
                          {formatMoney(loyalty.totalCash, state.currency)} cash (
                          {formatMoney(hotel.nightlyUSD, state.currency)}/nt)
                        </span>
                        {canUsePoints && (
                          <>
                            <span className="text-[#6B726E]">or</span>
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 font-bold text-amber-900">
                              {loyalty.totalPoints.toLocaleString()} pts ({loyalty.cpp}¢/pt ·{' '}
                              {loyalty.verdict})
                            </span>
                          </>
                        )}
                        {hotel.perkValueUSD > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
                            <Award className="h-3 w-3" />+
                            {formatMoney(hotel.perkValueUSD, state.currency)}{' '}
                            {hotel.loyaltyProgram} Perks
                          </span>
                        )}
                      </div>

                      {mobilityOn && hotel.accessibleReady && (
                        <p className="text-[11px] text-sky-950 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1 flex items-center gap-1.5">
                          <Accessibility className="h-3.5 w-3.5 text-sky-700 shrink-0" />
                          <span>
                            <strong>Accessibility:</strong> {hotel.accessibleReady}
                          </span>
                        </p>
                      )}
                      {infantOn && hotel.babyReady && (
                        <p className="text-[11px] text-amber-950 bg-amber-50/70 border border-amber-200 rounded-lg px-2 py-1 flex items-center gap-1.5">
                          <Baby className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
                          <span>
                            <strong>{care.infant.name}:</strong> {hotel.babyReady}
                          </span>
                        </p>
                      )}
                      {petOn && hotelExtra?.petNote && (
                        <p className="text-[11px] text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1 flex items-center gap-1.5">
                          <Heart className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                          <span>
                            <strong>Pet-Friendly ({care.pet.petName}):</strong> {hotelExtra.petNote}
                          </span>
                        </p>
                      )}
                      {evOn && hotelExtra?.evNote && (
                        <p className="text-[11px] text-teal-950 bg-teal-50 border border-teal-200 rounded-lg px-2 py-1 flex items-center gap-1.5">
                          <BatteryCharging className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                          <span>
                            <strong>Overnight EV Charging:</strong> {hotelExtra.evNote}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {canUsePoints && (
                        <button
                          type="button"
                          onClick={() => actions.toggleCityPayMode(cityObj.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                            cityObj.payMode === 'points'
                              ? 'bg-[#16322B] text-white border-[#16322B]'
                              : 'bg-white text-[#16322B] border-[#E7E1D6] hover:border-[#16322B]'
                          }`}
                        >
                          {cityObj.payMode === 'points'
                            ? 'Using Points ✓'
                            : 'Paying Cash (Switch)'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => actions.openHotelSwap(cityObj.id)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#16322B] text-xs font-bold text-[#16322B]"
                      >
                        Swap / Custom Stay
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Inter-City Driving Connector + Pit-Stop & EV Range Radar */}
              {nextLeg && (
                <div className="ml-4 sm:ml-8 border-l-2 border-dashed border-[#C85A32]/50 pl-4">
                  <div className="rounded-xl bg-white border border-[#E7E1D6] overflow-hidden shadow-sm">
                    <button
                      type="button"
                      onClick={() => setExpandedLegId(isLegExpanded ? null : nextLeg.id)}
                      className="w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F4]/70 hover:bg-[#FAF8F4] text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Car className="h-4 w-4 text-[#C85A32]" />
                        <span className="font-extrabold text-[#16322B]">
                          {nextLeg.fromCity} → {nextLeg.toCity}
                        </span>
                        <span className="text-[#6B726E]">
                          · {nextLeg.routeName} ({nextLeg.driveTime})
                        </span>
                        {evOn && evLeg && (
                          <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-950 text-[10px] font-extrabold">
                            ⚡ Est. -{evLeg.estBatteryUsePct}% Battery
                          </span>
                        )}
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C85A32]">
                        <span>Scenic Pit-Stop Radar ({nextLeg.pitStops.length})</span>
                        {isLegExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </button>

                    {isLegExpanded && (
                      <div className="p-3.5 border-t border-[#E7E1D6] space-y-3">
                        {evOn && evLeg && (
                          <div className="rounded-xl bg-teal-50 border border-teal-200 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-950">
                            <div className="flex items-center gap-1.5 font-bold">
                              <BatteryCharging className="h-4 w-4 text-teal-700" />
                              <span>
                                EV Range Check ({care.ev.vehicleModel}): Uses ~
                                {evLeg.estBatteryUsePct}% battery ({evLeg.miles} mi) ·{' '}
                                <strong>Recommended: {evLeg.recommendedCharger}</strong>
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5">
                          {PIT_FILTERS.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setPitFilter(f)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                pitFilter === f
                                  ? 'bg-[#16322B] text-white border-[#16322B]'
                                  : 'bg-[#FAF8F4] text-[#6B726E] border-[#E7E1D6]'
                              }`}
                            >
                              {f === 'EV'
                                ? '⚡ EV Chargers'
                                : f === 'Coffee & Rest'
                                ? '☕ Coffee & Restrooms'
                                : f}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {nextLeg.pitStops
                            .filter((p) => pitFilter === 'All' || p.type === pitFilter)
                            .map((ps) => {
                              const targetDay = state.days.find((d) => d.id === nextLeg.dayId);
                              return (
                                <div
                                  key={ps.id}
                                  className="rounded-xl border border-[#E7E1D6] bg-[#FAF8F4]/60 p-3 flex items-start justify-between gap-2"
                                >
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {renderPitIcon(ps.type)}
                                      <span className="text-xs font-extrabold text-[#16322B]">
                                        {ps.name}
                                      </span>
                                      {mobilityOn && ps.stepFree && (
                                        <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">
                                          ♿ Step-Free
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-[#6B726E]">
                                      {ps.durationMins}m stop · +{ps.detourMins}m off route ·{' '}
                                      {ps.tags.join(' · ')}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => actions.addPitStopToDay(nextLeg.dayId, ps)}
                                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16322B] hover:bg-[#1E443B] text-white text-[11px] font-bold"
                                  >
                                    <Plus className="h-3 w-3" />
                                    Day {targetDay?.dayNum || ''}
                                  </button>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 6. DEPARTURE HUB ANCHOR + SMART MATCHED AIRPORT LOUNGES */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <Plane className="h-5 w-5 text-[#C85A32]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 text-[10px] font-extrabold uppercase">
                  Final Day Departure Anchor
                </span>
                <span className="text-xs font-bold text-[#6B726E]">
                  {state.departureHub.carrierRef}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-[#16322B] mt-1">
                Depart {departureHubInfo.name} ({departureHubInfo.code})
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5 flex items-center gap-1.5 flex-wrap">
                <Clock className="h-3.5 w-3.5 text-[#C85A32]" />
                <span>
                  Flight departs <strong>{formatTime12(state.departureHub.departureTime)}</strong> ·
                  Check-in lock at <strong>{formatTime12(checkInReadyTime)}</strong> (
                  {state.departureHub.checkInBufferMins}m buffer)
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => actions.openHubEdit('departure')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Departure
          </button>
        </div>

        {departureLounges.length > 0 && (
          <div className="pt-3 border-t border-[#E7E1D6] space-y-2">
            <div className="text-xs font-extrabold text-[#16322B] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-amber-600" />
              <span>
                Smart Lounge Concierge at {departureHubInfo.code} (Matched to Your Connected Cards)
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {departureLounges.map((lounge) => (
                <div
                  key={lounge.name}
                  className={`rounded-xl border p-3 space-y-1 ${
                    lounge.unlocked
                      ? 'bg-emerald-50/50 border-emerald-300'
                      : 'bg-[#FAF8F4] border-[#E7E1D6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-[#16322B]">{lounge.name}</span>
                    {lounge.unlocked && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold">
                        <Check className="h-2.5 w-2.5" /> Unlocked
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-[#C85A32]">{lounge.location}</div>
                  <p className="text-[11px] text-[#6B726E]">{lounge.perks}</p>
                  <div className="text-[10px] font-semibold text-emerald-900">
                    {lounge.guestPolicy}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 7. LUGGAGE SOLVER, CULTURAL BRIEFING & SPOKEN SCOTTISH PRONUNCIATION GUIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-[#E7E1D6] overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setShowLuggage((v) => !v)}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-2 bg-[#FAF8F4] hover:bg-[#F3EFE6] text-left"
          >
            <div className="flex items-center gap-2">
              <Luggage className="h-4 w-4 text-[#C85A32] shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-[#16322B]">
                  Checkout Luggage Solver
                </div>
                <div className="text-[11px] text-[#6B726E]">
                  11 AM checkout → 5:30 PM flight ({(pack.luggageSolvers || []).length} options)
                </div>
              </div>
            </div>
            {showLuggage ? (
              <ChevronUp className="h-4 w-4 text-[#6B726E] shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6B726E] shrink-0" />
            )}
          </button>

          {showLuggage && (
            <div className="p-3.5 space-y-2 border-t border-[#E7E1D6]">
              {(pack.luggageSolvers || []).map((opt) => (
                <div
                  key={opt.id}
                  className="p-2.5 rounded-xl bg-[#FAF8F4]/70 border border-[#E7E1D6] flex items-start justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-[#16322B]">{opt.title}</div>
                    <p className="text-[11px] text-[#6B726E]">{opt.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      actions.addWalletItem({
                        title: `Luggage Plan: ${opt.title}`,
                        provider: opt.type,
                        code: `BAG-${Math.floor(100 + Math.random() * 900)}`,
                        status: 'Planned',
                        costUSD: opt.costUSD,
                      })
                    }
                    className="shrink-0 px-2 py-1 rounded-lg bg-[#16322B] text-white text-[10px] font-extrabold"
                  >
                    + Save
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E1D6] overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setShowEtiquette((v) => !v)}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-2 bg-[#FAF8F4] hover:bg-[#F3EFE6] text-left"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#C85A32] shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-[#16322B]">
                  {region.countryName} Driving & Culture Guide
                </div>
                <div className="text-[11px] text-[#6B726E]">
                  Passing places, tipping, pubs & local laws
                </div>
              </div>
            </div>
            {showEtiquette ? (
              <ChevronUp className="h-4 w-4 text-[#6B726E] shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6B726E] shrink-0" />
            )}
          </button>

          {showEtiquette && (
            <div className="p-3.5 space-y-2 border-t border-[#E7E1D6]">
              {(pack.etiquette || []).map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#FAF8F4]/70 border border-[#E7E1D6] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#16322B]">{item.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[9px] font-extrabold">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B726E] leading-relaxed">{item.tip}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E1D6] overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setShowPhrasebook((v) => !v)}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-2 bg-[#FAF8F4] hover:bg-[#F3EFE6] text-left"
          >
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-[#C85A32] shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-[#16322B]">
                  Spoken Scottish Pronunciation
                </div>
                <div className="text-[11px] text-[#6B726E]">
                  Tap to hear Edinburgh, Sligachan, Ceilidh & Gaelic toasts
                </div>
              </div>
            </div>
            {showPhrasebook ? (
              <ChevronUp className="h-4 w-4 text-[#6B726E] shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6B726E] shrink-0" />
            )}
          </button>

          {showPhrasebook && (
            <div className="p-3.5 space-y-2 border-t border-[#E7E1D6] max-h-80 overflow-y-auto">
              {SCOTTISH_PHRASEBOOK.map((ph) => (
                <div
                  key={ph.id}
                  className="p-2.5 rounded-xl bg-[#FAF8F4]/70 border border-[#E7E1D6] flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#16322B]">
                      {ph.term}{' '}
                      <span className="font-semibold text-[#C85A32]">({ph.phonetic})</span>
                    </div>
                    <div className="text-[11px] text-[#6B726E]">{ph.meaning}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpeak(ph)}
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold transition ${
                      speakingId === ph.id
                        ? 'bg-[#C85A32] text-white'
                        : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                    }`}
                    title={`Hear pronunciation of ${ph.term}`}
                  >
                    <Volume2 className="h-3 w-3" />
                    {speakingId === ph.id ? 'Speaking' : 'Hear'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}