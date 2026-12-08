// ============================================================================
// Roamly v35.7 — Main Application Shell
// Automatic First-Sign-In Onboarding Quiz, Portable & Transferable Cloud
// Traveler Profiles (Auto-Connects to Invited Itineraries), Guest AI
// Optimization Sign-In Prompt, Top-Bar Trip Switcher, 8 Global Currencies,
// Custom Stays, Inline Receipt Editing & Custom Vercel Analytics Events
// File: src/App.tsx (or src/App.jsx)
// ============================================================================

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { track } from '@vercel/analytics';
import {
  Compass,
  MapPin,
  CalendarDays,
  Link2,
  CreditCard,
  MessageSquare,
  Users,
  Wallet,
  Search,
  FastForward,
  CheckCircle2,
  Save,
  Accessibility,
  Baby,
  Heart,
  Utensils,
  BatteryCharging,
  Camera,
  Sliders,
  ShieldAlert,
  Moon,
  Sun,
  Activity,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Cloud,
  LogIn,
  Undo2,
  ChevronDown,
  FilePlus2,
  Copy,
  Sparkles,
} from 'lucide-react';
import {
  STORAGE_KEY,
  SUPPORTED_CURRENCIES,
  formatTime12,
  toMins,
  fromMins,
  addDaysISO,
  sortByStartMins,
} from './utils/formatters';
import {
  createInitialState,
  createBlankScotlandState,
  createDemoScotlandState,
  createDefaultCareAddOns,
} from './data/defaultTrip';
import { VENUES_BY_ID, LOCATION_COORDS } from './data/catalog';
import {
  SCOTLAND_REGION_PROFILE,
  getHotelById,
} from './data/destinationPacks';
import { HUBS_BY_ID, TRANSPORT_HUBS } from './data/hubs';
import {
  computeDominoRipple,
  buildRainSafeDay,
  buildJetLagDay1,
  optimizeTripRouteOrder,
  optimizeDayRoute,
} from './engines/scheduleEngine';
import { optimizeStopsAroundRest } from './engines/daylightEnergy';
import {
  fetchLiveFxRates,
  fetchLiveCityWeather,
  buildShareableTripUrl,
  readSharedTripFromHash,
  computeTripHealthAlerts,
} from './utils/liveApis';
import {
  subscribeToAuth,
  signInWithGoogleAccount,
  signInWithEmailAccount,
  signUpWithEmailAccount,
  sendEmailPasswordReset,
  signOutAccount,
  fetchUserProfileOnce,
  saveUserTravelerProfile,
  connectProfileToTripTravelers,
  subscribeToUserTrips,
  createSharedCloudTrip,
  joinSharedCloudTrip,
  pushCloudTripUpdate,
  renameSharedCloudTrip,
  duplicateSharedCloudTrip,
  deleteSharedCloudTrip,
  subscribeToSharedTrip,
  readCloudTripCodeFromUrl,
  buildCloudInviteUrl,
} from './utils/cloudSync';
import { AppErrorBoundary, ModalShell } from './components/UiPrimitives';

import TripTab from './tabs/TripTab';
import ItineraryTab from './tabs/ItineraryTab';
import TravelHubTab from './tabs/TravelHubTab';
import BudgetTab from './tabs/BudgetTab';
import ResearchTab from './tabs/ResearchTab';
import GroupTab from './tabs/GroupTab';
import WalletTab from './tabs/WalletTab';

import {
  AirportNavModal,
  HubEditModal,
  HotelSwapModal,
  PartnerConnectModal,
  CustomPartnerModal,
  BackupModal,
  CheckoutQueueModal,
  QuickExpenseModal,
} from './modals/AirportAndTripModals';
import {
  DiscoverStopModal,
  SplitTrackModal,
  TravelerQuizModal,
  TravelerEditModal,
} from './modals/ItineraryAndGroupModals';
import { QuickSearchModal, ContextualFab } from './modals/QuickSearchAndFab';
import {
  EmergencyVaultModal,
  ChefAllergyCardModal,
  FlightDelayShieldModal,
  TipFxModal,
  SerendipityModal,
  TripWrappedModal,
} from './modals/UltimateCoPilotModals';
import AccountAndSyncModal from './modals/AccountAndSyncModal';

const DARK_MODE_KEY = 'roamly_dark_mode';
const CLOUD_TRIP_KEY = 'roamly_active_cloud_trip';
const GUEST_PROMPT_SESSION_KEY = 'roamly_guest_prompt_dismissed';

const MAIN_TABS = [
  { id: 'trip', label: 'Trip', icon: MapPin },
  { id: 'itinerary', label: 'Itinerary', icon: CalendarDays },
  { id: 'hub', label: 'Travel Hub', icon: Link2 },
  { id: 'budget', label: 'Budget', icon: CreditCard },
  { id: 'research', label: 'Research Q+A', icon: MessageSquare },
  { id: 'group', label: 'Group', icon: Users },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
];

const ADDON_LABELS = {
  mobility: 'Accessibility & Senior Mobility',
  infant: 'Infant & Toddler Care',
  pet: 'Pet / Dog-Friendly Travel',
  dietary: 'Dietary & Chef Allergy Card',
  ev: 'EV Road-Trip & Range',
  photo: 'Photography & Drone Rules',
};

const safeTrack = (eventName, props = {}) => {
  try {
    if (typeof track === 'function') {
      track(eventName, props);
    }
  } catch (_err) {
    // ignore analytics errors
  }
};

const hydrateSavedState = (parsed) => {
  const base = createBlankScotlandState(null, null);
  if (!parsed || !Array.isArray(parsed.days) || !Array.isArray(parsed.cities)) {
    return base;
  }
  const defaults = createDefaultCareAddOns();
  const savedCare = parsed.careAddOns || {};
  const mergedCareAddOns = {
    mobility: { ...defaults.mobility, ...(savedCare.mobility || {}) },
    infant: { ...defaults.infant, ...(savedCare.infant || {}) },
    pet: { ...defaults.pet, ...(savedCare.pet || {}) },
    dietary: { ...defaults.dietary, ...(savedCare.dietary || {}) },
    ev: { ...defaults.ev, ...(savedCare.ev || {}) },
    photo: { ...defaults.photo, ...(savedCare.photo || {}) },
  };

  const mergedTravelers = (parsed.travelers || base.travelers).map((t) => ({
    uid: null,
    email: '',
    photoURL: '',
    passportExpiry: '',
    ktn: '',
    seatPref: 'Window',
    etaStatus: 'Not Applied',
    ...t,
  }));

  const mergedCities = (parsed.cities || base.cities).map((c) => {
    if (c.coords && typeof c.coords.lat === 'number') return c;
    const key = c.city || c.name;
    return {
      ...c,
      coords: LOCATION_COORDS[key] || LOCATION_COORDS[c.hotelId] || LOCATION_COORDS.Edinburgh,
    };
  });

  const { infantMode: _legacyInfant, votes: _legacyVotes, ...cleanParsed } = parsed;
  return {
    ...base,
    ...cleanParsed,
    destinationId: parsed.destinationId || 'scotland',
    countryContext: parsed.countryContext || 'Scotland',
    regionProfile: {
      ...SCOTLAND_REGION_PROFILE,
      ...(parsed.regionProfile || {}),
    },
    customHotels: Array.isArray(parsed.customHotels) ? parsed.customHotels : [],
    cities: mergedCities,
    budgetCapUSD: Number(parsed.budgetCapUSD) || base.budgetCapUSD,
    travelers: mergedTravelers,
    careAddOns: mergedCareAddOns,
    insuranceInfo: { ...base.insuranceInfo, ...(parsed.insuranceInfo || {}) },
    stopStatuses: { ...(parsed.stopStatuses || {}) },
    memories: { ...(parsed.memories || {}) },
    packingBags: { ...(parsed.packingBags || {}) },
    delayLogs: Array.isArray(parsed.delayLogs) ? parsed.delayLogs : [],
    activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
  };
};

