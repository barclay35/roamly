// ============================================================================
// Roamly v35.3 — Google Sign-In Profile & Real-Time Shared Cloud Trip Modal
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
} from 'lucide-react';
import {
  isCloudConfigured,
  buildCloudInviteUrl,
} from '../utils/cloudSync';
import { ModalShell } from '../components/UiPrimitives';

export default function AccountAndSyncModal({
  open,
  onClose,
  user,
  activeCloudTripId,
  cloudMeta,
  myCloudTrips = [],
  authBusy,
  syncStatus,
  onSignInGoogle,
  onSignOut,
  onCreateCloudTrip,
  onJoinCloudTrip,
  onSwitchCloudTrip,
  onLeaveCloudTrip,
}) {
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const configured = isCloudConfigured();

  const handleSignIn = async () => {
    setErrorMsg('');
    try {
      await onSignInGoogle();
    } catch (err) {
      setErrorMsg(err?.message || 'Google Sign-In could not complete.');
    }
  };

  const handleCreate = async () => {
    setErrorMsg('');
    try {
      await onCreateCloudTrip();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not publish trip to the cloud.');
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setErrorMsg('');
    try {
      await onJoinCloudTrip(joinCode);
      setJoinCode('');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not join trip with that code.');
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

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Roamly Account & Live Shared Trips"
      subtitle="Sign in with Google so every traveler can co-edit the same trip live from their own account"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Error Banner */}
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 flex items-start gap-2 text-xs text-rose-900 font-bold">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Setup Needed Notice (Shown only until Firebase keys are pasted) */}
        {!configured && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-2">
            <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#C85A32]" />
              <span>One Quick Step to Activate Live Google Sign-In</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Your Roamly app is already wired for real Google accounts and live multi-traveler
              cloud sync! To turn it on, follow the 5-minute free Firebase setup guide and paste
              your 6-line web config into{' '}
              <code className="px-1.5 py-0.5 rounded bg-white border border-amber-200 font-mono text-[11px]">
                src/utils/cloudSync.js
              </code>
              .
            </p>
            <p className="text-[11px] text-amber-800">
              Until then, all of your itinerary edits continue auto-saving locally in this browser.
            </p>
          </div>
        )}

        {/* 1. GOOGLE PROFILE / SIGN-IN CARD */}
        {!user ? (
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-5 text-center space-y-3 shadow-xs">
            <div className="h-12 w-12 rounded-2xl bg-[#16322B] text-white flex items-center justify-center mx-auto shadow-sm">
              <Cloud className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-[#16322B]">
                Sign in with Your Google Account
              </h4>
              <p className="text-xs text-[#6B726E] mt-1 max-w-sm mx-auto">
                Save your trip to the cloud, invite travel buddies with a 1-tap code, and watch
                itinerary, hotel, and expense updates sync live across devices.
              </p>
            </div>
            <button
              type="button"
              disabled={!configured || authBusy}
              onClick={handleSignIn}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition"
            >
              {authBusy ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4 text-amber-300" />
              )}
              <span>{authBusy ? 'Signing In...' : 'Continue with Google'}</span>
            </button>
            <div className="text-[11px] text-[#6B726E] flex items-center justify-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Each traveler signs in with their own unique Google profile</span>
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
                    {user.displayName}
                  </div>
                  <div className="text-[11px] font-semibold text-[#6B726E] truncate">
                    {user.email} · Google Connected ✓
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

            {/* 2. ACTIVE CLOUD TRIP & SHAREABLE INVITE CODE */}
            {activeCloudTripId ? (
              <div className="rounded-2xl bg-gradient-to-br from-[#16322B] to-[#234A40] text-white p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Live Cloud Sync Active ({syncStatus})</span>
                  </div>
                  <button
                    type="button"
                    onClick={onLeaveCloudTrip}
                    className="text-[11px] font-bold text-emerald-200 hover:text-white underline"
                  >
                    Disconnect Local Copy
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-white/10 border border-white/15 rounded-xl p-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-200">
                      Trip Invite Code
                    </div>
                    <div className="text-lg font-black tracking-wider font-mono">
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
                    Last updated by <strong>{cloudMeta.lastEditedBy.name}</strong>
                  </div>
                )}

                {/* Live Collaborators Roster */}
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
                    This Trip Is Currently Local-Only
                  </div>
                  <p className="text-[11px] text-emerald-900 mt-0.5">
                    Publish it to your cloud account to generate a live invite code for fellow
                    travelers.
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

            {/* 3. JOIN A FRIEND'S SHARED TRIP */}
            <form
              onSubmit={handleJoin}
              className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-[#16322B]">
                Join Another Traveler's Shared Trip
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter Invite Code (e.g., ROAM-7K2P)"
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

            {/* 4. MY CLOUD TRIPS LIST */}
            {myCloudTrips.length > 0 && (
              <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#16322B]">
                  My Cloud Trips ({myCloudTrips.length})
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {myCloudTrips.map((tr) => {
                    const isActive = tr.tripId === activeCloudTripId;
                    return (
                      <div
                        key={tr.tripId}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs ${
                          isActive
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-[#FAF8F4] border-[#E7E1D6]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#16322B] truncate">
                            {tr.title}
                          </div>
                          <div className="text-[10px] font-mono font-bold text-[#6B726E]">
                            {tr.tripId} · {tr.role}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isActive || authBusy}
                          onClick={() => onSwitchCloudTrip(tr.tripId)}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                            isActive
                              ? 'bg-emerald-700 text-white'
                              : 'bg-[#16322B] text-white hover:bg-[#1E443B]'
                          }`}
                        >
                          {isActive ? 'Active ✓' : 'Open'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalShell>
  );
}