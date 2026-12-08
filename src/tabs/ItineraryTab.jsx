// ============================================================================
// Roamly v35.5 — Polished Itinerary Tab
// Fixes Double Domino Stack in Live Mode, Two-Tier Command Strip, Remembered
// Quiet Mode, Smooth Scroll-to-Card from Map Pins, Inline Duration/Cost/Note
// Editing, Clean-Slate Empty Day Onboarding & Dynamic Destination Directions
// File: src/tabs/ItineraryTab.jsx
// ============================================================================

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Zap,
  Sunrise,
  Sunset,
  Moon,
  Car,
  FastForward,
  Undo2,
  Umbrella,
  Sparkles,
  Baby,
  Accessibility,
  Heart,
  Camera,
  Utensils,
  Plus,
  GripVertical,
  Clock,
  AlertTriangle,
  MapPin,
  Footprints,
  ExternalLink,
  GitBranch,
  Shuffle,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Landmark,
  Coffee,
  BatteryCharging,
  Mountain,
  SkipForward,
  RotateCcw,
  Compass,
  CheckCircle2,
  Map,
  Copy,
  Check,
  Star,
  Calculator,
  ShieldAlert,
  Receipt,
  Navigation,
  ChevronLeft,
  ChevronRight,
  AlignJustify,
  LayoutList,
  RefreshCw,
  Route,
  X,
} from 'lucide-react';
import {
  formatMoney,
  formatTime12,
  formatDateShort,
  toMins,
  fromMins,
  sortByStartMins,
} from '../utils/formatters';
import { VENUES, VENUES_BY_ID, DRIVING_LEGS } from '../data/catalog';
import { DINING_CONCIERGE, VENUE_EXTRA_META } from '../data/ultimateData';
import { matchWalletToStop } from '../utils/exportAndParsers';
import {
  evaluateGuardrails,
  computeInterStopTransit,
  findAccessibleAlternative,
} from '../engines/scheduleEngine';
import { computeDaylightInfo, computeDayEnergy } from '../engines/daylightEnergy';
import { WeatherIcon } from '../components/UiPrimitives';
import InteractiveMap from '../components/InteractiveMap';

const QUIET_MODE_KEY = 'roamly_quiet_mode';

