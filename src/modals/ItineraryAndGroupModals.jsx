// ============================================================================
// Roamly v35.5 — Guided Stop Discovery (with Care Add-On Filters),
// Custom Stop Scotland Area Pin Coordinates, Divide & Conquer Split Track,
// 6-Step Traveler Profile Quiz & Quick Traveler Editor
// File: src/modals/ItineraryAndGroupModals.jsx
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  GitBranch,
  Check,
  ChevronLeft,
  ChevronRight,
  Accessibility,
  MapPin,
} from 'lucide-react';
import { formatMoney, formatTime12 } from '../utils/formatters';
import {
  VENUES,
  VENUES_BY_ID,
  QUIZ_INTEREST_OPTIONS,
  QUIZ_FOOD_OPTIONS,
  QUIZ_DIET_OPTIONS,
} from '../data/catalog';
import { VENUE_EXTRA_META } from '../data/ultimateData';
import { buildDaySuggestions } from '../engines/scheduleEngine';
import { ModalShell } from '../components/UiPrimitives';

// Curated Scotland neighborhood & landmark pins so Custom Stops plot accurately on the Map
const SCOTLAND_CUSTOM_AREAS = {
  Edinburgh: [
    { label: 'Old Town / Royal Mile', lat: 55.9498, lng: -3.1905 },
    { label: 'New Town / Princes St', lat: 55.9533, lng: -3.1965 },
    { label: 'Stockbridge / Dean Village', lat: 55.9576, lng: -3.2116 },
    { label: 'Calton Hill / East End', lat: 55.9553, lng: -3.1825 },
    { label: 'Leith Waterfront / Royal Yacht', lat: 55.9766, lng: -3.1705 },
    { label: 'Grassmarket / West End', lat: 55.9475, lng: -3.1975 },
  ],
  Inverness: [
    { label: 'Inverness City Centre / River Ness', lat: 57.4778, lng: -4.2247 },
    { label: 'Loch Ness / Drumnadrochit', lat: 57.3341, lng: -4.4812 },
    { label: 'Culloden / Clava Cairns', lat: 57.4755, lng: -4.0725 },
    { label: 'Chanonry Point / Black Isle', lat: 57.5754, lng: -4.0897 },
  ],
  'Isle of Skye': [
    { label: 'Portree Harbour & Town', lat: 57.4125, lng: -6.196 },
    { label: 'Trotternish / Quiraing / Kilt Rock', lat: 57.6435, lng: -6.2654 },
    { label: 'Dunvegan / Neist Point (West Skye)', lat: 57.4239, lng: -6.7885 },
    { label: 'Carbost / Talisker / Glenbrittle', lat: 57.3025, lng: -6.3563 },
    { label: 'Sligachan / Cuillin Foothills', lat: 57.2916, lng: -6.1783 },
    { label: 'Sleat Peninsula / Armadale', lat: 57.0812, lng: -5.8995 },
  ],
  Glasgow: [
    { label: 'Glasgow City Centre / George Sq', lat: 55.861, lng: -4.2502 },
    { label: 'West End / Kelvingrove / Ashton Lane', lat: 55.8721, lng: -4.2927 },
    { label: 'Finnieston Dining District', lat: 55.8634, lng: -4.2856 },
  ],
  Glencoe: [
    { label: 'Glencoe Village & Lochan', lat: 56.6826, lng: -5.1023 },
    { label: 'Three Sisters Viewpoint (A82)', lat: 56.6688, lng: -4.9854 },
  ],
  Oban: [
    { label: 'Oban Bay & Ferry Pier', lat: 56.4152, lng: -5.471 },
    { label: "McCaig's Tower Overlook", lat: 56.4158, lng: -5.4682 },
  ],
  'St Andrews': [
    { label: 'Old Course & West Sands', lat: 56.3434, lng: -2.8025 },
    { label: 'Cathedral Ruins & Castle', lat: 56.3396, lng: -2.7879 },
  ],
  'Fort William': [
    { label: 'Fort William High St & Loch Linnhe', lat: 56.8198, lng: -5.1052 },
    { label: 'Glenfinnan Viaduct Overlook', lat: 56.8762, lng: -5.4318 },
  ],
  Stirling: [
    { label: 'Stirling Castle & Old Town', lat: 56.1238, lng: -3.9478 },
    { label: 'National Wallace Monument', lat: 56.1388, lng: -3.9175 },
  ],
};

