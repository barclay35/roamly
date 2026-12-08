// ============================================================================
// Roamly v35.7 — Secret-Free Environment Config, Portable Account-Level
// Traveler Profiles (Save, Transfer & Auto-Connect to Invited Itineraries),
// Unguessable Invite Codes (ROAM-XXXX-XXXX) & Real-Time Cloud Sync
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

// ----------------------------------------------------------------------------
// Loaded safely from Vercel Environment Variables (or local .env.local).
// Zero keys are ever stored in GitHub source code!
// ----------------------------------------------------------------------------
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

// Unique per-tab ID so real-time cloud echoes never overwrite local typing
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

const formatFirebaseUser = (u) => {
  if (!u) return null;
  const fallbackName = u.email ? u.email.split('@')[0] : 'Roamly Traveler';
  return {
    uid: u.uid,
    displayName: u.displayName || fallbackName,
    email: u.email || '',
    photoURL: u.photoURL || '',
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
  return err?.message || 'Authentication could not be completed.';
};

/**
 * Generates a cryptographically strong, unguessable 8-character invite code
 * (e.g., "ROAM-7K2P-9M4X" -> >1.09 trillion combinations).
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

export const buildCloudInviteUrl = (tripId) => {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?trip=${encodeURIComponent(tripId)}`;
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

// ----------------------------------------------------------------------------
// PORTABLE TRAVELER PROFILE TRANSFER (ENCODE / DECODE / CONNECT TO ITINERARY)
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
    passportExpiry: raw?.passportExpiry || '',
    ktn: raw?.ktn || '',
    etaStatus: raw?.etaStatus || 'Not Applied',
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  };
};

/**
 * Encodes a Traveler Profile into a compact, transferable token ("ROAMLY-PROFILE:...")
 * so users can move their profile between accounts or share it into any trip.
 */
export const encodePortableProfile = (profile) => {
  const clean = normalizePortableProfile(profile);
  const payload = {
    v: 1,
    name: clean.name,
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

/**
 * Decodes either a "ROAMLY-PROFILE:..." transfer token or raw profile JSON.
 */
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

/**
 * Connects a signed-in user's portable Traveler Profile directly into any
 * itinerary's `travelers` roster (updates existing match, claims a clean-slate
 * placeholder, or adds them as an invited Co-Traveler with full quiz preferences).
 */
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
  const userEmailLower = (user?.email || '').trim().toLowerCase();

  const buildMerged = (existing = {}) => ({
    id:
      existing.id ||
      (user?.uid ? `t_${user.uid.slice(0, 8)}` : `t_${Date.now().toString().slice(-6)}`),
    uid: user?.uid || existing.uid || null,
    email: user?.email || existing.email || '',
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
    passportExpiry: existing.passportExpiry || norm.passportExpiry || '',
    ktn: existing.ktn || norm.ktn || '',
    etaStatus: existing.etaStatus || norm.etaStatus || 'Not Applied',
  });

  // 1. Match by uid or email if user is already in this itinerary
  const existingIdx = list.findIndex(
    (t) =>
      (user?.uid && t.uid === user.uid) ||
      (userEmailLower && (t.email || '').trim().toLowerCase() === userEmailLower)
  );
  if (existingIdx >= 0) {
    const next = list.map((t, idx) => (idx === existingIdx ? buildMerged(t) : t));
    return { travelers: next, changed: true, mode: 'updated' };
  }

  // 2. Claim single unlinked placeholder ('Lead Traveler' / 't_owner') on a fresh canvas
  const placeholderIdx = list.findIndex(
    (t) =>
      !t.uid &&
      (t.id === 't_owner' ||
        t.name === 'Lead Traveler' ||
        (list.length === 1 && !t.email))
  );
  if (placeholderIdx >= 0 && list.length === 1) {
    const next = list.map((t, idx) =>
      idx === placeholderIdx
        ? buildMerged({ ...t, role: t.role || 'Lead Planner' })
        : t
    );
    return { travelers: next, changed: true, mode: 'claimed' };
  }

  // 3. Append user with their full portable profile into an invited itinerary!
  const added = buildMerged({ role: defaultRole });
  return { travelers: [...list, added], changed: true, mode: 'added' };
};

// ----------------------------------------------------------------------------
// AUTHENTICATION (GOOGLE + EMAIL/PASSWORD + PASSWORD RESET)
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
    return {
      ...formatFirebaseUser(result.user),
      displayName: cleanName,
    };
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
};

export const sendEmailPasswordReset = async (email) => {
  const { auth } = getServices();
  if (!auth) {
    throw new Error('Cloud sign-in is not configured yet.');
  }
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
// USER PROFILE: ACCOUNT-LEVEL PORTABLE TRAVELER PROFILE & SAVED TRIPS ROSTER
// ----------------------------------------------------------------------------
export const fetchUserProfileOnce = async (uid) => {
  const { db } = getServices();
  if (!db || !uid) {
    return { travelerProfile: null, onboardingCompleted: false, trips: [] };
  }
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) {
    return { travelerProfile: null, onboardingCompleted: false, trips: [] };
  }
  const data = snap.data() || {};
  return {
    travelerProfile: data.travelerProfile || null,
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
// SHARED CLOUD TRIP CRUD: CREATE, JOIN, PUSH, RENAME, DUPLICATE, DELETE, SYNC
// ----------------------------------------------------------------------------
export const createSharedCloudTrip = async (user, tripState) => {
  const { db } = getServices();
  if (!db || !user) throw new Error('Please sign in first.');

  const tripId = generateTripInviteCode();
  const tripRef = doc(db, 'trips', tripId);
  const nowIso = new Date().toISOString();

  const collaborator = {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL || '',
    role: 'Owner',
    joinedAt: nowIso,
  };

  await setDoc(tripRef, {
    tripId,
    title: tripState.tripTitle || 'My Scotland Trip',
    ownerUid: user.uid,
    memberUids: [user.uid],
    collaborators: [collaborator],
    lastEditedBy: {
      uid: user.uid,
      name: user.displayName,
      email: user.email,
      at: nowIso,
    },
    clientSessionId: LOCAL_SESSION_ID,
    updatedAt: nowIso,
    tripData: sanitizeForFirestore(tripState),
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
      `No shared trip found for code "${tripId}". Double-check the code and try again.`
    );
  }

  const data = snap.data();
  const existingCollabs = Array.isArray(data.collaborators) ? data.collaborators : [];
  const alreadyMember = existingCollabs.some((c) => c.uid === user.uid);
  const nowIso = new Date().toISOString();

  // Step 1: Add to memberUids & collaborators first (satisfies strict Firestore join rule!)
  if (!alreadyMember) {
    const newMember = {
      uid: user.uid,
      displayName: userProfile?.name || user.displayName,
      email: user.email,
      photoURL: user.photoURL || '',
      role: 'Editor',
      joinedAt: nowIso,
    };
    await setDoc(
      tripRef,
      {
        memberUids: arrayUnion(user.uid),
        collaborators: [...existingCollabs, newMember],
      },
      { merge: true }
    );
  }

  // Step 2: If the user has a portable Traveler Profile, automatically connect it into this trip's travelers!
  let resolvedTripData = data.tripData;
  let profileConnectedMode = 'none';
  if (userProfile && resolvedTripData && Array.isArray(resolvedTripData.travelers)) {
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
          tripData: sanitizeForFirestore(resolvedTripData),
          lastEditedBy: {
            uid: user.uid,
            name: userProfile.name || user.displayName,
            email: user.email,
            at: nowIso,
          },
          clientSessionId: LOCAL_SESSION_ID,
          updatedAt: nowIso,
        },
        { merge: true }
      );
    }
  }

  const role = data.ownerUid === user.uid ? 'Owner' : 'Editor';
  await recordTripOnUserProfile(
    db,
    user,
    tripId,
    resolvedTripData?.tripTitle || data.title || tripId,
    role
  );

  return {
    tripId,
    tripData: resolvedTripData,
    profileConnectedMode,
    ownerUid: data.ownerUid || null,
    collaborators: alreadyMember
      ? existingCollabs
      : [
          ...existingCollabs,
          {
            uid: user.uid,
            displayName: userProfile?.name || user.displayName,
            email: user.email,
            photoURL: user.photoURL || '',
            role: 'Editor',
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
        email: user.email,
        at: nowIso,
      },
      clientSessionId: LOCAL_SESSION_ID,
      updatedAt: nowIso,
      tripData: sanitizeForFirestore(tripState),
    },
    { merge: true }
  );

  await recordTripOnUserProfile(db, user, tripId, title);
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
        tripData: sanitizeForFirestore(updatedTripData),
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
      await setDoc(
        tripRef,
        { collaborators: nextCollabs, memberUids: nextUids },
        { merge: true }
      );
    }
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