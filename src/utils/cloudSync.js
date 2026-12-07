// ============================================================================
// Roamly v35.3 — Google Sign-In & Real-Time Collaborative Cloud Trip Engine
// Powered by Firebase Auth (Google) + Cloud Firestore (with clean local fallback)
// File: src/utils/cloudSync.js
// ============================================================================

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  arrayUnion,
} from 'firebase/firestore';

// ----------------------------------------------------------------------------
// PASTE YOUR FREE FIREBASE WEB CONFIG HERE (from Firebase Console -> Settings)
// Leave placeholders as-is if you want to run in local-only mode first.
// ----------------------------------------------------------------------------
export const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDiYQlDlUeIypNDarol8du0fS5C7Bq18Uk",
    authDomain: "roamly-ecf8d.firebaseapp.com",
    projectId: "roamly-ecf8d",
    storageBucket: "roamly-ecf8d.firebasestorage.app",
    messagingSenderId: "662638274714",
    appId: "1:662638274714:web:993f492f1ededd74949723",
    measurementId: "G-VDRKE3YWWS"
};

// Unique per-tab ID so real-time cloud echoes never overwrite what you're typing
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

/**
 * Strips `undefined` keys deeply because Cloud Firestore rejects undefined values.
 */
const sanitizeForFirestore = (obj) => JSON.parse(JSON.stringify(obj));

/**
 * Generates a short, memorable 4-character invite code (e.g., "ROAM-7K2P").
 */
export const generateTripInviteCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ROAM-${suffix}`;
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
// AUTHENTICATION (GOOGLE SIGN-IN)
// ----------------------------------------------------------------------------
export const subscribeToAuth = (callback) => {
  const { auth } = getServices();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (firebaseUser) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }
    callback({
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || 'Roamly Traveler',
      email: firebaseUser.email || '',
      photoURL: firebaseUser.photoURL || '',
    });
  });
};

export const signInWithGoogleAccount = async () => {
  const { auth } = getServices();
  if (!auth) {
    throw new Error(
      'Firebase config not added yet — paste your free keys into src/utils/cloudSync.js.'
    );
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  const u = result.user;
  return {
    uid: u.uid,
    displayName: u.displayName || 'Roamly Traveler',
    email: u.email || '',
    photoURL: u.photoURL || '',
  };
};

export const signOutGoogleAccount = async () => {
  const { auth } = getServices();
  if (!auth) return;
  await signOut(auth);
};

// ----------------------------------------------------------------------------
// USER PROFILE: LIST OF JOINED / OWNED CLOUD TRIPS
// ----------------------------------------------------------------------------
const recordTripOnUserProfile = async (db, user, tripId, tripTitle, role = 'Editor') => {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);
  const existing = snap.exists() && Array.isArray(snap.data().trips) ? snap.data().trips : [];
  const filtered = existing.filter((t) => t.tripId !== tripId);
  const nextEntry = {
    tripId,
    title: tripTitle || 'Roamly Trip',
    role,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(
    userRef,
    {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      trips: [nextEntry, ...filtered].slice(0, 20),
    },
    { merge: true }
  );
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
// SHARED CLOUD TRIP CRUD + LIVE REAL-TIME SYNC
// ----------------------------------------------------------------------------
export const createSharedCloudTrip = async (user, tripState) => {
  const { db } = getServices();
  if (!db || !user) throw new Error('Please sign in with Google first.');

  const tripId = generateTripInviteCode();
  const tripRef = doc(db, 'trips', tripId);
  const nowIso = new Date().toISOString();

  const collaborator = {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    role: 'Owner',
    joinedAt: nowIso,
  };

  await setDoc(tripRef, {
    tripId,
    title: tripState.tripTitle || 'Roamly Trip',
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
  if (!db || !user) throw new Error('Please sign in with Google first.');

  const tripId = normalizeTripCode(rawCode);
  if (!tripId) throw new Error('Please enter a valid Trip Invite Code (e.g., ROAM-7K2P).');

  const tripRef = doc(db, 'trips', tripId);
  const snap = await getDoc(tripRef);
  if (!snap.exists()) {
    throw new Error(`No shared trip found for code "${tripId}". Double-check the code and try again.`);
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
      photoURL: user.photoURL,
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
    collaborators: alreadyMember
      ? existingCollabs
      : [
          ...existingCollabs,
          {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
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
  await setDoc(
    tripRef,
    {
      title: tripState.tripTitle || 'Roamly Trip',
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
