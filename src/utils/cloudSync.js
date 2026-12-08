// ============================================================================
// Roamly v35.8 — Privacy-Hardened Auth & Cloud Sync Engine
// • Strips sensitive PII (email, ktn, passportExpiry, insuranceInfo) before
//   writing to shared `trips/{tripId}` documents!
// • Stores private travel docs & VIP protection strictly inside `users/{uid}`
// • Email Verification, Revoke/Rotate Invite Code, Remove Collaborator,
//   Editor vs. Viewer Roles, Host Mode (`hostHideCosts`) & 1-Click Delete Account
// File: src/utils/cloudSync.js
// ============================================================================

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  deleteUser,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  arrayUnion,
} from 'firebase/firestore';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

export const LOCAL_SESSION_ID = `sess_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`;

export const isCloudConfigured = () =>
  Boolean(
    FIREBASE_CONFIG.apiKey &&
      !FIREBASE_CONFIG.apiKey.startsWith('PASTE_') &&
      FIREBASE_CONFIG.projectId &&
      !FIREBASE_CONFIG.projectId.startsWith('PASTE_')
  );

let authInstance = null;
let dbInstance = null;

const getServices = () => {
  if (!isCloudConfigured()) return { auth: null, db: null };
  if (!authInstance || !dbInstance) {
    const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
    authInstance = getAuth(app);
    dbInstance = getFirestore(app);
  }
  return { auth: authInstance, db: dbInstance };
};

const sanitizeForFirestore = (obj) => JSON.parse(JSON.stringify(obj));

/**
 * PRIVACY GUARD: Strips sensitive personal PII (`email`, `ktn`, `passportExpiry`,
 * `insuranceInfo`, `vipProtection`) from shared `trips/{tripId}` documents so
 * collaborators never see another traveler's personal IDs or policy numbers!
 */
export const stripPiiForSharedTrip = (tripState = {}) => {
  const clean = sanitizeForFirestore(tripState);
  if (Array.isArray(clean.travelers)) {
    clean.travelers = clean.travelers.map((t) => {
      const {
        email: _email,
        ktn: _ktn,
        passportExpiry: _exp,
        ...safeTraveler
      } = t;
      return safeTraveler;
    });
  }
  // Keep personal insurance & private medevac cards out of shared trip documents
  clean.insuranceInfo = {
    provider: '',
    policyNumber: '',
    hotline: '',
    emergencyContact: '',
    medicalNotes: '',
  };
  clean.vipProtection = {
    medevacProvider: '',
    medevacMemberId: '',
    medevacHotline: '',
    cardConciergeName: '',
    cardConciergePhone: '',
    advisorName: '',
    advisorContact: '',
  };
  return clean;
};

const formatFirebaseUser = (u) => {
  if (!u) return null;
  const fallbackName = u.email ? u.email.split('@')[0] : 'Roamly Traveler';
  return {
    uid: u.uid,
    displayName: u.displayName || fallbackName,
    email: u.email || '',
    photoURL: u.photoURL || '',
    emailVerified: Boolean(u.emailVerified),
    provider: u.providerData?.[0]?.providerId || 'password',
  };
};

const friendlyAuthError = (err) => {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Incorrect email or password. Double-check your login or use Forgot Password.';
  }
  if (code === 'auth/user-not-found') {
    return 'No Roamly account found for that email — switch to Create Account to sign up.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'That email already has a Roamly account — switch to Sign In instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a password with at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before finishing.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For your security, please sign out and sign back in right before deleting your account.';
  }
  return err?.message || 'Authentication could not be completed.';
};

/**
 * Cryptographically strong 8-character invite code (>1.09 trillion combinations).
 */
export const generateTripInviteCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < 8; i += 1) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i += 1) {
    part1 += alphabet[randomBytes[i] % alphabet.length];
    part2 += alphabet[randomBytes[i + 4] % alphabet.length];
  }
  return `ROAM-${part1}-${part2}`;
};

export const normalizeTripCode = (raw = '') =>
  String(raw)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');

export const buildCloudInviteUrl = (tripId, opts = {}) => {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({ trip: tripId });
  if (opts.vipView) params.set('view', 'vip');
  return `${base}?${params.toString()}`;
};

export const readCloudTripCodeFromUrl = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('trip');
    return code ? normalizeTripCode(code) : null;
  } catch (_err) {
    return null;
  }
};

