import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Copy,
  Check,
  LogOut,
  LogIn,
  Mail,
  Lock,
  User,
  Users,
  Key,
  Trash2,
  Eye,
  EyeOff,
  Crown,
  Compass,
  Sparkles,
  FileText,
  UserMinus,
  AlertTriangle,
  Upload,
  Clock,
} from 'lucide-react';

// Unicode-safe Transfer Code helpers
export function encodeProfileTransferCode(profile) {
  try {
    const clean = {
      v: '35.8',
      displayName: profile?.displayName || '',
      uiMode: profile?.uiMode || 'copilot',
      pace: profile?.pace || 'balanced',
      morningRhythm: profile?.morningRhythm || 'standard',
      interests: Array.isArray(profile?.interests) ? profile.interests : [],
      foodGenres: Array.isArray(profile?.foodGenres) ? profile.foodGenres : [],
      dietaryNeeds: Array.isArray(profile?.dietaryNeeds) ? profile.dietaryNeeds : [],
      budgetTier: profile?.budgetTier || 'midrange',
      seatPref: profile?.seatPref || 'window',
      transitPref: profile?.transitPref || 'car',
      bio: profile?.bio || '',
      avatarColor: profile?.avatarColor || '#0f766e',
    };
    const json = JSON.stringify(clean);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return `ROAM-DNA-${btoa(binary)}`;
  } catch {
    return '';
  }
}

