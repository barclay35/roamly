// ============================================================================
// Roamly v35.7 — Complete Auth (Google + Email/Password + Forgot Password),
// Portable Traveler Profile Card (Quiz, Transfer Code Export/Import & Connect
// to Current Itinerary) + Cloud Trip Manager & 1-Click "Sync Now"
// File: src/modals/AccountAndSyncModal.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  Cloud,
  CloudUpload,
  LogIn,
  LogOut,
  Users,
  Copy,
  Check,
  Link2,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  Mail,
  Lock,
  User,
  Edit3,
  Trash2,
  FilePlus2,
  KeyRound,
  X,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  isCloudConfigured,
  buildCloudInviteUrl,
  encodePortableProfile,
  decodePortableProfile,
} from '../utils/cloudSync';
import { formatRelativeTime } from '../utils/formatters';
import { ModalShell } from '../components/UiPrimitives';

export default function AccountAndSyncModal({
  open,
  onClose,
  user,
  userProfile,
  activeCloudTripId,
  cloudMeta,
  myCloudTrips = [],
  authBusy,
  syncStatus,
  lastSyncedAt,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onResetPassword,
  onSignOut,
  onOpenProfileQuiz,
  onImportPortableProfile,
  onConnectProfileToTrip,
  onCreateCloudTrip,
  onJoinCloudTrip,
  onSwitchCloudTrip,
  onLeaveCloudTrip,
  onForceSyncNow,
  onRenameCloudTrip,
  onDuplicateCloudTrip,
  onDeleteCloudTrip,
  onStartCleanSlate,
  onLoadScotlandDemo,
}) {
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedProfileCode, setCopiedProfileCode] = useState(false);
  const [showProfileImport, setShowProfileImport] = useState(false);
  const [profileImportText, setProfileImportText] = useState('');

  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [syncingNow, setSyncingNow] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const configured = isCloudConfigured();

  const clearFeedback = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleGoogleClick = async () => {
    clearFeedback();
    try {
      await onSignInGoogle?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Google Sign-In could not complete.');
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }
    try {
      if (authMode === 'signup') {
        if (!displayName.trim()) {
          setErrorMsg('Please enter your name so travel buddies know who you are.');
          return;
        }
        await onSignUpEmail?.(displayName.trim(), email.trim(), password);
      } else {
        await onSignInEmail?.(email.trim(), password);
      }
      setPassword('');
    } catch (err) {
      setErrorMsg(err?.message || 'Email authentication failed.');
    }
  };

  const handleForgotPassword = async () => {
    clearFeedback();
    if (!email.trim()) {
      setErrorMsg('Type your email address in the field above, then click Forgot Password.');
      return;
    }
    try {
      await onResetPassword?.(email.trim());
      setInfoMsg(`Password reset link sent to ${email.trim()} — check your inbox (and spam).`);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not send password reset email.');
    }
  };

  const handleCopyTransferCode = () => {
    if (!userProfile) return;
    const token = encodePortableProfile(userProfile);
    copyText(token, setCopiedProfileCode);
    setInfoMsg('Copied Portable Profile Transfer Code — paste into any Roamly account!');
  };

  const handleImportProfileSubmit = async () => {
    clearFeedback();
    const decoded = decodePortableProfile(profileImportText);
    if (!decoded) {
      setErrorMsg('Invalid Transfer Code — paste a code starting with ROAMLY-PROFILE:...');
      return;
    }
    try {
      await onImportPortableProfile?.(decoded);
      setProfileImportText('');
      setShowProfileImport(false);
      setInfoMsg('Transferred Traveler Profile saved to your account & connected to this trip!');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not import transferred profile.');
    }
  };

  const handleCreate = async () => {
    clearFeedback();
    try {
      await onCreateCloudTrip?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not publish trip to the cloud.');
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    clearFeedback();
    try {
      await onJoinCloudTrip?.(joinCode);
      setJoinCode('');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not join trip with that code.');
    }
  };

  const handleForceSync = async () => {
    clearFeedback();
    setSyncingNow(true);
    try {
      await onForceSyncNow?.();
      setInfoMsg('Latest itinerary, stays & receipts synced to Cloud Firestore!');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not sync right now — check your connection.');
    } finally {
      setSyncingNow(false);
    }
  };

  const handleSaveRename = async (tripId) => {
    clearFeedback();
    if (!renameDraft.trim()) return;
    try {
      await onRenameCloudTrip?.(tripId, renameDraft.trim());
      setRenamingId(null);
      setRenameDraft('');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not rename cloud trip.');
    }
  };

  const handleDuplicate = async (tripId) => {
    clearFeedback();
    try {
      await onDuplicateCloudTrip?.(tripId);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not duplicate cloud trip.');
    }
  };

  const handleDelete = async (tripId) => {
    clearFeedback();
    try {
      await onDeleteCloudTrip?.(tripId);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not delete cloud trip.');
    }
  };

  const copyText = (text, setter) => {
    try {
      navigator.clipboard?.writeText(text);
    } catch (_err) {
      // ignore clipboard restrictions
    }
    setter(true);
    setTimeout(() => setter(false), 1800);
  };

  const collaborators = cloudMeta?.collaborators || [];
  const syncedAgoLabel = formatRelativeTime(lastSyncedAt || cloudMeta?.lastEditedBy?.at);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Roamly Account, Portable Profile & Cloud Trips"
      subtitle="Build your transferable Travel DNA once — automatically connects to every trip & invite"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 flex items-start gap-2 text-xs text-rose-900 font-bold">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
        {infoMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 flex items-start gap-2 text-xs text-emerald-900 font-bold">
            <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {!configured && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#C85A32]" />
              <span>Environment Variables Needed for Cloud Sign-In</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Add your <code className="px-1 py-0.5 rounded bg-white font-mono">VITE_FIREBASE_*</code>{' '}
              environment variables in Vercel (or local <code className="font-mono">.env.local</code>)
              to enable live Google and Email/Password accounts.
            </p>
          </div>
        )}

        {!user ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-[#E7E1D6] p-5 space-y-4 shadow-xs">
              <div className="text-center space-y-1">
                <div className="h-11 w-11 rounded-2xl bg-[#16322B] text-white flex items-center justify-center mx-auto shadow-sm">
                  <Cloud className="h-5 w-5 text-amber-300" />
                </div>
                <h4 className="text-base font-extrabold text-[#16322B]">
                  Sign In to Build Your Portable Traveler Profile
                </h4>
                <p className="text-xs text-[#6B726E] max-w-sm mx-auto">
                  New accounts start with a 30-second Traveler Profile Quiz so AI recommendations,
                  pacing, dining & invited trips automatically fit you.
                </p>
              </div>

              <button
                type="button"
                disabled={!configured || authBusy}
                onClick={handleGoogleClick}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition"
              >
                {authBusy ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4 text-amber-300" />
                )}
                <span>{authBusy ? 'Connecting...' : 'Continue with Google'}</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-[#E7E1D6] w-full" />
                <span className="bg-white px-3 text-[10px] font-extrabold uppercase tracking-wider text-[#6B726E] shrink-0">
                  or use Email & Password
                </span>
                <div className="border-t border-[#E7E1D6] w-full" />
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    clearFeedback();
                  }}
                  className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                    authMode === 'signin'
                      ? 'bg-white text-[#16322B] shadow-xs'
                      : 'text-[#6B726E] hover:text-[#16322B]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    clearFeedback();
                  }}
                  className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                    authMode === 'signup'
                      ? 'bg-white text-[#16322B] shadow-xs'
                      : 'text-[#6B726E] hover:text-[#16322B]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-2.5">
                {authMode === 'signup' && (
                  <div className="relative">
                    <User className="h-3.5 w-3.5 text-[#6B726E] absolute left-3 top-3" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your Name (e.g., Sam Barclay)"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
                    />
                  </div>
                )}

                <div className="relative">
                  <Mail className="h-3.5 w-3.5 text-[#6B726E] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
                  />
                </div>

                <div className="relative">
                  <Lock className="h-3.5 w-3.5 text-[#6B726E] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authMode === 'signup'
                        ? 'Create password (min 6 characters)'
                        : 'Password'
                    }
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-bold text-[#16322B]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {authMode === 'signin' ? (
                    <button
                      type="button"
                      disabled={!configured || authBusy}
                      onClick={handleForgotPassword}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C85A32] hover:underline disabled:opacity-40"
                    >
                      <KeyRound className="h-3 w-3" />
                      Forgot Password?
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#6B726E] inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Portable profile included
                    </span>
                  )}

                  <button
                    type="submit"
                    disabled={!configured || authBusy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B24D29] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm"
                  >
                    {authMode === 'signup' ? 'Create Account' : 'Sign In with Email'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>

            <div className="rounded-2xl bg-[#FAF8F4] border border-[#E7E1D6] p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-[#6B726E]">
                <strong className="text-[#16322B]">Testing Roamly locally?</strong> Reset to a
                blank Scotland slate or load the rich Highlands demo anytime.
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onStartCleanSlate?.();
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
                >
                  Clean Slate Scotland
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLoadScotlandDemo?.();
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 hover:bg-amber-200 text-[11px] font-extrabold text-amber-950"
                >
                  Load Sample Demo
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Signed-In User Banner */}
            <div className="rounded-2xl bg-white border border-emerald-300 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="h-10 w-10 rounded-full border-2 border-[#16322B] object-cover shrink-0"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-[#16322B] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {(user.displayName || 'RT').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#16322B] truncate">
                    {userProfile?.name || user.displayName}
                  </div>
                  <div className="text-[11px] font-semibold text-[#6B726E] truncate">
                    {user.email} ·{' '}
                    {user.provider?.includes('google') ? 'Google Account ✓' : 'Email Account ✓'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-rose-300 hover:text-rose-700 text-xs font-bold text-[#16322B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>

            {/* NEW v35.7: PORTABLE TRAVELER PROFILE CARD (QUIZ, TRANSFER & CONNECT) */}
            <div className="rounded-2xl bg-amber-50/60 border border-amber-300 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-[#16322B] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
                    <span>My Portable Traveler Profile (Travel DNA)</span>
                  </div>
                  <p className="text-[11px] text-[#6B726E] mt-0.5">
                    {userProfile
                      ? `${userProfile.pace} Pace · ${userProfile.rhythm} · ${userProfile.budgetTier} · Seat: ${userProfile.seatPref || 'Window'}`
                      : 'Take the 30-second quiz so AI optimization & invited itineraries automatically match you!'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileQuiz?.();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-[11px] font-extrabold shadow-xs"
                >
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  {userProfile ? 'Retake Quiz' : 'Start Profile Quiz'}
                </button>
              </div>

              {userProfile && (
                <div className="flex flex-wrap gap-1">
                  {(userProfile.interests || []).slice(0, 5).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[10px] font-bold text-[#16322B]"
                    >
                      {tag}
                    </span>
                  ))}
                  {(userProfile.foodGenres || []).slice(0, 3).map((food) => (
                    <span
                      key={food}
                      className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[10px] font-bold text-[#C85A32]"
                    >
                      🍽 {food}
                    </span>
                  ))}
                  {(userProfile.dietary || [])
                    .filter((d) => d !== 'No Restrictions')
                    .map((diet) => (
                      <span
                        key={diet}
                        className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[10px] font-bold text-rose-900"
                      >
                        {diet}
                      </span>
                    ))}
                </div>
              )}

              {/* Transfer & Connect Action Strip */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {userProfile && (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyTransferCode}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-amber-300 hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
                    >
                      {copiedProfileCode ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" /> Code Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 text-[#C85A32]" /> Copy Transfer Code
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onConnectProfileToTrip?.()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-[11px] font-extrabold text-emerald-950"
                    >
                      <UserCheck className="h-3 w-3 text-emerald-700" />
                      Connect Profile to This Trip
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowProfileImport((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-bold text-[#6B726E] hover:text-[#16322B]"
                >
                  <Upload className="h-3 w-3" />
                  {showProfileImport ? 'Cancel Import' : 'Import Transfer Code'}
                </button>
              </div>

              {showProfileImport && (
                <div className="pt-2 border-t border-amber-200 space-y-2">
                  <textarea
                    rows={2}
                    value={profileImportText}
                    onChange={(e) => setProfileImportText(e.target.value)}
                    placeholder="Paste ROAMLY-PROFILE:... code to transfer a Traveler Profile into this account"
                    className="w-full p-2 rounded-xl border border-amber-300 bg-white font-mono text-[11px] text-[#16322B]"
                  />
                  <button
                    type="button"
                    disabled={authBusy || !profileImportText.trim()}
                    onClick={handleImportProfileSubmit}
                    className="px-3 py-1.5 rounded-xl bg-[#16322B] disabled:opacity-40 text-white text-[11px] font-extrabold"
                  >
                    Import & Save Portable Profile
                  </button>
                </div>
              )}
            </div>

            {/* Active Shared Cloud Trip Card + 1-Click Sync Now + Relative Timestamp */}
            {activeCloudTripId ? (
              <div className="rounded-2xl bg-gradient-to-br from-[#16322B] to-[#234A40] text-white p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>
                      Cloud Sync: {syncStatus} · {syncedAgoLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={syncingNow || authBusy}
                      onClick={handleForceSync}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-extrabold text-white"
                      title="Force push your latest edits to Cloud Firestore immediately"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${syncingNow ? 'animate-spin' : ''}`}
                      />
                      {syncingNow ? 'Syncing...' : 'Sync Now'}
                    </button>
                    <button
                      type="button"
                      onClick={onLeaveCloudTrip}
                      className="text-[11px] font-bold text-emerald-200 hover:text-white underline"
                    >
                      Work Offline
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-white/10 border border-white/15 rounded-xl p-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-200">
                      Trip Invite Code
                    </div>
                    <div className="text-base sm:text-lg font-black tracking-wider font-mono">
                      {activeCloudTripId}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(activeCloudTripId, setCopiedCode)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Code
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(buildCloudInviteUrl(activeCloudTripId), setCopiedLink)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#16322B] text-xs font-extrabold"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Link Copied!
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" /> Copy Invite Link
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {cloudMeta?.lastEditedBy?.name && (
                  <div className="text-[11px] text-emerald-100/90">
                    Last updated by <strong>{cloudMeta.lastEditedBy.name}</strong> ·{' '}
                    {formatRelativeTime(cloudMeta.lastEditedBy.at)}
                  </div>
                )}

                {collaborators.length > 0 && (
                  <div className="pt-2 border-t border-white/15 space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-200 flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      <span>Signed-In Collaborators ({collaborators.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {collaborators.map((col) => (
                        <div
                          key={col.uid}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold"
                        >
                          {col.photoURL ? (
                            <img
                              src={col.photoURL}
                              alt={col.displayName}
                              className="h-4 w-4 rounded-full object-cover"
                            />
                          ) : null}
                          <span>{col.displayName}</span>
                          <span className="text-[9px] uppercase text-amber-300 font-extrabold">
                            {col.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-emerald-950">
                    Current Trip Is Local-Only
                  </div>
                  <p className="text-[11px] text-emerald-900 mt-0.5">
                    Save it to your cloud account to sync across devices & invite travel buddies.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleCreate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm shrink-0"
                >
                  <CloudUpload className="h-3.5 w-3.5 text-amber-300" />
                  Save to Cloud & Share
                </button>
              </div>
            )}

            {/* Join a Friend's Shared Trip (Auto-Connects Your Portable Profile!) */}
            <form
              onSubmit={handleJoin}
              className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2"
            >
              <div>
                <div className="text-xs font-extrabold text-[#16322B]">
                  Join an Invited Itinerary (Auto-Connects Your Profile)
                </div>
                <p className="text-[11px] text-[#6B726E]">
                  Entering an invite code connects your portable Traveler Profile directly into
                  that group's itinerary.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter Invite Code (e.g., ROAM-7K2P-9M4X)"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] font-mono text-xs font-extrabold uppercase text-[#16322B]"
                />
                <button
                  type="submit"
                  disabled={authBusy || !joinCode.trim()}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#B24D29] disabled:opacity-50 text-white text-xs font-extrabold"
                >
                  Join <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {/* My Cloud Trips Manager */}
            <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-[#16322B]">
                  My Cloud Trips ({myCloudTrips.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      onStartCleanSlate?.();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
                  >
                    <FilePlus2 className="h-3 w-3 text-[#C85A32]" />
                    New Clean Scotland Trip
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      onLoadScotlandDemo?.();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-[11px] font-extrabold text-amber-950"
                  >
                    <Sparkles className="h-3 w-3 text-[#C85A32]" />
                    Load Sample Demo
                  </button>
                </div>
              </div>

              {myCloudTrips.length === 0 ? (
                <p className="text-xs text-[#6B726E] py-2">
                  No cloud trips saved yet — click <strong>Save to Cloud & Share</strong> above to
                  save your current itinerary to your profile!
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {myCloudTrips.map((tr) => {
                    const isActive = tr.tripId === activeCloudTripId;
                    const isRenaming = renamingId === tr.tripId;
                    const isConfirmingDel = confirmDeleteId === tr.tripId;

                    return (
                      <div
                        key={tr.tripId}
                        className={`p-3 rounded-xl border text-xs space-y-2 ${
                          isActive
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-[#FAF8F4] border-[#E7E1D6]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {isRenaming ? (
                            <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                className="flex-1 px-2.5 py-1 rounded-lg border border-[#16322B] bg-white text-xs font-bold text-[#16322B]"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRename(tr.tripId)}
                                className="px-2.5 py-1 rounded-lg bg-[#16322B] text-white text-[11px] font-extrabold"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingId(null)}
                                className="p-1 text-[#6B726E]"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="min-w-0 flex-1">
                              <div className="font-extrabold text-[#16322B] truncate">
                                {tr.title}
                              </div>
                              <div className="text-[10px] font-mono font-bold text-[#6B726E]">
                                {tr.tripId} · {tr.role}
                              </div>
                            </div>
                          )}

                          {!isRenaming && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={isActive || authBusy}
                                onClick={() => onSwitchCloudTrip?.(tr.tripId)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                                  isActive
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-[#16322B] text-white hover:bg-[#1E443B]'
                                }`}
                              >
                                {isActive ? 'Active ✓' : 'Open'}
                              </button>
                              <button
                                type="button"
                                disabled={authBusy}
                                onClick={() => {
                                  setRenamingId(tr.tripId);
                                  setRenameDraft(tr.title || '');
                                  setConfirmDeleteId(null);
                                }}
                                className="p-1.5 rounded-lg bg-white border border-[#E7E1D6] hover:border-[#16322B] text-[#16322B]"
                                title="Rename cloud trip"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={authBusy}
                                onClick={() => handleDuplicate(tr.tripId)}
                                className="p-1.5 rounded-lg bg-white border border-[#E7E1D6] hover:border-[#16322B] text-[#16322B]"
                                title="Duplicate cloud trip"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                              {isConfirmingDel ? (
                                <button
                                  type="button"
                                  disabled={authBusy}
                                  onClick={() => handleDelete(tr.tripId)}
                                  className="px-2 py-1 rounded-lg bg-rose-700 text-white text-[10px] font-extrabold"
                                >
                                  Confirm?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={authBusy}
                                  onClick={() => setConfirmDeleteId(tr.tripId)}
                                  className="p-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700"
                                  title={
                                    tr.role === 'Owner'
                                      ? 'Delete cloud trip'
                                      : 'Remove from my trips'
                                  }
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}