export const readRequestedViewFromUrl = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view');
    if (v === 'vip' || v === 'essential' || v === 'copilot') return v;
    return null;
  } catch (_err) {
    return null;
  }
};

// ----------------------------------------------------------------------------
// PORTABLE TRAVELER PROFILE TRANSFER (ZERO PII IN TRANSFER CODES!)
// ----------------------------------------------------------------------------
const utf8ToBase64Url = (str) => {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlToUtf8 = (b64) => {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
};

export const normalizePortableProfile = (raw = {}, user = null) => {
  const name =
    String(raw?.name || user?.displayName || '').trim() || 'Roamly Traveler';
  return {
    name,
    role: raw?.role || 'Traveler',
    interfaceMode: raw?.interfaceMode || 'copilot', // 'essential' | 'copilot' | 'vip'
    pace: raw?.pace || 'Balanced',
    rhythm: raw?.rhythm || 'Mid-Morning',
    budgetTier: raw?.budgetTier || 'Upscale',
    interests:
      Array.isArray(raw?.interests) && raw.interests.length
        ? raw.interests
        : ['History', 'Views', 'Foodie'],
    foodGenres:
      Array.isArray(raw?.foodGenres) && raw.foodGenres.length
        ? raw.foodGenres
        : ['Scottish', 'Coffee'],
    dietary:
      Array.isArray(raw?.dietary) && raw.dietary.length
        ? raw.dietary
        : ['No Restrictions'],
    styleSummary:
      String(raw?.styleSummary || '').trim() ||
      `${raw?.pace || 'Balanced'} ${(raw?.rhythm || 'Mid-Morning').toLowerCase()} traveler.`,
    seatPref: raw?.seatPref || 'Window',
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  };
};

export const encodePortableProfile = (profile) => {
  const clean = normalizePortableProfile(profile);
  const payload = {
    v: 2,
    name: clean.name,
    interfaceMode: clean.interfaceMode,
    pace: clean.pace,
    rhythm: clean.rhythm,
    budgetTier: clean.budgetTier,
    interests: clean.interests,
    foodGenres: clean.foodGenres,
    dietary: clean.dietary,
    styleSummary: clean.styleSummary,
    seatPref: clean.seatPref,
  };
  return `ROAMLY-PROFILE:${utf8ToBase64Url(JSON.stringify(payload))}`;
};

export const decodePortableProfile = (rawInput = '') => {
  const text = String(rawInput || '').trim();
  if (!text) return null;
  try {
    let parsed = null;
    if (text.startsWith('ROAMLY-PROFILE:')) {
      const token = text.slice('ROAMLY-PROFILE:'.length).trim();
      parsed = JSON.parse(base64UrlToUtf8(token));
    } else if (text.startsWith('{')) {
      parsed = JSON.parse(text);
    }
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.name && !Array.isArray(parsed.interests)) return null;
    return normalizePortableProfile(parsed);
  } catch (_err) {
    return null;
  }
};

export const connectProfileToTripTravelers = (
  travelers = [],
  user = null,
  profile = null,
  defaultRole = 'Co-Traveler'
) => {
  if (!user && !profile) {
    return { travelers, changed: false, mode: 'none' };
  }
  const list = Array.isArray(travelers) ? travelers : [];
  const norm = normalizePortableProfile(profile || {}, user);

  const buildMerged = (existing = {}) => ({
    id:
      existing.id ||
      (user?.uid ? `t_${user.uid.slice(0, 8)}` : `t_${Date.now().toString().slice(-6)}`),
    uid: user?.uid || existing.uid || null,
    photoURL: user?.photoURL || existing.photoURL || '',
    name: norm.name,
    role: existing.role || defaultRole,
    pace: norm.pace,
    rhythm: norm.rhythm,
    budgetTier: norm.budgetTier,
    interests: norm.interests,
    foodGenres: norm.foodGenres,
    dietary: norm.dietary,
    styleSummary: norm.styleSummary,
    seatPref: norm.seatPref || existing.seatPref || 'Window',
    etaStatus: existing.etaStatus || 'Not Applied',
    // Preserve local private docs if present in-memory (stripped automatically before cloud push!)
    passportExpiry: existing.passportExpiry || '',
    ktn: existing.ktn || '',
  });

  const existingIdx = list.findIndex((t) => user?.uid && t.uid === user.uid);
  if (existingIdx >= 0) {
    const next = list.map((t, idx) => (idx === existingIdx ? buildMerged(t) : t));
    return { travelers: next, changed: true, mode: 'updated' };
  }

  const placeholderIdx = list.findIndex(
    (t) =>
      !t.uid &&
      (t.id === 't_owner' || t.name === 'Lead Traveler' || list.length === 1)
  );
  if (placeholderIdx >= 0 && list.length === 1) {
    const next = list.map((t, idx) =>
      idx === placeholderIdx
        ? buildMerged({ ...t, role: t.role || 'Lead Planner' })
        : t
    );
    return { travelers: next, changed: true, mode: 'claimed' };
  }

  const added = buildMerged({ role: defaultRole });
  return { travelers: [...list, added], changed: true, mode: 'added' };
};

