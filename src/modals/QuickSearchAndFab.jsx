// ============================================================================
// Roamly v35.2 — Upgraded Global Quick-Search (Cmd/Ctrl + K) & Sleek
// 2-Column "Co-Pilot Toolbox" Popover (Replaces Tall Vertical Stack!)
// File: src/modals/QuickSearchAndFab.jsx
// ============================================================================

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  MapPin,
  Wallet,
  Hotel,
  Backpack,
  Link2,
  Sparkles,
  Plus,
  Receipt,
  FastForward,
  Compass,
  X,
  ShieldAlert,
  Calculator,
  Utensils,
  Award,
  Plane,
  Activity,
  Share2,
  Moon,
  RefreshCw,
} from 'lucide-react';
import { formatTime12 } from '../utils/formatters';
import { HOTELS, VENUES_BY_ID } from '../data/catalog';
import { buildSmartPackingAndCountdown } from '../engines/scheduleEngine';

export function QuickSearchModal({ open, onClose, state, onSelectResult }) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const index = useMemo(() => {
    const items = [
      // Instant Co-Pilot & v35.2 Tools
      {
        id: 'tool_health',
        kind: 'Tool',
        title: 'Trip Health Diagnostics & Conflicts Checklist',
        subtitle:
          'Check passport 6-month guard, tight gaps, opening hours & deadlines',
        keywords:
          'health alerts conflicts warnings passport check diagnostics attention',
        payload: { type: 'tool', tool: 'health' },
      },
      {
        id: 'tool_sync',
        kind: 'Tool',
        title: 'Sync Live Exchange Rates & Weather (Free Open APIs)',
        subtitle: 'Pull real-time ECB FX rates & Open-Meteo Scotland forecasts',
        keywords:
          'sync live fx weather exchange rate forecast refresh open meteo',
        payload: { type: 'tool', tool: 'sync' },
      },
      {
        id: 'tool_share',
        kind: 'Tool',
        title: 'Copy 1-Click Shareable Trip Link',
        subtitle:
          'Generate a zero-backend URL containing your full itinerary & votes',
        keywords: 'share link url copy send partner family',
        payload: { type: 'tool', tool: 'share' },
      },
      {
        id: 'tool_dark',
        kind: 'Tool',
        title: 'Toggle Night-Flight Dark Mode',
        subtitle:
          'Switch between warm light parchment and deep-forest dark theme',
        keywords: 'dark mode night flight theme dim light',
        payload: { type: 'tool', tool: 'dark' },
      },
      {
        id: 'tool_sos',
        kind: 'Tool',
        title: 'Offline Safety, Medical & Emergency Vault (999 / NHS 111)',
        subtitle:
          'Hospital pins, travel insurance policy & offline HTML download',
        keywords:
          'sos emergency hospital medical doctor vet insurance offline vault',
        payload: { type: 'tool', tool: 'emergency' },
      },
      {
        id: 'tool_chef',
        kind: 'Tool',
        title: 'Translated Chef Allergy & Dietary Card (5 Languages)',
        subtitle: 'Show full-screen allergy card in EN / FR / IT / ES / JA',
        keywords:
          'allergy dietary chef card gluten nut vegan pescatarian translate',
        payload: { type: 'tool', tool: 'chef' },
      },
      {
        id: 'tool_delay',
        kind: 'Tool',
        title: 'Flight Delay & Passenger Rights Shield (UK261 / EU261)',
        subtitle: 'Calculate £220–£520 compensation & ripple Day 1 arrival',
        keywords:
          'flight delay uk261 eu261 dot compensation refund cancelled late',
        payload: { type: 'tool', tool: 'delay' },
      },
      {
        id: 'tool_tipfx',
        kind: 'Tool',
        title: 'Pocket Currency & Local Tipping Calculator (£ / € / $)',
        subtitle: 'Live FX conversion, UK service-charge check & bill split',
        keywords: 'tip currency converter fx gbp usd eur calculator split bill',
        payload: { type: 'tool', tool: 'tipfx' },
      },
      {
        id: 'tool_wrapped',
        kind: 'Tool',
        title: 'Roamly Trip Wrapped & Memory Journal Recap',
        subtitle:
          'View star ratings, miles driven, points saved & shareable card',
        keywords: 'wrapped recap memories journal ratings summary share',
        payload: { type: 'tool', tool: 'wrapped' },
      },
    ];

    // 1. Itinerary Stops
    (state.days || []).forEach((d) => {
      (d.stops || []).forEach((s) => {
        const v = s.venueId ? VENUES_BY_ID[s.venueId] : null;
        const title = v?.name || s.title || 'Stop';
        items.push({
          id: `stop_${s.id}`,
          kind: 'Stop',
          title,
          subtitle: `Day ${d.dayNum} (${d.city}) · ${formatTime12(
            s.startTime
          )}`,
          keywords: `${title} ${d.city} ${v?.category || ''} ${
            s.note || ''
          }`.toLowerCase(),
          payload: { type: 'stop', dayId: d.id, stopId: s.id },
        });
      });
    });

    // 2. Confirmation Wallet Codes
    (state.wallet || []).forEach((w) => {
      items.push({
        id: `wallet_${w.id}`,
        kind: 'Wallet',
        title: `${w.title} (${w.code})`,
        subtitle: `${w.provider} · ${w.status}`,
        keywords:
          `${w.title} ${w.code} ${w.provider} confirmation`.toLowerCase(),
        payload: { type: 'wallet', walletId: w.id },
      });
    });

    // 3. Hotel Perks & Points
    HOTELS.forEach((h) => {
      items.push({
        id: `hotel_${h.id}`,
        kind: 'Hotel',
        title: h.name,
        subtitle: `${h.city} · ${(h.elitePerks || []).join(' · ')}`,
        keywords: `${h.name} ${h.city} ${h.loyaltyProgram} ${(
          h.elitePerks || []
        ).join(' ')}`.toLowerCase(),
        payload: { type: 'hotel' },
      });
    });

    // 4. Smart Packing Items
    const { packingItems } = buildSmartPackingAndCountdown(state);
    packingItems.forEach((p) => {
      items.push({
        id: `pack_${p.id}`,
        kind: 'Packing',
        title: p.label,
        subtitle: `${p.cat} · ${p.reason}`,
        keywords: `${p.label} ${p.cat} ${p.reason} pack bag`.toLowerCase(),
        payload: { type: 'packing' },
      });
    });

    // 5. Connected Travel Sites
    (state.partners || [])
      .filter((p) => p.connected)
      .forEach((p) => {
        items.push({
          id: `partner_${p.id}`,
          kind: 'Account',
          title: p.name,
          subtitle: `${p.category} · ${p.tier} (Connected ✓)`,
          keywords: `${p.name} ${p.category} ${p.tier}`.toLowerCase(),
          payload: { type: 'account' },
        });
      });

    return items;
  }, [state]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 10);
    return index.filter((item) => item.keywords.includes(q)).slice(0, 12);
  }, [index, query]);

  if (!open) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      onSelectResult(results[activeIdx].payload);
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const renderIcon = (kind) => {
    if (kind === 'Tool') return <Sparkles className="h-4 w-4 text-amber-500" />;
    if (kind === 'Wallet') return <Wallet className="h-4 w-4 text-[#C85A32]" />;
    if (kind === 'Hotel') return <Hotel className="h-4 w-4 text-amber-600" />;
    if (kind === 'Packing')
      return <Backpack className="h-4 w-4 text-sky-600" />;
    if (kind === 'Account')
      return <Link2 className="h-4 w-4 text-emerald-600" />;
    return <MapPin className="h-4 w-4 text-[#16322B]" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 bg-black/50 backdrop-blur-[2px] p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white border border-[#E7E1D6] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E7E1D6]">
          <Search className="h-4 w-4 text-[#C85A32] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search stops, codes (UA8K2M), health check, dark mode, live sync, or SOS..."
            className="flex-1 text-sm font-semibold text-[#16322B] focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded bg-[#FAF8F4] border border-[#E7E1D6] text-[10px] font-bold text-[#6B726E]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6B726E]">
              No matches for "{query}"
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectResult(item.payload);
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition ${
                  idx === activeIdx
                    ? 'bg-[#16322B] text-white'
                    : 'hover:bg-[#FAF8F4] text-[#16322B]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderIcon(item.kind)}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      {item.title}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        idx === activeIdx
                          ? 'text-emerald-200'
                          : 'text-[#6B726E]'
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    idx === activeIdx
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FAF8F4] border border-[#E7E1D6] text-[#6B726E]'
                  }`}
                >
                  {item.kind}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ContextualFab({
  open,
  setOpen,
  healthCount = 0,
  onQuickSearch,
  onDiscoverStops,
  onQuickExpense,
  onQuickDomino15,
  onTipFxCalc,
  onEmergencyVault,
  onChefCard,
  onFlightDelay,
  onTripWrapped,
  onAirportNav,
  onTripHealth,
  onCopyShareLink,
  onToggleDarkMode,
  onSyncLive,
}) {
  const onTheGoTools = [
    { label: 'Quick Search (⌘K)', icon: Search, onClick: onQuickSearch },
    { label: 'Tip & FX Calc (£/$)', icon: Calculator, onClick: onTipFxCalc },
    { label: 'Log Receipt ($)', icon: Receipt, onClick: onQuickExpense },
    { label: 'Running +15m Late', icon: FastForward, onClick: onQuickDomino15 },
    { label: 'Discover & Add Stop', icon: Plus, onClick: onDiscoverStops },
    { label: 'Airport Navigator', icon: Compass, onClick: onAirportNav },
  ];

  const conciergeTools = [
    {
      label: 'Offline SOS Vault',
      icon: ShieldAlert,
      onClick: onEmergencyVault,
      accent: 'rose',
    },
    { label: 'Chef Allergy Card', icon: Utensils, onClick: onChefCard },
    { label: 'UK261 Flight Delay', icon: Plane, onClick: onFlightDelay },
    {
      label: healthCount > 0 ? `Trip Health (${healthCount})` : 'Trip Health ✓',
      icon: Activity,
      onClick: onTripHealth,
      accent: healthCount > 0 ? 'amber' : undefined,
    },
    { label: 'Trip Wrapped Recap', icon: Award, onClick: onTripWrapped },
    { label: 'Copy Share Link', icon: Share2, onClick: onCopyShareLink },
  ];

  const runAction = (fn) => {
    setOpen(false);
    fn?.();
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="w-[330px] sm:w-[400px] rounded-2xl bg-white/95 backdrop-blur-md border border-[#E7E1D6] shadow-2xl p-3.5 mb-1 space-y-3">
          {/* Header Utility Row */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E7E1D6]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#16322B]">
              <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
              <span>Roamly Co-Pilot Toolbox</span>
            </div>
            <div className="flex items-center gap-1">
              {onSyncLive && (
                <button
                  type="button"
                  onClick={() => runAction(onSyncLive)}
                  className="p-1.5 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] hover:border-[#16322B] text-[#16322B]"
                  title="Sync Live FX & Weather"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              )}
              {onToggleDarkMode && (
                <button
                  type="button"
                  onClick={() => runAction(onToggleDarkMode)}
                  className="p-1.5 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] hover:border-[#16322B] text-[#16322B]"
                  title="Toggle Night-Flight Dark Mode"
                >
                  <Moon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Sleek 2-Column Grouped Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Column 1: On-The-Go */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6B726E] px-1">
                On-The-Go
              </div>
              {onTheGoTools.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => runAction(item.onClick)}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#FAF8F4] hover:bg-emerald-50/70 border border-[#E7E1D6] hover:border-[#16322B] text-[#16322B] text-[11px] font-extrabold text-left transition"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Column 2: Safety & Concierge */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6B726E] px-1">
                Safety & Concierge
              </div>
              {conciergeTools.map((item) => {
                const Icon = item.icon;
                const accentCls =
                  item.accent === 'rose'
                    ? 'bg-rose-50 border-rose-200 text-rose-900 hover:border-rose-400'
                    : item.accent === 'amber'
                    ? 'bg-amber-50 border-amber-300 text-amber-950 hover:border-amber-500'
                    : 'bg-[#FAF8F4] border-[#E7E1D6] text-[#16322B] hover:border-[#16322B]';
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => runAction(item.onClick)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl border text-[11px] font-extrabold text-left transition ${accentCls}`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-xl ring-2 ring-white transition"
      >
        {open ? (
          <>
            <X className="h-4 w-4" />
            <span>Close</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>Co-Pilot</span>
            {healthCount > 0 && (
              <span className="h-4 min-w-[16px] px-1 rounded-full bg-[#C85A32] text-white text-[10px] font-black flex items-center justify-center">
                {healthCount}
              </span>
            )}
          </>
        )}
      </button>
    </div>
  );
}
