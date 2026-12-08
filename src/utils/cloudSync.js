// ============================================================================
// Roamly v35.5 (Hardened) — Secret-Free Environment Config, Stronger Unguessable
// Invite Codes (ROAM-XXXX-XXXX), Complete Auth & Collaborative Cloud Sync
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
 * (e.g., "ROAM-7K2P-9M4X" -> >1.09 trillion combinations) so nobody can guess trips.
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
// USER PROFILE: SAVED CLOUD TRIPS ROSTER
// ----------------------------------------------------------------------------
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
  const { db } = getServices();
  if (!db || !uid) return [];
  const snap = await getDoc(doc(db, 'users', uid));
  if (snap.exists() && Array.isArray(snap.data().trips)) {
    return snap.data().trips;
  }
  return [];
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

export const joinSharedCloudTrip = async (user, rawCode) => {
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

  if (!alreadyMember) {
    const newMember = {
      uid: user.uid,
      displayName: user.displayName,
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

  const role = data.ownerUid === user.uid ? 'Owner' : 'Editor';
  await recordTripOnUserProfile(
    db,
    user,
    tripId,
    data.tripData?.tripTitle || data.title || tripId,
    role
  );

  return {
    tripId,
    tripData: data.tripData,
    ownerUid: data.ownerUid || null,
    collaborators: alreadyMember
      ? existingCollabs
      : [
          ...existingCollabs,
          {
            uid: user.uid,
            displayName: user.displayName,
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