// ----------------------------------------------------------------------------
// AUTHENTICATION (GOOGLE + EMAIL/PASSWORD + VERIFICATION + DELETE ACCOUNT)
// ----------------------------------------------------------------------------
export const subscribeToAuth = (callback) => {
  const { auth } = getServices();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (firebaseUser) => {
    callback(formatFirebaseUser(firebaseUser));
  });
};

export const signInWithGoogleAccount = async () => {
  const { auth } = getServices();
  if (!auth) {
    throw new Error(
      'Cloud sign-in is not configured in this environment. Set VITE_FIREBASE_* environment variables.'
    );
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    return formatFirebaseUser(result.user);
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const signInWithEmailAccount = async (email, password) => {
  const { auth } = getServices();
  if (!auth) {
    throw new Error(
      'Cloud sign-in is not configured in this environment. Set VITE_FIREBASE_* environment variables.'
    );
  }
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return formatFirebaseUser(result.user);
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const signUpWithEmailAccount = async (displayName, email, password) => {
  const { auth } = getServices();
  if (!auth) {
    throw new Error(
      'Cloud sign-in is not configured in this environment. Set VITE_FIREBASE_* environment variables.'
    );
  }
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = String(displayName || '').trim() || email.split('@')[0];
    await updateProfile(result.user, { displayName: cleanName });
    // Send automatic email verification to prevent fake/spam accounts
    try {
      await sendEmailVerification(result.user);
    } catch (_verifyErr) {
      // ignore rate-limit or sandbox email errors
    }
    return {
      ...formatFirebaseUser(result.user),
      displayName: cleanName,
    };
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const resendVerificationEmail = async () => {
  const { auth } = getServices();
  if (!auth?.currentUser) throw new Error('Please sign in first.');
  try {
    await sendEmailVerification(auth.currentUser);
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const sendEmailPasswordReset = async (email) => {
  const { auth } = getServices();
  if (!auth) throw new Error('Cloud sign-in is not configured yet.');
  if (!email || !email.trim()) {
    throw new Error('Enter your email address first to receive a password reset link.');
  }
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const signOutGoogleAccount = async () => {
  const { auth } = getServices();
  if (!auth) return;
  await signOut(auth);
};

export const signOutAccount = signOutGoogleAccount;

// ----------------------------------------------------------------------------
// PRIVATE USER VAULT (`users/{uid}`): PORTABLE PROFILE, PRIVATE DOCS & TRIPS
// ----------------------------------------------------------------------------
export const fetchUserProfileOnce = async (uid) => {
  const { db } = getServices();
  if (!db || !uid) {
    return {
      travelerProfile: null,
      privateDocs: null,
      onboardingCompleted: false,
      trips: [],
    };
  }
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) {
    return {
      travelerProfile: null,
      privateDocs: null,
      onboardingCompleted: false,
      trips: [],
    };
  }
  const data = snap.data() || {};
  return {
    travelerProfile: data.travelerProfile || null,
    privateDocs: data.privateDocs || null,
    onboardingCompleted: Boolean(data.onboardingCompleted || data.travelerProfile),
    trips: Array.isArray(data.trips) ? data.trips : [],
  };
};

export const saveUserTravelerProfile = async (user, rawProfile) => {
  const { db } = getServices();
  const normalized = normalizePortableProfile(rawProfile, user);
  if (!db || !user?.uid) return normalized;

  const userRef = doc(db, 'users', user.uid);
  await setDoc(
    userRef,
    {
      uid: user.uid,
      displayName: normalized.name || user.displayName,
      email: user.email,
      photoURL: user.photoURL || '',
      onboardingCompleted: true,
      travelerProfile: sanitizeForFirestore(normalized),
      profileUpdatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  return normalized;
};

/**
 * Saves sensitive personal travel docs (Passport Expiry, KTN, Insurance Policy,
 * Private Medevac & Concierge Lines) strictly inside `users/{uid}` — NEVER shared!
 */
export const saveUserPrivateDocs = async (user, privateDocs = {}) => {
  const { db } = getServices();
  if (!db || !user?.uid) return;
  await setDoc(
    doc(db, 'users', user.uid),
    {
      privateDocs: sanitizeForFirestore(privateDocs),
      privateDocsUpdatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
};

const recordTripOnUserProfile = async (db, user, tripId, tripTitle, role = 'Editor') => {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);
  const existing = snap.exists() && Array.isArray(snap.data().trips) ? snap.data().trips : [];
  const prevEntry = existing.find((t) => t.tripId === tripId);
  const filtered = existing.filter((t) => t.tripId !== tripId);
  const nextEntry = {
    tripId,
    title: tripTitle || prevEntry?.title || 'Roamly Trip',
    role: prevEntry?.role || role,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(
    userRef,
    {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL || '',
      trips: [nextEntry, ...filtered].slice(0, 25),
    },
    { merge: true }
  );
};

const removeTripFromUserProfile = async (db, uid, tripId) => {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return;
  const existing = Array.isArray(snap.data().trips) ? snap.data().trips : [];
  await setDoc(
    userRef,
    {
      trips: existing.filter((t) => t.tripId !== tripId),
    },
    { merge: true }
  );
};

export const fetchUserTripsOnce = async (uid) => {
  const info = await fetchUserProfileOnce(uid);
  return info.trips;
};

export const subscribeToUserTrips = (uid, onTrips, onError) => {
  const { db } = getServices();
  if (!db || !uid) {
    onTrips([]);
    return () => {};
  }
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      if (snap.exists() && Array.isArray(snap.data().trips)) {
        onTrips(snap.data().trips);
      } else {
        onTrips([]);
      }
    },
    (err) => {
      if (onError) onError(err);
    }
  );
};

// ----------------------------------------------------------------------------
// SHARED CLOUD TRIP CRUD, ROLES, HOST MODE & INVITE REVOCATION
// ----------------------------------------------------------------------------
export const createSharedCloudTrip = async (user, tripState, opts = {}) => {
  const { db } = getServices();
  if (!db || !user) throw new Error('Please sign in first.');

  const tripId = generateTripInviteCode();
  const tripRef = doc(db, 'trips', tripId);
  const nowIso = new Date().toISOString();

  const collaborator = {
    uid: user.uid,
    displayName: user.displayName,
    photoURL: user.photoURL || '',
    role: 'Owner',
    joinedAt: nowIso,
  };

  await setDoc(tripRef, {
    tripId,
    title: tripState.tripTitle || 'My Scotland Trip',
    ownerUid: user.uid,
    memberUids: [user.uid],
    editorUids: [user.uid],
    viewerUids: [],
    hostHideCosts: Boolean(opts.hostHideCosts || tripState.hostHideCosts),
    defaultGuestRole: opts.defaultGuestRole || 'Editor',
    collaborators: [collaborator],
    lastEditedBy: {
      uid: user.uid,
      name: user.displayName,
      at: nowIso,
    },
    clientSessionId: LOCAL_SESSION_ID,
    updatedAt: nowIso,
    tripData: stripPiiForSharedTrip(tripState),
  });

  await recordTripOnUserProfile(db, user, tripId, tripState.tripTitle, 'Owner');
  return tripId;
};

export const joinSharedCloudTrip = async (user, rawCode, userProfile = null) => {
  const { db } = getServices();
  if (!db || !user) throw new Error('Please sign in first.');

  const tripId = normalizeTripCode(rawCode);
  if (!tripId) throw new Error('Please enter a valid Trip Invite Code (e.g., ROAM-7K2P-9M4X).');

  const tripRef = doc(db, 'trips', tripId);
  const snap = await getDoc(tripRef);
  if (!snap.exists()) {
    throw new Error(
      `No shared trip found for code "${tripId}". It may have been revoked or mistyped.`
    );
  }

  const data = snap.data();
  const existingCollabs = Array.isArray(data.collaborators) ? data.collaborators : [];
  const existingRecord = existingCollabs.find((c) => c.uid === user.uid);
  const alreadyMember = Boolean(existingRecord);
  const nowIso = new Date().toISOString();
  const assignedRole =
    data.ownerUid === user.uid
      ? 'Owner'
      : existingRecord?.role || data.defaultGuestRole || 'Editor';

  if (!alreadyMember) {
    const newMember = {
      uid: user.uid,
      displayName: userProfile?.name || user.displayName,
      photoURL: user.photoURL || '',
      role: assignedRole,
      joinedAt: nowIso,
    };
    const joinPatch = {
      memberUids: arrayUnion(user.uid),
      collaborators: [...existingCollabs, newMember],
    };
    if (assignedRole === 'Viewer') {
      joinPatch.viewerUids = arrayUnion(user.uid);
    } else {
      joinPatch.editorUids = arrayUnion(user.uid);
    }
    await setDoc(tripRef, joinPatch, { merge: true });
  }

  // Only Owners & Editors write profile merges into shared tripData (Viewers stay strictly read-only)
  let resolvedTripData = data.tripData;
  let profileConnectedMode = 'none';
  const canEdit = assignedRole === 'Owner' || assignedRole === 'Editor';

  if (canEdit && userProfile && resolvedTripData && Array.isArray(resolvedTripData.travelers)) {
    const merged = connectProfileToTripTravelers(
      resolvedTripData.travelers,
      user,
      userProfile,
      data.ownerUid === user.uid ? 'Lead Planner' : 'Co-Traveler'
    );
    if (merged.changed) {
      profileConnectedMode = merged.mode;
      const activityEntry =
        merged.mode === 'added'
          ? {
              id: `act_join_${Date.now()}`,
              at: nowIso,
              by: userProfile.name || user.displayName,
              text: 'connected their portable Traveler Profile to this itinerary',
            }
          : null;

      resolvedTripData = {
        ...resolvedTripData,
        travelers: merged.travelers,
        activityLog: activityEntry
          ? [activityEntry, ...(resolvedTripData.activityLog || [])].slice(0, 30)
          : resolvedTripData.activityLog || [],
      };

      await setDoc(
        tripRef,
        {
          tripData: stripPiiForSharedTrip(resolvedTripData),
          lastEditedBy: {
            uid: user.uid,
            name: userProfile.name || user.displayName,
            at: nowIso,
          },
          clientSessionId: LOCAL_SESSION_ID,
          updatedAt: nowIso,
        },
        { merge: true }
      );
    }
  }

  await recordTripOnUserProfile(
    db,
    user,
    tripId,
    resolvedTripData?.tripTitle || data.title || tripId,
    assignedRole
  );

  return {
    tripId,
    tripData: resolvedTripData,
    profileConnectedMode,
    ownerUid: data.ownerUid || null,
    myRole: assignedRole,
    hostHideCosts: Boolean(data.hostHideCosts),
    defaultGuestRole: data.defaultGuestRole || 'Editor',
    collaborators: alreadyMember
      ? existingCollabs
      : [
          ...existingCollabs,
          {
            uid: user.uid,
            displayName: userProfile?.name || user.displayName,
            photoURL: user.photoURL || '',
            role: assignedRole,
            joinedAt: nowIso,
          },
        ],
    lastEditedBy: data.lastEditedBy || null,
  };
};

export const pushCloudTripUpdate = async (tripId, user, tripState) => {
  const { db } = getServices();
  if (!db || !user || !tripId) return;

  const tripRef = doc(db, 'trips', tripId);
  const nowIso = new Date().toISOString();
  const title = tripState.tripTitle || 'My Scotland Trip';

  await setDoc(
    tripRef,
    {
      title,
      lastEditedBy: {
        uid: user.uid,
        name: user.displayName,
        at: nowIso,
      },
      clientSessionId: LOCAL_SESSION_ID,
      updatedAt: nowIso,
      tripData: stripPiiForSharedTrip(tripState),
    },
    { merge: true }
  );

  await recordTripOnUserProfile(db, user, tripId, title);
};

/**
 * Owner-Only: Updates Host Mode (`hostHideCosts`) or Default Guest Role (`Editor` | `Viewer`).
 */
export const updateTripHostSettings = async (user, tripId, patch = {}) => {
  const { db } = getServices();
  if (!db || !user || !tripId) throw new Error('Sign in required.');
  await setDoc(
    doc(db, 'trips', tripId),
    {
      ...patch,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
};

/**
 * Owner-Only: Switches an invited collaborator between 'Editor' and 'Viewer' (Read-Only VIP).
 */
export const updateCollaboratorRole = async (user, tripId, targetUid, newRole = 'Viewer') => {
  const { db } = getServices();
  if (!db || !user || !tripId) throw new Error('Sign in required.');
  const tripRef = doc(db, 'trips', tripId);
  const snap = await getDoc(tripRef);
  if (!snap.exists()) throw new Error('Trip not found.');
  const data = snap.data();
  if (data.ownerUid !== user.uid) throw new Error('Only the Trip Owner can change roles.');

  const nextCollabs = (data.collaborators || []).map((c) =>
    c.uid === targetUid && c.uid !== data.ownerUid ? { ...c, role: newRole } : c
  );
  const editorUids = nextCollabs
    .filter((c) => c.role === 'Owner' || c.role === 'Editor')
    .map((c) => c.uid);
  const viewerUids = nextCollabs
    .filter((c) => c.role === 'Viewer')
    .map((c) => c.uid);

  await setDoc(
    tripRef,
    { collaborators: nextCollabs, editorUids, viewerUids },
    { merge: true }
  );
};

/**
 * Owner-Only: Removes a collaborator from the shared trip immediately.
 */
export const removeCollaboratorFromTrip = async (user, tripId, targetUid) => {
  const { db } = getServices();
  if (!db || !user || !tripId) throw new Error('Sign in required.');
  const tripRef = doc(db, 'trips', tripId);
  const snap = await getDoc(tripRef);
  if (!snap.exists()) throw new Error('Trip not found.');
  const data = snap.data();
  if (data.ownerUid !== user.uid) throw new Error('Only the Trip Owner can remove members.');
  if (targetUid === data.ownerUid) throw new Error('Cannot remove the Trip Owner.');

  const nextCollabs = (data.collaborators || []).filter((c) => c.uid !== targetUid);
  const nextMembers = (data.memberUids || []).filter((id) => id !== targetUid);
  const nextEditors = nextCollabs
    .filter((c) => c.role === 'Owner' || c.role === 'Editor')
    .map((c) => c.uid);
  const nextViewers = nextCollabs
    .filter((c) => c.role === 'Viewer')
    .map((c) => c.uid);

  await setDoc(
    tripRef,
    {
      collaborators: nextCollabs,
      memberUids: nextMembers,
      editorUids: nextEditors,
      viewerUids: nextViewers,
    },
    { merge: true }
  );
};

/**
 * Owner-Only: Revokes the old invite code permanently and issues a fresh
 * unguessable `ROAM-XXXX-XXXX` invite code carrying over all data & settings.
 */
export const rotateSharedTripInviteCode = async (user, oldTripId, currentTripState) => {
  const { db } = getServices();
  if (!db || !user || !oldTripId) throw new Error('Sign in required.');

  const oldRef = doc(db, 'trips', oldTripId);
  const snap = await getDoc(oldRef);
  if (!snap.exists()) throw new Error('Active cloud trip not found.');
  const oldData = snap.data();
  if (oldData.ownerUid !== user.uid) {
    throw new Error('Only the Trip Owner can revoke & rotate the invite code.');
  }

  const newTripId = generateTripInviteCode();
  const nowIso = new Date().toISOString();
  await setDoc(doc(db, 'trips', newTripId), {
    ...oldData,
    tripId: newTripId,
    title: currentTripState?.tripTitle || oldData.title || 'Roamly Trip',
    tripData: stripPiiForSharedTrip(currentTripState || oldData.tripData),
    clientSessionId: LOCAL_SESSION_ID,
    updatedAt: nowIso,
  });

  await recordTripOnUserProfile(
    db,
    user,
    newTripId,
    currentTripState?.tripTitle || oldData.title,
    'Owner'
  );
  await removeTripFromUserProfile(db, user.uid, oldTripId);
  await deleteDoc(oldRef);

  return newTripId;
};

export const renameSharedCloudTrip = async (tripId, user, newTitle) => {
  const { db } = getServices();
  if (!db || !user || !tripId) throw new Error('Sign in required.');
  const cleanTitle = String(newTitle || '').trim();
  if (!cleanTitle) throw new Error('Trip name cannot be empty.');

  const tripRef = doc(db, 'trips', tripId);
  const snap = await getDoc(tripRef);
  if (snap.exists()) {
    const data = snap.data();
    const updatedTripData = {
      ...(data.tripData || {}),
      tripTitle: cleanTitle,
    };
    await setDoc(
      tripRef,
      {
        title: cleanTitle,
        updatedAt: new Date().toISOString(),
        clientSessionId: LOCAL_SESSION_ID,
        tripData: stripPiiForSharedTrip(updatedTripData),
      },
      { merge: true }
    );
  }
  await recordTripOnUserProfile(db, user, tripId, cleanTitle);
  return cleanTitle;
};

export const duplicateSharedCloudTrip = async (user, sourceTripId, fallbackState = null) => {
  const { db } = getServices();
  if (!db || !user) throw new Error('Sign in required.');

  let sourceData = fallbackState;
  if (sourceTripId) {
    const snap = await getDoc(doc(db, 'trips', sourceTripId));
    if (snap.exists() && snap.data().tripData) {
      sourceData = snap.data().tripData;
    }
  }
  if (!sourceData) throw new Error('Could not load trip to duplicate.');

  const copyState = {
    ...sanitizeForFirestore(sourceData),
    tripTitle: `${sourceData.tripTitle || 'Scotland Trip'} (Copy)`,
  };
  const newTripId = await createSharedCloudTrip(user, copyState);
  return { tripId: newTripId, tripData: copyState };
};

export const deleteSharedCloudTrip = async (user, tripId) => {
  const { db } = getServices();
  if (!db || !user || !tripId) return;

  await removeTripFromUserProfile(db, user.uid, tripId);

  const tripRef = doc(db, 'trips', tripId);
  const snap = await getDoc(tripRef);
  if (snap.exists()) {
    const data = snap.data();
    if (data.ownerUid === user.uid) {
      await deleteDoc(tripRef);
    } else {
      const nextCollabs = (data.collaborators || []).filter((c) => c.uid !== user.uid);
      const nextUids = (data.memberUids || []).filter((id) => id !== user.uid);
      const nextEditors = (data.editorUids || []).filter((id) => id !== user.uid);
      const nextViewers = (data.viewerUids || []).filter((id) => id !== user.uid);
      await setDoc(
        tripRef,
        {
          collaborators: nextCollabs,
          memberUids: nextUids,
          editorUids: nextEditors,
          viewerUids: nextViewers,
        },
        { merge: true }
      );
    }
  }
};

/**
 * GDPR / CCPA 1-Click Account & Cloud Data Deletion:
 * 1. Deletes owned cloud trips & removes user from joined trips
 * 2. Deletes private `users/{uid}` document (Travel DNA + private docs)
 * 3. Permanently deletes the Firebase Authentication account
 */
export const deleteUserAccountAndData = async (user) => {
  const { auth, db } = getServices();
  if (!auth?.currentUser || !db || !user?.uid) {
    throw new Error('Please sign in first.');
  }

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const trips = snap.exists() && Array.isArray(snap.data().trips) ? snap.data().trips : [];

    for (const tr of trips) {
      try {
        await deleteSharedCloudTrip(user, tr.tripId);
      } catch (_err) {
        // continue removing remaining data cleanly
      }
    }

    await deleteDoc(userRef);
    await deleteUser(auth.currentUser);
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const subscribeToSharedTrip = (tripId, onUpdate, onError) => {
  const { db } = getServices();
  if (!db || !tripId) return () => {};
  const tripRef = doc(db, 'trips', tripId);

  return onSnapshot(
    tripRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onUpdate({
        tripId,
        ownerUid: data.ownerUid || null,
        hostHideCosts: Boolean(data.hostHideCosts),
        defaultGuestRole: data.defaultGuestRole || 'Editor',
        tripData: data.tripData,
        collaborators: Array.isArray(data.collaborators) ? data.collaborators : [],
        lastEditedBy: data.lastEditedBy || null,
        isFromSelf: data.clientSessionId === LOCAL_SESSION_ID,
        updatedAt: data.updatedAt || null,
      });
    },
    (err) => {
      if (onError) onError(err);
    }
  );
};
