// ============================================================================
// Roamly v35.9 — Calm Status Rail, Smart Contextual Alert Stack
// (Weather Alerts + 1-Tap Indoor Plan B, 48h Cancellation Watchdog,
// Incomplete Travel Check & Active Travel-Day "Now Card")
// File: src/components/StatusRailAndAlerts.jsx
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import {
  Wifi,
  WifiOff,
  ShieldAlert,
  CloudRain,
  Sun,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Navigation,
  X,
  CalendarClock,
  Sparkles,
} from 'lucide-react';
import { formatTime12, formatDateShort } from '../utils/formatters';

export default function StatusRailAndAlerts({
  state,
  activeDay,
  uiMode = 'copilot',
  onOpenEmergencySos,
  onOpenTravelCheck,
  onApplyRainSafePlan,
  onDismissAlertId,
  dismissedAlertIds = [],
}) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // 1. Compute Pre-Trip Travel Check Readiness (5 core checks)
  const readiness = useMemo(() => {
    const checks = [
      {
        id: 'chk_pass',
        label: 'Passport 6-month expiry verified',
        done: (state?.travelers || []).some((t) => Boolean(t.passportExpiry)),
      },
      {
        id: 'chk_eta',
        label: 'UK ETA / entry permit approved',
        done: (state?.travelers || []).some((t) => t.etaStatus === 'Approved'),
      },
      {
        id: 'chk_ins',
        label: 'Travel insurance / Medevac saved in Private Vault',
        done: Boolean(
          state?.insuranceInfo?.policyNumber || state?.vipProtection?.medevacProvider
        ),
      },
      {
        id: 'chk_stay',
        label: 'Primary lodging confirmed',
        done: (state?.cities || []).some((c) => (c.nights || 0) > 0 && Boolean(c.hotelId)),
      },
      {
        id: 'chk_pack',
        label: 'Packing checklist started',
        done: Object.values(state?.packingChecked || {}).some(Boolean),
      },
    ];
    const completed = checks.filter((c) => c.done).length;
    const missing = checks.filter((c) => !c.done);
    return { checks, completed, total: checks.length, missing };
  }, [state]);

  // 2. Weather condition for active day
  const weather = activeDay?.weather || { condition: 'partly', tempF: 60, rainChance: 25 };
  const isWeatherAlert =
    (Number(weather.rainChance) || 0) >= 60 || weather.condition === 'rain';

  // 3. 48-Hour Cancellation Deadline Watchdog
  const urgentCancellation = useMemo(() => {
    const now = Date.now();
    const items = [
      ...(state?.wallet || []),
      ...(state?.customHotels || []),
    ];
    for (const item of items) {
      if (!item?.freeCancelBy) continue;
      const cutoff = new Date(item.freeCancelBy).getTime();
      const hrsLeft = (cutoff - now) / (1000 * 60 * 60);
      if (hrsLeft > 0 && hrsLeft <= 48) {
        return {
          id: `cancel_${item.id || item.title}`,
          title: item.title || item.name,
          hoursLeft: Math.max(1, Math.round(hrsLeft)),
          cutoffLabel: formatDateShort(item.freeCancelBy),
        };
      }
    }
    return null;
  }, [state?.wallet, state?.customHotels]);

  // 4. Active Travel-Day "Now Card" (appears automatically if today matches a trip day)
  const todayIso = new Date().toISOString().slice(0, 10);
  const liveToday = useMemo(
    () => (state?.days || []).find((d) => d.date === todayIso) || null,
    [state?.days, todayIso]
  );

  // 5. Pick AT MOST ONE highest-priority contextual alert (Zero Banner Fatigue)
  const topAlert = useMemo(() => {
    if (isWeatherAlert && !dismissedAlertIds.includes(`wx_${activeDay?.id}`)) {
      return {
        id: `wx_${activeDay?.id}`,
        tone: 'amber',
        title: `Heavy Rain Advisory (${weather.rainChance}% chance) on Day ${activeDay?.dayNum || 1}`,
        body: `Outdoor stops in ${activeDay?.city || 'Scotland'} may get soaked. Swap outdoor sights to nearby indoor picks in 1 tap.`,
        actionLabel: 'Swap to Indoor Plan B',
        onAction: () => onApplyRainSafePlan?.(activeDay?.id),
      };
    }

    if (urgentCancellation && !dismissedAlertIds.includes(urgentCancellation.id)) {
      return {
        id: urgentCancellation.id,
        tone: 'rose',
        title: `Free Cancellation Ends in ~${urgentCancellation.hoursLeft}h`,
        body: `"${urgentCancellation.title}" locks in on ${urgentCancellation.cutoffLabel}. Review before it becomes non-refundable.`,
        actionLabel: 'Review Bookings',
        onAction: onOpenTravelCheck,
      };
    }

    if (
      readiness.completed < readiness.total &&
      !dismissedAlertIds.includes('prep_check')
    ) {
      return {
        id: 'prep_check',
        tone: 'sky',
        title: `Travel Check: ${readiness.completed}/${readiness.total} Complete`,
        body: `Still open: ${readiness.missing
          .slice(0, 2)
          .map((m) => m.label)
          .join(' · ')}.`,
        actionLabel: 'Finish Travel Check',
        onAction: onOpenTravelCheck,
      };
    }

    return null;
  }, [
    isWeatherAlert,
    weather.rainChance,
    activeDay,
    urgentCancellation,
    readiness,
    dismissedAlertIds,
    onApplyRainSafePlan,
    onOpenTravelCheck,
  ]);

  const WeatherIcon =
    weather.condition === 'rain' ? CloudRain : weather.condition === 'sunny' ? Sun : Cloud;

  return (
    <div className="space-y-3" aria-live="polite">
      {/* 1. COMPACT STATUS RAIL (Always Visible Across Essential, Co-Pilot & VIP) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-[#F7F2E8] dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Offline / Online Pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] ${
              isOnline
                ? 'bg-emerald-100/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300'
                : 'bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {isOnline ? 'Offline Ready' : 'Offline Mode'}
          </span>

          {/* Travel Check Pill */}
          <button
            type="button"
            onClick={onOpenTravelCheck}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] transition min-h-[32px] ${
              readiness.completed === readiness.total
                ? 'bg-emerald-100/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-800 border border-[#E6DEC8] dark:border-slate-700 text-[#1F2E28] dark:text-slate-200 hover:border-[#C85A32]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              Travel Check {readiness.completed}/{readiness.total}
            </span>
          </button>

          {/* Compact Weather Chip */}
          {activeDay && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] ${
                isWeatherAlert
                  ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-800'
                  : 'bg-white dark:bg-slate-800 border border-[#E6DEC8] dark:border-slate-700 text-[#1F2E28] dark:text-slate-200'
              }`}
            >
              <WeatherIcon className="h-3.5 w-3.5 text-[#C85A32]" />
              <span>
                {activeDay.city}: {weather.tempF}°F · {weather.rainChance}% rain
              </span>
            </span>
          )}
        </div>

        {/* Permanent 1-Tap SOS Emergency Shield (Visible in ALL 3 Modes) */}
        <button
          type="button"
          onClick={onOpenEmergencySos}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[11px] shadow-xs transition min-h-[34px]"
          aria-label="Open Offline Emergency SOS and Nearby Services"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Emergency SOS</span>
        </button>
      </div>

      {/* 2. ACTIVE TRAVEL-DAY "NOW CARD" (Only appears when today is an active trip day) */}
      {liveToday && liveToday.stops?.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#1E5647] text-white shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              <span>Live Travel Day · Next Up in {liveToday.city}</span>
            </div>
            <div className="text-base font-bold">
              {liveToday.stops[0].title || 'Scheduled Stop'} ·{' '}
              {formatTime12(liveToday.stops[0].startTime || liveToday.stops[0].time)}
            </div>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${liveToday.stops[0].title || ''}, ${liveToday.city}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold"
          >
            <Navigation className="h-3.5 w-3.5" />
            Navigate Now
          </a>
        </div>
      )}

      {/* 3. SINGLE PRIORITIZED SMART CONTEXTUAL ALERT SLOT */}
      {topAlert && (
        <div
          className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-xs ${
            topAlert.tone === 'rose'
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-950 dark:text-rose-200'
              : topAlert.tone === 'amber'
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
              : 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900 text-sky-950 dark:text-sky-200'
          }`}
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
            {topAlert.tone === 'rose' ? (
              <CalendarClock className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            ) : topAlert.tone === 'amber' ? (
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-0.5">
              <div className="font-extrabold">{topAlert.title}</div>
              <div className="opacity-85">{topAlert.body}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {topAlert.onAction && (
              <button
                type="button"
                onClick={topAlert.onAction}
                className="px-3.5 py-2 rounded-xl bg-[#1F2E28] dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 transition min-h-[36px]"
              >
                {topAlert.actionLabel}
              </button>
            )}
            {onDismissAlertId && (
              <button
                type="button"
                onClick={() => onDismissAlertId(topAlert.id)}
                aria-label="Dismiss alert"
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
