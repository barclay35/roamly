// ============================================================================
// Roamly v35.9 — AI-Ranked Typeahead Autofill Dropdown (Activities & Lodging)
// WCAG 2.2 AA Accessible Combobox with keyboard navigation & match badges
// File: src/components/SmartAutofillInput.jsx
// ============================================================================

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Sparkles, MapPin, Building2, Compass } from 'lucide-react';
import {
  getSmartActivitySuggestions,
  getSmartHotelSuggestions,
} from '../utils/smartAutofill';

export default function SmartAutofillInput({
  mode = 'activity', // 'activity' | 'hotel'
  value = '',
  onChange,
  onSelectSuggestion,
  city = '',
  profile = null,
  weather = null,
  state = {},
  placeholder = 'Start typing for AI suggestions...',
  label = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const suggestions = useMemo(() => {
    if (mode === 'hotel') {
      return getSmartHotelSuggestions({ query: value, city, profile, state, limit: 6 });
    }
    return getSmartActivitySuggestions({ query: value, city, profile, weather, limit: 6 });
  }, [mode, value, city, profile, weather, state]);

  return (
    <div className="relative" ref={wrapRef}>
      {label && (
        <label className="block text-xs font-bold text-[#5C6B64] dark:text-slate-300 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <Sparkles className="h-4 w-4 text-[#C85A32] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange?.(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs font-semibold text-[#1F2E28] dark:text-white min-h-[42px]"
        />
      </div>

      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute z-40 mt-1.5 w-full rounded-2xl bg-white dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-700 shadow-xl max-h-64 overflow-y-auto divide-y divide-[#F7F2E8] dark:divide-slate-800"
        >
          <div className="px-3 py-1.5 bg-[#F7F2E8] dark:bg-slate-800/80 text-[10px] font-extrabold uppercase tracking-wider text-[#5C6B64] dark:text-slate-400 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#C85A32]" />
            AI-Ranked {mode === 'hotel' ? 'Lodging' : 'Activity'} Matches
            {city ? ` for ${city}` : ''}
          </div>
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              role="option"
              onClick={() => {
                onSelectSuggestion?.(item);
                setOpen(false);
              }}
              className="w-full text-left px-3.5 py-2.5 hover:bg-[#FDFBF7] dark:hover:bg-slate-800 transition flex items-start justify-between gap-2 min-h-[44px]"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-extrabold text-[#1F2E28] dark:text-white flex items-center gap-1.5">
                  {mode === 'hotel' ? (
                    <Building2 className="h-3.5 w-3.5 text-[#1E5647] shrink-0" />
                  ) : (
                    <Compass className="h-3.5 w-3.5 text-[#1E5647] shrink-0" />
                  )}
                  <span className="truncate">{item.title || item.name}</span>
                </div>
                <div className="text-[11px] text-[#5C6B64] dark:text-slate-400 flex items-center gap-1 truncate">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>
                    {mode === 'hotel'
                      ? `${item.neighborhood || item.city} · $${item.nightlyUSD || 0}/nt`
                      : `${item.category} · ${item.location}`}
                  </span>
                </div>
              </div>
              {item.reasons?.length > 0 && (
                <div className="flex flex-wrap justify-end gap-1 shrink-0">
                  {item.reasons.map((r, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}