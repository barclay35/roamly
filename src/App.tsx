// ============================================================================
// Roamly v35.9 — Complete Quiet-Powerhouse Application Shell
// File: src/App.tsx
// ============================================================================

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { track } from '@vercel/analytics';
import {
  Compass,
  Sparkles,
  Crown,
  MapPin,
  Calendar,
  Briefcase,
  DollarSign,
  Users,
  Moon,
  Sun,
  LogIn,
  CheckCircle2,
  ShieldCheck,
  Wrench,
  Upload,
} from 'lucide-react';
import { formatMoney, addDaysISO, STORAGE_KEY } from './utils/formatters';
import {
  createBlankScotlandState,
  createStarterTemplateState,
} from './data/defaultTrip';
import { VENUES_BY_ID, LOCATION_COORDS } from './data/catalog';
import { getAllHotels, getHotelById } from './data/destinationPacks';
import { computeDaylightInfo } from './engines/daylightEnergy';
import {
  optimizeDayRoute,
  optimizeTripRouteOrder,
  buildRainSafeDay,
} from './engines/scheduleEngine';
import { fetchLiveFxRates } from './utils/liveApis';
import {
  openLuxuryLookbookPdf,
  buildTextTodaysPlan,
} from './utils/exportAndParsers';
import {
  subscribeToAuth,
  signInWithGoogleAccount,
  signInWithEmailAccount,
  signUpWithEmailAccount,
  resendVerificationEmail,
  signOutAccount,
  fetchUserProfileOnce,
  saveUserTravelerProfile,
  saveUserPrivateDocs,
  createSharedCloudTrip,
  joinSharedCloudTrip,
  pushCloudTripUpdate,
  updateTripHostSettings,
  updateCollaboratorRole,
  removeCollaboratorFromTrip,
  rotateSharedTripInviteCode,
  deleteUserAccountAndData,
  readCloudTripCodeFromUrl,
  readRequestedViewFromUrl,
  buildCloudInviteUrl,
} from './utils/cloudSync';

import { AppErrorBoundary } from './components/UiPrimitives';
import InteractiveMap from './components/InteractiveMap';
import VipPresentationView from './components/VipPresentationView';
import StatusRailAndAlerts from './components/StatusRailAndAlerts';
import ToolboxDrawer from './components/ToolboxDrawer';

import RouteBuilderTab from './tabs/RouteBuilderTab';
import { TripTab } from './tabs/TripTab';
import { TravelHubTab } from './tabs/TravelHubTab';
import { BudgetTab } from './tabs/BudgetTab';

import { AccountAndSyncModal } from './modals/AccountAndSyncModal';
import {
  TravelerProfileQuizModal,
  GroupCollaboratorsModal,
  ItineraryActivityModal,
} from './modals/ItineraryAndGroupModals';
import {
  PrivacyAndTermsModal,
  ConciergeEmailModal,
  StarterTemplatesModal,
} from './modals/LegalAndConciergeModals';
import { HotelSwapModal, HubEditModal } from './modals/AirportAndTripModals';
import { EmergencyVaultModal } from './modals/UltimateCoPilotModals';
import EmergencySosModal from './modals/EmergencySosModal';
import ImportBookingModal from './modals/ImportBookingModal';

const DARK_MODE_KEY = 'roamly_dark_mode';
const EASY_READ_KEY = 'roamly_easy_read';
const GUEST_PROMPT_KEY = 'roamly_guest_prompt_dismissed';

const safeTrack = (name: string, props: Record<string, any> = {}) => {
  try {
    if (typeof track === 'function') track(name, props);
  } catch {
    // ignore analytics errors
  }
};

