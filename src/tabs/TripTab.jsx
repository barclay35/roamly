import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  Crown,
  Sun,
  Sunrise,
  Sunset,
  Plane,
  Car,
  MessageSquare,
  FileText,
  Mail,
  BookOpen,
  Building2,
  Utensils,
  Check,
  EyeOff,
  Navigation,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export function TripTab({
  trip,
  days = [],
  activeDayIndex = 0,
  onSelectDay,
  uiMode = 'copilot',
  hostMode = false,
  currency = 'USD',
  formatMoney,
  solarInfo = null,
  travelers = [],
  canEdit = true,
  isOptimizing = false,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onOptimizeDay,
  onOpenStayModal,
  onOpenTemplatesModal,
  onOpenVipBook,
  onExportLookbookPdf,
  onOpenConciergeEmail,
  onCopyDaySms,
  mapSlot = null,
}) {
  const [copiedDayIdx, setCopiedDayIdx] = useState(null);
  const [showMap, setShowMap] = useState(uiMode !== 'essential');

  const isEssential = uiMode === 'essential';
  const isVip = uiMode === 'vip';

  const currentDay = days[activeDayIndex] || days[0] || {
    dayNum: 1,
    city: trip?.countryContext || 'Scotland',
    date: '',
    stops: [],
  };

  const activities = Array.isArray(currentDay.stops)
    ? currentDay.stops
    : Array.isArray(currentDay.activities)
    ? currentDay.activities
    : [];

  const groupDietary = Array.from(
    new Set(
      (travelers || []).flatMap((t) =>
        Array.isArray(t?.dietaryNeeds)
          ? t.dietaryNeeds
          : Array.isArray(t?.dietary)
          ? t.dietary.filter((d) => d !== 'No Restrictions')
          : []
      )
    )
  );

  const fmt = (amount) => {
    if (amount === null || amount === undefined || amount === '') return '';
    if (typeof formatMoney === 'function') return formatMoney(amount, currency);
    return `${currency} ${Number(amount).toLocaleString()}`;
  };

  const handleSmsCopy = async () => {
    if (onCopyDaySms) {
      await onCopyDaySms(currentDay, activeDayIndex);
    }
    setCopiedDayIdx(activeDayIndex);
    setTimeout(() => setCopiedDayIdx(null), 2200);
  };

  const stay = currentDay.stay || trip?.activeStay || null;
  const arrHub = trip?.arrivalHub || {};

  return (
    <div className="space-y-5">
      {/* Top Mode & Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {trip?.tripTitle || trip?.name || 'Your Itinerary'}
            </h2>
            {hostMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[11px] font-semibold">
                <EyeOff className="h-3 w-3" />
                Host Mode
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEssential
              ? 'Simple day-by-day plan with plain-English timing and 1-tap text sharing.'
              : isVip
              ? 'White-glove dossier view with chauffeur anchors, Lookbook PDF & Concierge tools.'
              : 'Full Co-Pilot view with AI route optimization, solar timing & live map pins.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSmsCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
          >
            {copiedDayIdx === activeDayIndex ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Plan Copied
              </>
            ) : (
              <>
                <MessageSquare className="h-3.5 w-3.5 text-teal-600" />
                Text Today&apos;s Plan
              </>
            )}
          </button>

          {!isEssential && onOptimizeDay && canEdit && (
            <button
              type="button"
              onClick={() => onOptimizeDay(activeDayIndex)}
              disabled={isOptimizing || activities.length < 2}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-45 transition"
            >
              <Sparkles className={`h-3.5 w-3.5 ${isOptimizing ? 'animate-spin' : ''}`} />
              {isOptimizing ? 'Optimizing...' : 'AI Optimize Route'}
            </button>
          )}

          {isVip && onOpenVipBook && (
            <button
              type="button"
              onClick={onOpenVipBook}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
            >
              <Crown className="h-3.5 w-3.5" />
              Open VIP Book
            </button>
          )}

          {isVip && onExportLookbookPdf && (
            <button
              type="button"
              onClick={onExportLookbookPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-xs font-semibold transition"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Lookbook PDF
            </button>
          )}

          {isVip && onOpenConciergeEmail && (
            <button
              type="button"
              onClick={onOpenConciergeEmail}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition"
            >
              <Mail className="h-3.5 w-3.5" />
              Concierge Email
            </button>
          )}

          {onOpenTemplatesModal && canEdit && (
            <button
              type="button"
              onClick={onOpenTemplatesModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <Calendar className="h-3.5 w-3.5" />
              Starter Trips
            </button>
          )}
        </div>
      </div>

      {/* Group Dietary Safeguard Banner */}
      {groupDietary.length > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
          <Utensils className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            <strong>Group Dietary Safeguards Active:</strong> {groupDietary.join(', ')}
          </span>
        </div>
      )}

      {/* Day Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {days.map((day, idx) => {
          const active = idx === activeDayIndex;
          return (
            <button
              key={day.id || idx}
              type="button"
              onClick={() => onSelectDay?.(idx)}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition ${
                active
                  ? isVip
                    ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                    : 'bg-teal-600 border-teal-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-400'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                Day {day.dayNum || idx + 1}
              </div>
              <div className="text-xs font-semibold truncate max-w-[140px]">
                {day.city || 'Explore'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Astronomical Solar & Golden Hour Bar (Hidden in Essential Mode) */}
      {!isEssential && solarInfo && (
        <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/70 to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-amber-200/70 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <Sunrise className="h-4 w-4 text-amber-600 shrink-0" />
            <div>
              <span className="block text-[10px] uppercase text-slate-500">Sunrise</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {solarInfo.sunrise}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-orange-500 shrink-0" />
            <div>
              <span className="block text-[10px] uppercase text-slate-500">Golden Hour</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {solarInfo.goldenHour}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Sunset className="h-4 w-4 text-indigo-500 shrink-0" />
            <div>
              <span className="block text-[10px] uppercase text-slate-500">Sunset</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {solarInfo.sunset}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Stay + VIP FBO / Chauffeur Anchor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-teal-50 dark:bg-teal-950/40 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="text-xs space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {isEssential ? 'Where You Are Staying' : 'Lodging Anchor'}
              </span>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {stay?.name || 'Select or Add Custom Stay'}
              </p>
              {stay?.neighborhood && (
                <p className="text-slate-500 dark:text-slate-400">{stay.neighborhood}</p>
              )}
              {!hostMode && stay?.nightlyUSD > 0 && (
                <p className="font-semibold text-teal-700 dark:text-teal-400">
                  {fmt(stay.nightlyUSD)} / night
                </p>
              )}
            </div>
          </div>
          {canEdit && onOpenStayModal && (
            <button
              type="button"
              onClick={onOpenStayModal}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              Swap / Custom
            </button>
          )}
        </div>

        {(isVip || arrHub.isPrivateAviation || arrHub.chauffeurName) && (
          <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                {arrHub.isPrivateAviation ? (
                  <Plane className="h-4 w-4" />
                ) : (
                  <Car className="h-4 w-4" />
                )}
              </div>
              <div className="text-xs space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  FBO, Chauffeur & VIP Greeter
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {arrHub.fboName || arrHub.chauffeurName || arrHub.carrierRef || 'Arrival Transfer'}
                </p>
                {arrHub.vipGreeter && (
                  <p className="text-slate-600 dark:text-slate-300">
                    VIP Greeter: {arrHub.vipGreeter}
                  </p>
                )}
                {arrHub.tailNumber && (
                  <p className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                    Tail: {arrHub.tailNumber}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Interactive Map Slot */}
      {mapSlot && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
          >
            <span className="inline-flex items-center gap-2">
              <Navigation className="h-4 w-4 text-teal-600" />
              {isEssential ? 'Route Map' : 'Interactive Route Map & Pins'}
            </span>
            {showMap ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showMap && <div className="border-t border-slate-200 dark:border-slate-800">{mapSlot}</div>}
        </div>
      )}

      {/* Day Schedule / Stops List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Day {currentDay.dayNum || activeDayIndex + 1}: {currentDay.city}
            </h3>
            {currentDay.date && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{currentDay.date}</p>
            )}
          </div>

          {canEdit && onAddActivity && (
            <button
              type="button"
              onClick={() => onAddActivity(activeDayIndex)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Stop
            </button>
          )}
        </div>

        {activities.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No stops scheduled for this day yet.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add your first stop or load one of the 3 Starter Scotland Templates.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activities.map((item, idx) => {
              const displayCost =
                item.costOverride !== null && item.costOverride !== undefined
                  ? item.costOverride
                  : item.costUSD;

              return (
                <div
                  key={item.id || idx}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-400/70 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-center shrink-0 min-w-[68px]">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center justify-center gap-1">
                        <Clock className="h-3 w-3 text-teal-600" />
                        {item.time || item.startTime || 'Flex'}
                      </div>
                      {!isEssential && item.durationMins && (
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.durationMins}m
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.title || item.name || 'Planned Stop'}
                        </h4>
                        {item.category && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {item.category}
                          </span>
                        )}
                        {!hostMode && displayCost > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {fmt(displayCost)}
                          </span>
                        )}
                      </div>

                      {item.location && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {item.location}
                        </p>
                      )}

                      {(item.notes || item.note) && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.notes || item.note}
                        </p>
                      )}

                      {!isEssential && item.confirmationRef && (
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          Ref: {item.confirmationRef}
                        </p>
                      )}

                      {isVip && item.vipNote && (
                        <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-1.5">
                          <Crown className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>{item.vipNote}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                      <button
                        type="button"
                        onClick={() => onEditActivity?.(activeDayIndex, item)}
                        aria-label={`Edit ${item.title}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity?.(activeDayIndex, item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default TripTab;