// ----------------------------------------------------------------------------
// 1. CONTEXT-AWARE DISCOVER & ADD STOPS MODAL (With Custom Scotland Area Pins)
// ----------------------------------------------------------------------------
export function DiscoverStopModal({
  open,
  onClose,
  state,
  selectedDayId,
  onAddVenueStop,
  onAddCustomStop,
}) {
  const [tab, setTab] = useState('discover');
  const [filter, setFilter] = useState('All');
  const [timeOverrides, setTimeOverrides] = useState({});
  const [customDraft, setCustomDraft] = useState({
    title: '',
    startTime: '15:30',
    durationMins: 75,
    costUSD: 0,
    note: '',
    areaIdx: 0,
  });

  const careAddOns = state.careAddOns || {};
  const infantOn = Boolean(careAddOns.infant?.enabled);
  const mobilityOn = Boolean(careAddOns.mobility?.enabled);
  const petOn = Boolean(careAddOns.pet?.enabled);

  const day = useMemo(
    () => state.days.find((d) => d.id === selectedDayId) || state.days[0],
    [state.days, selectedDayId]
  );

  const cityAreas = useMemo(
    () => SCOTLAND_CUSTOM_AREAS[day.city] || SCOTLAND_CUSTOM_AREAS.Edinburgh,
    [day.city]
  );

  useEffect(() => {
    setCustomDraft((d) => ({ ...d, areaIdx: 0 }));
  }, [day.city]);

  const discovery = useMemo(
    () => buildDaySuggestions(day, state.travelers, careAddOns),
    [day, state.travelers, careAddOns]
  );

  const filterChips = useMemo(() => {
    const chips = ['All', 'Dining', 'Culture', 'Sightseeing', 'Nature', 'Rain-Safe'];
    if (mobilityOn) chips.push('Step-Free');
    if (infantOn) chips.push('Baby-Friendly');
    if (petOn) chips.push('Dog-Friendly');
    return chips;
  }, [mobilityOn, infantOn, petOn]);

  useEffect(() => {
    if (!filterChips.includes(filter)) setFilter('All');
  }, [filterChips, filter]);

  const filteredSuggestions = discovery.suggestions.filter((item) => {
    if (filter === 'All') return true;
    if (filter === 'Rain-Safe') return item.venue.indoor;
    if (filter === 'Step-Free') return item.venue.stepFree;
    if (filter === 'Baby-Friendly') return item.venue.babyFriendly;
    if (filter === 'Dog-Friendly') return Boolean(VENUE_EXTRA_META[item.venue.id]?.petFriendly);
    return item.venue.category === filter;
  });

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!customDraft.title.trim()) return;
    const pickedArea = cityAreas[Number(customDraft.areaIdx) || 0] || cityAreas[0];
    onAddCustomStop(day.id, {
      title: customDraft.title.trim(),
      startTime: customDraft.startTime,
      durationMins: Number(customDraft.durationMins) || 60,
      costUSD: Number(customDraft.costUSD) || 0,
      note: customDraft.note.trim() || (pickedArea ? `Area: ${pickedArea.label}` : ''),
      areaLabel: pickedArea?.label || day.city,
      customCoords: pickedArea ? { lat: pickedArea.lat, lng: pickedArea.lng } : null,
    });
    setCustomDraft({
      title: '',
      startTime: '15:30',
      durationMins: 75,
      costUSD: 0,
      note: '',
      areaIdx: 0,
    });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`Discover & Add Stops — Day ${day.dayNum} (${day.city})`}
      subtitle="Smart Scotland matches scored from open time gaps, weather, group profiles & Care Add-Ons."
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('discover')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
              tab === 'discover'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : 'bg-white text-[#6B726E] border-[#E7E1D6]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Smart Suggestions ({discovery.suggestions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
              tab === 'custom'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : 'bg-white text-[#6B726E] border-[#E7E1D6]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Custom Stop
          </button>
        </div>

        {tab === 'discover' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 flex flex-wrap items-center gap-2 text-xs text-emerald-950 font-semibold">
              <span>Day {day.dayNum} Signals:</span>
              {discovery.gaps.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-300 font-bold">
                  Open Gap @ {formatTime12(discovery.gaps[0].start)} (
                  {discovery.gaps[0].durationMins}m)
                </span>
              )}
              {discovery.missingLunch && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                  Lunch Slot Open
                </span>
              )}
              {discovery.missingDinner && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                  Dinner Slot Open
                </span>
              )}
              {day.weather.rainChance >= 50 && (
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                  Rain Forecast ({day.weather.rainChance}%) — Boosting Indoor Picks
                </span>
              )}
              {mobilityOn && (
                <span className="px-2 py-0.5 rounded-full bg-sky-700 text-white font-bold">
                  ♿ Boosting Step-Free & Low-Impact Picks
                </span>
              )}
              {infantOn && (
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 font-bold">
                  👶 Prioritizing {careAddOns.infant.name}-Friendly Spots
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filterChips.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    filter === f
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-white text-[#6B726E] border-[#E7E1D6]'
                  }`}
                >
                  {f === 'Step-Free' ? '♿ Step-Free' : f === 'Dog-Friendly' ? '🐾 Dog-Friendly' : f}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredSuggestions.length === 0 ? (
                <p className="text-xs text-[#6B726E] py-4 text-center">
                  All matching catalog venues for {day.city} are already on Day {day.dayNum} — try
                  another filter or add a Custom Stop!
                </p>
              ) : (
                filteredSuggestions.map(({ venue, matchScore, reasons, suggestedTime }) => {
                  const chosenTime = timeOverrides[venue.id] || suggestedTime;
                  return (
                    <div
                      key={venue.id}
                      className="rounded-xl bg-white border border-[#E7E1D6] p-3.5 space-y-2 shadow-sm"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                            {matchScore}% Match
                          </span>
                          <span className="text-[11px] font-bold text-[#6B726E]">
                            {venue.category} · {venue.neighborhood} ·{' '}
                            {venue.costUSD > 0
                              ? formatMoney(venue.costUSD, state.currency)
                              : 'Free'}
                          </span>
                          {mobilityOn && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${
                                venue.stepFree
                                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                                  : 'bg-amber-50 border-amber-300 text-amber-900'
                              }`}
                            >
                              <Accessibility className="h-3 w-3" />
                              {venue.terrain}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-extrabold text-[#16322B] mt-1">
                          {venue.name}
                        </h4>
                        <p className="text-xs text-[#6B726E] mt-0.5">{venue.note}</p>
                        {mobilityOn && venue.mobilityNote && (
                          <p className="text-[11px] text-sky-900 mt-1">
                            <strong>Mobility:</strong> {venue.mobilityNote}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7E1D6]">
                        <div className="flex flex-wrap gap-1">
                          {reasons.map((r, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-900"
                            >
                              ✓ {r}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            value={chosenTime}
                            onChange={(e) =>
                              setTimeOverrides((prev) => ({
                                ...prev,
                                [venue.id]: e.target.value,
                              }))
                            }
                            className="px-2 py-1 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onAddVenueStop(day.id, venue, chosenTime);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Stop
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === 'custom' && (
          <form onSubmit={handleCustomSubmit} className="space-y-3">
            <label className="block text-xs font-bold text-[#6B726E] space-y-1">
              <span>Stop Name</span>
              <input
                type="text"
                required
                value={customDraft.title}
                onChange={(e) => setCustomDraft({ ...customDraft, title: e.target.value })}
                placeholder="e.g., Sunset Photo Walk at Calton Hill"
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>

            {/* NEW v35.5: Scotland Area Map Pin Picker */}
            <label className="block text-xs font-bold text-[#6B726E] space-y-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#C85A32]" />
                Map Pin Area in {day.city} (for accurate Daily Map & transit estimates)
              </span>
              <select
                value={customDraft.areaIdx}
                onChange={(e) =>
                  setCustomDraft({ ...customDraft, areaIdx: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              >
                {cityAreas.map((area, idx) => (
                  <option key={area.label} value={idx}>
                    {area.label} ({area.lat.toFixed(3)}, {area.lng.toFixed(3)})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Start Time</span>
                <input
                  type="time"
                  value={customDraft.startTime}
                  onChange={(e) => setCustomDraft({ ...customDraft, startTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Duration (mins)</span>
                <input
                  type="number"
                  min="15"
                  step="15"
                  value={customDraft.durationMins}
                  onChange={(e) =>
                    setCustomDraft({ ...customDraft, durationMins: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Est. Cost / Person ($)</span>
                <input
                  type="number"
                  min="0"
                  value={customDraft.costUSD}
                  onChange={(e) => setCustomDraft({ ...customDraft, costUSD: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
            </div>
            <label className="block text-xs font-bold text-[#6B726E] space-y-1">
              <span>Notes</span>
              <textarea
                rows={2}
                value={customDraft.note}
                onChange={(e) => setCustomDraft({ ...customDraft, note: e.target.value })}
                placeholder="Optional reservations, parking, accessibility or rest notes..."
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs text-[#16322B]"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                + Add Custom Stop
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 2. DIVIDE & CONQUER PARALLEL TRACK EDITOR MODAL
// ----------------------------------------------------------------------------
export function SplitTrackModal({ modal, state, onClose, onSave }) {
  const [draft, setDraft] = useState(null);
  const infantOn = Boolean(state.careAddOns?.infant?.enabled);
  const mobilityOn = Boolean(state.careAddOns?.mobility?.enabled);

  useEffect(() => {
    if (!modal) return;
    const { stop } = modal;
    const allIds = [
      ...state.travelers.map((t) => t.id),
      ...(infantOn ? ['infant'] : []),
    ];
    if (stop.parallelTrack) {
      setDraft({ ...stop.parallelTrack });
    } else {
      setDraft({
        primaryTravelers: [allIds[0]],
        secondaryTravelers: allIds.slice(1),
        secondaryVenueId: '',
        secondaryTitle: 'Cozy Local Café & Stroll',
        secondaryNote: 'Relaxed parallel option before rejoining for the next stop.',
        secondaryCostUSD: 20,
      });
    }
  }, [modal, state.travelers, infantOn]);

  if (!modal || !draft) return null;

  const day = state.days.find((d) => d.id === modal.dayId);
  const stopTitle =
    (modal.stop.venueId && VENUES_BY_ID[modal.stop.venueId]?.name) || modal.stop.title;
  const cityVenues = VENUES.filter((v) => v.city === day?.city && v.id !== modal.stop.venueId);

  const allPeople = [
    ...state.travelers.map((t) => ({ id: t.id, name: t.name })),
    ...(infantOn ? [{ id: 'infant', name: state.careAddOns.infant.name }] : []),
  ];

  const movePerson = (personId, targetTrack) => {
    if (targetTrack === 'A') {
      setDraft((d) => ({
        ...d,
        primaryTravelers: Array.from(new Set([...d.primaryTravelers, personId])),
        secondaryTravelers: d.secondaryTravelers.filter((id) => id !== personId),
      }));
    } else {
      setDraft((d) => ({
        ...d,
        secondaryTravelers: Array.from(new Set([...d.secondaryTravelers, personId])),
        primaryTravelers: d.primaryTravelers.filter((id) => id !== personId),
      }));
    }
  };

  return (
    <ModalShell
      open={Boolean(modal)}
      onClose={onClose}
      title="Divide & Conquer — Parallel Track Split"
      subtitle={`Splitting "${stopTitle}" at ${formatTime12(modal.stop.startTime)}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-white border border-[#E7E1D6] p-3.5 space-y-2">
          <div className="text-xs font-extrabold text-[#16322B]">
            Assign Group Members to Track A vs. Track B:
          </div>
          {allPeople.map((p) => {
            const inA = draft.primaryTravelers.includes(p.id);
            return (
              <div key={p.id} className="flex items-center justify-between text-xs py-1">
                <span className="font-bold text-[#16322B]">{p.name}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => movePerson(p.id, 'A')}
                    className={`px-2.5 py-1 rounded-lg font-extrabold border ${
                      inA
                        ? 'bg-[#16322B] text-white border-[#16322B]'
                        : 'bg-[#FAF8F4] text-[#6B726E] border-[#E7E1D6]'
                    }`}
                  >
                    Track A ({stopTitle.split(' ')[0]})
                  </button>
                  <button
                    type="button"
                    onClick={() => movePerson(p.id, 'B')}
                    className={`px-2.5 py-1 rounded-lg font-extrabold border ${
                      !inA
                        ? 'bg-[#C85A32] text-white border-[#C85A32]'
                        : 'bg-[#FAF8F4] text-[#6B726E] border-[#E7E1D6]'
                    }`}
                  >
                    Track B (Alt)
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <label className="block text-xs font-bold text-[#6B726E] space-y-1">
          <span>Quick-Pick a {day?.city} Venue for Track B (Optional)</span>
          <select
            value={draft.secondaryVenueId || ''}
            onChange={(e) => {
              const v = VENUES_BY_ID[e.target.value];
              if (v) {
                setDraft({
                  ...draft,
                  secondaryVenueId: v.id,
                  secondaryTitle: v.name,
                  secondaryNote: v.note,
                  secondaryCostUSD: v.costUSD,
                });
              }
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          >
            <option value="">-- Choose a suggested venue or type custom below --</option>
            {cityVenues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.category}
                {mobilityOn ? ` · ${v.stepFree ? 'Step-Free ✓' : v.terrain}` : ''}
                {infantOn ? ` · ${v.babyFriendly ? 'Baby-Friendly ✓' : 'Adult'}` : ''})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="sm:col-span-2 text-xs font-bold text-[#6B726E] space-y-1">
            <span>Track B Activity Title</span>
            <input
              type="text"
              value={draft.secondaryTitle}
              onChange={(e) => setDraft({ ...draft, secondaryTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
          </label>
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Cost / Person ($)</span>
            <input
              type="number"
              min="0"
              value={draft.secondaryCostUSD}
              onChange={(e) =>
                setDraft({ ...draft, secondaryCostUSD: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
          </label>
        </div>

        <label className="block text-xs font-bold text-[#6B726E] space-y-1">
          <span>Track B Note</span>
          <input
            type="text"
            value={draft.secondaryNote}
            onChange={(e) => setDraft({ ...draft, secondaryNote: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs text-[#16322B]"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(modal.dayId, modal.stop.id, draft);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            <GitBranch className="h-3.5 w-3.5" />
            Save Parallel Track
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 3. 6-STEP TRAVELER PROFILE QUIZ MODAL
// ----------------------------------------------------------------------------
export function TravelerQuizModal({ modal, onClose, onSaveTraveler }) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (!modal) return;
    setStep(1);
    const t = modal.traveler;
    setDraft(
      t
        ? { ...t }
        : {
            id: `t_${Date.now()}`,
            name: '',
            role: 'Co-Traveler',
            rhythm: 'Mid-Morning',
            pace: 'Balanced',
            budgetTier: 'Upscale',
            interests: ['History', 'Views'],
            foodGenres: ['Scottish', 'Coffee'],
            dietary: ['No Restrictions'],
            styleSummary: '',
          }
    );
  }, [modal]);

  if (!modal || !draft) return null;

  const toggleTag = (field, value) => {
    setDraft((d) => {
      const cur = d[field] || [];
      const exists = cur.includes(value);
      return { ...d, [field]: exists ? cur.filter((x) => x !== value) : [...cur, value] };
    });
  };

  const handleFinish = () => {
    const cleanName = draft.name.trim() || 'New Traveler';
    const summary =
      draft.styleSummary.trim() ||
      `${draft.pace} ${draft.rhythm.toLowerCase()} traveler who loves ${(
        draft.interests || []
      )
        .slice(0, 3)
        .join(', ')}.`;
    onSaveTraveler({ ...draft, name: cleanName, styleSummary: summary }, Boolean(modal.traveler));
    onClose();
  };

  return (
    <ModalShell
      open={Boolean(modal)}
      onClose={onClose}
      title={
        modal.traveler
          ? `Retake Traveler Quiz — ${modal.traveler.name}`
          : '6-Step Traveler Profile Quiz'
      }
      subtitle={`Step ${step} of 6 — Tailors stop recommendations, dining picks & daily energy`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="h-1.5 rounded-full bg-[#E7E1D6] overflow-hidden">
          <div
            className="h-full bg-[#16322B] transition-all"
            style={{ width: `${(step / 6) * 100}%` }}
          />
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-[#16322B]">
              1. Who is traveling & what's their morning rhythm?
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Traveler Name</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g., Maya"
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Role</span>
                <input
                  type="text"
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['Early Bird', 'Mid-Morning', 'Night Owl'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setDraft({ ...draft, rhythm: r })}
                  className={`p-3 rounded-xl border text-xs font-extrabold ${
                    draft.rhythm === r
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-white text-[#16322B] border-[#E7E1D6]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-[#16322B]">
              2. Pick their ideal daily travel pace:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'Relaxed', desc: '1–2 key stops + long coffee & rest breaks' },
                { id: 'Balanced', desc: '2–3 well-spaced highlights with downtime' },
                { id: 'Packed', desc: 'Maximize every daylight hour & viewpoint' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, pace: p.id })}
                  className={`p-3.5 rounded-xl border text-left ${
                    draft.pace === p.id
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-white text-[#16322B] border-[#E7E1D6]'
                  }`}
                >
                  <div className="text-xs font-extrabold">{p.id}</div>
                  <div
                    className={`text-[11px] mt-1 ${
                      draft.pace === p.id ? 'text-emerald-200' : 'text-[#6B726E]'
                    }`}
                  >
                    {p.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-[#16322B]">
              3. Select their top travel interests:
            </h4>
            <div className="flex flex-wrap gap-2">
              {QUIZ_INTEREST_OPTIONS.map((tag) => {
                const active = (draft.interests || []).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag('interests', tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-extrabold border ${
                      active
                        ? 'bg-[#16322B] text-white border-[#16322B]'
                        : 'bg-white text-[#16322B] border-[#E7E1D6]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-[#16322B]">
              4. Favorite dining styles & food genres:
            </h4>
            <div className="flex flex-wrap gap-2">
              {QUIZ_FOOD_OPTIONS.map((food) => {
                const active = (draft.foodGenres || []).includes(food);
                return (
                  <button
                    key={food}
                    type="button"
                    onClick={() => toggleTag('foodGenres', food)}
                    className={`px-3 py-1.5 rounded-full text-xs font-extrabold border ${
                      active
                        ? 'bg-[#C85A32] text-white border-[#C85A32]'
                        : 'bg-white text-[#16322B] border-[#E7E1D6]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {food}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-[#16322B]">
              5. Any dietary preferences or allergies?
            </h4>
            <div className="flex flex-wrap gap-2">
              {QUIZ_DIET_OPTIONS.map((diet) => {
                const active = (draft.dietary || []).includes(diet);
                return (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => toggleTag('dietary', diet)}
                    className={`px-3 py-1.5 rounded-full text-xs font-extrabold border ${
                      active
                        ? 'bg-[#16322B] text-white border-[#16322B]'
                        : 'bg-white text-[#16322B] border-[#E7E1D6]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {diet}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-[#16322B]">
              6. Budget tier & profile summary:
            </h4>
            <div className="grid grid-cols-3 gap-2">
              {['Smart Value', 'Upscale', 'Luxury'].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDraft({ ...draft, budgetTier: tier })}
                  className={`p-2.5 rounded-xl border text-xs font-extrabold ${
                    draft.budgetTier === tier
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-white text-[#16322B] border-[#E7E1D6]'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
            <label className="block text-xs font-bold text-[#6B726E] space-y-1">
              <span>Optional 1-Line Travel Bio</span>
              <input
                type="text"
                value={draft.styleSummary}
                onChange={(e) => setDraft({ ...draft, styleSummary: e.target.value })}
                placeholder="e.g., Loves misty castles, cozy bookshops & great coffee."
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs text-[#16322B]"
              />
            </label>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[#E7E1D6]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Back
          </button>

          {step < 6 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(6, s + 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
            >
              Next Step <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-extrabold"
            >
              <Check className="h-3.5 w-3.5" /> Save Traveler Profile
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 4. QUICK TRAVELER EDIT / ADD MODAL
// ----------------------------------------------------------------------------
export function TravelerEditModal({ modal, onClose, onSaveTraveler }) {
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (!modal) return;
    const t = modal.traveler;
    setDraft(
      t
        ? { ...t }
        : {
            id: `t_${Date.now()}`,
            name: '',
            role: 'Co-Traveler',
            pace: 'Balanced',
            rhythm: 'Mid-Morning',
            budgetTier: 'Upscale',
            interests: ['History', 'Views'],
            foodGenres: ['Scottish', 'Pub'],
            dietary: ['No Restrictions'],
            styleSummary: '',
          }
    );
  }, [modal]);

  if (!modal || !draft) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onSaveTraveler({ ...draft, name: draft.name.trim() }, Boolean(modal.traveler));
    onClose();
  };

  return (
    <ModalShell
      open={Boolean(modal)}
      onClose={onClose}
      title={modal.traveler ? `Edit ${modal.traveler.name}` : 'Quick Add Traveler'}
      subtitle="Update profile details directly or retake the 6-step quiz anytime."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Name</span>
            <input
              type="text"
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
          </label>
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Role</span>
            <input
              type="text"
              value={draft.role}
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
          </label>
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Pace</span>
            <select
              value={draft.pace}
              onChange={(e) => setDraft({ ...draft, pace: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              <option>Relaxed</option>
              <option>Balanced</option>
              <option>Packed</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Budget Tier</span>
            <select
              value={draft.budgetTier}
              onChange={(e) => setDraft({ ...draft, budgetTier: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              <option>Smart Value</option>
              <option>Upscale</option>
              <option>Luxury</option>
            </select>
          </label>
        </div>

        <label className="block text-xs font-bold text-[#6B726E] space-y-1">
          <span>Travel Style Summary</span>
          <textarea
            rows={2}
            value={draft.styleSummary}
            onChange={(e) => setDraft({ ...draft, styleSummary: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs text-[#16322B]"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            Save Changes
          </button>
        </div>
      </form>
    </ModalShell>
  );
}