export function decodeProfileTransferCode(code) {
  try {
    const trimmed = String(code || '').trim();
    const raw = trimmed.startsWith('ROAM-DNA-')
      ? trimmed.slice('ROAM-DNA-'.length)
      : trimmed;
    const binary = atob(raw);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function formatRelativeTime(ts) {
  if (!ts) return 'Not synced yet';
  const date = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString();
}

const UI_MODE_META = {
  essential: { label: 'Essential Mode', icon: Compass, badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300' },
  copilot: { label: 'Full Co-Pilot', icon: Sparkles, badge: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300' },
  vip: { label: 'VIP Presentation', icon: Crown, badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
};

export function AccountAndSyncModal({
  isOpen,
  onClose,
  user,
  userProfile,
  activeTrip,
  syncStatus = 'idle',
  lastSyncedAt,
  isOwner = true,
  hostMode = false,
  collaborators = [],
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onSignOut,
  onSyncNow,
  onResendVerification,
  onOpenProfileQuiz,
  onImportProfile,
  onRevokeInviteCode,
  onUpdateCollaboratorRole,
  onRemoveCollaborator,
  onToggleHostMode,
  onOpenLegal,
  onDeleteAccount,
}) {
  const [activeTab, setActiveTab] = useState('account');
  const [authMode, setAuthMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [copiedKey, setCopiedKey] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importStatus, setImportStatus] = useState('');

  const [verificationSent, setVerificationSent] = useState(false);
  const [revokingCode, setRevokingCode] = useState(false);

  const [deleteStepOpen, setDeleteStepOpen] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setAuthError('');
      setImportStatus('');
      setDeleteStepOpen(false);
      setDeleteConfirmInput('');
      setDeleteError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const transferCode = userProfile ? encodeProfileTransferCode(userProfile) : '';
  const modeInfo = UI_MODE_META[userProfile?.uiMode || 'copilot'] || UI_MODE_META.copilot;
  const ModeIcon = modeInfo.icon;

  const handleCopy = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2200);
    } catch {
      setCopiedKey('');
    }
  };

  const handleEmailAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError('Enter both an email address and password.');
      return;
    }
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        await onEmailSignUp?.(email.trim(), password);
      } else {
        await onEmailSignIn?.(email.trim(), password);
      }
      setEmail('');
      setPassword('');
    } catch (err) {
      setAuthError(err?.message || 'Authentication failed. Check your details and try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await onGoogleSignIn?.();
    } catch (err) {
      setAuthError(err?.message || 'Google sign-in could not be completed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleImportSubmit = async () => {
    const decoded = decodeProfileTransferCode(importCode);
    if (!decoded) {
      setImportStatus('Invalid transfer code. Paste the full ROAM-DNA-... string.');
      return;
    }
    try {
      await onImportProfile?.(decoded);
      setImportStatus('Portable Traveler Profile imported and synced.');
      setImportCode('');
      setTimeout(() => {
        setImportOpen(false);
        setImportStatus('');
      }, 1500);
    } catch (err) {
      setImportStatus(err?.message || 'Could not import profile.');
    }
  };

  const handleResendVerify = async () => {
    try {
      await onResendVerification?.();
      setVerificationSent(true);
      setTimeout(() => setVerificationSent(false), 5000);
    } catch {
      // handled upstream via toast
    }
  };

  const handleRevokeClick = async () => {
    if (!onRevokeInviteCode || revokingCode) return;
    setRevokingCode(true);
    try {
      await onRevokeInviteCode();
    } finally {
      setRevokingCode(false);
    }
  };

  const handleDeleteAccountConfirm = async () => {
    if (deleteConfirmInput.trim().toUpperCase() !== 'DELETE') return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await onDeleteAccount?.();
      onClose?.();
    } catch (err) {
      setDeleteError(
        err?.message ||
          'For security, please sign out and sign back in right before deleting your account.'
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const needsEmailVerification =
    user &&
    !user.emailVerified &&
    user.providerData?.some((p) => p.providerId === 'password');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-600/10 dark:bg-teal-500/20 flex items-center justify-center text-teal-700 dark:text-teal-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {user ? 'Account, Privacy & Cloud Sync' : 'Sign In to Roamly'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? user.email || 'Signed-in Traveler'
                  : 'Sync itineraries, unlock AI optimization & carry your portable profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Signed-Out Auth View */}
        {!user ? (
          <div className="p-6 overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={authLoading}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition"
            >
              <LogIn className="h-4 w-4" />
              Continue with Google
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="px-3 text-xs uppercase tracking-wider text-slate-400 bg-white dark:bg-slate-900 shrink-0">
                or email
              </span>
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            </div>

            <form onSubmit={handleEmailAuthSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 transition"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'signup'
                  ? 'Create Free Account'
                  : 'Sign In'}
              </button>
            </form>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  setAuthError('');
                }}
                className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
              >
                {authMode === 'signin'
                  ? 'Need an account? Sign up'
                  : 'Already have an account? Sign in'}
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal?.('privacy')}
                className="hover:underline"
              >
                Privacy & Terms
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Signed-In Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 bg-white dark:bg-slate-900 gap-2">
              {[
                { id: 'account', label: 'Profile & Sync', icon: User },
                { id: 'sharing', label: 'Sharing & Roles', icon: Users },
                { id: 'security', label: 'Privacy & Vault', icon: Lock },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 transition ${
                      active
                        ? 'border-teal-600 text-teal-700 dark:text-teal-300'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Email Verification Alert */}
              {needsEmailVerification && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900 dark:text-amber-200">
                      <span className="font-semibold">Verify your email</span> to protect account
                      recovery and shared-trip access.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleResendVerify}
                    disabled={verificationSent}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 disabled:opacity-60 transition"
                  >
                    {verificationSent ? 'Sent!' : 'Resend Link'}
                  </button>
                </div>
              )}

              {/* TAB 1: PROFILE & CLOUD SYNC */}
              {activeTab === 'account' && (
                <div className="space-y-4">
                  {/* Live Sync Status Card */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            syncStatus === 'error'
                              ? 'bg-rose-500'
                              : syncStatus === 'syncing'
                              ? 'bg-amber-500 animate-pulse'
                              : 'bg-emerald-500'
                          }`}
                        />
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Cloud Sync{' '}
                          {syncStatus === 'syncing'
                            ? 'in progress...'
                            : syncStatus === 'error'
                            ? 'needs attention'
                            : 'Active'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Last synced: {formatRelativeTime(lastSyncedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSyncNow?.()}
                      disabled={syncStatus === 'syncing'}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 transition"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                      />
                      Sync Now
                    </button>
                  </div>

                  {/* Portable Traveler Profile Card */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-11 w-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                          style={{ backgroundColor: userProfile?.avatarColor || '#0f766e' }}
                        >
                          {(userProfile?.displayName || user.displayName || user.email || 'R')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              {userProfile?.displayName || user.displayName || 'Traveler Profile'}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${modeInfo.badge}`}
                            >
                              <ModeIcon className="h-3 w-3" />
                              {modeInfo.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Auto-connects to every itinerary you create or join
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose?.();
                          onOpenProfileQuiz?.();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                      >
                        {userProfile?.completedQuiz ? 'Edit Profile / Mode' : 'Take Profile Quiz'}
                      </button>
                    </div>

                    {userProfile?.completedQuiz ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                          <span className="text-[10px] uppercase tracking-wide text-slate-400 block">
                            Pace
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                            {userProfile.pace || 'Balanced'}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                          <span className="text-[10px] uppercase tracking-wide text-slate-400 block">
                            Mornings
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                            {userProfile.morningRhythm || 'Standard'}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                          <span className="text-[10px] uppercase tracking-wide text-slate-400 block">
                            Tier
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                            {userProfile.budgetTier || 'Mid-Range'}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                          <span className="text-[10px] uppercase tracking-wide text-slate-400 block">
                            Dietary
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                            {userProfile.dietaryNeeds?.length
                              ? userProfile.dietaryNeeds.join(', ')
                              : 'None'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-200">
                        Complete the 60-second quiz to personalize AI routing, dining alerts, and
                        your Essential / Full Co-Pilot / VIP interface mode.
                      </div>
                    )}

                    {/* Transfer Code Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={!transferCode}
                        onClick={() => handleCopy(transferCode, 'dna')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 transition"
                      >
                        {copiedKey === 'dna' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Transfer Code Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Transfer Code
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setImportOpen((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Import Profile Code
                      </button>
                    </div>

                    {importOpen && (
                      <div className="space-y-2 pt-1">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={importCode}
                            onChange={(e) => setImportCode(e.target.value)}
                            placeholder="Paste ROAM-DNA-... transfer code"
                            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                          <button
                            type="button"
                            onClick={handleImportSubmit}
                            className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
                          >
                            Apply
                          </button>
                        </div>
                        {importStatus && (
                          <p className="text-xs text-teal-700 dark:text-teal-300">{importStatus}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Sign Out */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onSignOut?.()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: SHARING, HOST MODE & COLLABORATOR ROLES */}
              {activeTab === 'sharing' && (
                <div className="space-y-4">
                  {/* Host Mode Toggle */}
                  <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        {hostMode ? (
                          <EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        )}
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Host Mode (Hide Prices & Costs)
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Masks hotel totals, activity pricing, and budget breakdowns for white-glove
                        client sharing or surprise trips.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hostMode}
                      disabled={!isOwner}
                      onClick={() => onToggleHostMode?.(!hostMode)}
                      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors disabled:opacity-40 ${
                        hostMode ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          hostMode ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Active Trip Invite Code & Revoke */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Active Trip Invite Code
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Zero-PII link: passports, KTN, and personal vault notes are never shared.
                        </p>
                      </div>
                      <Key className="h-4 w-4 text-slate-400 shrink-0" />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <code className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                        {activeTrip?.shareCode || activeTrip?.id || 'Local Trip (Sync to share)'}
                      </code>

                      {activeTrip?.shareCode && (
                        <button
                          type="button"
                          onClick={() => handleCopy(activeTrip.shareCode, 'shareCode')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition"
                        >
                          {copiedKey === 'shareCode' ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Code
                            </>
                          )}
                        </button>
                      )}

                      {isOwner && activeTrip?.shareCode && (
                        <button
                          type="button"
                          onClick={handleRevokeClick}
                          disabled={revokingCode}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold disabled:opacity-50 transition"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${revokingCode ? 'animate-spin' : ''}`} />
                          Revoke & Rotate Code
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collaborator Roles */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Trip Collaborators ({collaborators.length})
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        {isOwner ? 'Owner controls active' : 'View-only permissions'}
                      </span>
                    </div>

                    {collaborators.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                        No other travelers have joined this cloud itinerary yet. Share the invite
                        code above to link their Portable Traveler Profiles.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {collaborators.map((member) => {
                          const isSelf = member.uid === user.uid;
                          const isTripOwner = member.role === 'owner';
                          return (
                            <div
                              key={member.uid || member.email}
                              className="py-2.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                  {member.displayName || member.email || 'Traveler'}
                                  {isSelf && ' (You)'}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {member.email || member.uid}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {isTripOwner ? (
                                  <span className="px-2.5 py-1 rounded-md bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 text-[11px] font-semibold">
                                    Owner
                                  </span>
                                ) : isOwner ? (
                                  <>
                                    <select
                                      value={member.role || 'viewer'}
                                      onChange={(e) =>
                                        onUpdateCollaboratorRole?.(member.uid, e.target.value)
                                      }
                                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                                    >
                                      <option value="editor">Editor</option>
                                      <option value="viewer">Viewer</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveCollaborator?.(member.uid)}
                                      title="Remove collaborator"
                                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                                    >
                                      <UserMinus className="h-4 w-4" />
                                    </button>
                                  </>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold capitalize">
                                    {member.role || 'viewer'}
                                  </span>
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

              {/* TAB 3: PRIVACY, PRIVATE VAULT & DELETE ACCOUNT */}
              {activeTab === 'security' && (
                <div className="space-y-4">
                  {/* Private Vault Guarantee */}
                  <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                        Isolated Private Document Vault
                      </h3>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        Passport numbers, Known Traveler Numbers (KTN), Global Entry IDs, medevac
                        policy numbers, and concierge phone lines are stored exclusively under your
                        private account path (<code className="font-mono">users/&#123;uid&#125;</code>)
                        and automatically stripped before any itinerary is synced or shared.
                      </p>
                    </div>
                  </div>

                  {/* Legal & Compliance */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-slate-500" />
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Legal & Data Practices
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Review how Roamly protects client data and intellectual property.
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.('privacy')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                      >
                        Privacy Policy
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.('terms')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                      >
                        Terms of Service
                      </button>
                    </div>
                  </div>

                  {/* Danger Zone: 1-Click Account Deletion */}
                  <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                          Delete Account & Cloud Data
                        </h3>
                        <p className="text-xs text-rose-800/80 dark:text-rose-300/80">
                          Permanently deletes your Roamly profile, private vault documents, and
                          owned cloud trips. This action cannot be undone.
                        </p>
                      </div>
                    </div>

                    {!deleteStepOpen ? (
                      <button
                        type="button"
                        onClick={() => setDeleteStepOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete My Account
                      </button>
                    ) : (
                      <div className="space-y-2.5 pt-2 border-t border-rose-200 dark:border-rose-900">
                        <label className="block text-xs font-semibold text-rose-900 dark:text-rose-200">
                          Type <span className="font-mono underline">DELETE</span> to permanently
                          erase your account:
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={deleteConfirmInput}
                            onChange={(e) => setDeleteConfirmInput(e.target.value)}
                            placeholder="DELETE"
                            className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                          <button
                            type="button"
                            disabled={
                              deleteLoading || deleteConfirmInput.trim().toUpperCase() !== 'DELETE'
                            }
                            onClick={handleDeleteAccountConfirm}
                            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-40 transition"
                          >
                            {deleteLoading ? 'Deleting...' : 'Confirm Deletion'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteStepOpen(false);
                              setDeleteConfirmInput('');
                              setDeleteError('');
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                        {deleteError && (
                          <p className="text-xs text-rose-700 dark:text-rose-300">{deleteError}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AccountAndSyncModal;