const STATUS_META = {
  booked: { label: 'Booked ✓', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  needs_res: { label: 'Needs Res', cls: 'bg-amber-100 text-amber-950 border-amber-300' },
  flexible: { label: 'Flexible Idea', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export default function ItineraryTab({
  state,
  selectedDayId,
  setSelectedDayId,
  liveMode,
  setLiveMode,
  highlightedStopId,
  liveSync,
  actions,
}) {
  const [activeDrawer, setActiveDrawer] = useState(null);
  const [showDayMap, setShowDayMap] = useState(false);
  const [quietMode, setQuietMode] = useState(() => {
    try {
      const saved = localStorage.getItem(QUIET_MODE_KEY);
      if (saved !== null) return saved === 'true';
    } catch (_err) {
      // ignore restricted storage
    }
    return false;
  });

  useEffect(() => {
    try {
      localStorage.setItem(QUIET_MODE_KEY, String(quietMode));
    } catch (_err) {
      // ignore
    }
  }, [quietMode]);

  const [focusedPinStopId, setFocusedPinStopId] = useState(null);
  const [nowStopIdx, setNowStopIdx] = useState(0);
  const [expandedStopId, setExpandedStopId] = useState(null);
  const [swapStopId, setSwapStopId] = useState(null);
  const [copiedCodeId, setCopiedCodeId] = useState(null);
  const [draggingStop, setDraggingStop] = useState(null);
  const [dragOverStopId, setDragOverStopId] = useState(null);
  const [dragOverDayId, setDragOverDayId] = useState(null);

  const stopCardRefs = useRef({});

  const scrollToStopCard = (stopId) => {
    setFocusedPinStopId(stopId);
    const el = stopCardRefs.current[stopId];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(
      () => setFocusedPinStopId((cur) => (cur === stopId ? null : cur)),
      2800
    );
  };

  // Smooth scroll when highlighted from Cmd+K or Trip Health Modal
  useEffect(() => {
    if (highlightedStopId && stopCardRefs.current[highlightedStopId]) {
      stopCardRefs.current[highlightedStopId].scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [highlightedStopId]);

  const care = state.careAddOns || {};
  const infantOn = Boolean(care.infant?.enabled);
  const mobilityOn = Boolean(care.mobility?.enabled);
  const petOn = Boolean(care.pet?.enabled);
  const dietaryOn = Boolean(care.dietary?.enabled);
  const photoOn = Boolean(care.photo?.enabled);

  const countrySuffix = state.countryContext ? `, ${state.countryContext}` : '';

  const day = useMemo(
    () => state.days.find((d) => d.id === selectedDayId) || state.days[0],
    [state.days, selectedDayId]
  );

  const sortedStops = useMemo(() => sortByStartMins(day.stops || []), [day.stops]);
  const activeNonSkipped = useMemo(
    () => sortedStops.filter((s) => !s.skipped),
    [sortedStops]
  );
  const safeNowIdx = Math.min(nowStopIdx, Math.max(0, activeNonSkipped.length - 1));
  const currentLiveStop = activeNonSkipped[safeNowIdx] || null;
  const nextLiveStop = activeNonSkipped[safeNowIdx + 1] || null;
  const liveTransit =
    currentLiveStop && nextLiveStop
      ? computeInterStopTransit(currentLiveStop, nextLiveStop, day, state)
      : null;

  const hasSkippedStop = sortedStops.some((s) => s.skipped);

  const drivingLeg = useMemo(
    () => DRIVING_LEGS.find((l) => l.dayId === day.id) || null,
    [day.id]
  );
  const daylight = useMemo(() => computeDaylightInfo(day), [day]);
  const energy = useMemo(
    () => computeDayEnergy(day, care, drivingLeg),
    [day, care, drivingLeg]
  );

  const dayBanner =
    actions.dayRouteBanner?.dayId === day.id ? actions.dayRouteBanner : null;
  const hasDayUndo = actions.dayRouteUndo?.dayId === day.id;
  const hasDominoCollision = Boolean(
    actions.dominoAlert && actions.dominoAlert.dayId === day.id
  );

  const toggleDrawer = (key) =>
    setActiveDrawer((cur) => (cur === key ? null : key));

  const getTravelerLabel = (id) => {
    if (id === 'infant') return care.infant?.name || 'Baby';
    return state.travelers.find((t) => t.id === id)?.name || 'Traveler';
  };

  const handleCopyCode = (stopId, code) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch (_err) {
      // ignore restricted clipboard
    }
    setCopiedCodeId(stopId);
    setTimeout(() => setCopiedCodeId((cur) => (cur === stopId ? null : cur)), 1600);
  };

  const renderPitIcon = (type) => {
    if (type === 'Castle') return <Landmark className="h-3.5 w-3.5 text-[#C85A32]" />;
    if (type === 'EV') return <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />;
    if (type === 'Coffee & Rest') return <Coffee className="h-3.5 w-3.5 text-amber-600" />;
    return <Mountain className="h-3.5 w-3.5 text-sky-600" />;
  };

  const energyPillClass =
    energy.tone === 'emerald'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
      : energy.tone === 'amber'
      ? 'bg-amber-50 border-amber-200 text-amber-900'
      : 'bg-rose-50 border-rose-300 text-rose-900';

  const restButtonLabel = () => {
    if (energy.hasRestWindow) return 'Optimize Around Rest Lock';
    if (infantOn && mobilityOn) {
      return `Pin Nap & Mobility Rest (${formatTime12(care.infant.napTime)})`;
    }
    if (infantOn) {
      return `Pin ${care.infant.name} Nap (${formatTime12(care.infant.napTime)})`;
    }
    if (mobilityOn) {
      return `Pin Seated Rest (${formatTime12(care.mobility.restTime)})`;
    }
    return 'Pin Midday Rest & Recharge (1:30 PM)';
  };

  return (
    <div className="space-y-4">
      {/* 1. DAY SELECTOR STRIP */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {state.days.map((d) => {
          const isSelected = d.id === day.id;
          const isDropTarget = dragOverDayId === d.id && draggingStop?.dayId !== d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setSelectedDayId(d.id);
                setNowStopIdx(0);
              }}
              onDragOver={(e) => {
                if (draggingStop && draggingStop.dayId !== d.id) {
                  e.preventDefault();
                  setDragOverDayId(d.id);
                }
              }}
              onDragLeave={() => setDragOverDayId(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (draggingStop && draggingStop.dayId !== d.id) {
                  actions.moveStopToDay(draggingStop.dayId, draggingStop.stopId, d.id);
                }
                setDraggingStop(null);
                setDragOverDayId(null);
                setDragOverStopId(null);
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition ${
                isDropTarget
                  ? 'bg-amber-100 border-[#C85A32] ring-2 ring-[#C85A32]'
                  : isSelected
                  ? 'bg-[#16322B] text-white border-[#16322B] shadow-sm'
                  : 'bg-white text-[#16322B] border-[#E7E1D6] hover:border-[#16322B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold">Day {d.dayNum}</span>
                <WeatherIcon condition={d.weather.condition} className="h-3.5 w-3.5" />
              </div>
              <div
                className={`text-[11px] font-semibold mt-0.5 ${
                  isSelected ? 'text-emerald-100' : 'text-[#6B726E]'
                }`}
              >
                {d.city} · {formatDateShort(d.date).split(',')[0]}
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. LIVE "RIGHT NOW" COMPANION VIEW (No Longer Duplicates the Orange Domino Drawer!) */}
      {liveMode && currentLiveStop && (
        <div className="rounded-2xl bg-gradient-to-br from-[#16322B] via-[#1C4037] to-[#284E43] text-white p-4 sm:p-5 shadow-lg space-y-4 border border-emerald-700/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-200">
                Live "Right Now" Companion · Stop {safeNowIdx + 1} of {activeNonSkipped.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {actions.dominoUndo?.dayId === day.id && (
                <button
                  type="button"
                  onClick={actions.undoDomino}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-extrabold text-amber-200"
                >
                  <Undo2 className="h-3 w-3" /> Undo Shift
                </button>
              )}
              <button
                type="button"
                disabled={safeNowIdx <= 0}
                onClick={() => setNowStopIdx((i) => Math.max(0, i - 1))}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-35"
                title="Previous stop"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safeNowIdx >= activeNonSkipped.length - 1}
                onClick={() =>
                  setNowStopIdx((i) => Math.min(activeNonSkipped.length - 1, i + 1))
                }
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-35"
                title="Next stop"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {(() => {
            const v = currentLiveStop.venueId ? VENUES_BY_ID[currentLiveStop.venueId] : null;
            const pass = matchWalletToStop(currentLiveStop, state.wallet, VENUES_BY_ID);
            const curTitle = v?.name || currentLiveStop.title;
            const nextV = nextLiveStop?.venueId ? VENUES_BY_ID[nextLiveStop.venueId] : null;
            const nextTitle = nextV?.name || nextLiveStop?.title;

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                <div className="lg:col-span-7 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-amber-400 text-[#16322B] text-[11px] font-black">
                      NOW · {formatTime12(currentLiveStop.startTime)}
                    </span>
                    {pass && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(`live_${currentLiveStop.id}`, pass.code)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/25 border border-emerald-300/40 text-xs font-mono font-extrabold text-emerald-100"
                      >
                        {copiedCodeId === `live_${currentLiveStop.id}` ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-300" /> Copied {pass.code}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Conf: {pass.code}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-black">{curTitle}</h3>
                  <p className="text-xs text-emerald-100/90">
                    {v?.neighborhood ? `${v.neighborhood}, ${day.city} · ` : ''}
                    {currentLiveStop.note || v?.note}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${curTitle}, ${day.city}${countrySuffix}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white text-[#16322B] text-xs font-extrabold"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#C85A32]" />
                      Directions
                    </a>
                    {dietaryOn && v?.category === 'Dining' && (
                      <button
                        type="button"
                        onClick={actions.openChefAllergyCard}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold"
                      >
                        <Utensils className="h-3.5 w-3.5" /> Chef Allergy Card
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl bg-black/20 border border-white/10 p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase text-amber-300">
                      Up Next
                    </div>
                    {nextLiveStop ? (
                      <>
                        <div className="text-sm font-extrabold mt-0.5">
                          {formatTime12(nextLiveStop.startTime)} · {nextTitle}
                        </div>
                        {liveTransit && (
                          <div className="text-xs text-emerald-100/90 mt-0.5">
                            {liveTransit.mode === 'walk' ? '🚶' : '🚗'} {liveTransit.label}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-emerald-100 mt-1">
                        Final stop of Day {day.dayNum} — relax & enjoy your evening!
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => actions.applyDominoShift(day.id, safeNowIdx, 15)}
                        className="inline-flex items-center justify-center px-2 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-[11px] font-extrabold"
                      >
                        +15m
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.applyDominoShift(day.id, safeNowIdx, 30)}
                        className="inline-flex items-center justify-center px-2 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-[11px] font-extrabold"
                      >
                        +30m
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={actions.openQuickExpense}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold"
                    >
                      <Receipt className="h-3.5 w-3.5" /> Log Receipt
                    </button>
                    <button
                      type="button"
                      onClick={actions.openTipFxCalc}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold"
                    >
                      <Calculator className="h-3.5 w-3.5" /> Tip & FX
                    </button>
                    <button
                      type="button"
                      onClick={actions.openEmergencyVault}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-rose-700/90 hover:bg-rose-600 text-white text-[11px] font-extrabold"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" /> Offline SOS
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 3. TWO-TIER DAY COMMAND STRIP (Row 1: Primary Actions · Row 2: Telemetry) */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-3 shadow-sm space-y-2.5">
        {/* ROW 1: PRIMARY ACTIONS */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDayMap((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                showDayMap
                  ? 'bg-[#16322B] text-white border-[#16322B]'
                  : 'bg-[#FAF8F4] border-[#E7E1D6] text-[#16322B] hover:border-[#16322B]'
              }`}
            >
              <Map className="h-3.5 w-3.5 text-[#C85A32]" />
              <span>{showDayMap ? 'Hide Map' : 'Live Map'}</span>
            </button>

            <button
              type="button"
              onClick={() => actions.optimizeDayRoute?.(day.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#C85A32] to-amber-600 hover:from-[#B54E2A] hover:to-amber-700 text-white text-xs font-extrabold shadow-sm"
              title="Reorder flexible stops into the shortest geographic path & auto-fix opening-hour/transit conflicts"
            >
              <Route className="h-3.5 w-3.5" />
              <span>AI Optimize Day</span>
            </button>

            {hasDayUndo && (
              <button
                type="button"
                onClick={() => actions.undoDayRouteOptimize?.()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-xs font-extrabold text-[#16322B]"
                title="Undo Day Route Optimization"
              >
                <Undo2 className="h-3.5 w-3.5 text-[#C85A32]" />
                <span>Undo</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className="inline-flex items-center rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] p-0.5"
              title="Toggle Quiet Compact View vs. Full Detailed Cards (saved automatically)"
            >
              <button
                type="button"
                onClick={() => setQuietMode(false)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold transition ${
                  !quietMode
                    ? 'bg-[#16322B] text-white'
                    : 'text-[#6B726E] hover:text-[#16322B]'
                }`}
              >
                <LayoutList className="h-3 w-3" />
                Detailed
              </button>
              <button
                type="button"
                onClick={() => setQuietMode(true)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold transition ${
                  quietMode
                    ? 'bg-[#16322B] text-white'
                    : 'text-[#6B726E] hover:text-[#16322B]'
                }`}
              >
                <AlignJustify className="h-3 w-3" />
                Quiet
              </button>
            </div>

            <button
              type="button"
              onClick={actions.openAddStopModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              Add & Discover
            </button>
          </div>
        </div>

        {/* ROW 2: GLANCEABLE TELEMETRY PILLS */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E7E1D6]/80">
          <button
            type="button"
            onClick={() => toggleDrawer('weather')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
              activeDrawer === 'weather'
                ? 'bg-sky-600 text-white border-sky-600'
                : day.weather.rainChance >= 50
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-[#FAF8F4] border-[#E7E1D6] text-[#16322B]'
            }`}
          >
            <WeatherIcon
              condition={day.weather.condition}
              className={`h-3.5 w-3.5 ${activeDrawer === 'weather' ? '!text-white' : ''}`}
            />
            <span>
              {day.weather.tempF}°F ({day.weather.rainChance}%)
            </span>
            {liveSync?.weatherLive && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                title="Live Open-Meteo Forecast"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('energy')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
              activeDrawer === 'energy'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : energyPillClass
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Energy {energy.score}</span>
            {energy.hasRestWindow && <span className="text-[10px]">· Rest✓</span>}
            {mobilityOn && energy.mobilityFlags.length > 0 && (
              <span className="text-[10px] text-rose-700 font-extrabold">
                · ♿ {energy.mobilityFlags.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('daylight')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
              activeDrawer === 'daylight'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50/80 border-amber-200 text-amber-950'
            }`}
          >
            <Sunset className="h-3.5 w-3.5" />
            <span>Golden {formatTime12(fromMins(daylight.eveningGoldenStart))}</span>
            {photoOn && <span className="text-[10px]">· 📷</span>}
          </button>

          {drivingLeg && (
            <button
              type="button"
              onClick={() => toggleDrawer('pitstops')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                activeDrawer === 'pitstops'
                  ? 'bg-[#C85A32] text-white border-[#C85A32]'
                  : 'bg-orange-50 border-orange-200 text-orange-950'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
              <span>Pit-Stops ({drivingLeg.pitStops.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => actions.openSerendipityModal(day.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition ${
              hasSkippedStop
                ? 'bg-amber-400 border-amber-500 text-[#16322B] animate-pulse'
                : 'bg-amber-50 border-amber-200 text-amber-950 hover:bg-amber-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
            <span>45 Free Mins?</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('domino')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
              activeDrawer === 'domino' || hasDominoCollision
                ? 'bg-[#C85A32] text-white border-[#C85A32]'
                : 'bg-[#FAF8F4] border-[#E7E1D6] text-[#16322B]'
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>{hasDominoCollision ? 'Domino Alert!' : 'Running Late?'}</span>
          </button>
        </div>

        {/* AI DAY ROUTE OPTIMIZATION RESULT BANNER */}
        {dayBanner && (
          <div
            className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2.5 ${
              dayBanner.alreadyOptimal
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-start gap-2 flex-1 min-w-[200px] text-xs">
              <CheckCircle2
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  dayBanner.alreadyOptimal ? 'text-emerald-600' : 'text-[#C85A32]'
                }`}
              />
              <div>
                <div className="font-extrabold">
                  {dayBanner.alreadyOptimal
                    ? `AI Route Check: Day ${day.dayNum} is Already Optimal (${dayBanner.afterMiles} mi total)`
                    : `AI Optimized Day ${day.dayNum} Route & Timing!`}
                </div>
                <div className="text-[11px] opacity-90 mt-0.5">
                  {dayBanner.alreadyOptimal ? (
                    'Stops are already arranged cleanly with minimal backtracking and no schedule conflicts.'
                  ) : (
                    <>
                      Distance: <strong>{dayBanner.beforeMiles} mi → {dayBanner.afterMiles} mi</strong>
                      {dayBanner.savedMiles > 0 && ` (saved ${dayBanner.savedMiles} mi`}
                      {dayBanner.savedMins > 0 && ` · ${dayBanner.savedMins}m transit`}
                      {dayBanner.savedMiles > 0 && ')'}
                      {dayBanner.fixedConflictsCount > 0 &&
                        ` · Auto-fixed ${dayBanner.fixedConflictsCount} opening-hour / transit conflict(s)`}
                      . Fixed anchors, rest locks & evening dinners stayed protected.
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {hasDayUndo && !dayBanner.alreadyOptimal && (
                <button
                  type="button"
                  onClick={() => actions.undoDayRouteOptimize?.()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
                >
                  <Undo2 className="h-3 w-3" /> Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => actions.clearDayRouteBanner?.()}
                className="p-1 rounded-lg hover:bg-black/5 text-[#6B726E]"
                aria-label="Dismiss day optimization banner"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* DRAWER A: Weather & Rain-Safe Plan B + Live Sync */}
        {activeDrawer === 'weather' && (
          <div className="rounded-xl bg-sky-50/80 border border-sky-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-sky-950 flex items-center gap-1.5 flex-wrap">
                <Umbrella className="h-4 w-4 text-sky-700" />
                <span>
                  {day.city} Forecast: {day.weather.tempF}°F · {day.weather.rainChance}% chance of
                  rain
                </span>
                {liveSync?.weatherLive && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                    Open-Meteo Live ({liveSync.syncedAt})
                  </span>
                )}
              </div>
              <p className="text-xs text-sky-900/80">
                {day.weather.rainChance >= 50
                  ? 'High rain risk detected — swap outdoor trails for indoor castles, museums & distilleries in 1 click.'
                  : 'Mostly dry weather expected — outdoor viewpoints and hikes are good to go!'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {actions.syncLiveData && (
                <button
                  type="button"
                  onClick={actions.syncLiveData}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-sky-300 text-sky-900 text-xs font-bold"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${liveSync?.syncing ? 'animate-spin' : ''}`} />
                  Sync Live Weather
                </button>
              )}
              {day.dayNum === 1 && (
                <button
                  type="button"
                  onClick={actions.applyJetLagDay1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Jet-Lag Day 1
                </button>
              )}
              {actions.jetLagUndo && day.dayNum === 1 && (
                <button
                  type="button"
                  onClick={actions.undoJetLagDay1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => actions.applyRainSafePlan(day.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-extrabold"
              >
                <Umbrella className="h-3.5 w-3.5" />
                Rain-Safe Plan B
              </button>
              {actions.rainUndo?.dayId === day.id && (
                <button
                  type="button"
                  onClick={actions.undoRainSafePlan}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-sky-300 text-sky-900 text-xs font-bold"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </button>
              )}
            </div>
          </div>
        )}

        {/* DRAWER B: Daily Energy & Rest/Nap Optimizer */}
        {activeDrawer === 'energy' && (
          <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#16322B]">
                  Daily Pacing Score: {energy.score}/100 ({energy.tier})
                </div>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  Est. {energy.walkingKm} km walking
                  {mobilityOn ? ` (Cap: ${care.mobility.maxWalkKm} km)` : ''} · {energy.drivingMins}
                  m driving · {energy.activeStops} active stops
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => actions.pinAndOptimizeRest(day.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
                >
                  {mobilityOn ? (
                    <Accessibility className="h-3.5 w-3.5" />
                  ) : infantOn ? (
                    <Baby className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  <span>{restButtonLabel()}</span>
                </button>
                {energy.hasRestWindow && (
                  <button
                    type="button"
                    onClick={() => actions.removeRestWindow(day.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E7E1D6] text-xs font-bold text-[#6B726E]"
                  >
                    Remove Rest Lock
                  </button>
                )}
              </div>
            </div>
            <div className="h-2 rounded-full bg-[#E7E1D6] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  energy.tone === 'emerald'
                    ? 'bg-emerald-500'
                    : energy.tone === 'amber'
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${energy.score}%` }}
              />
            </div>
            <p className="text-[11px] text-[#6B726E]">{energy.tip}</p>
          </div>
        )}

        {/* DRAWER C: Golden Hour, Blue Hour & Aurora Overlay */}
        {activeDrawer === 'daylight' && (
          <div className="rounded-xl bg-gradient-to-r from-amber-50 via-orange-50 to-indigo-50 border border-amber-200 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3 font-bold text-[#16322B]">
                <span className="inline-flex items-center gap-1">
                  <Sunrise className="h-3.5 w-3.5 text-amber-600" />
                  Sunrise {formatTime12(fromMins(daylight.sunriseMins))}
                </span>
                <span className="inline-flex items-center gap-1 text-orange-800">
                  <Sunset className="h-3.5 w-3.5 text-orange-600" />
                  Golden {formatTime12(fromMins(daylight.eveningGoldenStart))} –{' '}
                  {formatTime12(fromMins(daylight.sunsetMins))}
                </span>
                {photoOn && (
                  <span className="inline-flex items-center gap-1 text-indigo-800">
                    <Camera className="h-3.5 w-3.5 text-indigo-600" />
                    Blue Hour {formatTime12(fromMins(daylight.sunsetMins))} –{' '}
                    {formatTime12(fromMins(daylight.sunsetMins + 42))} (NW Axis)
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-indigo-900">
                  <Moon className="h-3.5 w-3.5 text-indigo-600" />
                  Aurora Kp {daylight.kpIndex}
                </span>
              </div>
              <span className="text-[11px] font-bold text-[#6B726E]">
                {daylight.daylightHours} hrs daylight
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-gradient-to-r from-indigo-900 via-amber-300 via-50% to-indigo-950 relative overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-orange-400/70"
                style={{ left: '78%', width: '10%' }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-700">{daylight.auroraNote}</p>
              {(() => {
                const outdoorStop = sortedStops.find(
                  (s) =>
                    !s.anchor &&
                    !s.skipped &&
                    VENUES_BY_ID[s.venueId] &&
                    !VENUES_BY_ID[s.venueId].indoor
                );
                if (!outdoorStop) return null;
                const v = VENUES_BY_ID[outdoorStop.venueId];
                const goldenTarget = fromMins(
                  Math.min(daylight.eveningGoldenStart - 30, 19 * 60 + 30)
                );
                return (
                  <button
                    type="button"
                    onClick={() =>
                      actions.shiftStopToGoldenHour(day.id, outdoorStop.id, goldenTarget)
                    }
                    className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold"
                  >
                    Time "{v.name.split(' ')[0]}..." for Golden Hour ({formatTime12(goldenTarget)})
                  </button>
                );
              })()}
            </div>
          </div>
        )}

        {/* DRAWER D: Scenic Pit-Stop Radar */}
        {activeDrawer === 'pitstops' && drivingLeg && (
          <div className="rounded-xl bg-orange-50/70 border border-orange-200 p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-[#16322B]">
              On-Route Pit-Stops: {drivingLeg.fromCity} → {drivingLeg.toCity} ({drivingLeg.driveTime})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {drivingLeg.pitStops.map((ps) => (
                <div
                  key={ps.id}
                  className="rounded-xl bg-white border border-orange-200 p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#16322B]">
                      {renderPitIcon(ps.type)}
                      <span>{ps.name}</span>
                    </div>
                    <p className="text-[11px] text-[#6B726E]">
                      {ps.durationMins}m · +{ps.detourMins}m detour · {ps.tags.join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => actions.addPitStopToDay(day.id, ps)}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-[#16322B] text-white text-[11px] font-bold"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DRAWER E: Domino Rescheduler (Only opens on click or active collision — no double stack!) */}
        {(activeDrawer === 'domino' || hasDominoCollision) && (
          <div className="rounded-xl bg-[#FFF6F2] border border-[#C85A32]/40 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#9A3D1C] flex items-center gap-1.5">
                  <FastForward className="h-4 w-4" />
                  <span>Live Domino Rescheduler — Running Late?</span>
                </div>
                <p className="text-[11px] text-[#6B726E]">
                  Ripple downstream times while protecting booked anchors, rest/nap windows &
                  departure check-in.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[15, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => actions.applyDominoShift(day.id, 0, mins)}
                    className="px-2.5 py-1 rounded-lg bg-[#C85A32] hover:bg-[#AD4A26] text-white text-xs font-extrabold"
                  >
                    +{mins}m
                  </button>
                ))}
                {actions.dominoUndo?.dayId === day.id && (
                  <button
                    type="button"
                    onClick={actions.undoDomino}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#C85A32]/40 text-[#9A3D1C] text-xs font-bold"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Undo
                  </button>
                )}
              </div>
            </div>

            {hasDominoCollision && (
              <div className="rounded-xl bg-white border border-rose-300 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    Domino Collision Detected ({actions.dominoAlert.risks.length})
                  </span>
                  <button
                    type="button"
                    onClick={actions.clearDominoAlert}
                    className="text-[11px] font-bold text-[#6B726E]"
                  >
                    Dismiss
                  </button>
                </div>
                {actions.dominoAlert.risks.map((risk, idx) => (
                  <div
                    key={`${risk.stopId}_${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900 bg-rose-50 px-2.5 py-1.5 rounded-lg"
                  >
                    <span>{risk.message}</span>
                    <button
                      type="button"
                      onClick={() => actions.resolveDominoRisk(day.id, risk)}
                      className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-extrabold"
                    >
                      1-Tap Smart Fix
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. REAL ZOOMABLE DAILY PIN MAP (Smoothly Scrolls to Clicked Stop Card!) */}
      {showDayMap && (
        <InteractiveMap
          mode="day"
          state={state}
          day={day}
          activeStopId={focusedPinStopId || highlightedStopId}
          onSelectPin={scrollToStopCard}
        />
      )}

      {/* 5. CLEAN-SLATE EMPTY DAY WELCOME CARD */}
      {sortedStops.length === 0 && (
        <div className="rounded-2xl bg-white border-2 border-dashed border-[#D6CFC2] p-6 sm:p-8 text-center space-y-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
            <Compass className="h-5 w-5 text-[#16322B]" />
          </div>
          <div>
            <h4 className="text-base font-extrabold text-[#16322B]">
              Day {day.dayNum} in {day.city} Is a Clean Canvas
            </h4>
            <p className="text-xs text-[#6B726E] mt-1 max-w-md mx-auto">
              Start building your own Scotland day with curated local venues, custom stops with
              map pins, or quick 45-minute gems.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={actions.openAddStopModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              Discover {day.city} Stops
            </button>
            <button
              type="button"
              onClick={() => actions.openSerendipityModal(day.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-extrabold"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
              Browse 45-Min Gems
            </button>
          </div>
        </div>
      )}

      {/* 6. TIMELINE STOP CARDS (With Refs for Scroll-to-Card + Inline Duration/Cost/Note Edit) */}
      <div className="space-y-1">
        {sortedStops.map((stop, idx) => {
          const venue = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
          const extra = venue ? VENUE_EXTRA_META[venue.id] : null;
          const diningInfo = venue ? DINING_CONCIERGE[venue.id] : null;
          const linkedPass = matchWalletToStop(stop, state.wallet, VENUES_BY_ID);
          const statusKey =
            state.stopStatuses?.[stop.id] ||
            (linkedPass ? 'booked' : venue?.leadTimeDays >= 14 ? 'needs_res' : 'flexible');
          const statusBadge = STATUS_META[statusKey] || STATUS_META.flexible;
          const memory = state.memories?.[stop.id];

          const title = venue?.name || stop.title || 'Scheduled Stop';
          const isAnchor = Boolean(stop.anchor);
          const guardrails = evaluateGuardrails(stop, venue, day.date, state.startDate);
          const endTime = fromMins(toMins(stop.startTime) + (stop.durationMins || 60));
          const isExpanded = expandedStopId === stop.id;
          const showRichBody = !quietMode || isExpanded;
          const isSwapping = swapStopId === stop.id;
          const isHighlighted =
            highlightedStopId === stop.id || focusedPinStopId === stop.id;
          const nextStop = sortedStops[idx + 1] || null;
          const transit = nextStop
            ? computeInterStopTransit(stop, nextStop, day, state)
            : null;
          const displayCost =
            typeof stop.costUSD === 'number' ? stop.costUSD : venue?.costUSD || 0;

          const needsAccessibleAlert =
            mobilityOn &&
            venue &&
            !stop.skipped &&
            ((care.mobility.wheelchairNeeded && !venue.stepFree) ||
              (care.mobility.avoidStairsCobbles && venue.terrain?.includes('Steep')));
          const accessibleAlt = needsAccessibleAlert
            ? findAccessibleAlternative(day, venue.id)
            : null;

          const swapAlternatives = venue
            ? VENUES.filter(
                (v) =>
                  v.city === day.city &&
                  v.id !== venue.id &&
                  !day.stops.some((s) => s.venueId === v.id)
              )
                .sort((a, b) => (mobilityOn ? Number(b.stepFree) - Number(a.stepFree) : 0))
                .slice(0, 4)
            : [];

          return (
            <React.Fragment key={stop.id}>
              <div
                ref={(el) => {
                  if (el) stopCardRefs.current[stop.id] = el;
                  else delete stopCardRefs.current[stop.id];
                }}
                draggable={!isAnchor}
                onDragStart={() =>
                  !isAnchor && setDraggingStop({ dayId: day.id, stopId: stop.id })
                }
                onDragEnd={() => {
                  setDraggingStop(null);
                  setDragOverStopId(null);
                  setDragOverDayId(null);
                }}
                onDragOver={(e) => {
                  if (
                    draggingStop &&
                    draggingStop.dayId === day.id &&
                    draggingStop.stopId !== stop.id
                  ) {
                    e.preventDefault();
                    setDragOverStopId(stop.id);
                  }
                }}
                onDragLeave={() => setDragOverStopId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (
                    draggingStop &&
                    draggingStop.dayId === day.id &&
                    draggingStop.stopId !== stop.id
                  ) {
                    actions.reorderStopsByDrag(day.id, draggingStop.stopId, stop.id);
                  }
                  setDraggingStop(null);
                  setDragOverStopId(null);
                }}
                className={`rounded-2xl border transition ${
                  quietMode && !isExpanded ? 'p-3' : 'p-4'
                } ${
                  isHighlighted
                    ? 'ring-2 ring-[#C85A32] bg-amber-50/40 border-[#C85A32]'
                    : dragOverStopId === stop.id
                    ? 'border-[#C85A32] ring-2 ring-[#C85A32]/40 bg-orange-50/40'
                    : stop.skipped
                    ? 'bg-slate-50 border-slate-200 opacity-60'
                    : stop.anchor === 'nap' || stop.anchor === 'rest'
                    ? 'bg-indigo-50/60 border-indigo-200'
                    : isAnchor
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-white border-[#E7E1D6] shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    {!isAnchor && (
                      <div
                        className="mt-1 text-[#A7A196] hover:text-[#16322B] cursor-grab hidden sm:block"
                        title="Drag to reorder or drop onto another Day tab"
                      >
                        <GripVertical className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#16322B] text-white text-[11px] font-extrabold">
                          <Clock className="h-3 w-3" />
                          {formatTime12(stop.startTime)} – {formatTime12(endTime)}
                        </span>

                        {venue && showRichBody && (
                          <span className="px-2 py-0.5 rounded-md bg-[#FAF8F4] border border-[#E7E1D6] text-[11px] font-bold text-[#6B726E]">
                            {venue.category} · {venue.indoor ? 'Indoor' : 'Outdoor'}
                          </span>
                        )}

                        {!venue && stop.areaLabel && showRichBody && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F4] border border-[#E7E1D6] text-[10px] font-bold text-[#6B726E]">
                            <MapPin className="h-2.5 w-2.5 text-[#C85A32]" />
                            {stop.areaLabel}
                          </span>
                        )}

                        {!isAnchor && (
                          <button
                            type="button"
                            onClick={() => actions.cycleStopStatus(stop.id)}
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold transition ${statusBadge.cls}`}
                            title="Click to toggle booking status"
                          >
                            {statusBadge.label}
                          </button>
                        )}

                        {linkedPass && (
                          <button
                            type="button"
                            onClick={() => handleCopyCode(stop.id, linkedPass.code)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-300 text-emerald-950 font-mono text-[10px] font-extrabold hover:bg-emerald-100"
                            title={`${linkedPass.provider} — click to copy code`}
                          >
                            {copiedCodeId === stop.id ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-emerald-700" /> Copied!
                              </>
                            ) : (
                              <>
                                🎟 {linkedPass.code} <Copy className="h-2.5 w-2.5" />
                              </>
                            )}
                          </button>
                        )}

                        {quietMode && !isExpanded && guardrails.some((g) => g.type === 'hours') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-900 text-[10px] font-extrabold">
                            <AlertTriangle className="h-2.5 w-2.5" /> Hours Alert
                          </span>
                        )}

                        {showRichBody && mobilityOn && venue && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${
                              venue.stepFree
                                ? 'bg-sky-50 border-sky-300 text-sky-900'
                                : venue.terrain?.includes('Steep')
                                ? 'bg-rose-50 border-rose-300 text-rose-900'
                                : 'bg-amber-50 border-amber-300 text-amber-900'
                            }`}
                          >
                            <Accessibility className="h-3 w-3" />
                            <span>{venue.terrain}</span>
                          </span>
                        )}

                        {showRichBody && petOn && extra && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${
                              extra.petFriendly
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                : 'bg-slate-100 border-slate-300 text-slate-600'
                            }`}
                          >
                            <Heart className="h-2.5 w-2.5" />
                            {extra.petFriendly ? `${care.pet.petName} Welcome` : 'No Pets'}
                          </span>
                        )}

                        {showRichBody && photoOn && extra && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${
                              extra.droneAllowed
                                ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                                : 'bg-rose-50 border-rose-200 text-rose-800'
                            }`}
                          >
                            <Camera className="h-2.5 w-2.5" />
                            {extra.droneAllowed ? 'Drone OK (CAA)' : 'No-Drone Zone'}
                          </span>
                        )}

                        {stop.anchor && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase">
                            {stop.anchor === 'nap'
                              ? 'Pinned Nap Window'
                              : stop.anchor === 'rest'
                              ? 'Pinned Rest Window'
                              : `${stop.anchor} Anchor`}
                          </span>
                        )}

                        {stop.rainSwappedFrom && (
                          <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[10px] font-bold">
                            Rain Plan B (was {stop.rainSwappedFrom})
                          </span>
                        )}
                      </div>

                      <h4
                        onClick={() =>
                          quietMode && setExpandedStopId(isExpanded ? null : stop.id)
                        }
                        className={`text-sm sm:text-base font-extrabold text-[#16322B] mt-1 ${
                          stop.skipped ? 'line-through' : ''
                        } ${quietMode ? 'cursor-pointer hover:text-[#C85A32]' : ''}`}
                      >
                        {title}
                      </h4>

                      {/* Rich Details Body */}
                      {showRichBody && (
                        <>
                          <p className="text-xs text-[#6B726E] mt-0.5">
                            {venue?.neighborhood ? `${venue.neighborhood} · ` : ''}
                            {stop.note !== undefined && stop.note !== ''
                              ? stop.note
                              : venue?.note}
                          </p>

                          {diningInfo && (
                            <div className="mt-1.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] px-2.5 py-1.5 text-[11px] text-[#16322B] flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span>
                                <strong>Dress:</strong> {diningInfo.dressCode}
                              </span>
                              <span>
                                <strong>Deposit:</strong> {diningInfo.deposit}
                              </span>
                              <span>
                                <strong>Pairing:</strong> {diningInfo.pairing}
                              </span>
                            </div>
                          )}

                          {mobilityOn && venue?.mobilityNote && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl bg-sky-50/80 border border-sky-200 px-2.5 py-1.5 text-[11px] text-sky-950">
                              <span className="inline-flex items-start gap-1.5 flex-1">
                                {venue.stepFree ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-sky-600 shrink-0 mt-0.5" />
                                ) : (
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                )}
                                <span>
                                  <strong>Mobility:</strong> {venue.mobilityNote}
                                </span>
                              </span>
                              {accessibleAlt && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    actions.swapStopVenue(day.id, stop.id, accessibleAlt.id)
                                  }
                                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[10px] font-extrabold"
                                >
                                  <Accessibility className="h-3 w-3" />
                                  Swap to Step-Free: {accessibleAlt.name.split(' ')[0]}...
                                </button>
                              )}
                            </div>
                          )}

                          {infantOn && venue?.babyNote && (
                            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-900 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1">
                              <Baby className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
                              <span>
                                <strong>{care.infant.name}:</strong> {venue.babyNote}
                              </span>
                            </div>
                          )}

                          {petOn && extra?.petNote && (
                            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-950 bg-emerald-50/70 border border-emerald-200 rounded-lg px-2.5 py-1">
                              <Heart className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>{care.pet.petName}:</strong> {extra.petNote}
                              </span>
                            </div>
                          )}

                          {dietaryOn && venue?.category === 'Dining' && (
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-rose-950 bg-rose-50/70 border border-rose-200 rounded-lg px-2.5 py-1">
                              <span>
                                <strong>Dietary Check:</strong>{' '}
                                {diningInfo?.allergyNote ||
                                  `Common allergens: ${
                                    (extra?.allergens || []).join(', ') || 'Verify with server'
                                  }`}
                              </span>
                              <button
                                type="button"
                                onClick={actions.openChefAllergyCard}
                                className="px-2 py-0.5 rounded bg-rose-700 text-white text-[10px] font-extrabold"
                              >
                                Show Chef Card
                              </button>
                            </div>
                          )}

                          {photoOn && extra?.photoTip && (
                            <div className="mt-1.5 text-[11px] text-indigo-950 bg-indigo-50/70 border border-indigo-200 rounded-lg px-2.5 py-1">
                              <strong>📷 Photo Angle:</strong> {extra.photoTip}{' '}
                              {care.photo.hasDrone && (
                                <span className="text-indigo-800">· {extra.droneNote}</span>
                              )}
                            </div>
                          )}

                          {memory && (
                            <div className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                              <span className="inline-flex items-center text-amber-500">
                                {Array.from({ length: memory.rating || 5 }).map((_, i) => (
                                  <Star key={i} className="h-3 w-3 fill-amber-400" />
                                ))}
                              </span>
                              {memory.note && <span className="italic">"{memory.note}"</span>}
                            </div>
                          )}

                          {guardrails.length > 0 && !stop.skipped && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              {guardrails.map((g, gIdx) => (
                                <div
                                  key={gIdx}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                    g.type === 'hours'
                                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                                      : 'bg-amber-50 border-amber-300 text-amber-900'
                                  }`}
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                  <span>{g.text}</span>
                                  {g.fixTime && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        actions.fixStopTime(day.id, stop.id, g.fixTime)
                                      }
                                      className="ml-1 px-2 py-0.5 rounded bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-extrabold"
                                    >
                                      Fix to {formatTime12(g.fixTime)}
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right: Cost & Quick Controls */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {showRichBody && displayCost > 0 && (
                      <span className="text-xs font-extrabold text-[#16322B]">
                        {formatMoney(displayCost, state.currency)}/ea
                      </span>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {stop.anchor === 'arrival' && (
                        <>
                          <button
                            type="button"
                            onClick={actions.openAirportNav}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16322B] text-white text-[11px] font-bold"
                          >
                            <Compass className="h-3 w-3" /> Terminal Map
                          </button>
                          <button
                            type="button"
                            onClick={actions.openFlightDelayShield}
                            className="px-2 py-1 rounded-lg bg-rose-100 text-rose-900 text-[11px] font-extrabold"
                          >
                            Delayed?
                          </button>
                        </>
                      )}
                      {liveMode && !isAnchor && (
                        <>
                          <button
                            type="button"
                            onClick={() => actions.applyDominoShift(day.id, idx, 15)}
                            className="px-2 py-1 rounded-lg bg-orange-100 text-[#9A3D1C] text-[11px] font-extrabold"
                          >
                            +15m
                          </button>
                          <button
                            type="button"
                            onClick={() => actions.toggleSkipStop(day.id, stop.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold"
                          >
                            {stop.skipped ? (
                              <>
                                <RotateCcw className="h-3 w-3" /> Restore
                              </>
                            ) : (
                              <>
                                <SkipForward className="h-3 w-3" /> Skip
                              </>
                            )}
                          </button>
                        </>
                      )}
                      {(!isAnchor || quietMode) && (
                        <button
                          type="button"
                          onClick={() => setExpandedStopId(isExpanded ? null : stop.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[11px] font-bold text-[#16322B]"
                        >
                          {quietMode ? (isExpanded ? 'Less' : 'Details') : 'Controls'}
                          {isExpanded ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* DIVIDE & CONQUER PARALLEL TRACK DISPLAY */}
                {stop.parallelTrack && showRichBody && (
                  <div className="mt-3 pt-3 border-t border-dashed border-[#E7E1D6] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#C85A32]">
                        <GitBranch className="h-3.5 w-3.5" />
                        Divide & Conquer Parallel Track Active
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => actions.openSplitModal(day.id, stop)}
                          className="text-[11px] font-bold text-[#16322B] underline"
                        >
                          Edit Split
                        </button>
                        <button
                          type="button"
                          onClick={() => actions.rejoinParallelTrack(day.id, stop.id)}
                          className="px-2 py-0.5 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] text-[11px] font-bold text-[#6B726E]"
                        >
                          Rejoin Group
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-2.5">
                        <div className="text-[10px] font-extrabold uppercase text-[#16322B]">
                          Track A:{' '}
                          {(stop.parallelTrack.primaryTravelers || [])
                            .map(getTravelerLabel)
                            .join(', ')}
                        </div>
                        <div className="text-xs font-extrabold text-[#16322B] mt-0.5">{title}</div>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase text-amber-900">
                            Track B:{' '}
                            {(stop.parallelTrack.secondaryTravelers || [])
                              .map(getTravelerLabel)
                              .join(', ')}
                          </span>
                          {stop.parallelTrack.secondaryCostUSD > 0 && (
                            <span className="text-[11px] font-bold text-amber-900">
                              {formatMoney(stop.parallelTrack.secondaryCostUSD, state.currency)}/ea
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-extrabold text-[#16322B] mt-0.5">
                          {stop.parallelTrack.secondaryTitle}
                        </div>
                        {stop.parallelTrack.secondaryNote && (
                          <p className="text-[11px] text-[#6B726E] mt-0.5">
                            {stop.parallelTrack.secondaryNote}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* EXPANDED STOP CONTROLS + INLINE DURATION / COST / NOTE + MEMORY JOURNAL */}
                {isExpanded && !isAnchor && (
                  <div className="mt-3 pt-3 border-t border-[#E7E1D6] space-y-3">
                    {/* Row A: Time, Duration, Cost & Move */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <label className="font-bold text-[#6B726E] space-y-1">
                        <span>Start Time</span>
                        <input
                          type="time"
                          value={stop.startTime}
                          onChange={(e) =>
                            actions.fixStopTime(day.id, stop.id, e.target.value)
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>

                      <label className="font-bold text-[#6B726E] space-y-1">
                        <span>Duration (mins)</span>
                        <input
                          type="number"
                          min="15"
                          max="480"
                          step="15"
                          value={stop.durationMins || venue?.durationMins || 60}
                          onChange={(e) =>
                            actions.updateStopDetails?.(day.id, stop.id, {
                              durationMins: Math.max(15, Number(e.target.value) || 60),
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>

                      <label className="font-bold text-[#6B726E] space-y-1">
                        <span>Est. Cost / Person ($)</span>
                        <input
                          type="number"
                          min="0"
                          value={displayCost}
                          onChange={(e) =>
                            actions.updateStopDetails?.(day.id, stop.id, {
                              costUSD: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>

                      <label className="font-bold text-[#6B726E] space-y-1">
                        <span>Move to Day</span>
                        <select
                          value={day.id}
                          onChange={(e) => {
                            if (e.target.value !== day.id) {
                              actions.moveStopToDay(day.id, stop.id, e.target.value);
                            }
                          }}
                          className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        >
                          {state.days.map((d) => (
                            <option key={d.id} value={d.id}>
                              Day {d.dayNum} · {d.city}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Row B: Inline Personal Note Editor */}
                    <label className="block text-xs font-bold text-[#6B726E] space-y-1">
                      <span>Personal Note / Reservation Reminder</span>
                      <input
                        type="text"
                        value={stop.note !== undefined ? stop.note : venue?.note || ''}
                        onChange={(e) =>
                          actions.updateStopDetails?.(day.id, stop.id, {
                            note: e.target.value,
                          })
                        }
                        placeholder="Add table request, ticket info, or parking tip..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs text-[#16322B]"
                      />
                    </label>

                    {/* Row C: Reorder, Split, AI Swap, Remove */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => actions.moveStopWithinDay(day.id, stop.id, 'up')}
                        className="p-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                        title="Move earlier"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.moveStopWithinDay(day.id, stop.id, 'down')}
                        className="p-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                        title="Move later"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => actions.openSplitModal(day.id, stop)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        {stop.parallelTrack ? 'Edit Split' : 'Split Track'}
                      </button>

                      {venue && (
                        <button
                          type="button"
                          onClick={() => setSwapStopId(isSwapping ? null : stop.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B] text-xs font-bold"
                        >
                          <Shuffle className="h-3.5 w-3.5 text-[#C85A32]" />
                          AI Swap
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => actions.deleteStop(day.id, stop.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold ml-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>

                    {/* Memory Journal Row */}
                    <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[11px] font-extrabold text-amber-950 mr-1">
                          Memory Journal:
                        </span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              actions.saveStopMemory(stop.id, star, memory?.note || '')
                            }
                            className="p-0.5"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                (memory?.rating || 0) >= star
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-amber-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={memory?.note || ''}
                        onChange={(e) =>
                          actions.saveStopMemory(stop.id, memory?.rating || 5, e.target.value)
                        }
                        placeholder="Add a 1-line favorite memory (feeds into Trip Wrapped!)..."
                        className="flex-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-white text-xs text-[#16322B]"
                      />
                    </div>

                    {isSwapping && (
                      <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3 space-y-2">
                        <div className="text-[11px] font-extrabold text-[#16322B]">
                          Smart Swaps in {day.city}
                          {mobilityOn ? ' (Step-Free Ranked First)' : ''}:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {swapAlternatives.map((alt) => (
                            <button
                              key={alt.id}
                              type="button"
                              onClick={() => {
                                actions.swapStopVenue(day.id, stop.id, alt.id);
                                setSwapStopId(null);
                              }}
                              className="text-left p-2.5 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#16322B] transition"
                            >
                              <div className="text-xs font-extrabold text-[#16322B]">
                                {alt.name}
                              </div>
                              <div className="text-[11px] text-[#6B726E]">
                                {alt.category} · {alt.indoor ? 'Indoor ✓' : 'Outdoor'}
                                {mobilityOn
                                  ? ` · ${alt.stepFree ? '♿ Step-Free' : alt.terrain}`
                                  : ''}
                                {' · '}
                                {alt.costUSD > 0
                                  ? formatMoney(alt.costUSD, state.currency)
                                  : 'Free'}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* INTER-STOP TRANSIT CONNECTOR */}
              {transit && (
                <div className="flex items-center pl-6 sm:pl-9 py-1">
                  <div
                    className={`w-0.5 ${quietMode ? 'h-5' : 'h-7'} mr-3 rounded-full ${
                      transit.isImpossible ? 'bg-rose-500' : 'bg-[#D6CFC2]'
                    }`}
                  />
                  <div
                    className={`flex flex-wrap items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold ${
                      transit.isImpossible
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : 'bg-white border-[#E7E1D6] text-[#6B726E]'
                    }`}
                  >
                    {transit.mode === 'walk' ? (
                      <Footprints className="h-3 w-3 text-[#16322B]" />
                    ) : (
                      <Car className="h-3 w-3 text-[#C85A32]" />
                    )}
                    <span>{transit.label}</span>

                    {transit.isImpossible && (
                      <>
                        <span className="text-rose-700 font-extrabold">
                          · Tight gap ({transit.availableMins}m free)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            actions.fixStopTime(
                              day.id,
                              nextStop.id,
                              transit.recommendedStartTime
                            )
                          }
                          className="px-2 py-0.5 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-extrabold"
                        >
                          Shift next to {formatTime12(transit.recommendedStartTime)}
                        </button>
                      </>
                    )}

                    <a
                      href={transit.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-[#16322B] hover:underline ml-1"
                    >
                      <MapPin className="h-3 w-3" /> Maps
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    {transit.showUber && (
                      <a
                        href="https://m.uber.com/ul/"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#16322B] hover:underline"
                      >
                        · Uber
                      </a>
                    )}
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}