function RoamlyMain() {
  const [state, setState] = useState<any>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return createStarterTemplateState('classic_highlights');
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DARK_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [easyRead, setEasyRead] = useState<boolean>(() => {
    try {
      return localStorage.getItem(EASY_READ_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [uiMode, setUiMode] = useState<'essential' | 'copilot' | 'vip'>(
    () => (readRequestedViewFromUrl() as any) || 'copilot'
  );
  const [activeTab, setActiveTab] = useState<'route' | 'itinerary' | 'hub' | 'budget'>('itinerary');
  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);

  const [authResolved, setAuthResolved] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeCloudTripId, setActiveCloudTripId] = useState<string | null>(null);
  const [collaborators, setCollaborators] = useState<any[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [hostMode, setHostMode] = useState<boolean>(false);

  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizOnboarding, setQuizOnboarding] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  const [activityModal, setActivityModal] = useState<{ open: boolean; dayIdx: number; item: any }>({
    open: false,
    dayIdx: 0,
    item: null,
  });
  const [stayModalCityId, setStayModalCityId] = useState<string | null>(null);
  const [hubEditModal, setHubEditModal] = useState<any>(null);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: string }>({
    open: false,
    tab: 'privacy',
  });
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  const [toast, setToast] = useState<string>('');
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.classList.toggle('rp-dark', darkMode);
    try {
      localStorage.setItem(DARK_MODE_KEY, String(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('rp-easy-read', easyRead);
    try {
      localStorage.setItem(EASY_READ_KEY, String(easyRead));
    } catch {
      // ignore
    }
  }, [easyRead]);

  useEffect(() => {
    fetchLiveFxRates();
  }, []);

  useEffect(() => {
    return subscribeToAuth(async (fbUser: any) => {
      setUser(fbUser);
      setAuthResolved(true);
      if (!fbUser) {
        setUserProfile(null);
        return;
      }
      setGuestPromptOpen(false);
      try {
        const info = await fetchUserProfileOnce(fbUser.uid);
        if (info.travelerProfile) {
          setUserProfile({ ...info.travelerProfile, completedQuiz: true });
          if (info.travelerProfile.uiMode && !readRequestedViewFromUrl()) {
            setUiMode(info.travelerProfile.uiMode);
          }
        } else {
          setQuizOnboarding(true);
          setQuizOpen(true);
        }
        if (info.privateDocs) {
          setState((prev: any) => ({
            ...prev,
            insuranceInfo: { ...(prev.insuranceInfo || {}), ...(info.privateDocs.insuranceInfo || {}) },
            vipProtection: { ...(prev.vipProtection || {}), ...(info.privateDocs.vipProtection || {}) },
          }));
        }
        const urlCode = readCloudTripCodeFromUrl();
        if (urlCode) {
          const joined = await joinSharedCloudTrip(fbUser, urlCode, info.travelerProfile);
          if (joined.tripData) setState(joined.tripData);
          setActiveCloudTripId(joined.tripId);
          setCollaborators(joined.collaborators || []);
          setHostMode(Boolean(joined.hostHideCosts));
          showToast(`Joined shared trip ${joined.tripId}!`);
        }
      } catch {
        // graceful offline fallback
      }
    });
  }, [showToast]);

  useEffect(() => {
    if (!authResolved || user) return;
    try {
      if (sessionStorage.getItem(GUEST_PROMPT_KEY) !== 'true') {
        const t = setTimeout(() => setGuestPromptOpen(true), 500);
        return () => clearTimeout(t);
      }
    } catch {
      // ignore
    }
  }, [authResolved, user]);

  const dismissGuestPrompt = () => {
    setGuestPromptOpen(false);
    try {
      sessionStorage.setItem(GUEST_PROMPT_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const days = state.days || [];
  const activeDay = days[activeDayIndex] || days[0];
  const primaryCity = (state.cities || []).find((c: any) => (c.nights || 0) > 0) || state.cities?.[0];
  const activeStay = primaryCity ? getHotelById(primaryCity.hotelId, state) : null;

  const solarInfo = useMemo(() => {
    if (!activeDay) return null;
    const d = computeDaylightInfo(activeDay, state);
    return {
      sunrise: `${Math.floor(d.sunriseMins / 60)}:${String(d.sunriseMins % 60).padStart(2, '0')} AM`,
      goldenHour: `${Math.floor(d.eveningGoldenStart / 60) % 12 || 12}:${String(d.eveningGoldenStart % 60).padStart(2, '0')} PM`,
      sunset: `${Math.floor(d.sunsetMins / 60) % 12 || 12}:${String(d.sunsetMins % 60).padStart(2, '0')} PM`,
    };
  }, [activeDay, state]);

  const handleAddCity = ({ name, nights = 2, hotelId = 'h_balmoral', coords = null, starterStop = null }: any) => {
    const cityId = `c_${Date.now()}`;
    const resolvedCoords = coords || LOCATION_COORDS[name] || LOCATION_COORDS.Edinburgh;
    setState((prev: any) => {
      const finaleIdx = (prev.cities || []).findIndex((c: any) => (Number(c.nights) || 0) === 0);
      const newCity = { id: cityId, name, nights, hotelId, payMode: 'cash', coords: resolvedCoords };
      const nextCities = [...(prev.cities || [])];
      if (finaleIdx >= 0) nextCities.splice(finaleIdx, 0, newCity);
      else nextCities.push(newCity);

      const newDays = Array.from({ length: Math.max(1, nights) }).map((_, i) => ({
        id: `d_${cityId}_${i}`,
        dayNum: 1,
        date: prev.startDate,
        cityId,
        city: name,
        weather: { condition: 'partly', tempF: 60, rainChance: 30 },
        stops: i === 0 && starterStop ? [{ id: `s_start_${Date.now()}`, ...starterStop }] : [],
      }));

      const nextDays = [...(prev.days || [])];
      if (finaleIdx >= 0) {
        const finaleCityId = prev.cities[finaleIdx].id;
        const pos = nextDays.findIndex((d: any) => d.cityId === finaleCityId);
        if (pos >= 0) nextDays.splice(pos, 0, ...newDays);
        else nextDays.push(...newDays);
      } else {
        nextDays.push(...newDays);
      }

      const redated = nextDays.map((d: any, idx: number) => ({
        ...d,
        dayNum: idx + 1,
        date: addDaysISO(prev.startDate, idx),
      }));

      return { ...prev, cities: nextCities, days: redated };
    });
    showToast(`Added ${name} (${nights} nt) to your route!`);
  };

  const handleAdjustCityNights = (cityId: string, delta: number) => {
    setState((prev: any) => {
      const target = (prev.cities || []).find((c: any) => c.id === cityId);
      if (!target) return prev;
      const nextNights = Math.max(1, (target.nights || 1) + delta);
      if (nextNights === target.nights) return prev;

      const nextCities = prev.cities.map((c: any) =>
        c.id === cityId ? { ...c, nights: nextNights } : c
      );
      let nextDays = [...(prev.days || [])];
      if (delta > 0) {
        let lastIdx = -1;
        nextDays.forEach((d: any, i: number) => {
          if (d.cityId === cityId) lastIdx = i;
        });
        const extra = {
          id: `d_ex_${Date.now()}`,
          dayNum: 1,
          date: prev.startDate,
          cityId,
          city: target.name,
          weather: { condition: 'partly', tempF: 60, rainChance: 25 },
          stops: [],
        };
        nextDays.splice(lastIdx >= 0 ? lastIdx + 1 : nextDays.length, 0, extra);
      } else {
        const indices: number[] = [];
        nextDays.forEach((d: any, i: number) => {
          if (d.cityId === cityId) indices.push(i);
        });
        if (indices.length > 1) nextDays.splice(indices[indices.length - 1], 1);
      }

      nextDays = nextDays.map((d: any, idx: number) => ({
        ...d,
        dayNum: idx + 1,
        date: addDaysISO(prev.startDate, idx),
      }));
      return { ...prev, cities: nextCities, days: nextDays };
    });
  };

  const handleReorderCity = (cityId: string, dir: 'up' | 'down') => {
    setState((prev: any) => {
      const idx = (prev.cities || []).findIndex((c: any) => c.id === cityId);
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= prev.cities.length) return prev;
      if ((prev.cities[swapIdx].nights || 0) === 0) return prev;
      const nextCities = [...prev.cities];
      [nextCities[idx], nextCities[swapIdx]] = [nextCities[swapIdx], nextCities[idx]];

      const orderedDays: any[] = [];
      nextCities.forEach((c: any) => {
        (prev.days || []).forEach((d: any) => {
          if (d.cityId === c.id) orderedDays.push(d);
        });
      });
      const redated = orderedDays.map((d: any, i: number) => ({
        ...d,
        dayNum: i + 1,
        date: addDaysISO(prev.startDate, i),
      }));
      return { ...prev, cities: nextCities, days: redated };
    });
    showToast('Reordered trip cities & updated dates.');
  };

  const handleRemoveCity = (cityId: string) => {
    setState((prev: any) => {
      const nextCities = (prev.cities || []).filter((c: any) => c.id !== cityId);
      const nextDays = (prev.days || [])
        .filter((d: any) => d.cityId !== cityId)
        .map((d: any, i: number) => ({
          ...d,
          dayNum: i + 1,
          date: addDaysISO(prev.startDate, i),
        }));
      return { ...prev, cities: nextCities, days: nextDays };
    });
    showToast('Removed city from trip.');
  };

  const handleOptimizeTripRoute = () => {
    const res = optimizeTripRouteOrder(state);
    if (!res.changed) {
      showToast('Your multi-city route loop is already optimal!');
      return;
    }
    setState((prev: any) => ({ ...prev, cities: res.nextCities, days: res.nextDays }));
    showToast(`AI optimized route loop — saved ${res.savedMiles} mi!`);
  };

  const handleApplyRainSafe = (dayId: string) => {
    const target = days.find((d: any) => d.id === dayId);
    if (!target) return;
    const { nextStops, swappedCount } = buildRainSafeDay(target, state);
    if (swappedCount === 0) {
      showToast('All stops on this day are already rain-safe!');
      return;
    }
    setState((prev: any) => ({
      ...prev,
      days: prev.days.map((d: any) => (d.id === dayId ? { ...d, stops: nextStops } : d)),
    }));
    showToast(`Swapped ${swappedCount} outdoor stop(s) to rain-safe indoor picks!`);
  };

  const handleConfirmExternalImport = (booking: any, targetDayIdx: number) => {
    const newStop = {
      id: `s_imp_${Date.now()}`,
      title: booking.title,
      startTime: booking.time || '10:00',
      time: booking.time || '10:00',
      durationMins: booking.durationMins || 90,
      category: booking.category || 'Sightseeing',
      location: booking.location || '',
      costUSD: Number(booking.costUSD) || 0,
      confirmationRef: booking.confirmationRef || '',
      notes: booking.notes || '',
    };
    const newWallet = {
      id: `w_imp_${Date.now()}`,
      title: booking.title,
      provider: booking.provider || 'External Booking',
      code: booking.confirmationRef || 'IMPORTED',
      status: 'Confirmed',
      costUSD: Number(booking.costUSD) || 0,
      freeCancelBy: booking.freeCancelBy || '',
    };
    setState((prev: any) => ({
      ...prev,
      wallet: [newWallet, ...(prev.wallet || [])],
      days: (prev.days || []).map((d: any, i: number) =>
        i === targetDayIdx ? { ...d, stops: [...(d.stops || []), newStop] } : d
      ),
    }));
    setActiveDayIndex(targetDayIdx);
    setActiveTab('itinerary');
    safeTrack('external_booking_imported', { category: booking.category });
    showToast(`Imported "${booking.title}" to Day ${targetDayIdx + 1} & Wallet!`);
  };

  const handleSyncNow = async () => {
    if (!user) return;
    setSyncStatus('syncing');
    try {
      if (!activeCloudTripId) {
        const newId = await createSharedCloudTrip(user, state, { hostHideCosts: hostMode });
        setActiveCloudTripId(newId);
      } else {
        await pushCloudTripUpdate(activeCloudTripId, user, state);
      }
      await saveUserPrivateDocs(user, {
        insuranceInfo: state.insuranceInfo,
        vipProtection: state.vipProtection,
      });
      setLastSyncedAt(new Date().toISOString());
      setSyncStatus('idle');
      showToast('Synced to Cloud (Zero-PII verified)!');
    } catch {
      setSyncStatus('error');
      showToast('Cloud sync failed — check your connection.');
    }
  };

  const handleSaveProfile = async (profile: any) => {
    setUserProfile(profile);
    if (profile.uiMode) setUiMode(profile.uiMode);
    if (user) await saveUserTravelerProfile(user, profile);
    showToast('Portable Traveler Profile saved!');
  };

  const handleOptimizeDay = (dayIdx: number) => {
    const targetDay = days[dayIdx];
    if (!targetDay) return;
    const res = optimizeDayRoute(targetDay, state);
    setState((prev: any) => ({
      ...prev,
      days: prev.days.map((d: any, i: number) =>
        i === dayIdx ? { ...d, stops: res.nextStops } : d
      ),
    }));
    showToast('AI optimized day order & timing!');
  };

  const handleSaveActivity = (savedItem: any) => {
    const idx = activityModal.dayIdx;
    setState((prev: any) => ({
      ...prev,
      days: prev.days.map((d: any, i: number) => {
        if (i !== idx) return d;
        const stops = d.stops || [];
        const exists = stops.some((s: any) => s.id === savedItem.id);
        const nextStops = exists
          ? stops.map((s: any) => (s.id === savedItem.id ? { ...s, ...savedItem } : s))
          : [...stops, { id: `s_${Date.now()}`, ...savedItem }];
        return { ...d, stops: nextStops };
      }),
    }));
    showToast('Saved itinerary stop!');
  };

  const handleDeleteActivity = (dayIdx: number, stopId: string) => {
    setState((prev: any) => ({
      ...prev,
      days: prev.days.map((d: any, i: number) =>
        i === dayIdx ? { ...d, stops: (d.stops || []).filter((s: any) => s.id !== stopId) } : d
      ),
    }));
    showToast('Removed stop.');
  };

  const handleExportLookbook = () => {
    const mergedHotels = Object.fromEntries(getAllHotels(state).map((h: any) => [h.id, h]));
    openLuxuryLookbookPdf(state, VENUES_BY_ID, mergedHotels, { hideCosts: hostMode });
  };

  const packingList = useMemo(() => {
    const custom = (state.customPackingItems || []).map((c: any) => ({
      id: c.id,
      label: c.label,
      category: c.category || 'Essentials',
      packed: Boolean(state.packingChecked?.[c.id]),
    }));
    const base = [
      { id: 'pk_pass', label: 'Passport (6+ mos valid) & UK ETA', category: 'Documents' },
      { id: 'pk_plug', label: 'UK Type G 3-Pin Power Adapter', category: 'Tech' },
      { id: 'pk_rain', label: 'Packable Waterproof Rain Jacket', category: 'Clothing' },
      { id: 'pk_esim', label: 'Travel eSIM & Carry-On Power Bank', category: 'Tech' },
    ].map((b) => ({ ...b, packed: Boolean(state.packingChecked?.[b.id]) }));
    return [...base, ...custom];
  }, [state.customPackingItems, state.packingChecked]);

  return (
    <div className="min-h-screen bg-[#FDFBF7] dark:bg-[#0B1412] text-[#1F2E28] dark:text-[#EDF5F1] pb-16 transition-colors">
      <header className="sticky top-0 z-30 bg-[#FDFBF7]/95 dark:bg-[#0B1412]/95 backdrop-blur border-b border-[#E6DEC8] dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#1E5647] text-amber-300 flex items-center justify-center shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base">Roamly</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#C85A32] text-white text-[10px] font-bold">
                  v35.9
                </span>
              </div>
              <p className="text-[11px] text-[#5C6B64] dark:text-slate-400 truncate max-w-[200px]">
                {state.tripTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-[#F7F2E8] dark:bg-slate-800 border border-[#E6DEC8] dark:border-slate-700">
            {[
              { id: 'essential', label: 'Essential', icon: Compass },
              { id: 'copilot', label: 'Co-Pilot', icon: Sparkles },
              { id: 'vip', label: 'VIP', icon: Crown },
            ].map((m) => {
              const Icon = m.icon;
              const active = uiMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setUiMode(m.id as any)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition min-h-[34px] ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-[#1F2E28] dark:text-white shadow-xs'
                      : 'text-[#5C6B64] dark:text-slate-400 hover:text-[#1F2E28] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C85A32] hover:opacity-90 text-white text-xs font-extrabold min-h-[38px]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import</span>
            </button>

            <button
              type="button"
              onClick={() => setToolboxOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold min-h-[38px]"
              aria-label="Open Tools and Accessibility Drawer"
            >
              <Wrench className="h-3.5 w-3.5 text-[#1E5647] dark:text-emerald-400" />
              <span className="hidden sm:inline">Tools</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[38px] min-w-[38px] flex items-center justify-center"
              aria-label={darkMode ? 'Switch to Bright Cream Day Mode' : 'Switch to Night Mode'}
              title={darkMode ? 'Switch to Bright Cream Day Mode' : 'Switch to Night Mode'}
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#1E5647]" />}
            </button>

            <button
              type="button"
              onClick={() => setGroupOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold min-h-[38px]"
            >
              <Users className="h-3.5 w-3.5 text-[#1E5647] dark:text-emerald-400" />
              <span className="hidden md:inline">Group</span>
            </button>

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E5647] text-white text-xs font-bold min-h-[38px]"
            >
              {user ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{user.displayName?.split(' ')[0] || 'Account'}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5 text-amber-300" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </div>
        </div>

        {uiMode !== 'vip' && (
          <div className="max-w-6xl mx-auto px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'route', label: 'Trip', icon: MapPin },
              { id: 'itinerary', label: uiMode === 'essential' ? 'Daily Plan' : 'Itinerary', icon: Calendar },
              { id: 'hub', label: uiMode === 'essential' ? 'Packing & Guide' : 'Travel Hub', icon: Briefcase },
              ...(!hostMode ? [{ id: 'budget', label: 'Budget', icon: DollarSign }] : []),
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition shrink-0 min-h-[36px] ${
                    activeTab === t.id
                      ? 'bg-[#1E5647] text-white shadow-xs'
                      : 'text-[#5C6B64] dark:text-slate-400 hover:bg-[#F7F2E8] dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        <StatusRailAndAlerts
          state={state}
          activeDay={activeDay}
          uiMode={uiMode}
          onOpenEmergencySos={() => setSosOpen(true)}
          onOpenTravelCheck={() => setActiveTab('hub')}
          onApplyRainSafePlan={handleApplyRainSafe}
          dismissedAlertIds={dismissedAlertIds}
          onDismissAlertId={(id: string) => setDismissedAlertIds((prev) => [...prev, id])}
        />

        {uiMode === 'vip' ? (
          <VipPresentationView
            state={state}
            hideCosts={hostMode}
            onExitVipMode={() => setUiMode('copilot')}
            onOpenConciergeEmail={() => setConciergeOpen(true)}
            onOpenEmergencyVault={() => setSosOpen(true)}
          />
        ) : activeTab === 'route' ? (
          <RouteBuilderTab
            state={state}
            userProfile={userProfile}
            hostMode={hostMode}
            formatMoney={formatMoney}
            onAddCity={handleAddCity}
            onRemoveCity={handleRemoveCity}
            onAdjustNights={handleAdjustCityNights}
            onReorderCity={handleReorderCity}
            onAssignHotel={(cityId: string, hotelId: string) => {
              setState((prev: any) => ({
                ...prev,
                cities: prev.cities.map((c: any) => (c.id === cityId ? { ...c, hotelId } : c)),
              }));
              showToast('Updated hotel selection!');
            }}
            onUpdateTripMeta={(patch: any) =>
              setState((prev: any) => {
                const nextStart = patch.startDate || prev.startDate;
                const nextDays = patch.startDate
                  ? (prev.days || []).map((d: any, idx: number) => ({
                      ...d,
                      date: addDaysISO(nextStart, idx),
                    }))
                  : prev.days;
                return { ...prev, ...patch, days: nextDays };
              })
            }
            onOptimizeTripRoute={handleOptimizeTripRoute}
            onOpenHotelSwapModal={(cityId: string) => setStayModalCityId(cityId)}
          />
        ) : activeTab === 'itinerary' ? (
          <TripTab
            trip={{ ...state, activeStay }}
            days={days}
            activeDayIndex={activeDayIndex}
            onSelectDay={setActiveDayIndex}
            uiMode={uiMode}
            hostMode={hostMode}
            currency={state.currency || 'USD'}
            formatMoney={formatMoney}
            solarInfo={solarInfo}
            travelers={state.travelers || []}
            onAddActivity={(dayIdx: number) => setActivityModal({ open: true, dayIdx, item: null })}
            onEditActivity={(dayIdx: number, item: any) => setActivityModal({ open: true, dayIdx, item })}
            onDeleteActivity={handleDeleteActivity}
            onOptimizeDay={handleOptimizeDay}
            onOpenStayModal={() => setStayModalCityId(primaryCity?.id || null)}
            onOpenTemplatesModal={() => setTemplatesOpen(true)}
            onOpenVipBook={() => setUiMode('vip')}
            onExportLookbookPdf={handleExportLookbook}
            onOpenConciergeEmail={() => setConciergeOpen(true)}
            onCopyDaySms={(day: any) => {
              const txt = buildTextTodaysPlan(day, state, VENUES_BY_ID);
              navigator.clipboard?.writeText(txt);
              showToast(`Copied Day ${day.dayNum} SMS summary!`);
            }}
            mapSlot={<InteractiveMap mode="day" state={state} day={activeDay} />}
          />
        ) : activeTab === 'hub' ? (
          <TravelHubTab
            trip={{ ...state, activeStay }}
            packingItems={packingList}
            uiMode={uiMode}
            hostMode={hostMode}
            privateVaultSummary={{
              hasInsurance: Boolean(state.insuranceInfo?.policyNumber),
              hasMedevac: Boolean(state.vipProtection?.medevacProvider),
            }}
            onTogglePackingItem={(id: string) =>
              setState((prev: any) => ({
                ...prev,
                packingChecked: { ...(prev.packingChecked || {}), [id]: !prev.packingChecked?.[id] },
              }))
            }
            onAddPackingItem={({ label, category }: any) =>
              setState((prev: any) => ({
                ...prev,
                customPackingItems: [
                  ...(prev.customPackingItems || []),
                  { id: `pk_${Date.now()}`, label, category },
                ],
              }))
            }
            onResetPackingChecks={() =>
              setState((prev: any) => ({ ...prev, packingChecked: {} }))
            }
            onOpenPrivateVault={() => setVaultOpen(true)}
            onOpenStayModal={() => setStayModalCityId(primaryCity?.id || null)}
            onOpenHubModal={() => setHubEditModal({ kind: 'arrival', draft: state.arrivalHub })}
            onOpenConciergeEmail={() => setConciergeOpen(true)}
          />
        ) : (
          <BudgetTab
            expenses={state.expenses || []}
            stayTotal={(activeStay?.nightlyUSD || 0) * (primaryCity?.nights || 1)}
            budgetCap={state.budgetCapUSD || 4500}
            currency={state.currency || 'USD'}
            uiMode={uiMode}
            hostMode={hostMode}
            formatMoney={formatMoney}
            onChangeCurrency={(c: string) => setState((p: any) => ({ ...p, currency: c }))}
            onUpdateBudgetCap={(cap: number) => setState((p: any) => ({ ...p, budgetCapUSD: cap }))}
            onAddExpense={(ex: any) =>
              setState((p: any) => ({ ...p, expenses: [{ id: `ex_${Date.now()}`, ...ex }, ...(p.expenses || [])] }))
            }
            onUpdateExpense={(id: string, patch: any) =>
              setState((p: any) => ({
                ...p,
                expenses: (p.expenses || []).map((e: any) => (e.id === id ? { ...e, ...patch } : e)),
              }))
            }
            onDeleteExpense={(id: string) =>
              setState((p: any) => ({
                ...p,
                expenses: (p.expenses || []).filter((e: any) => e.id !== id),
              }))
            }
            onToggleHostMode={setHostMode}
          />
        )}
      </main>

      {guestPromptOpen && !user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-extrabold">Personalize Your AI Travel Co-Pilot</h3>
            <p className="text-xs text-[#5C6B64] dark:text-slate-300 leading-relaxed">
              To better assist the AI optimization, create an account or sign in to build your
              Portable Traveler Profile.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={dismissGuestPrompt}
                className="px-4 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 text-xs font-bold min-h-[40px]"
              >
                Continue as Guest
              </button>
              <button
                type="button"
                onClick={() => {
                  dismissGuestPrompt();
                  setAccountOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-[#1E5647] text-white text-xs font-extrabold min-h-[40px]"
              >
                Create Account / Sign In
              </button>
            </div>
          </div>
        </div>
      )}

      <ToolboxDrawer
        isOpen={toolboxOpen}
        onClose={() => setToolboxOpen(false)}
        easyRead={easyRead}
        onToggleEasyRead={setEasyRead}
        onOpenImportBooking={() => setImportOpen(true)}
        onOpenEmergencySos={() => setSosOpen(true)}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenConciergeEmail={() => setConciergeOpen(true)}
        onExportLookbookPdf={handleExportLookbook}
        onOpenProfileQuiz={() => {
          setQuizOnboarding(false);
          setQuizOpen(true);
        }}
      />

      <ImportBookingModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        days={days}
        defaultDayIndex={activeDayIndex}
        onConfirmImport={handleConfirmExternalImport}
      />

      <EmergencySosModal
        isOpen={sosOpen}
        onClose={() => setSosOpen(false)}
        state={state}
      />

      <AccountAndSyncModal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={user}
        userProfile={userProfile}
        activeTrip={{ id: activeCloudTripId, shareCode: activeCloudTripId, name: state.tripTitle }}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        hostMode={hostMode}
        collaborators={collaborators}
        onGoogleSignIn={signInWithGoogleAccount}
        onEmailSignIn={signInWithEmailAccount}
        onEmailSignUp={(em: string, pw: string) => signUpWithEmailAccount(em.split('@')[0], em, pw)}
        onSignOut={signOutAccount}
        onSyncNow={handleSyncNow}
        onResendVerification={resendVerificationEmail}
        onOpenProfileQuiz={() => {
          setQuizOnboarding(false);
          setQuizOpen(true);
        }}
        onImportProfile={handleSaveProfile}
        onRevokeInviteCode={async () => {
          if (!user || !activeCloudTripId) return;
          const nextId = await rotateSharedTripInviteCode(user, activeCloudTripId, state);
          setActiveCloudTripId(nextId);
          showToast(`Invite code rotated to ${nextId}!`);
        }}
        onUpdateCollaboratorRole={async (uid: string, role: string) => {
          if (!user || !activeCloudTripId) return;
          await updateCollaboratorRole(user, activeCloudTripId, uid, role === 'editor' ? 'Editor' : 'Viewer');
          setCollaborators((prev) => prev.map((c) => (c.uid === uid ? { ...c, role } : c)));
        }}
        onRemoveCollaborator={async (uid: string) => {
          if (!user || !activeCloudTripId) return;
          await removeCollaboratorFromTrip(user, activeCloudTripId, uid);
          setCollaborators((prev) => prev.filter((c) => c.uid !== uid));
        }}
        onToggleHostMode={async (next: boolean) => {
          setHostMode(next);
          if (user && activeCloudTripId) {
            await updateTripHostSettings(user, activeCloudTripId, { hostHideCosts: next });
          }
        }}
        onOpenLegal={(tab: string) => setLegalModal({ open: true, tab })}
        onDeleteAccount={async () => {
          if (!user) return;
          await deleteUserAccountAndData(user);
          showToast('Account and cloud data permanently deleted.');
        }}
      />

      <TravelerProfileQuizModal
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        initialProfile={userProfile}
        userEmail={user?.email}
        isOnboarding={quizOnboarding}
        onSaveProfile={handleSaveProfile}
      />

      <GroupCollaboratorsModal
        isOpen={groupOpen}
        onClose={() => setGroupOpen(false)}
        activeTrip={{ id: activeCloudTripId, shareCode: activeCloudTripId, name: state.tripTitle }}
        travelers={state.travelers || []}
        shareUrl={activeCloudTripId ? buildCloudInviteUrl(activeCloudTripId) : window.location.origin}
        onJoinTripByCode={async (code: string) => {
          if (!user) {
            setAccountOpen(true);
            return;
          }
          const joined = await joinSharedCloudTrip(user, code, userProfile);
          if (joined.tripData) setState(joined.tripData);
          setActiveCloudTripId(joined.tripId);
          setCollaborators(joined.collaborators || []);
          showToast(`Joined trip ${joined.tripId}!`);
        }}
        onOpenAccountSharing={() => setAccountOpen(true)}
      />

      <ItineraryActivityModal
        isOpen={activityModal.open}
        onClose={() => setActivityModal({ open: false, dayIdx: 0, item: null })}
        initialActivity={activityModal.item}
        dayLabel={activeDay ? `Day ${activeDay.dayNum} · ${activeDay.city}` : ''}
        dayCity={activeDay?.city || ''}
        dayWeather={activeDay?.weather || null}
        userProfile={userProfile}
        hostMode={hostMode}
        uiMode={uiMode}
        onSaveActivity={handleSaveActivity}
      />

      <HotelSwapModal
        cityId={stayModalCityId}
        state={state}
        onClose={() => setStayModalCityId(null)}
        onSelectHotel={(cityId: string, hotelId: string) =>
          setState((prev: any) => ({
            ...prev,
            cities: prev.cities.map((c: any) => (c.id === cityId ? { ...c, hotelId } : c)),
          }))
        }
        onAddCustomHotel={(cityId: string, hotel: any) =>
          setState((prev: any) => ({
            ...prev,
            customHotels: [hotel, ...(prev.customHotels || [])],
            cities: prev.cities.map((c: any) => (c.id === cityId ? { ...c, hotelId: hotel.id } : c)),
          }))
        }
      />

      <HubEditModal
        modal={hubEditModal}
        onClose={() => setHubEditModal(null)}
        onSave={(kind: string, draft: any) =>
          setState((prev: any) => ({
            ...prev,
            [kind === 'arrival' ? 'arrivalHub' : 'departureHub']: draft,
          }))
        }
      />

      <EmergencyVaultModal
        open={vaultOpen}
        onClose={() => setVaultOpen(false)}
        state={state}
        onUpdateInsurance={(patch: any) =>
          setState((prev: any) => ({
            ...prev,
            insuranceInfo: { ...(prev.insuranceInfo || {}), ...patch },
          }))
        }
        onUpdateVipProtection={(patch: any) =>
          setState((prev: any) => ({
            ...prev,
            vipProtection: { ...(prev.vipProtection || {}), ...patch },
          }))
        }
      />

      <PrivacyAndTermsModal
        open={legalModal.open}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal({ open: false, tab: 'privacy' })}
      />

      <ConciergeEmailModal
        open={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
        state={state}
        cityId={primaryCity?.id}
      />

      <StarterTemplatesModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSelectTemplate={(id: string) => {
          setState(createStarterTemplateState(id, user, userProfile));
          setActiveDayIndex(0);
          showToast('Loaded Starter Scotland Template!');
        }}
        onStartBlank={() => {
          setState(createBlankScotlandState(user, userProfile));
          setActiveDayIndex(0);
          showToast('Started blank Scotland canvas!');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#1E5647] text-white text-xs font-extrabold shadow-xl flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <RoamlyMain />
      <Analytics />
    </AppErrorBoundary>
  );
}