function RoamlyMain() {
  const [loadedFromShare, setLoadedFromShare] = useState(false);

  const [state, setState] = useState(() => {
    const shared = readSharedTripFromHash();
    if (shared) {
      setTimeout(() => setLoadedFromShare(true), 0);
      return hydrateSavedState(shared);
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return hydrateSavedState(JSON.parse(saved));
    } catch (_err) {
      // ignore corrupted storage
    }
    return createInitialState(null, null);
  });

  // Auth, Portable Profile & Real-Time Cloud Sync State (v35.7)
  const [authResolved, setAuthResolved] = useState(false);
  const [cloudUser, setCloudUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [activeCloudTripId, setActiveCloudTripId] = useState(() => {
    try {
      return localStorage.getItem(CLOUD_TRIP_KEY) || null;
    } catch (_err) {
      return null;
    }
  });
  const [cloudMeta, setCloudMeta] = useState({ collaborators: [], lastEditedBy: null });
  const [myCloudTrips, setMyCloudTrips] = useState([]);
  const [syncStatus, setSyncStatus] = useState('Local');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [tripSwitcherOpen, setTripSwitcherOpen] = useState(false);
  const [pendingInviteCode, setPendingInviteCode] = useState(() =>
    readCloudTripCodeFromUrl()
  );

  const suppressNextCloudPushRef = useRef(false);
  const lastAuthedUidRef = useRef(null);
  const toastTimerRef = useRef(null);
  const switcherRef = useRef(null);

  useEffect(() => {
    if (!tripSwitcherOpen) return undefined;
    const onDocClick = (e) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target)) {
        setTripSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [tripSwitcherOpen]);

  // Night-Flight Dark Mode
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(DARK_MODE_KEY) === 'true';
    } catch (_err) {
      return false;
    }
  });

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('rp-dark', darkMode);
      localStorage.setItem(DARK_MODE_KEY, String(darkMode));
    } catch (_err) {
      // ignore storage/DOM errors
    }
  }, [darkMode]);

  const [lastSavedAt, setLastSavedAt] = useState('just now');
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      );
    } catch (_err) {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      if (activeCloudTripId) localStorage.setItem(CLOUD_TRIP_KEY, activeCloudTripId);
      else localStorage.removeItem(CLOUD_TRIP_KEY);
    } catch (_err) {
      // ignore storage errors
    }
  }, [activeCloudTripId]);

  const [liveSync, setLiveSync] = useState({
    syncing: false,
    fxLive: false,
    fxDate: 'Built-in baseline',
    weatherLive: false,
    syncedAt: null,
    fxTick: 0,
  });

  const care = state.careAddOns || {};
  const activeAddOnsCount = Object.values(care).filter((c) => c?.enabled).length;

  // Navigation & Live Controls
  const [activeTab, setActiveTab] = useState('itinerary');
  const [hubSubTab, setHubSubTab] = useState('accounts');
  const [selectedDayId, setSelectedDayId] = useState(() => state.days[0]?.id || 'd1');
  const [liveMode, setLiveMode] = useState(false);
  const [toast, setToast] = useState(null);
  const [bookingQueue, setBookingQueue] = useState([]);

  useEffect(() => {
    if (state.days.length > 0 && !state.days.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(state.days[0].id);
    }
  }, [state.days, selectedDayId]);

  // Highlight, AI Route Optimization & Undo Buffers
  const [highlightedStopId, setHighlightedStopId] = useState(null);
  const [highlightedWalletId, setHighlightedWalletId] = useState(null);
  const [rainUndo, setRainUndo] = useState(null);
  const [jetLagUndo, setJetLagUndo] = useState(null);
  const [dominoUndo, setDominoUndo] = useState(null);
  const [dominoAlert, setDominoAlert] = useState(null);
  const [tripRouteUndo, setTripRouteUndo] = useState(null);
  const [tripRouteBanner, setTripRouteBanner] = useState(null);
  const [dayRouteUndo, setDayRouteUndo] = useState(null);
  const [dayRouteBanner, setDayRouteBanner] = useState(null);

  // Modals
  const [airportNavOpen, setAirportNavOpen] = useState(false);
  const [hubEditModal, setHubEditModal] = useState(null);
  const [hotelSwapCityId, setHotelSwapCityId] = useState(null);
  const [partnerModal, setPartnerModal] = useState(null);
  const [customPartnerOpen, setCustomPartnerOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [addStopOpen, setAddStopOpen] = useState(false);
  const [splitModal, setSplitModal] = useState(null);
  const [quizModal, setQuizModal] = useState(null);
  const [travelerEditModal, setTravelerEditModal] = useState(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);

  const [emergencyVaultOpen, setEmergencyVaultOpen] = useState(false);
  const [chefCardOpen, setChefCardOpen] = useState(false);
  const [flightDelayOpen, setFlightDelayOpen] = useState(false);
  const [tipFxOpen, setTipFxOpen] = useState(false);
  const [serendipityDayId, setSerendipityDayId] = useState(null);
  const [tripWrappedOpen, setTripWrappedOpen] = useState(false);
  const [healthModalOpen, setHealthModalOpen] = useState(false);

  const actorName =
    userProfile?.name || cloudUser?.displayName || state.travelers?.[0]?.name || 'Traveler';

  const appendActivity = useCallback(
    (prev, text) => {
      const entry = {
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        at: new Date().toISOString(),
        by: actorName,
        text,
      };
      return [entry, ...(prev.activityLog || [])].slice(0, 30);
    },
    [actorName]
  );

  const showToast = useCallback((msg, undoOpts = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const payload = undoOpts ? { msg, ...undoOpts } : { msg };
    setToast(payload);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, undoOpts ? 5200 : 3400);
  }, []);

  // Show Guest AI Optimization Prompt ONLY after auth finishes checking and user is truly a guest!
  useEffect(() => {
    if (!authResolved || cloudUser || pendingInviteCode) return;
    try {
      const alreadyDismissed =
        sessionStorage.getItem(GUEST_PROMPT_SESSION_KEY) === 'true';
      if (!alreadyDismissed) {
        const timer = setTimeout(() => setGuestPromptOpen(true), 450);
        return () => clearTimeout(timer);
      }
    } catch (_err) {
      // ignore storage errors
    }
    return undefined;
  }, [authResolved, cloudUser, pendingInviteCode]);

  const dismissGuestPrompt = () => {
    setGuestPromptOpen(false);
    try {
      sessionStorage.setItem(GUEST_PROMPT_SESSION_KEY, 'true');
    } catch (_err) {
      // ignore
    }
  };

  /**
   * Initializes a signed-in user's Portable Traveler Profile & Cloud Workspace:
   * - Fetches users/{uid} (portable profile + saved trips).
   * - If the profile hasn't taken the quiz yet (new OR existing account without a profile),
   *   automatically launches the Welcome Onboarding Quiz!
   * - Otherwise loads their latest cloud trip (or clean slate inheriting their portable profile).
   */
  const initializeWorkspaceForSignedInUser = useCallback(
    async (user) => {
      if (!user) return;
      try {
        const profileInfo = await fetchUserProfileOnce(user.uid);
        const existingProfile = profileInfo.travelerProfile || null;
        setUserProfile(existingProfile);

        // If joining via an invite link, let the invite effect load the invited trip first,
        // while still launching the onboarding quiz if they don't have a profile yet!
        if (pendingInviteCode) {
          if (!profileInfo.onboardingCompleted) {
            setAccountModalOpen(false);
            setQuizModal({
              traveler: null,
              user,
              isOnboarding: true,
              isAccountProfile: true,
            });
          }
          return;
        }

        const trips = profileInfo.trips || [];
        const preferredTripId =
          activeCloudTripId && trips.some((t) => t.tripId === activeCloudTripId)
            ? activeCloudTripId
            : trips[0]?.tripId || null;

        if (preferredTripId) {
          const res = await joinSharedCloudTrip(user, preferredTripId, existingProfile);
          suppressNextCloudPushRef.current = true;
          if (res.tripData) setState(hydrateSavedState(res.tripData));
          setActiveCloudTripId(res.tripId);
          setCloudMeta({
            collaborators: res.collaborators || [],
            lastEditedBy: res.lastEditedBy || null,
          });
          setSyncStatus('Synced');
          setLastSyncedAt(new Date().toISOString());

          if (!profileInfo.onboardingCompleted) {
            setAccountModalOpen(false);
            setQuizModal({
              traveler: null,
              user,
              isOnboarding: true,
              isAccountProfile: true,
            });
            showToast(
              `Welcome back, ${user.displayName.split(' ')[0]}! Let's build your Portable Traveler Profile.`
            );
          } else {
            showToast(`Welcome back, ${(existingProfile?.name || user.displayName).split(' ')[0]}!`);
          }
        } else {
          // Fresh workspace inheriting their portable profile (if any)
          suppressNextCloudPushRef.current = true;
          const clean = createBlankScotlandState(user, existingProfile);
          setState(clean);
          setActiveCloudTripId(null);
          setCloudMeta({ collaborators: [], lastEditedBy: null });
          setSelectedDayId(clean.days[0]?.id || 'd1');
          setSyncStatus('Local');

          if (!profileInfo.onboardingCompleted) {
            setAccountModalOpen(false);
            setQuizModal({
              traveler: null,
              user,
              isOnboarding: true,
              isAccountProfile: true,
            });
          } else {
            showToast(
              `Welcome, ${(existingProfile?.name || user.displayName).split(' ')[0]}! Fresh Scotland trip ready with your Traveler Profile.`
            );
          }
        }
      } catch (_err) {
        // fallback gracefully if offline
      }
    },
    [activeCloudTripId, pendingInviteCode, showToast]
  );

  // 1. Subscribe to Firebase Auth
  useEffect(() => {
    return subscribeToAuth((user) => {
      setCloudUser(user);
      setAuthResolved(true);
      if (!user) {
        lastAuthedUidRef.current = null;
        setUserProfile(null);
        setMyCloudTrips([]);
        setSyncStatus('Local');
        return;
      }
      setGuestPromptOpen(false);
      if (lastAuthedUidRef.current !== user.uid) {
        lastAuthedUidRef.current = user.uid;
        initializeWorkspaceForSignedInUser(user);
      }
    });
  }, [initializeWorkspaceForSignedInUser]);

  // 2. Subscribe to signed-in user's Cloud Trips list
  useEffect(() => {
    if (!cloudUser?.uid) return undefined;
    return subscribeToUserTrips(cloudUser.uid, (trips) => {
      setMyCloudTrips(trips);
    });
  }, [cloudUser?.uid]);

  // 3. Auto-handle `?trip=ROAM-XXXX-XXXX` invite links (auto-connects Portable Profile!)
  useEffect(() => {
    if (!pendingInviteCode) return;
    if (!cloudUser) {
      setGuestPromptOpen(false);
      setAccountModalOpen(true);
      showToast(`Sign in to join shared trip ${pendingInviteCode}!`);
      return;
    }
    let cancelled = false;
    setAuthBusy(true);
    fetchUserProfileOnce(cloudUser.uid)
      .then((info) => {
        const prof = info.travelerProfile || userProfile || null;
        if (prof && !userProfile) setUserProfile(prof);
        return joinSharedCloudTrip(cloudUser, pendingInviteCode, prof).then((res) => ({
          res,
          onboardingCompleted: info.onboardingCompleted,
        }));
      })
      .then(({ res, onboardingCompleted }) => {
        if (cancelled) return;
        suppressNextCloudPushRef.current = true;
        if (res.tripData) setState(hydrateSavedState(res.tripData));
        setActiveCloudTripId(res.tripId);
        setCloudMeta({
          collaborators: res.collaborators || [],
          lastEditedBy: res.lastEditedBy || null,
        });
        setSyncStatus('Synced');
        setLastSyncedAt(new Date().toISOString());
        setPendingInviteCode(null);
        safeTrack('cloud_trip_joined', { via: 'invite_link' });
        try {
          window.history.replaceState(null, '', window.location.pathname);
        } catch (_err) {
          // ignore sandboxed history
        }

        if (!onboardingCompleted) {
          setAccountModalOpen(false);
          setQuizModal({
            traveler: null,
            user: cloudUser,
            isOnboarding: true,
            isAccountProfile: true,
          });
          showToast(
            `Joined ${res.tripId}! Complete your Traveler Profile quiz to connect it to this group.`
          );
        } else {
          showToast(
            res.profileConnectedMode === 'added'
              ? `Joined ${res.tripId} & connected your Traveler Profile to the group!`
              : `Joined shared cloud trip ${res.tripId}!`
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err?.message || 'Could not join shared trip.');
          setPendingInviteCode(null);
        }
      })
      .finally(() => {
        if (!cancelled) setAuthBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pendingInviteCode, cloudUser, userProfile, showToast]);

  // 4. Subscribe to live real-time changes on the active shared cloud trip
  useEffect(() => {
    if (!cloudUser || !activeCloudTripId) return undefined;
    setSyncStatus('Live');
    return subscribeToSharedTrip(
      activeCloudTripId,
      (payload) => {
        setCloudMeta({
          collaborators: payload.collaborators || [],
          lastEditedBy: payload.lastEditedBy || null,
        });
        if (payload.updatedAt) setLastSyncedAt(payload.updatedAt);
        if (!payload.isFromSelf && payload.tripData) {
          suppressNextCloudPushRef.current = true;
          setState(hydrateSavedState(payload.tripData));
          setSyncStatus('Live');
          if (payload.lastEditedBy?.name) {
            showToast(`Live update from ${payload.lastEditedBy.name}`);
          }
        }
      },
      () => {
        setSyncStatus('Offline');
      }
    );
  }, [cloudUser, activeCloudTripId, showToast]);

  // 5. Debounced push of local edits to Cloud Firestore
  useEffect(() => {
    if (!cloudUser || !activeCloudTripId) return undefined;
    if (suppressNextCloudPushRef.current) {
      suppressNextCloudPushRef.current = false;
      return undefined;
    }
    setSyncStatus('Saving...');
    const timer = setTimeout(() => {
      pushCloudTripUpdate(activeCloudTripId, cloudUser, state)
        .then(() => {
          setSyncStatus('Synced');
          setLastSyncedAt(new Date().toISOString());
        })
        .catch(() => setSyncStatus('Offline'));
    }, 650);
    return () => clearTimeout(timer);
  }, [state, cloudUser, activeCloudTripId]);

  // Auth & Portable Profile Handlers
  const handleSignInGoogle = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogleAccount();
      setAccountModalOpen(false);
      safeTrack('sign_in', { method: 'google' });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignInEmail = async (email, password) => {
    setAuthBusy(true);
    try {
      await signInWithEmailAccount(email, password);
      setAccountModalOpen(false);
      safeTrack('sign_in', { method: 'email' });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignUpEmail = async (name, email, password) => {
    setAuthBusy(true);
    try {
      await signUpWithEmailAccount(name, email, password);
      setAccountModalOpen(false);
      safeTrack('sign_in', { method: 'signup' });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetPassword = async (email) => {
    setAuthBusy(true);
    try {
      await sendEmailPasswordReset(email);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    lastAuthedUidRef.current = null;
    setUserProfile(null);
    setActiveCloudTripId(null);
    setCloudMeta({ collaborators: [], lastEditedBy: null });
    const clean = createBlankScotlandState(null, null);
    setState(clean);
    setSelectedDayId(clean.days[0]?.id || 'd1');
    setSyncStatus('Local');
    setLastSyncedAt(null);
    showToast('Signed out & refreshed to a clean local Scotland slate');
  };

  // Connect Portable Profile directly into the currently open itinerary
  const handleConnectProfileToCurrentTrip = useCallback(
    (profileOverride = null) => {
      const prof = profileOverride || userProfile;
      if (!prof || !cloudUser) return;
      setState((prev) => {
        const merged = connectProfileToTripTravelers(
          prev.travelers,
          cloudUser,
          prof,
          prev.isCleanSlate ? 'Lead Planner' : 'Co-Traveler'
        );
        if (!merged.changed) return prev;
        const firstName = (prof.name || cloudUser.displayName || 'My').split(' ')[0];
        const nextTitle =
          prev.isCleanSlate && prev.tripTitle === 'My Scotland Trip'
            ? `${firstName}'s Scotland Trip`
            : prev.tripTitle;
        return {
          ...prev,
          tripTitle: nextTitle,
          travelers: merged.travelers,
          activityLog: appendActivity(
            prev,
            merged.mode === 'added'
              ? 'connected their portable Traveler Profile to this itinerary'
              : 'synced their portable Traveler Profile'
          ),
        };
      });
      showToast('Connected your portable Traveler Profile to this itinerary!');
    },
    [userProfile, cloudUser, appendActivity, showToast]
  );

  const handleImportPortableProfile = async (decodedProfile) => {
    if (!cloudUser) return;
    setAuthBusy(true);
    try {
      const saved = await saveUserTravelerProfile(cloudUser, decodedProfile);
      setUserProfile(saved);
      handleConnectProfileToCurrentTrip(saved);
      safeTrack('portable_profile_imported');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateCloudTrip = async () => {
    if (!cloudUser) return;
    setAuthBusy(true);
    try {
      const tripId = await createSharedCloudTrip(cloudUser, state);
      setActiveCloudTripId(tripId);
      setSyncStatus('Synced');
      setLastSyncedAt(new Date().toISOString());
      safeTrack('cloud_trip_created');
      showToast(`Saved to Cloud! Invite Code: ${tripId}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleJoinCloudTrip = async (code) => {
    if (!cloudUser) return;
    setAuthBusy(true);
    try {
      const res = await joinSharedCloudTrip(cloudUser, code, userProfile);
      suppressNextCloudPushRef.current = true;
      if (res.tripData) setState(hydrateSavedState(res.tripData));
      setActiveCloudTripId(res.tripId);
      setCloudMeta({
        collaborators: res.collaborators || [],
        lastEditedBy: res.lastEditedBy || null,
      });
      setSyncStatus('Synced');
      setLastSyncedAt(new Date().toISOString());
      safeTrack('cloud_trip_joined', { via: 'code_or_switch' });
      showToast(
        res.profileConnectedMode === 'added'
          ? `Joined ${res.tripId} & connected your Traveler Profile!`
          : `Opened shared trip ${res.tripId}!`
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForceSyncNow = async () => {
    if (!cloudUser || !activeCloudTripId) return;
    setSyncStatus('Saving...');
    await pushCloudTripUpdate(activeCloudTripId, cloudUser, state);
    setSyncStatus('Synced');
    setLastSyncedAt(new Date().toISOString());
    safeTrack('cloud_sync_manual');
    showToast('Forced immediate cloud sync — all changes saved!');
  };

  const handleLeaveCloudTrip = () => {
    setActiveCloudTripId(null);
    setCloudMeta({ collaborators: [], lastEditedBy: null });
    setSyncStatus('Local');
    showToast('Disconnected from live sync — editing local copy');
  };

  const handleRenameCloudTrip = async (tripId, newTitle) => {
    if (!cloudUser) return;
    setAuthBusy(true);
    try {
      const clean = await renameSharedCloudTrip(tripId, cloudUser, newTitle);
      if (tripId === activeCloudTripId) {
        suppressNextCloudPushRef.current = true;
        setState((prev) => ({ ...prev, tripTitle: clean }));
      }
      showToast(`Renamed trip to "${clean}"`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDuplicateCloudTrip = async (sourceTripId) => {
    if (!cloudUser) {
      setState((prev) => ({
        ...prev,
        tripTitle: `${prev.tripTitle} (Plan B)`,
      }));
      showToast('Created local Plan B copy of your trip!');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await duplicateSharedCloudTrip(
        cloudUser,
        sourceTripId,
        sourceTripId === activeCloudTripId || !sourceTripId ? state : null
      );
      suppressNextCloudPushRef.current = true;
      setState(hydrateSavedState(res.tripData));
      setActiveCloudTripId(res.tripId);
      setSyncStatus('Synced');
      setLastSyncedAt(new Date().toISOString());
      showToast(`Duplicated trip (${res.tripId})!`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDeleteCloudTrip = async (tripId) => {
    if (!cloudUser) return;
    setAuthBusy(true);
    try {
      await deleteSharedCloudTrip(cloudUser, tripId);
      if (tripId === activeCloudTripId) {
        setActiveCloudTripId(null);
        setCloudMeta({ collaborators: [], lastEditedBy: null });
        const clean = createBlankScotlandState(cloudUser, userProfile);
        setState(clean);
        setSelectedDayId(clean.days[0]?.id || 'd1');
        setSyncStatus('Local');
      }
      showToast(`Deleted cloud trip ${tripId}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartCleanSlate = () => {
    setActiveCloudTripId(null);
    setCloudMeta({ collaborators: [], lastEditedBy: null });
    setSyncStatus('Local');
    const clean = createBlankScotlandState(cloudUser, userProfile);
    setState(clean);
    setSelectedDayId(clean.days[0]?.id || 'd1');
    setTripRouteBanner(null);
    setDayRouteBanner(null);
    setTripSwitcherOpen(false);
    safeTrack('new_clean_slate_trip');
    showToast(
      userProfile
        ? 'Started a clean Scotland trip pre-loaded with your Traveler Profile!'
        : 'Started a clean Scotland canvas! Save to Cloud whenever ready.'
    );
  };

  const handleLoadScotlandDemo = () => {
    setActiveCloudTripId(null);
    setCloudMeta({ collaborators: [], lastEditedBy: null });
    setSyncStatus('Local');
    const demo = createDemoScotlandState();
    setState(demo);
    setSelectedDayId('d2');
    setTripRouteBanner(null);
    setDayRouteBanner(null);
    setTripSwitcherOpen(false);
    safeTrack('load_sample_demo');
    showToast('Loaded Sample Scotland Highlands & Skye Demo!');
  };

  const handleAddCustomHotel = (cityId, customHotel, confirmationCode = '') => {
    setState((prev) => {
      const nextCustomHotels = [customHotel, ...(prev.customHotels || [])];
      const nextCities = prev.cities.map((c) =>
        c.id === cityId ? { ...c, hotelId: customHotel.id, payMode: 'cash' } : c
      );
      const cityObj = prev.cities.find((c) => c.id === cityId);
      const nextWallet = confirmationCode
        ? [
            {
              id: `w_stay_${Date.now()}`,
              title: `${customHotel.name} (${cityObj?.nights || 1} Nights · ${
                customHotel.loyaltyProgram
              })`,
              provider: customHotel.loyaltyProgram || 'Direct Stay',
              code: confirmationCode,
              status: 'Confirmed',
              costUSD: (customHotel.nightlyUSD || 0) * (cityObj?.nights || 1),
            },
            ...(prev.wallet || []),
          ]
        : prev.wallet;

      const nextDays = prev.days.map((d) =>
        d.cityId === cityId
          ? {
              ...d,
              stops: d.stops.map((s) =>
                s.anchor === 'checkin'
                  ? { ...s, title: `Check-In (${customHotel.name})` }
                  : s.anchor === 'luggage'
                  ? { ...s, title: `Luggage Drop at ${customHotel.name}` }
                  : s
              ),
            }
          : d
      );

      return {
        ...prev,
        customHotels: nextCustomHotels,
        cities: nextCities,
        wallet: nextWallet,
        days: nextDays,
        activityLog: appendActivity(
          prev,
          `added custom stay "${customHotel.name}" (${customHotel.loyaltyProgram})`
        ),
      };
    });
    safeTrack('custom_stay_added', { platform: customHotel.loyaltyProgram || 'Direct' });
    showToast(
      confirmationCode
        ? `Assigned "${customHotel.name}" & saved code ${confirmationCode} to Wallet!`
        : `Assigned custom stay "${customHotel.name}"!`
    );
  };

  useEffect(() => {
    if (loadedFromShare) {
      showToast('Loaded shared trip from link! Your edits auto-save locally.');
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch (_err) {
        // ignore sandboxed history restrictions
      }
      setLoadedFromShare(false);
    }
  }, [loadedFromShare, showToast]);

  const healthAlerts = useMemo(() => computeTripHealthAlerts(state), [state]);

  const syncLiveData = useCallback(
    async (silent = false) => {
      setLiveSync((prev) => ({ ...prev, syncing: true }));
      const cityInputs = (state.days || []).map((d) => {
        const cityObj = (state.cities || []).find((c) => c.id === d.cityId);
        return { name: d.city, coords: cityObj?.coords || null };
      });
      const [fxRes, weatherRes] = await Promise.all([
        fetchLiveFxRates(),
        fetchLiveCityWeather(cityInputs),
      ]);

      if (weatherRes.live) {
        setState((prev) => ({
          ...prev,
          days: prev.days.map((d, idx) => {
            const forecastList = weatherRes.byCity[d.city];
            const picked = forecastList?.[idx % (forecastList?.length || 1)];
            if (!picked) return d;
            return {
              ...d,
              weather: {
                condition: picked.condition,
                tempF: picked.tempF,
                rainChance: picked.rainChance,
              },
            };
          }),
        }));
      }

      setLiveSync({
        syncing: false,
        fxLive: fxRes.live,
        fxDate: fxRes.date,
        weatherLive: weatherRes.live,
        syncedAt: weatherRes.syncedAt,
        fxTick: Date.now(),
      });

      if (!silent) {
        if (fxRes.live && weatherRes.live) {
          showToast('Synced live 8-currency ECB FX rates & Open-Meteo weather!');
        } else if (fxRes.live) {
          showToast('Synced live ECB FX rates (weather using seasonal baseline).');
        } else if (weatherRes.live) {
          showToast('Synced live Open-Meteo weather (FX using baseline rates).');
        } else {
          showToast('Offline mode — using built-in seasonal weather & baseline FX.');
        }
      }
    },
    [state.days, state.cities, showToast]
  );

  useEffect(() => {
    fetchLiveFxRates().then((fxRes) => {
      if (fxRes.live) {
        setLiveSync((prev) => ({
          ...prev,
          fxLive: true,
          fxDate: fxRes.date,
          fxTick: Date.now(),
        }));
      }
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((o) => !o);
        setFabOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateDayStops = (dayId, updater, activityText = null) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId ? { ...d, stops: sortByStartMins(updater(d.stops, d)) } : d
      ),
      activityLog: activityText ? appendActivity(prev, activityText) : prev.activityLog,
    }));
  };

  const handleCopyShareLink = () => {
    try {
      const url = activeCloudTripId
        ? buildCloudInviteUrl(activeCloudTripId)
        : buildShareableTripUrl(state);
      navigator.clipboard?.writeText(url);
      safeTrack('share_link_copied', { type: activeCloudTripId ? 'cloud' : 'static' });
      showToast(
        activeCloudTripId
          ? `Copied Live Cloud Invite Link (${activeCloudTripId})!`
          : 'Copied Shareable Trip Link to clipboard!'
      );
    } catch (_err) {
      showToast('Could not copy link — try JSON Backup instead.');
    }
  };

  // Unified Actions Object passed to all Tabs
  const actions = {
    rainUndo,
    jetLagUndo,
    dominoUndo,
    dominoAlert,
    tripRouteUndo,
    tripRouteBanner,
    dayRouteUndo,
    dayRouteBanner,
    trackEvent: safeTrack,

    linkAccountToTraveler: (travelerId) => {
      if (!cloudUser) return;
      setState((prev) => ({
        ...prev,
        travelers: prev.travelers.map((t) =>
          t.id === travelerId
            ? {
                ...t,
                ...(userProfile || {}),
                uid: cloudUser.uid,
                email: cloudUser.email,
                photoURL: cloudUser.photoURL || '',
                name:
                  userProfile?.name ||
                  (t.name === 'Lead Traveler' ? cloudUser.displayName : t.name),
              }
            : t
        ),
        activityLog: appendActivity(prev, 'linked their account to a traveler profile'),
      }));
      showToast(`Linked ${userProfile?.name || cloudUser.displayName}'s profile!`);
    },
    addSignedInUserAsTraveler: () => {
      if (!cloudUser) return;
      if (userProfile) {
        handleConnectProfileToCurrentTrip(userProfile);
        return;
      }
      setState((prev) => {
        if (prev.travelers.some((t) => t.uid === cloudUser.uid)) return prev;
        const newTraveler = {
          id: `t_${cloudUser.uid.slice(0, 8)}_${Date.now().toString().slice(-3)}`,
          uid: cloudUser.uid,
          email: cloudUser.email,
          photoURL: cloudUser.photoURL || '',
          name: cloudUser.displayName,
          role: 'Co-Traveler',
          pace: 'Balanced',
          rhythm: 'Mid-Morning',
          budgetTier: 'Upscale',
          interests: ['History', 'Views', 'Foodie'],
          foodGenres: ['Scottish', 'Coffee'],
          dietary: ['No Restrictions'],
          styleSummary: 'Collaborating live on this trip.',
          passportExpiry: '',
          ktn: '',
          seatPref: 'Window',
          etaStatus: 'Not Applied',
        };
        return {
          ...prev,
          travelers: [...prev.travelers, newTraveler],
          activityLog: appendActivity(prev, 'joined the traveler roster'),
        };
      });
      showToast(`Added ${cloudUser.displayName} to your traveler roster!`);
    },

    optimizeTripRoute: () => {
      const res = optimizeTripRouteOrder(state);
      safeTrack('ai_optimize_route', { savedMiles: res.savedMiles, changed: res.changed });
      if (!res.changed) {
        setTripRouteBanner({
          alreadyOptimal: true,
          beforeMiles: res.beforeMiles,
          afterMiles: res.afterMiles,
          savedMiles: 0,
          savedMins: 0,
          routeNames: res.routeNames,
        });
        showToast(
          `Your route loop (${res.afterMiles} mi) is already geographically optimal!`
        );
        return;
      }
      setTripRouteUndo({ prevCities: state.cities, prevDays: state.days });
      setState((prev) => ({
        ...prev,
        cities: res.nextCities,
        days: res.nextDays,
        activityLog: appendActivity(
          prev,
          `AI-optimized trip route (saved ${res.savedMiles} mi)`
        ),
      }));
      setTripRouteBanner({
        alreadyOptimal: false,
        beforeMiles: res.beforeMiles,
        afterMiles: res.afterMiles,
        savedMiles: res.savedMiles,
        savedMins: res.savedMins,
        routeNames: res.routeNames,
      });
      showToast(
        `AI Optimized Trip Loop — saved ${res.savedMiles} mi (~${res.savedMins} mins driving)!`
      );
    },
    undoTripRouteOptimize: () => {
      if (!tripRouteUndo) return;
      setState((prev) => ({
        ...prev,
        cities: tripRouteUndo.prevCities,
        days: tripRouteUndo.prevDays,
      }));
      setTripRouteUndo(null);
      setTripRouteBanner(null);
      showToast('Restored previous city route order');
    },
    clearTripRouteBanner: () => setTripRouteBanner(null),

    optimizeDayRoute: (dayId) => {
      const day = state.days.find((d) => d.id === dayId);
      if (!day) return;
      const res = optimizeDayRoute(day, state);
      safeTrack('ai_optimize_day', {
        savedMiles: res.savedMiles,
        fixedConflicts: res.fixedConflictsCount,
      });
      if (!res.changed) {
        setDayRouteBanner({
          dayId,
          alreadyOptimal: true,
          beforeMiles: res.beforeMiles,
          afterMiles: res.afterMiles,
          savedMiles: 0,
          savedMins: 0,
          fixedConflictsCount: 0,
        });
        showToast(`Day ${day.dayNum} stops are already in optimal spatial & timing order!`);
        return;
      }
      setDayRouteUndo({ dayId, prevStops: day.stops });
      updateDayStops(
        dayId,
        () => res.nextStops,
        `AI-optimized Day ${day.dayNum} (${day.city}) route`
      );
      setDayRouteBanner({
        dayId,
        alreadyOptimal: false,
        beforeMiles: res.beforeMiles,
        afterMiles: res.afterMiles,
        savedMiles: res.savedMiles,
        savedMins: res.savedMins,
        fixedConflictsCount: res.fixedConflictsCount,
      });
      const highlights = [];
      if (res.savedMiles > 0) highlights.push(`saved ${res.savedMiles} mi`);
      if (res.savedMins > 0) highlights.push(`${res.savedMins}m transit`);
      if (res.fixedConflictsCount > 0) {
        highlights.push(`fixed ${res.fixedConflictsCount} schedule conflict(s)`);
      }
      showToast(
        `AI Optimized Day ${day.dayNum}${
          highlights.length ? ` (${highlights.join(' · ')})` : ' stop order & timing'
        }!`
      );
    },
    undoDayRouteOptimize: () => {
      if (!dayRouteUndo) return;
      updateDayStops(dayRouteUndo.dayId, () => dayRouteUndo.prevStops);
      setDayRouteUndo(null);
      setDayRouteBanner(null);
      showToast('Restored previous day stop order');
    },
    clearDayRouteBanner: () => setDayRouteBanner(null),

    // Modals & Tool Launchers
    openAccountModal: () => setAccountModalOpen(true),
    openAirportNav: () => setAirportNavOpen(true),
    openHubEdit: (kind) =>
      setHubEditModal({
        kind,
        draft: kind === 'arrival' ? state.arrivalHub : state.departureHub,
      }),
    openHotelSwap: (cityId) => setHotelSwapCityId(cityId),
    openPartnerModal: (partner) => setPartnerModal(partner),
    openCustomPartnerModal: () => setCustomPartnerOpen(true),
    openBackupModal: () => setBackupOpen(true),
    openCheckoutModal: () => setCheckoutOpen(true),
    openAddStopModal: () => setAddStopOpen(true),
    openSplitModal: (dayId, stop) => setSplitModal({ dayId, stop }),
    openQuizModal: (traveler) =>
      setQuizModal({
        traveler,
        user: cloudUser,
        isAccountProfile: Boolean(cloudUser && traveler?.uid === cloudUser.uid),
      }),
    openTravelerEditModal: (traveler) => setTravelerEditModal({ traveler }),
    openQuickExpense: () => setQuickExpenseOpen(true),
    openEmergencyVault: () => setEmergencyVaultOpen(true),
    openChefAllergyCard: () => setChefCardOpen(true),
    openFlightDelayShield: () => setFlightDelayOpen(true),
    openTipFxCalc: () => setTipFxOpen(true),
    openSerendipityModal: (dayId) => setSerendipityDayId(dayId || selectedDayId),
    openTripWrapped: () => setTripWrappedOpen(true),
    copyShareLink: handleCopyShareLink,
    syncLiveData: () => syncLiveData(false),
    selectDayAndGoItinerary: (dayId) => {
      setSelectedDayId(dayId);
      setActiveTab('itinerary');
    },
    goToCareAddOns: () => {
      setActiveTab('group');
      showToast('Toggle any of the 6 Optional Plug-In Add-Ons in the Care Dock');
    },

    updateBudgetCap: (capUSD) => {
      setState((prev) => ({ ...prev, budgetCapUSD: Number(capUSD) || 4500 }));
      showToast(`Updated Target Budget Cap to $${Number(capUSD).toLocaleString()}`);
    },

    updateTravelerDocs: (travelerId, patch) => {
      setState((prev) => ({
        ...prev,
        travelers: prev.travelers.map((t) =>
          t.id === travelerId ? { ...t, ...patch } : t
        ),
      }));
    },

    setPackingBag: (itemId, bagName) => {
      setState((prev) => ({
        ...prev,
        packingBags: { ...(prev.packingBags || {}), [itemId]: bagName },
      }));
      showToast(`Assigned item to ${bagName}`);
    },

    resetPackingChecks: () => {
      const prevChecked = { ...(state.packingChecked || {}) };
      setState((prev) => ({ ...prev, packingChecked: {} }));
      showToast('Cleared all packing checkmarks', {
        undoLabel: 'Undo',
        onUndo: () => {
          setState((prev) => ({ ...prev, packingChecked: prevChecked }));
          showToast('Restored packing checkmarks');
        },
      });
    },

    addDestinationCity: ({
      name,
      nights = 1,
      hotelId = 'h_kimpton',
      coords = null,
      starterStop,
    }) => {
      const cityId = `c_custom_${Date.now()}`;
      const resolvedCoords =
        coords || LOCATION_COORDS[name] || LOCATION_COORDS.Edinburgh;
      setState((prev) => {
        const finaleIdx = prev.cities.findIndex((c) => c.nights === 0);
        const newCity = {
          id: cityId,
          name,
          nights,
          hotelId,
          payMode: 'cash',
          coords: resolvedCoords,
        };
        const nextCities = [...prev.cities];
        if (finaleIdx >= 0) nextCities.splice(finaleIdx, 0, newCity);
        else nextCities.push(newCity);

        const createdDays = Array.from({ length: Math.max(1, nights) }).map((_, i) => ({
          id: `d_${cityId}_${i}_${Date.now()}`,
          dayNum: 1,
          date: prev.startDate,
          cityId,
          city: name,
          weather: { condition: 'partly', tempF: 60, rainChance: 30 },
          stops:
            i === 0 && starterStop
              ? [{ id: `s_start_${Date.now()}`, ...starterStop }]
              : [],
        }));

        const nextDays = [...prev.days];
        if (finaleIdx >= 0) {
          const finaleCityId = prev.cities[finaleIdx].id;
          const finaleDayPos = nextDays.findIndex((d) => d.cityId === finaleCityId);
          if (finaleDayPos >= 0) nextDays.splice(finaleDayPos, 0, ...createdDays);
          else nextDays.push(...createdDays);
        } else {
          nextDays.push(...createdDays);
        }

        const redatedDays = nextDays.map((d, idx) => ({
          ...d,
          dayNum: idx + 1,
          date: addDaysISO(prev.startDate, idx),
        }));

        return {
          ...prev,
          cities: nextCities,
          days: redatedDays,
          activityLog: appendActivity(prev, `added ${name} (${nights} nt) to the route`),
        };
      });
      setTripRouteBanner(null);
      showToast(`Added ${name} (${nights} nt) — click "AI Optimize Route" to place it cleanly!`);
    },

    reorderCity: (cityId, dir) => {
      setState((prev) => {
        const idx = prev.cities.findIndex((c) => c.id === cityId);
        const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
        if (idx < 0 || targetIdx < 0 || targetIdx >= prev.cities.length) return prev;
        if (prev.cities[idx].nights === 0 || prev.cities[targetIdx].nights === 0) return prev;

        const nextCities = [...prev.cities];
        const tmp = nextCities[idx];
        nextCities[idx] = nextCities[targetIdx];
        nextCities[targetIdx] = tmp;

        const orderedDays = [];
        nextCities.forEach((c) => {
          prev.days.forEach((d) => {
            if (d.cityId === c.id) orderedDays.push(d);
          });
        });
        prev.days.forEach((d) => {
          if (!orderedDays.some((od) => od.id === d.id)) orderedDays.push(d);
        });

        const redated = orderedDays.map((d, i) => ({
          ...d,
          dayNum: i + 1,
          date: addDaysISO(prev.startDate, i),
        }));

        return {
          ...prev,
          cities: nextCities,
          days: redated,
          activityLog: appendActivity(prev, 'reordered route cities'),
        };
      });
      setTripRouteBanner(null);
      showToast('Reordered route cities & updated day dates');
    },

    removeCity: (cityId) => {
      const overnight = state.cities.filter((c) => c.nights > 0);
      if (overnight.length <= 1) return;
      const targetCity = state.cities.find((c) => c.id === cityId);
      if (!targetCity || targetCity.nights === 0) return;

      const snapshotCities = state.cities;
      const snapshotDays = state.days;

      setState((prev) => {
        const nextCities = prev.cities.filter((c) => c.id !== cityId);
        const nextDays = prev.days
          .filter((d) => d.cityId !== cityId)
          .map((d, idx) => ({
            ...d,
            dayNum: idx + 1,
            date: addDaysISO(prev.startDate, idx),
          }));

        return {
          ...prev,
          cities: nextCities,
          days: nextDays,
          activityLog: appendActivity(prev, `removed ${targetCity.name} from route`),
        };
      });
      setTripRouteBanner(null);
      showToast(`Removed ${targetCity.name}`, {
        undoLabel: 'Undo',
        onUndo: () => {
          setState((prev) => ({ ...prev, cities: snapshotCities, days: snapshotDays }));
          showToast(`Restored ${targetCity.name}`);
        },
      });
    },

    updateTripMeta: (patch) => {
      setState((prev) => {
        const nextStart = patch.startDate || prev.startDate;
        const nextDays = patch.startDate
          ? prev.days.map((d, idx) => ({
              ...d,
              dayNum: idx + 1,
              date: addDaysISO(nextStart, idx),
            }))
          : prev.days;
        return { ...prev, ...patch, days: nextDays };
      });
      if (patch.startDate) {
        showToast('Shifted all trip dates & recalculated solar + countdown timings!');
      }
    },

    adjustCityNights: (cityId, delta) => {
      setState((prev) => {
        const cityObj = prev.cities.find((c) => c.id === cityId);
        if (!cityObj) return prev;
        const nextNights = Math.max(1, (cityObj.nights || 1) + delta);
        if (nextNights === cityObj.nights) return prev;

        const nextCities = prev.cities.map((c) =>
          c.id === cityId ? { ...c, nights: nextNights } : c
        );

        let nextDays = [...prev.days];
        if (delta > 0) {
          let lastIdx = -1;
          nextDays.forEach((d, idx) => {
            if (d.cityId === cityId) lastIdx = idx;
          });
          const newDay = {
            id: `d_extra_${Date.now()}`,
            dayNum: 1,
            date: prev.startDate,
            cityId,
            city: cityObj.city || cityObj.name,
            weather: { condition: 'partly', tempF: 61, rainChance: 25 },
            stops: [],
          };
          const insertAt = lastIdx >= 0 ? lastIdx + 1 : nextDays.length - 1;
          nextDays.splice(insertAt, 0, newDay);
        } else {
          const cityDayIndices = [];
          nextDays.forEach((d, idx) => {
            if (d.cityId === cityId) cityDayIndices.push(idx);
          });
          if (cityDayIndices.length > 1) {
            nextDays.splice(cityDayIndices[cityDayIndices.length - 1], 1);
          }
        }

        nextDays = nextDays.map((d, idx) => ({
          ...d,
          dayNum: idx + 1,
          date: addDaysISO(prev.startDate, idx),
        }));

        return { ...prev, cities: nextCities, days: nextDays };
      });
      showToast(delta > 0 ? 'Added 1 extra night & day to itinerary' : 'Removed 1 night from city');
    },

    updateCareAddOn: (addonKey, patch) => {
      setState((prev) => {
        const cur = prev.careAddOns?.[addonKey] || {};
        return {
          ...prev,
          careAddOns: {
            ...prev.careAddOns,
            [addonKey]: { ...cur, ...patch },
          },
        };
      });
      if (typeof patch.enabled === 'boolean') {
        if (patch.enabled) safeTrack('enable_care_addon', { addon: addonKey });
        const label = ADDON_LABELS[addonKey] || 'Travel Care Add-On';
        showToast(patch.enabled ? `Enabled ${label}` : `Turned off ${label}`);
      }
    },

    cycleStopStatus: (stopId) => {
      const order = ['booked', 'needs_res', 'flexible'];
      setState((prev) => {
        const cur = prev.stopStatuses?.[stopId] || 'flexible';
        const next = order[(order.indexOf(cur) + 1) % order.length];
        return {
          ...prev,
          stopStatuses: { ...(prev.stopStatuses || {}), [stopId]: next },
        };
      });
    },
    saveStopMemory: (stopId, rating, note) => {
      setState((prev) => ({
        ...prev,
        memories: {
          ...(prev.memories || {}),
          [stopId]: { rating, note },
        },
      }));
    },

    importMagicBooking: (parsed, targetDayId) => {
      safeTrack('magic_paste_import', { category: parsed.category || 'Reservation' });
      const newWalletPass = {
        id: `w_magic_${Date.now()}`,
        title: parsed.title,
        provider: parsed.provider,
        code: parsed.code,
        status: 'Confirmed',
        costUSD: Number(parsed.costUSD) || 0,
      };
      setState((prev) => {
        const nextWallet = [newWalletPass, ...(prev.wallet || [])];
        if (!targetDayId) {
          return {
            ...prev,
            wallet: nextWallet,
            activityLog: appendActivity(prev, `imported ${parsed.code} to Wallet`),
          };
        }
        const newStopId = `s_magic_${Date.now()}`;
        return {
          ...prev,
          wallet: nextWallet,
          stopStatuses: { ...(prev.stopStatuses || {}), [newStopId]: 'booked' },
          activityLog: appendActivity(prev, `imported "${parsed.title}" (${parsed.code})`),
          days: prev.days.map((d) =>
            d.id === targetDayId
              ? {
                  ...d,
                  stops: sortByStartMins([
                    ...d.stops,
                    {
                      id: newStopId,
                      title: parsed.title,
                      startTime: parsed.startTime || '18:30',
                      durationMins: 90,
                      costUSD: Math.round(
                        (Number(parsed.costUSD) || 0) / Math.max(1, prev.travelers.length)
                      ),
                      note: `Imported via Magic Paste (${parsed.provider} · Conf: ${parsed.code})`,
                    },
                  ]),
                }
              : d
          ),
        };
      });
      showToast(
        targetDayId
          ? `Imported ${parsed.code} to Wallet & added to Itinerary!`
          : `Imported ${parsed.code} to Bookings Wallet!`
      );
    },

    toggleCityPayMode: (cityId) => {
      setState((prev) => ({
        ...prev,
        cities: prev.cities.map((c) =>
          c.id === cityId
            ? { ...c, payMode: c.payMode === 'points' ? 'cash' : 'points' }
            : c
        ),
      }));
      showToast('Updated Cash vs. Points redemption mode');
    },
    assignHotelToCity: (cityId, hotelId) => {
      const hotel = getHotelById(hotelId, state);
      const hotelName = hotel?.name || 'selected stay';
      setState((prev) => ({
        ...prev,
        cities: prev.cities.map((c) =>
          c.id === cityId
            ? { ...c, hotelId, payMode: hotel?.pointsPerNight > 0 ? c.payMode : 'cash' }
            : c
        ),
        activityLog: appendActivity(prev, `selected stay: ${hotelName}`),
      }));
      showToast(`Updated stay to ${hotelName}`);
    },

    updateStopDetails: (dayId, stopId, patch) => {
      updateDayStops(dayId, (stops) =>
        stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s))
      );
    },

    fixStopTime: (dayId, stopId, newTime) => {
      updateDayStops(dayId, (stops) =>
        stops.map((s) => (s.id === stopId ? { ...s, startTime: newTime } : s))
      );
      showToast(`Rescheduled stop to ${formatTime12(newTime)}`);
    },

    deleteStop: (dayId, stopId) => {
      const targetDay = state.days.find((d) => d.id === dayId);
      const removed = targetDay?.stops.find((s) => s.id === stopId);
      if (!removed) return;
      const stopName =
        (removed.venueId && VENUES_BY_ID[removed.venueId]?.name) ||
        removed.title ||
        'Stop';

      updateDayStops(
        dayId,
        (stops) => stops.filter((s) => s.id !== stopId),
        `removed "${stopName}" from Day ${targetDay?.dayNum || ''}`
      );
      showToast(`Removed "${stopName}"`, {
        undoLabel: 'Undo',
        onUndo: () => {
          updateDayStops(dayId, (stops) => [...stops, removed]);
          showToast(`Restored "${stopName}"`);
        },
      });
    },

    swapStopVenue: (dayId, stopId, newVenueId) => {
      const v = VENUES_BY_ID[newVenueId];
      if (!v) return;
      updateDayStops(
        dayId,
        (stops) =>
          stops.map((s) =>
            s.id === stopId
              ? { ...s, venueId: v.id, durationMins: v.durationMins, rainSwappedFrom: undefined }
              : s
          ),
        `swapped stop to ${v.name}`
      );
      showToast(`Swapped to ${v.name}`);
    },
    moveStopWithinDay: (dayId, stopId, dir) => {
      setState((prev) => ({
        ...prev,
        days: prev.days.map((d) => {
          if (d.id !== dayId) return d;
          const sorted = sortByStartMins(d.stops);
          const idx = sorted.findIndex((s) => s.id === stopId);
          const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
          if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return d;
          if (sorted[targetIdx].anchor) return d;
          const timeA = sorted[idx].startTime;
          const timeB = sorted[targetIdx].startTime;
          sorted[idx] = { ...sorted[idx], startTime: timeB };
          sorted[targetIdx] = { ...sorted[targetIdx], startTime: timeA };
          return { ...d, stops: sortByStartMins(sorted) };
        }),
      }));
    },
    reorderStopsByDrag: (dayId, draggedStopId, targetStopId) => {
      setState((prev) => ({
        ...prev,
        days: prev.days.map((d) => {
          if (d.id !== dayId) return d;
          const sorted = sortByStartMins(d.stops);
          const a = sorted.find((s) => s.id === draggedStopId);
          const b = sorted.find((s) => s.id === targetStopId);
          if (!a || !b || a.anchor || b.anchor) return d;
          const timeA = a.startTime;
          const timeB = b.startTime;
          return {
            ...d,
            stops: sortByStartMins(
              sorted.map((s) =>
                s.id === draggedStopId
                  ? { ...s, startTime: timeB }
                  : s.id === targetStopId
                  ? { ...s, startTime: timeA }
                  : s
              )
            ),
          };
        }),
      }));
      showToast('Reordered itinerary stops');
    },
    moveStopToDay: (fromDayId, stopId, toDayId) => {
      if (fromDayId === toDayId) return;
      const fromDay = state.days.find((d) => d.id === fromDayId);
      const toDay = state.days.find((d) => d.id === toDayId);
      const moving = fromDay?.stops.find((s) => s.id === stopId);
      if (!moving || moving.anchor || !toDay) return;
      const stopName =
        (moving.venueId && VENUES_BY_ID[moving.venueId]?.name) || moving.title || 'Stop';

      setState((prev) => ({
        ...prev,
        days: prev.days.map((d) => {
          if (d.id === fromDayId) {
            return { ...d, stops: d.stops.filter((s) => s.id !== stopId) };
          }
          if (d.id === toDayId) {
            return { ...d, stops: sortByStartMins([...d.stops, moving]) };
          }
          return d;
        }),
        activityLog: appendActivity(prev, `moved "${stopName}" to Day ${toDay.dayNum}`),
      }));
      setSelectedDayId(toDayId);
      showToast(`Moved stop to Day ${toDay.dayNum} (${toDay.city})`);
    },
    toggleSkipStop: (dayId, stopId) => {
      updateDayStops(dayId, (stops) =>
        stops.map((s) => (s.id === stopId ? { ...s, skipped: !s.skipped } : s))
      );
    },
    shiftStopToGoldenHour: (dayId, stopId, targetTime) => {
      updateDayStops(dayId, (stops) =>
        stops.map((s) => (s.id === stopId ? { ...s, startTime: targetTime } : s))
      );
      showToast(`Timed outdoor stop for Golden Hour (${formatTime12(targetTime)})`);
    },

    addPitStopToDay: (dayId, pitStop) => {
      const targetDay = state.days.find((d) => d.id === dayId);
      if (!targetDay) return;
      const newStop = {
        id: `ps_${pitStop.id}_${Date.now()}`,
        title: `Pit-Stop: ${pitStop.name}`,
        startTime: pitStop.defaultTime || '11:00',
        durationMins: pitStop.durationMins || 25,
        costUSD: 0,
        note: `${pitStop.type} · +${pitStop.detourMins}m detour · ${pitStop.tags.join(' · ')}`,
      };
      updateDayStops(
        dayId,
        (stops) => [...stops, newStop],
        `added pit-stop "${pitStop.name}" to Day ${targetDay.dayNum}`
      );
      showToast(`Added ${pitStop.name} to Day ${targetDay.dayNum}`);
    },

    applyRainSafePlan: (dayId) => {
      const day = state.days.find((d) => d.id === dayId);
      if (!day) return;
      const { nextStops, swappedCount } = buildRainSafeDay(day, state);
      if (swappedCount === 0) {
        showToast('All activities on this day are already rain-safe!');
        return;
      }
      setRainUndo({ dayId, prevStops: day.stops });
      updateDayStops(
        dayId,
        () => nextStops,
        `applied Rain-Safe Plan B on Day ${day.dayNum}`
      );
      showToast(`Rain-Safe Plan B applied (${swappedCount} outdoor stop swapped indoors)`);
    },
    undoRainSafePlan: () => {
      if (!rainUndo) return;
      updateDayStops(rainUndo.dayId, () => rainUndo.prevStops);
      setRainUndo(null);
      showToast('Restored original weather schedule');
    },
    applyJetLagDay1: () => {
      const day1 = state.days.find((d) => d.id === 'd1') || state.days[0];
      if (!day1) return;
      const cityObj = state.cities.find((c) => c.id === day1.cityId);
      const hotel = getHotelById(cityObj?.hotelId, state);
      setJetLagUndo(day1.stops);
      const gentleStops = buildJetLagDay1(day1, state.arrivalHub, hotel, state.careAddOns);
      updateDayStops(day1.id, () => gentleStops, 'applied Day-1 Jet-Lag Gentle Plan');
      setSelectedDayId(day1.id);
      setActiveTab('itinerary');
      showToast('Applied Day-1 Jet-Lag Gentle Plan around hotel check-in');
    },
    undoJetLagDay1: () => {
      if (!jetLagUndo) return;
      const day1Id = state.days[0]?.id || 'd1';
      updateDayStops(day1Id, () => jetLagUndo);
      setJetLagUndo(null);
      showToast('Restored previous Day 1 schedule');
    },

    pinAndOptimizeRest: (dayId) => {
      const day = state.days.find((d) => d.id === dayId);
      if (!day) return;
      const { nextStops, adjustedCount } = optimizeStopsAroundRest(day, state.careAddOns);
      updateDayStops(dayId, () => nextStops);
      showToast(
        adjustedCount > 0
          ? `Pinned Rest/Nap lock & shifted ${adjustedCount} overlapping stop(s)`
          : 'Pinned protected Rest/Nap window to timeline'
      );
    },
    removeRestWindow: (dayId) => {
      updateDayStops(dayId, (stops) =>
        stops.filter((s) => s.anchor !== 'nap' && s.anchor !== 'rest')
      );
      showToast('Removed pinned rest lock');
    },

    applyDominoShift: (dayId, fromIdx, deltaMins) => {
      const day = state.days.find((d) => d.id === dayId);
      if (!day) return;
      setDominoUndo({ dayId, prevStops: day.stops });
      const { nextStops, risks, shiftedCount } = computeDominoRipple(day, fromIdx, deltaMins);
      updateDayStops(dayId, () => nextStops);
      if (risks.length > 0) {
        setDominoAlert({ dayId, risks });
        showToast(`Shifted ${shiftedCount} stops +${deltaMins}m — ${risks.length} risk flagged!`);
      } else {
        setDominoAlert(null);
        showToast(`Rippled ${shiftedCount} downstream stop(s) by +${deltaMins}m`);
      }
    },
    undoDomino: () => {
      if (!dominoUndo) return;
      updateDayStops(dominoUndo.dayId, () => dominoUndo.prevStops);
      setDominoUndo(null);
      setDominoAlert(null);
      showToast('Undid Domino time shift');
    },
    clearDominoAlert: () => setDominoAlert(null),
    resolveDominoRisk: (dayId, risk) => {
      const day = state.days.find((d) => d.id === dayId);
      if (!day) return;
      if (risk.action === 'trim_for_departure') {
        const dep = day.stops.find((s) => s.anchor === 'departure');
        const depStart = dep ? toMins(dep.startTime) : 15 * 60;
        updateDayStops(dayId, (stops) =>
          stops.map((s) =>
            s.id === risk.stopId
              ? { ...s, durationMins: Math.max(30, depStart - 20 - toMins(s.startTime)) }
              : s
          )
        );
      } else if (risk.action === 'push_after_nap') {
        const restBlock = day.stops.find((s) => s.anchor === 'nap' || s.anchor === 'rest');
        const afterRest = restBlock
          ? toMins(restBlock.startTime) + (restBlock.durationMins || 60) + 15
          : 15 * 60;
        updateDayStops(dayId, (stops) =>
          stops.map((s) =>
            s.id === risk.stopId ? { ...s, startTime: fromMins(afterRest) } : s
          )
        );
      } else {
        updateDayStops(dayId, (stops) =>
          stops.map((s) =>
            s.id === risk.stopId
              ? { ...s, durationMins: Math.max(45, (s.durationMins || 75) - 30) }
              : s
          )
        );
      }
      setDominoAlert((cur) =>
        cur ? { ...cur, risks: cur.risks.filter((r) => r.stopId !== risk.stopId) } : null
      );
      showToast('Applied 1-Tap Domino Smart Fix');
    },

    rejoinParallelTrack: (dayId, stopId) => {
      updateDayStops(dayId, (stops) =>
        stops.map((s) => (s.id === stopId ? { ...s, parallelTrack: undefined } : s))
      );
      showToast('Rejoined everyone onto a single shared track');
    },

    addToBookingQueue: (item) => {
      setBookingQueue((q) => (q.some((x) => x.id === item.id) ? q : [...q, item]));
      showToast(`Added "${item.title}" to Booking Queue`);
    },
    removeFromQueue: (id) => {
      setBookingQueue((q) => q.filter((x) => x.id !== id));
    },
    togglePackingItem: (id) => {
      setState((prev) => ({
        ...prev,
        packingChecked: {
          ...prev.packingChecked,
          [id]: !prev.packingChecked?.[id],
        },
      }));
    },
    addCustomPackingItem: (label) => {
      setState((prev) => ({
        ...prev,
        customPackingItems: [
          ...(prev.customPackingItems || []),
          { id: `pk_custom_${Date.now()}`, label },
        ],
      }));
    },
    removeCustomPackingItem: (id) => {
      setState((prev) => ({
        ...prev,
        customPackingItems: (prev.customPackingItems || []).filter((x) => x.id !== id),
      }));
    },
    toggleCountdownItem: (id) => {
      setState((prev) => ({
        ...prev,
        countdownChecked: {
          ...prev.countdownChecked,
          [id]: !prev.countdownChecked?.[id],
        },
      }));
    },

    addExpense: (expense) => {
      setState((prev) => ({
        ...prev,
        expenses: [{ id: `ex_${Date.now()}`, ...expense }, ...(prev.expenses || [])],
        activityLog: appendActivity(
          prev,
          `logged expense "${expense.title}" ($${expense.amountUSD})`
        ),
      }));
      showToast(`Logged receipt: ${expense.title}`);
    },
    updateExpense: (id, patch) => {
      setState((prev) => ({
        ...prev,
        expenses: (prev.expenses || []).map((ex) =>
          ex.id === id ? { ...ex, ...patch } : ex
        ),
        activityLog: appendActivity(prev, `updated receipt "${patch.title || 'expense'}"`),
      }));
      showToast('Updated receipt details');
    },
    deleteExpense: (id) => {
      const removed = (state.expenses || []).find((x) => x.id === id);
      setState((prev) => ({
        ...prev,
        expenses: (prev.expenses || []).filter((x) => x.id !== id),
      }));
      if (removed) {
        showToast(`Deleted receipt "${removed.title}"`, {
          undoLabel: 'Undo',
          onUndo: () => {
            setState((prev) => ({
              ...prev,
              expenses: [removed, ...(prev.expenses || [])],
            }));
            showToast(`Restored "${removed.title}"`);
          },
        });
      }
    },
    toggleSettledTransfer: (transferId) => {
      setState((prev) => ({
        ...prev,
        settledTransfers: {
          ...prev.settledTransfers,
          [transferId]: !prev.settledTransfers?.[transferId],
        },
      }));
    },

    removeTraveler: (id) => {
      setState((prev) => ({
        ...prev,
        travelers: prev.travelers.filter((t) => t.id !== id),
      }));
      showToast('Removed traveler from group');
    },

    addWalletItem: (item) => {
      setState((prev) => ({
        ...prev,
        wallet: [{ id: `w_${Date.now()}`, ...item }, ...(prev.wallet || [])],
        activityLog: appendActivity(prev, `saved ${item.code} to Wallet`),
      }));
      showToast(`Saved ${item.code} to Wallet`);
    },
    deleteWalletItem: (id) => {
      setState((prev) => ({
        ...prev,
        wallet: (prev.wallet || []).filter((w) => w.id !== id),
      }));
    },
  };

  // Modal Callbacks
  const handleSaveHub = (kind, draft) => {
    setState((prev) => {
      const next = { ...prev };
      if (kind === 'arrival') {
        next.arrivalHub = draft;
        const hub = HUBS_BY_ID[draft.hubId] || TRANSPORT_HUBS[0];
        const arrDur = (Number(draft.customsMins) || 45) + (Number(draft.transferMins) || 30);
        const firstDayId = prev.days[0]?.id;
        next.days = prev.days.map((d) =>
          d.id === firstDayId
            ? {
                ...d,
                stops: sortByStartMins(
                  d.stops.map((s) => {
                    if (s.anchor === 'arrival') {
                      return {
                        ...s,
                        title: `Arrive ${hub.name} (${hub.code}) · ${draft.carrierRef}`,
                        startTime: draft.landingTime,
                        durationMins: arrDur,
                      };
                    }
                    if (s.anchor === 'checkin') {
                      return { ...s, startTime: draft.hotelCheckInTime };
                    }
                    return s;
                  })
                ),
              }
            : d
        );
      } else {
        next.departureHub = draft;
        const hub = HUBS_BY_ID[draft.hubId] || TRANSPORT_HUBS[0];
        const checkInStart = fromMins(
          toMins(draft.departureTime) - (Number(draft.checkInBufferMins) || 150)
        );
        const lastDayId = prev.days[prev.days.length - 1]?.id;
        next.days = prev.days.map((d) =>
          d.id === lastDayId
            ? {
                ...d,
                stops: sortByStartMins(
                  d.stops.map((s) =>
                    s.anchor === 'departure'
                      ? {
                          ...s,
                          title: `Departure Check-In: ${hub.name} (${hub.code}) · ${draft.carrierRef}`,
                          startTime: checkInStart,
                          durationMins: Number(draft.checkInBufferMins) || 150,
                        }
                      : s
                  )
                ),
              }
            : d
        );
      }
      next.activityLog = appendActivity(prev, `updated ${kind} hub`);
      return next;
    });
    showToast(`Updated ${kind} hub & synced itinerary timeline`);
  };

  // Saves either an account-level Portable Profile (auto-connecting to the active trip!)
  // or a regular trip-level Co-Traveler profile.
  const handleSaveTraveler = async (travelerObj, isEdit, meta = {}) => {
    const isAccountProfile = Boolean(
      meta?.isAccountProfile ||
        meta?.isOnboarding ||
        (cloudUser && travelerObj.uid === cloudUser.uid)
    );

    if (isAccountProfile && cloudUser) {
      try {
        const saved = await saveUserTravelerProfile(cloudUser, travelerObj);
        setUserProfile(saved);
        handleConnectProfileToCurrentTrip(saved);
        safeTrack(
          meta?.isOnboarding ? 'onboarding_quiz_completed' : 'portable_profile_updated'
        );
        showToast(
          meta?.isOnboarding
            ? `Welcome, ${saved.name.split(' ')[0]}! Portable Traveler Profile saved & connected!`
            : 'Updated your Portable Traveler Profile & synced to this trip!'
        );
        return;
      } catch (_err) {
        // fallback to local update if Firestore write fails offline
      }
    }

    const withDocDefaults = {
      uid: null,
      email: '',
      photoURL: '',
      passportExpiry: '',
      ktn: '',
      seatPref: 'Window',
      etaStatus: 'Not Applied',
      ...travelerObj,
    };
    setState((prev) => ({
      ...prev,
      travelers: isEdit
        ? prev.travelers.map((t) => (t.id === withDocDefaults.id ? withDocDefaults : t))
        : [...prev.travelers, withDocDefaults],
      activityLog: appendActivity(
        prev,
        isEdit ? `updated ${travelerObj.name}'s profile` : `added traveler ${travelerObj.name}`
      ),
    }));
    showToast(
      isEdit ? `Updated ${travelerObj.name}'s profile` : `Added ${travelerObj.name} to trip`
    );
  };

  const handleLogDelayAndRipple = (logEntry) => {
    const shiftMins = Math.round((Number(logEntry.delayHours) || 1) * 60);
    const firstDayId = state.days[0]?.id || 'd1';
    setState((prev) => ({
      ...prev,
      delayLogs: [{ id: `dl_${Date.now()}`, ...logEntry }, ...(prev.delayLogs || [])],
      arrivalHub: {
        ...prev.arrivalHub,
        landingTime: fromMins(toMins(prev.arrivalHub.landingTime) + shiftMins),
      },
      days: prev.days.map((d) =>
        d.id === firstDayId
          ? {
              ...d,
              stops: sortByStartMins(
                d.stops.map((s) =>
                  s.anchor === 'checkin'
                    ? s
                    : { ...s, startTime: fromMins(toMins(s.startTime) + shiftMins) }
                )
              ),
            }
          : d
      ),
    }));
    setSelectedDayId(firstDayId);
    setActiveTab('itinerary');
    showToast(`Logged ${logEntry.region} delay proof & rippled Day 1 by +${shiftMins}m!`);
  };

  const handleAddSerendipityGem = (dayId, gem) => {
    const day = state.days.find((d) => d.id === dayId);
    if (!day) return;
    const sorted = sortByStartMins((day.stops || []).filter((s) => !s.skipped));
    let targetTime = sorted.length === 0 ? '11:00' : '16:00';
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const endA = toMins(sorted[i].startTime) + (sorted[i].durationMins || 60);
      const startB = toMins(sorted[i + 1].startTime);
      if (startB - endA >= gem.durationMins + 10) {
        targetTime = fromMins(endA + 5);
        break;
      }
    }
    updateDayStops(
      dayId,
      (stops) => [
        ...stops,
        {
          id: `s_ser_${gem.id}_${Date.now()}`,
          title: `✨ ${gem.name}`,
          startTime: targetTime,
          durationMins: gem.durationMins,
          costUSD: gem.costUSD,
          note: `${gem.category} (${gem.walkMins}m away) · ${gem.note}`,
        },
      ],
      `added 45-min gem "${gem.name}" to Day ${day.dayNum}`
    );
    showToast(`Dropped "${gem.name}" into Day ${day.dayNum} at ${formatTime12(targetTime)}!`);
  };

  const handleQuickSearchSelect = (payload) => {
    if (payload.type === 'tool') {
      if (payload.tool === 'health') setHealthModalOpen(true);
      else if (payload.tool === 'sync') syncLiveData(false);
      else if (payload.tool === 'share') handleCopyShareLink();
      else if (payload.tool === 'dark') setDarkMode((d) => !d);
      else if (payload.tool === 'emergency') setEmergencyVaultOpen(true);
      else if (payload.tool === 'chef') setChefCardOpen(true);
      else if (payload.tool === 'delay') setFlightDelayOpen(true);
      else if (payload.tool === 'tipfx') setTipFxOpen(true);
      else if (payload.tool === 'wrapped') setTripWrappedOpen(true);
      return;
    }
    if (payload.type === 'stop') {
      setSelectedDayId(payload.dayId);
      setActiveTab('itinerary');
      setHighlightedStopId(payload.stopId);
      setTimeout(() => setHighlightedStopId(null), 2600);
    } else if (payload.type === 'wallet') {
      setActiveTab('wallet');
      setHighlightedWalletId(payload.walletId);
      setTimeout(() => setHighlightedWalletId(null), 2600);
    } else if (payload.type === 'hotel') {
      setHubSubTab('hotels');
      setActiveTab('hub');
    } else if (payload.type === 'packing') {
      setHubSubTab('packing');
      setActiveTab('hub');
    } else if (payload.type === 'account') {
      setHubSubTab('accounts');
      setActiveTab('hub');
    }
  };

  const handleJumpHealthAlert = (alert) => {
    setHealthModalOpen(false);
    const t = alert.target;
    if (!t) return;
    if (t.hubSubTab) setHubSubTab(t.hubSubTab);
    if (t.dayId) setSelectedDayId(t.dayId);
    if (t.tab) setActiveTab(t.tab);
    if (t.stopId) {
      setHighlightedStopId(t.stopId);
      setTimeout(() => setHighlightedStopId(null), 2800);
    }
  };

  const serendipityDay =
    state.days.find((d) => d.id === serendipityDayId) ||
    state.days.find((d) => d.id === selectedDayId) ||
    state.days[0];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#16322B] pb-24">
      {/* STICKY HEADER & TAB BAR */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E7E1D6] shadow-xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Brand + Top-Bar Trip Switcher */}
            <div className="flex items-center gap-2.5 relative" ref={switcherRef}>
              <div className="h-9 w-9 rounded-xl bg-[#16322B] text-white flex items-center justify-center shadow-sm shrink-0">
                <Compass className="h-5 w-5 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-tight text-[#16322B]">
                    Roamly
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#16322B] to-[#C85A32] text-white text-[10px] font-extrabold">
                    v35.7
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTripSwitcherOpen((o) => !o)}
                  className="text-[11px] font-bold text-[#6B726E] hover:text-[#16322B] flex items-center gap-1 transition"
                  title="Switch trips, duplicate as Plan B, or start a clean Scotland trip"
                >
                  <span className="max-w-[170px] sm:max-w-[230px] truncate">
                    {state.tripTitle}
                  </span>
                  {activeCloudTripId && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-900 font-mono text-[9px] font-extrabold">
                      <Cloud className="h-2.5 w-2.5" />
                      {activeCloudTripId.slice(0, 9)}
                    </span>
                  )}
                  <ChevronDown className="h-3 w-3 shrink-0" />
                </button>
              </div>

              {tripSwitcherOpen && (
                <div className="absolute left-0 top-12 z-50 w-72 sm:w-80 rounded-2xl bg-white border border-[#E7E1D6] shadow-2xl p-3 space-y-2.5">
                  <div className="px-1.5 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#6B726E]">
                    <span>Switch or Start Trip</span>
                    <span>Scotland Workspace</span>
                  </div>

                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={handleStartCleanSlate}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#FAF8F4] hover:bg-emerald-50 border border-[#E7E1D6] text-xs font-extrabold text-[#16322B] text-left"
                    >
                      <FilePlus2 className="h-3.5 w-3.5 text-[#C85A32]" />
                      <span>+ New Clean Scotland Trip</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTripSwitcherOpen(false);
                        handleDuplicateCloudTrip(activeCloudTripId);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#FAF8F4] hover:bg-emerald-50 border border-[#E7E1D6] text-xs font-extrabold text-[#16322B] text-left"
                    >
                      <Copy className="h-3.5 w-3.5 text-[#16322B]" />
                      <span>Duplicate Current Trip (Plan B)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadScotlandDemo}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-extrabold text-amber-950 text-left"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
                      <span>Load Sample Scotland Demo</span>
                    </button>
                  </div>

                  {cloudUser && myCloudTrips.length > 0 && (
                    <div className="pt-2 border-t border-[#E7E1D6] space-y-1">
                      <div className="px-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6B726E]">
                        My Cloud Trips ({myCloudTrips.length})
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {myCloudTrips.map((tr) => {
                          const isActive = tr.tripId === activeCloudTripId;
                          return (
                            <button
                              key={tr.tripId}
                              type="button"
                              disabled={isActive || authBusy}
                              onClick={() => {
                                setTripSwitcherOpen(false);
                                handleJoinCloudTrip(tr.tripId);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left text-xs transition ${
                                isActive
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-extrabold'
                                  : 'bg-white hover:bg-[#FAF8F4] border-[#E7E1D6] text-[#16322B] font-bold'
                              }`}
                            >
                              <span className="truncate">{tr.title}</span>
                              <span className="shrink-0 text-[10px] font-mono text-[#6B726E]">
                                {isActive ? 'Active ✓' : 'Open'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#E7E1D6]">
                    <button
                      type="button"
                      onClick={() => {
                        setTripSwitcherOpen(false);
                        setAccountModalOpen(true);
                      }}
                      className="w-full text-center text-[11px] font-extrabold text-[#C85A32] hover:underline py-1"
                    >
                      {cloudUser
                        ? 'Manage Portable Profile & Cloud Trips →'
                        : 'Sign In to Save & Switch Cloud Trips →'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Utility Controls */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setHealthModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                  healthAlerts.length > 0
                    ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}
                title="Inspect Passport Guard, Schedule Conflicts, Deadlines & Budget Health"
              >
                <Activity className="h-3.5 w-3.5 text-[#C85A32]" />
                <span>
                  {healthAlerts.length > 0
                    ? `${healthAlerts.length} Alert${healthAlerts.length > 1 ? 's' : ''}`
                    : 'Healthy ✓'}
                </span>
              </button>

              <button
                type="button"
                onClick={actions.goToCareAddOns}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                  activeAddOnsCount > 0
                    ? 'bg-sky-50 border-sky-300 text-sky-950'
                    : 'bg-[#FAF8F4] border-[#E7E1D6] text-[#6B726E] hover:text-[#16322B]'
                }`}
                title="Manage All 6 Optional Plug-In Travel Add-Ons"
              >
                {activeAddOnsCount > 0 ? (
                  <>
                    {care.mobility?.enabled && <Accessibility className="h-3.5 w-3.5 text-sky-700" />}
                    {care.infant?.enabled && <Baby className="h-3.5 w-3.5 text-[#C85A32]" />}
                    {care.pet?.enabled && <Heart className="h-3.5 w-3.5 text-emerald-700" />}
                    {care.dietary?.enabled && <Utensils className="h-3.5 w-3.5 text-rose-700" />}
                    {care.ev?.enabled && <BatteryCharging className="h-3.5 w-3.5 text-teal-700" />}
                    {care.photo?.enabled && <Camera className="h-3.5 w-3.5 text-indigo-700" />}
                    <span className="hidden sm:inline">{activeAddOnsCount} ON</span>
                  </>
                ) : (
                  <>
                    <Sliders className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">6 Add-Ons</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => syncLiveData(false)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-xs font-extrabold text-[#16322B]"
                title="Sync Free Live 8-Currency ECB FX & Open-Meteo Weather"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-emerald-600 ${
                    liveSync.syncing ? 'animate-spin' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setEmergencyVaultOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-extrabold"
                title="Offline Emergency, Medical & Travel Insurance Vault"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span className="hidden md:inline">SOS</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-xs font-bold text-[#16322B]"
              >
                <Search className="h-3.5 w-3.5 text-[#C85A32]" />
                <kbd className="hidden sm:inline px-1 py-0.5 rounded bg-white border border-[#E7E1D6] text-[10px] font-extrabold">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !liveMode;
                  setLiveMode(next);
                  safeTrack('live_mode_toggled', { enabled: next });
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                  liveMode
                    ? 'bg-[#C85A32] text-white border-[#C85A32] shadow-sm'
                    : 'bg-[#FAF8F4] text-[#16322B] border-[#E7E1D6]'
                }`}
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>{liveMode ? 'Live ON' : 'Live'}</span>
              </button>

              <select
                value={state.currency}
                onChange={(e) => setState((prev) => ({ ...prev, currency: e.target.value }))}
                className="px-2 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-extrabold text-[#16322B]"
                title="Display budget & costs in your home currency"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="p-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-[#16322B]"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Night-Flight Dark Mode'}
              >
                {darkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-[#16322B]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="p-1.5 rounded-xl border border-[#E7E1D6] bg-white hover:bg-[#FAF8F4] text-emerald-800"
                title={`Auto-saved locally at ${lastSavedAt}`}
              >
                <Save className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                  cloudUser
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:bg-emerald-100'
                    : 'bg-[#16322B] border-[#16322B] text-white hover:bg-[#1E443B] shadow-sm'
                }`}
                title={
                  cloudUser
                    ? `Signed in as ${userProfile?.name || cloudUser.displayName} (${syncStatus})`
                    : 'Sign in with Google or Email/Password for your portable profile & cloud trips'
                }
              >
                {cloudUser ? (
                  <>
                    {cloudUser.photoURL ? (
                      <img
                        src={cloudUser.photoURL}
                        alt={cloudUser.displayName}
                        className="h-4 w-4 rounded-full object-cover"
                      />
                    ) : (
                      <span className="h-4 w-4 rounded-full bg-[#16322B] text-white text-[9px] flex items-center justify-center">
                        {(userProfile?.name || cloudUser.displayName || 'R')
                          .slice(0, 1)
                          .toUpperCase()}
                      </span>
                    )}
                    <span className="hidden sm:inline max-w-[90px] truncate">
                      {(userProfile?.name || cloudUser.displayName).split(' ')[0]}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        activeCloudTripId ? 'bg-emerald-500' : 'bg-amber-400'
                      }`}
                    />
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

          <nav className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {MAIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                    active
                      ? 'bg-[#16322B] text-white shadow-sm'
                      : 'text-[#6B726E] hover:bg-[#FAF8F4] hover:text-[#16322B]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ACTIVE SCREEN CONTENT */}
      <main className="max-w-6xl mx-auto px-3 sm:px-6 py-5" data-fx={liveSync.fxTick}>
        {activeTab === 'trip' && <TripTab state={state} actions={actions} />}
        {activeTab === 'itinerary' && (
          <ItineraryTab
            state={state}
            selectedDayId={selectedDayId}
            setSelectedDayId={setSelectedDayId}
            liveMode={liveMode}
            setLiveMode={setLiveMode}
            highlightedStopId={highlightedStopId}
            liveSync={liveSync}
            actions={actions}
          />
        )}
        {activeTab === 'hub' && (
          <TravelHubTab
            state={state}
            hubSubTab={hubSubTab}
            setHubSubTab={setHubSubTab}
            bookingQueue={bookingQueue}
            actions={actions}
          />
        )}
        {activeTab === 'budget' && (
          <BudgetTab state={state} liveSync={liveSync} actions={actions} />
        )}
        {activeTab === 'research' && <ResearchTab state={state} />}
        {activeTab === 'group' && (
          <GroupTab
            state={state}
            cloudUser={cloudUser}
            activeCloudTripId={activeCloudTripId}
            cloudMeta={cloudMeta}
            actions={actions}
          />
        )}
        {activeTab === 'wallet' && (
          <WalletTab
            state={state}
            highlightedWalletId={highlightedWalletId}
            actions={actions}
          />
        )}
      </main>

      {/* SMART TOAST FEEDBACK */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#16322B] text-white text-xs font-extrabold shadow-xl flex items-center gap-2.5 border border-white/15">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast.msg}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.onUndo;
                setToast(null);
                fn();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#16322B] text-[11px] font-black ml-1"
            >
              <Undo2 className="h-3 w-3" />
              {toast.undoLabel || 'Undo'}
            </button>
          )}
        </div>
      )}

      {/* SLEEK 2-COLUMN CO-PILOT TOOLBOX FAB */}
      <ContextualFab
        open={fabOpen}
        setOpen={setFabOpen}
        healthCount={healthAlerts.length}
        onQuickSearch={() => setQuickSearchOpen(true)}
        onDiscoverStops={() => {
          setActiveTab('itinerary');
          setAddStopOpen(true);
        }}
        onQuickExpense={() => setQuickExpenseOpen(true)}
        onQuickDomino15={() => {
          setActiveTab('itinerary');
          setLiveMode(true);
          actions.applyDominoShift(selectedDayId, 0, 15);
        }}
        onTipFxCalc={() => setTipFxOpen(true)}
        onEmergencyVault={() => setEmergencyVaultOpen(true)}
        onChefCard={() => setChefCardOpen(true)}
        onFlightDelay={() => setFlightDelayOpen(true)}
        onTripWrapped={() => setTripWrappedOpen(true)}
        onAirportNav={() => setAirportNavOpen(true)}
        onTripHealth={() => setHealthModalOpen(true)}
        onCopyShareLink={handleCopyShareLink}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onSyncLive={() => syncLiveData(false)}
      />

      {/* NEW v35.7: GUEST AI OPTIMIZATION & TRAVELER PROFILE PROMPT */}
      <ModalShell
        open={guestPromptOpen && !cloudUser}
        onClose={dismissGuestPrompt}
        title="Personalize Your AI Travel Co-Pilot"
        subtitle="Unlock tailored routes, smart stop picks & portable group sync"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#16322B] to-[#234A40] text-white p-4 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-extrabold text-sm">
                To better assist the AI optimization, create an account or sign in to build your
                Traveler Profile.
              </div>
              <p className="text-emerald-100/90 leading-relaxed">
                Take a quick 30-second quiz once—your pace, interests, dining & dietary needs
                will stay portable across every trip you plan and every shared itinerary you're
                invited to!
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-2">
            <button
              type="button"
              onClick={dismissGuestPrompt}
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white hover:bg-[#FAF8F4] text-xs font-bold text-[#6B726E]"
            >
              Continue as Guest
            </button>
            <button
              type="button"
              onClick={() => {
                dismissGuestPrompt();
                setAccountModalOpen(true);
                safeTrack('guest_prompt_signin_clicked');
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B24D29] text-white text-xs font-extrabold shadow-sm"
            >
              <LogIn className="h-3.5 w-3.5" />
              Create Account / Sign In
            </button>
          </div>
        </div>
      </ModalShell>

      {/* COMPLETE AUTH, PORTABLE PROFILE & CLOUD TRIP MANAGER MODAL */}
      <AccountAndSyncModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        user={cloudUser}
        userProfile={userProfile}
        activeCloudTripId={activeCloudTripId}
        cloudMeta={cloudMeta}
        myCloudTrips={myCloudTrips}
        authBusy={authBusy}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onSignInGoogle={handleSignInGoogle}
        onSignInEmail={handleSignInEmail}
        onSignUpEmail={handleSignUpEmail}
        onResetPassword={handleResetPassword}
        onSignOut={handleSignOut}
        onOpenProfileQuiz={() =>
          setQuizModal({
            traveler: userProfile,
            user: cloudUser,
            isOnboarding: !userProfile,
            isAccountProfile: true,
          })
        }
        onImportPortableProfile={handleImportPortableProfile}
        onConnectProfileToTrip={() => handleConnectProfileToCurrentTrip()}
        onCreateCloudTrip={handleCreateCloudTrip}
        onJoinCloudTrip={handleJoinCloudTrip}
        onSwitchCloudTrip={handleJoinCloudTrip}
        onLeaveCloudTrip={handleLeaveCloudTrip}
        onForceSyncNow={handleForceSyncNow}
        onRenameCloudTrip={handleRenameCloudTrip}
        onDuplicateCloudTrip={handleDuplicateCloudTrip}
        onDeleteCloudTrip={handleDeleteCloudTrip}
        onStartCleanSlate={handleStartCleanSlate}
        onLoadScotlandDemo={handleLoadScotlandDemo}
      />

      {/* TRIP HEALTH DIAGNOSTICS CHECKLIST MODAL */}
      <ModalShell
        open={healthModalOpen}
        onClose={() => setHealthModalOpen(false)}
        title="Trip Health Diagnostics & Pre-Flight Checks"
        subtitle="Automatically scans passports (6-month rule), entry docs, opening hours, transit gaps, T-60 deadlines & budget cap"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          {healthAlerts.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-6 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
              <div className="text-sm font-extrabold text-emerald-950">
                All Clear! Your Trip Passed Every Health Check
              </div>
              <p className="text-xs text-emerald-900">
                Passports meet the 6-month validity rule, zero schedule conflicts detected, and
                your budget is within target.
              </p>
            </div>
          ) : (
            healthAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                  alert.severity === 'high'
                    ? 'bg-rose-50 border-rose-300'
                    : 'bg-amber-50 border-amber-300'
                }`}
              >
                <div className="space-y-0.5 flex-1 min-w-[200px]">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        alert.severity === 'high' ? 'text-rose-700' : 'text-amber-700'
                      }`}
                    />
                    <span className="px-2 py-0.5 rounded-full bg-white border border-black/10 text-[10px] font-extrabold uppercase text-[#16322B]">
                      {alert.category}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[#16322B] mt-1">
                    {alert.title}
                  </div>
                  <div className="text-[11px] text-[#6B726E]">{alert.detail}</div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {alert.fixAction?.type === 'fix_time' && (
                    <button
                      type="button"
                      onClick={() =>
                        actions.fixStopTime(
                          alert.fixAction.dayId,
                          alert.fixAction.stopId,
                          alert.fixAction.time
                        )
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-extrabold"
                    >
                      1-Click Fix ({formatTime12(alert.fixAction.time)})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleJumpHealthAlert(alert)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#16322B] text-white text-[11px] font-extrabold"
                  >
                    Inspect <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </ModalShell>

      {/* CORE MODALS */}
      <AirportNavModal
        open={airportNavOpen}
        onClose={() => setAirportNavOpen(false)}
        state={state}
        onReserveTransfer={(opt, hub) => {
          actions.addWalletItem({
            title: `${hub.code} Ground Transfer: ${opt.name}`,
            provider: 'Roamly Transit',
            code: `TR-${Math.floor(1000 + Math.random() * 9000)}`,
            status: 'Reserved',
            costUSD: opt.costUSD,
          });
          setAirportNavOpen(false);
        }}
      />

      <HubEditModal
        modal={hubEditModal}
        onClose={() => setHubEditModal(null)}
        onSave={handleSaveHub}
      />

      <HotelSwapModal
        cityId={hotelSwapCityId}
        state={state}
        onClose={() => setHotelSwapCityId(null)}
        onSelectHotel={actions.assignHotelToCity}
        onAddCustomHotel={handleAddCustomHotel}
      />

      <PartnerConnectModal
        partner={partnerModal}
        onClose={() => setPartnerModal(null)}
        onSave={(id, patch) => {
          setState((prev) => ({
            ...prev,
            partners: prev.partners.map((p) => (p.id === id ? { ...p, ...patch } : p)),
          }));
          showToast(patch.connected ? 'Account connected!' : 'Account disconnected');
        }}
      />

      <CustomPartnerModal
        open={customPartnerOpen}
        onClose={() => setCustomPartnerOpen(false)}
        onAdd={(draft) => {
          setState((prev) => ({
            ...prev,
            partners: [
              { id: `cp_${Date.now()}`, ...draft, connected: true },
              ...prev.partners,
            ],
          }));
          showToast(`Added & connected ${draft.name}`);
        }}
      />

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        state={state}
        lastSavedAt={lastSavedAt}
        onImportJson={(raw) => {
          try {
            const parsed = JSON.parse(raw);
            if (!parsed.days || !parsed.cities) throw new Error('Invalid');
            setState(hydrateSavedState(parsed));
            showToast('Restored trip from JSON backup!');
            return true;
          } catch (_err) {
            showToast('Could not parse JSON — please check the backup text');
            return false;
          }
        }}
        onResetTrip={handleStartCleanSlate}
      />

      <CheckoutQueueModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        queue={bookingQueue}
        currency={state.currency}
        onRemove={actions.removeFromQueue}
        onConfirmAll={() => {
          bookingQueue.forEach((item) => {
            actions.addWalletItem({
              title: item.title,
              provider: item.provider,
              code: `RM-${Math.floor(10000 + Math.random() * 90000)}`,
              status: 'Confirmed',
              costUSD: item.costUSD,
            });
          });
          setBookingQueue([]);
          setActiveTab('wallet');
          showToast('All queued bookings confirmed & saved to Wallet!');
        }}
      />

      <QuickExpenseModal
        open={quickExpenseOpen}
        onClose={() => setQuickExpenseOpen(false)}
        state={state}
        selectedDayId={selectedDayId}
        onAddExpense={actions.addExpense}
      />

      <DiscoverStopModal
        open={addStopOpen}
        onClose={() => setAddStopOpen(false)}
        state={state}
        selectedDayId={selectedDayId}
        onAddVenueStop={(dayId, venue, startTime) => {
          const day = state.days.find((d) => d.id === dayId);
          updateDayStops(
            dayId,
            (stops) => [
              ...stops,
              {
                id: `s_${venue.id}_${Date.now()}`,
                venueId: venue.id,
                startTime,
                durationMins: venue.durationMins,
              },
            ],
            `added "${venue.name}" to Day ${day?.dayNum || ''}`
          );
          showToast(`Added ${venue.name} at ${formatTime12(startTime)}`);
        }}
        onAddCustomStop={(dayId, custom) => {
          const day = state.days.find((d) => d.id === dayId);
          updateDayStops(
            dayId,
            (stops) => [...stops, { id: `s_custom_${Date.now()}`, ...custom }],
            `added custom stop "${custom.title}" to Day ${day?.dayNum || ''}`
          );
          showToast(`Added "${custom.title}" to Day timeline`);
        }}
      />

      <SplitTrackModal
        modal={splitModal}
        state={state}
        onClose={() => setSplitModal(null)}
        onSave={(dayId, stopId, parallelTrack) => {
          updateDayStops(
            dayId,
            (stops) => stops.map((s) => (s.id === stopId ? { ...s, parallelTrack } : s)),
            'updated a Divide & Conquer parallel track'
          );
          showToast('Saved Divide & Conquer parallel track!');
        }}
      />

      <TravelerQuizModal
        modal={quizModal}
        onClose={() => setQuizModal(null)}
        onSaveTraveler={handleSaveTraveler}
      />

      <TravelerEditModal
        modal={travelerEditModal}
        onClose={() => setTravelerEditModal(null)}
        onSaveTraveler={handleSaveTraveler}
      />

      <QuickSearchModal
        open={quickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        state={state}
        onSelectResult={handleQuickSearchSelect}
      />

      {/* ULTIMATE CO-PILOT & CONCIERGE MODALS */}
      <EmergencyVaultModal
        open={emergencyVaultOpen}
        onClose={() => setEmergencyVaultOpen(false)}
        state={state}
        onUpdateInsurance={(patch) =>
          setState((prev) => ({
            ...prev,
            insuranceInfo: { ...(prev.insuranceInfo || {}), ...patch },
          }))
        }
      />

      <ChefAllergyCardModal
        open={chefCardOpen}
        onClose={() => setChefCardOpen(false)}
        state={state}
        onChangeLanguage={(lang) => actions.updateCareAddOn('dietary', { language: lang })}
      />

      <FlightDelayShieldModal
        open={flightDelayOpen}
        onClose={() => setFlightDelayOpen(false)}
        state={state}
        onLogDelayAndRipple={handleLogDelayAndRipple}
      />

      <TipFxModal
        open={tipFxOpen}
        onClose={() => setTipFxOpen(false)}
        state={state}
      />

      <SerendipityModal
        open={Boolean(serendipityDayId)}
        onClose={() => setSerendipityDayId(null)}
        day={serendipityDay}
        state={state}
        currency={state.currency}
        onAddGem={handleAddSerendipityGem}
      />

      <TripWrappedModal
        open={tripWrappedOpen}
        onClose={() => setTripWrappedOpen(false)}
        state={state}
      />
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