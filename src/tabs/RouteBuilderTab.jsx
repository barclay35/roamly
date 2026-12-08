// ============================================================================
// Roamly v35.9 — Dedicated "Trip" Multi-City Route Builder Tab
// File: src/tabs/RouteBuilderTab.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  MapPin,
  Plus,
  Minus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Building2,
  Calendar,
} from 'lucide-react';
import { SCOTLAND_ADDABLE_CITIES } from '../utils/liveApis';
import { getHotelById } from '../data/destinationPacks';
import SmartAutofillInput from '../components/SmartAutofillInput';

export default function RouteBuilderTab({
  state,
  userProfile,
  hostMode = false,
  formatMoney,
  onAddCity,
  onRemoveCity,
  onAdjustNights,
  onReorderCity,
  onAssignHotel,
  onUpdateTripMeta,
  onOptimizeTripRoute,
  onOpenHotelSwapModal,
}) {
  const [selectedPreset, setSelectedPreset] = useState(
    SCOTLAND_ADDABLE_CITIES[0]?.name || 'Inverness'
  );
  const [customCityName, setCustomCityName] = useState('');
  const [newCityNights, setNewCityNights] = useState(2);
  const [hotelQueryByCity, setHotelQueryByCity] = useState({});

  const overnightCities = (state?.cities || []).filter((c) => (Number(c.nights) || 0) > 0);
  const totalNights = overnightCities.reduce((sum, c) => sum + (Number(c.nights) || 0), 0);

  const handleAddPresetOrCustom = (e) => {
    e.preventDefault();
    const name = customCityName.trim() || selectedPreset;
    if (!name) return;
    const preset = SCOTLAND_ADDABLE_CITIES.find(
      (c) => c.name.toLowerCase() === name.toLowerCase()
    );
    onAddCity?.({
      name,
      nights: Math.max(1, Number(newCityNights) || 1),
      hotelId: preset?.defaultHotelId || 'h_balmoral',
      coords: preset?.coords || null,
      starterStop: preset?.starterStop || null,
    });
    setCustomCityName('');
  };

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#1F2E28] dark:text-white flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#C85A32]" />
              Multi-City Trip Route Builder
            </h2>
            <p className="text-xs text-[#5C6B64] dark:text-slate-400">
              {overnightCities.length} destination{overnightCities.length === 1 ? '' : 's'} ·{' '}
              {totalNights} night{totalNights === 1 ? '' : 's'} · {(state?.days || []).length} days
            </p>
          </div>

          {onOptimizeTripRoute && overnightCities.length > 1 && (
            <button
              type="button"
              onClick={onOptimizeTripRoute}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E5647] hover:opacity-90 text-white text-xs font-extrabold min-h-[42px]"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              AI Optimize Multi-City Loop
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 font-bold text-[#5C6B64] dark:text-slate-300">
            <span>Trip Title</span>
            <input
              type="text"
              value={state?.tripTitle || ''}
              onChange={(e) => onUpdateTripMeta?.({ tripTitle: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-[#1F2E28] dark:text-white font-bold"
            />
          </label>
          <label className="space-y-1 font-bold text-[#5C6B64] dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Start Date (auto-shifts all days)
            </span>
            <input
              type="date"
              value={state?.startDate || '2027-06-12'}
              onChange={(e) => onUpdateTripMeta?.({ startDate: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-[#1F2E28] dark:text-white font-bold"
            />
          </label>
        </div>
      </div>

      {/* + Expand Trip: Add Another Destination City */}
      <form
        onSubmit={handleAddPresetOrCustom}
        className="p-5 rounded-2xl bg-[#F7F2E8] dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 space-y-3"
      >
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#C85A32]">
          + Expand Your Trip (Add Another City or Region)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs">
          <label className="sm:col-span-4 space-y-1 font-bold">
            <span>Curated Scotland Cities</span>
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[42px]"
            >
              {SCOTLAND_ADDABLE_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="sm:col-span-4 space-y-1 font-bold">
            <span>Or Type Any Custom City</span>
            <input
              type="text"
              value={customCityName}
              onChange={(e) => setCustomCityName(e.target.value)}
              placeholder="e.g., Aberdeen, Loch Lomond..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[42px]"
            />
          </label>

          <label className="sm:col-span-2 space-y-1 font-bold">
            <span>Nights</span>
            <input
              type="number"
              min={1}
              max={14}
              value={newCityNights}
              onChange={(e) => setNewCityNights(Number(e.target.value) || 1)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[42px]"
            />
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C85A32] hover:opacity-90 text-white font-extrabold min-h-[42px]"
            >
              <Plus className="h-4 w-4" />
              Add City
            </button>
          </div>
        </div>
      </form>

      {/* Active Route Cities List with AI Hotel Typeahead Autofill */}
      <div className="space-y-3">
        {overnightCities.map((city, idx) => {
          const hotel = getHotelById(city.hotelId, state);
          const hotelQuery =
            hotelQueryByCity[city.id] !== undefined
              ? hotelQueryByCity[city.id]
              : hotel?.name || '';

          return (
            <div
              key={city.id}
              className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-8 w-8 rounded-full bg-[#1E5647] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-[#1F2E28] dark:text-white">
                      {city.name}
                    </h3>
                    <p className="text-xs text-[#5C6B64] dark:text-slate-400">
                      {city.nights} Night{city.nights > 1 ? 's' : ''}
                      {!hostMode && hotel?.nightlyUSD > 0
                        ? ` · Est. ${formatMoney(hotel.nightlyUSD * city.nights, state.currency)} total`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdjustNights?.(city.id, -1)}
                    disabled={city.nights <= 1}
                    aria-label={`Remove 1 night from ${city.name}`}
                    className="p-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 disabled:opacity-35 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 text-xs font-extrabold">{city.nights} nt</span>
                  <button
                    type="button"
                    onClick={() => onAdjustNights?.(city.id, 1)}
                    aria-label={`Add 1 night to ${city.name}`}
                    className="p-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onReorderCity?.(city.id, 'up')}
                    aria-label={`Move ${city.name} up`}
                    className="p-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 disabled:opacity-35 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === overnightCities.length - 1}
                    onClick={() => onReorderCity?.(city.id, 'down')}
                    aria-label={`Move ${city.name} down`}
                    className="p-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 disabled:opacity-35 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  {overnightCities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveCity?.(city.id)}
                      aria-label={`Remove ${city.name}`}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 min-h-[38px] min-w-[38px] flex items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-[#F7F2E8] dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-9">
                  <SmartAutofillInput
                    mode="hotel"
                    label={`Hotel / Lodging in ${city.name} (Type for AI Matches)`}
                    value={hotelQuery}
                    onChange={(val) =>
                      setHotelQueryByCity((prev) => ({ ...prev, [city.id]: val }))
                    }
                    onSelectSuggestion={(picked) => {
                      setHotelQueryByCity((prev) => ({ ...prev, [city.id]: picked.name }));
                      onAssignHotel?.(city.id, picked.id);
                    }}
                    city={city.name}
                    profile={userProfile}
                    state={state}
                    placeholder={`Search hotels in ${city.name}...`}
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="button"
                    onClick={() => onOpenHotelSwapModal?.(city.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 hover:border-[#1E5647] text-xs font-bold min-h-[42px]"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#C85A32]" />
                    + Custom Airbnb
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}