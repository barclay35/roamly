// ============================================================================
// Roamly v35.5 — Collaborative Group Tab
// Links Signed-In Google/Email Accounts to Traveler Profiles (with Avatars),
// Passport 6-Month Guard, 6-Accessory Plug-In Care Dock & Live Activity Feed
// File: src/tabs/GroupTab.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  Users,
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  Baby,
  Accessibility,
  Heart,
  Utensils,
  BatteryCharging,
  Camera,
  Clock,
  Sliders,
  CheckCircle2,
  Footprints,
  Globe,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Plane,
  Cloud,
  CloudUpload,
  LogIn,
  Link2,
  Check,
  UserCheck,
  UserPlus,
  History,
} from 'lucide-react';
import { formatTime12, formatDateShort } from '../utils/formatters';
import { INFANT_PRESETS, MOBILITY_PRESETS } from '../data/catalog';
import {
  EXTRA_ADDON_DEFAULTS,
  CHEF_ALLERGY_TRANSLATIONS,
} from '../data/ultimateData';
import { checkPassportValidity } from '../utils/liveApis';
import { buildCloudInviteUrl } from '../utils/cloudSync';

const ALLERGY_OPTIONS = [
  'Vegetarian',
  'Pescatarian',
  'Gluten-Free',
  'Dairy-Free',
  'Nut Allergy',
  'Shellfish',
];

const SEAT_PREFS = ['Window', 'Aisle', 'Middle', 'Extra Legroom', 'Bulkhead / Bassinet'];
const ETA_STATUSES = ['Approved', 'Pending', 'Not Applied'];

const formatActivityTime = (iso) => {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch (_err) {
    return '';
  }
};

export default function GroupTab({
  state,
  cloudUser,
  activeCloudTripId,
  cloudMeta,
  actions,
}) {
  const [openSettings, setOpenSettings] = useState({});
  const [editingDocsId, setEditingDocsId] = useState(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const toggleSettings = (key) =>
    setOpenSettings((prev) => ({ ...prev, [key]: !prev[key] }));

  const care = state.careAddOns || {};

  const mobility = {
    enabled: false,
    label: 'Senior / Mobility Care',
    preset: 'lowImpact',
    wheelchairNeeded: false,
    avoidStairsCobbles: true,
    maxWalkKm: 2.5,
    restTime: '14:00',
    restDurationMins: 60,
    assistanceNotes: MOBILITY_PRESETS.lowImpact.assistanceNotes,
    ...(care.mobility || {}),
  };

  const infant = {
    enabled: false,
    name: 'Baby Leo',
    preset: 'crawler',
    ageMonths: 11,
    napTime: '13:00',
    napDurationMins: 90,
    gearNotes: INFANT_PRESETS.crawler.gearNotes,
    ...(care.infant || {}),
  };

  const pet = { ...EXTRA_ADDON_DEFAULTS.pet, ...(care.pet || {}) };
  const dietary = { ...EXTRA_ADDON_DEFAULTS.dietary, ...(care.dietary || {}) };
  const ev = { ...EXTRA_ADDON_DEFAULTS.ev, ...(care.ev || {}) };
  const photo = { ...EXTRA_ADDON_DEFAULTS.photo, ...(care.photo || {}) };

  const activeAddOnCount = [
    mobility.enabled,
    infant.enabled,
    pet.enabled,
    dietary.enabled,
    ev.enabled,
    photo.enabled,
  ].filter(Boolean).length;

  const toggleAllergyTag = (tag) => {
    const cur = dietary.allergies || [];
    const next = cur.includes(tag) ? cur.filter((x) => x !== tag) : [...cur, tag];
    actions.updateCareAddOn('dietary', { allergies: next });
  };

  const collaborators = cloudMeta?.collaborators || [];
  const activityLog = (state.activityLog || []).slice(0, 12);
  const userLinkedToTraveler = Boolean(
    cloudUser && (state.travelers || []).some((t) => t.uid === cloudUser.uid)
  );

  const handleCopyInvite = () => {
    if (!activeCloudTripId) return;
    try {
      navigator.clipboard?.writeText(buildCloudInviteUrl(activeCloudTripId));
    } catch (_err) {
      // ignore restricted clipboard
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* 1. GROUP HEADER + QUIZ / QUICK ADD ACTIONS */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-2">
            <Users className="h-4 w-4 text-[#C85A32]" />
            <span>Traveler Profiles, Linked Accounts & Group Preferences</span>
          </h3>
          <p className="text-xs text-[#6B726E] mt-0.5">
            Link signed-in accounts to traveler profiles for real avatars on splits, track 6-month
            passport validity, and customize quiz preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => actions.openQuizModal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            + Add Traveler via Quiz
          </button>
          <button
            type="button"
            onClick={() => actions.openTravelerEditModal(null)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-xs font-bold text-[#16322B]"
          >
            <Plus className="h-3.5 w-3.5" />
            Quick Add
          </button>
        </div>
      </div>

      {/* Prompt to link signed-in account to a Traveler card */}
      {cloudUser && !userLinkedToTraveler && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-emerald-950">
            <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>
              Signed in as <strong>{cloudUser.displayName}</strong> — click{' '}
              <strong>Link Me</strong> on your card below or add yourself to the traveler roster.
            </span>
          </div>
          <button
            type="button"
            onClick={() => actions.addSignedInUserAsTraveler?.()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            + Add Me as Traveler
          </button>
        </div>
      )}

      {/* 2. TRAVELER PROFILE CARDS + LINKED ACCOUNT BADGES + PASSPORT GUARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.travelers.map((t) => {
          const passCheck = checkPassportValidity(t.passportExpiry, state.startDate);
          const isEditingDocs = editingDocsId === t.id;
          const etaStatus = t.etaStatus || 'Not Applied';
          const isMyLinkedCard = Boolean(cloudUser && t.uid === cloudUser.uid);

          const passToneCls =
            passCheck.status === 'expired'
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : passCheck.status === 'warn'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : passCheck.status === 'ok'
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : 'bg-[#FAF8F4] border-[#E7E1D6] text-[#6B726E]';

          return (
            <div
              key={t.id}
              className={`rounded-2xl bg-white border p-4 shadow-sm space-y-3 ${
                isMyLinkedCard ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-[#E7E1D6]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {t.photoURL ? (
                    <img
                      src={t.photoURL}
                      alt={t.name}
                      className="h-9 w-9 rounded-full border-2 border-[#16322B] object-cover shrink-0"
                    />
                  ) : (
                    <span className="h-9 w-9 rounded-full bg-[#16322B] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {(t.name || 'TR').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-sm font-extrabold text-[#16322B] truncate">{t.name}</h4>
                      {t.uid && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[9px] font-extrabold">
                          <Check className="h-2.5 w-2.5" />
                          {isMyLinkedCard ? 'You' : 'Linked'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-[#6B726E] truncate">
                      {t.role} · {t.pace} Pace · {t.rhythm} · {t.budgetTier}
                    </div>
                    {t.email && (
                      <div className="text-[10px] font-medium text-emerald-800 truncate">
                        {t.email}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {cloudUser && !t.uid && !userLinkedToTraveler && (
                    <button
                      type="button"
                      onClick={() => actions.linkAccountToTraveler?.(t.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 text-[10px] font-extrabold hover:bg-emerald-100"
                      title="Link your signed-in account & avatar to this traveler"
                    >
                      <UserCheck className="h-3 w-3" />
                      Link Me
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => actions.openQuizModal(t)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-extrabold"
                  >
                    <Sparkles className="h-3 w-3" />
                    Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => actions.openTravelerEditModal(t)}
                    className="p-1.5 rounded-lg border border-[#E7E1D6] bg-[#FAF8F4] text-[#16322B]"
                    title="Edit traveler"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  {state.travelers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => actions.removeTraveler(t.id)}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700"
                      title="Remove traveler"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {t.styleSummary && (
                <p className="text-xs text-[#6B726E] italic">"{t.styleSummary}"</p>
              )}

              <div className="flex flex-wrap gap-1">
                {(t.interests || []).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-900"
                  >
                    {tag}
                  </span>
                ))}
                {(t.foodGenres || []).map((food) => (
                  <span
                    key={food}
                    className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-900"
                  >
                    🍽 {food}
                  </span>
                ))}
                {(t.dietary || []).map((diet) => (
                  <span
                    key={diet}
                    className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700"
                  >
                    {diet}
                  </span>
                ))}
              </div>

              {/* PASSPORT 6-MONTH GUARD, KTN, SEAT PREF & UK ETA PANEL */}
              <div className={`rounded-xl border p-3 space-y-2 ${passToneCls}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                    {passCheck.status === 'expired' || passCheck.status === 'warn' ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    )}
                    <span>Passport & Flight Docs Guard</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingDocsId(isEditingDocs ? null : t.id)}
                    className="text-[11px] font-extrabold underline hover:opacity-80"
                  >
                    {isEditingDocs ? 'Done' : 'Edit Docs'}
                  </button>
                </div>

                {!isEditingDocs ? (
                  <div className="space-y-1.5 text-[11px]">
                    <div className="font-bold">
                      Passport:{' '}
                      {t.passportExpiry ? (
                        <>
                          Exp {formatDateShort(t.passportExpiry)} · {passCheck.message}
                        </>
                      ) : (
                        passCheck.message
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-black/10 font-bold text-[#16322B]">
                        <FileText className="h-3 w-3 text-[#C85A32]" />
                        UK ETA:{' '}
                        <strong
                          className={
                            etaStatus === 'Approved'
                              ? 'text-emerald-700'
                              : etaStatus === 'Pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }
                        >
                          {etaStatus}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-black/10 font-bold text-[#16322B]">
                        <Plane className="h-3 w-3 text-[#16322B]" />
                        Seat: {t.seatPref || 'Window'}
                      </span>
                      {t.ktn && (
                        <span className="px-2 py-0.5 rounded-md bg-white/80 border border-black/10 font-mono font-bold text-[#16322B]">
                          KTN: {t.ktn}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <label className="space-y-1 font-bold text-[#6B726E]">
                      <span>Passport Expiration</span>
                      <input
                        type="date"
                        value={t.passportExpiry || ''}
                        onChange={(e) =>
                          actions.updateTravelerDocs?.(t.id, {
                            passportExpiry: e.target.value,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      />
                    </label>
                    <label className="space-y-1 font-bold text-[#6B726E]">
                      <span>UK ETA Status</span>
                      <select
                        value={etaStatus}
                        onChange={(e) =>
                          actions.updateTravelerDocs?.(t.id, { etaStatus: e.target.value })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      >
                        {ETA_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 font-bold text-[#6B726E]">
                      <span>Global Entry / KTN</span>
                      <input
                        type="text"
                        value={t.ktn || ''}
                        onChange={(e) =>
                          actions.updateTravelerDocs?.(t.id, { ktn: e.target.value })
                        }
                        placeholder="e.g., TT98412041"
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-mono font-bold text-[#16322B]"
                      />
                    </label>
                    <label className="space-y-1 font-bold text-[#6B726E]">
                      <span>Seat Preference</span>
                      <select
                        value={t.seatPref || 'Window'}
                        onChange={(e) =>
                          actions.updateTravelerDocs?.(t.id, { seatPref: e.target.value })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      >
                        {SEAT_PREFS.map((sp) => (
                          <option key={sp} value={sp}>
                            {sp}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. FULL 6-ACCESSORY OPTIONAL TRAVEL CARE ADD-ONS DOCK */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#C85A32]" />
              <span>Optional Travel Care & Specialty Add-Ons Dock</span>
            </h3>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Keep your base itinerary clutter-free—plug in only the accessories your trip needs to
              adapt terrain badges, hotel intel, packing checklists, EV range, chef cards & drone
              rules across the entire app.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#E7E1D6] text-[11px] font-extrabold text-[#16322B]">
            {activeAddOnCount} of 6 Plug-Ins Active
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* ADD-ON 1: ACCESSIBILITY & SENIOR MOBILITY */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition ${
              mobility.enabled
                ? 'bg-sky-50/40 border-sky-400 shadow-xs'
                : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    mobility.enabled
                      ? 'bg-sky-600 border-sky-700 text-white'
                      : 'bg-white border-[#E7E1D6] text-sky-700'
                  }`}
                >
                  <Accessibility className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-[#16322B]">
                      Accessibility & Senior Mobility
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        mobility.enabled
                          ? 'bg-sky-100 text-sky-900'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {mobility.enabled ? 'Plug-In ON' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    {mobility.enabled
                      ? `${MOBILITY_PRESETS[mobility.preset]?.label || mobility.label} · Max ${
                          mobility.maxWalkKm
                        } km/day · Rest @ ${formatTime12(mobility.restTime)}`
                      : 'Step-free terrain badges, 1-click accessible swaps, gentle walking caps & 48h Airport Special Assistance reminders.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOn = !mobility.enabled;
                  actions.updateCareAddOn('mobility', { enabled: nextOn });
                  if (nextOn) setOpenSettings((p) => ({ ...p, mobility: true }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  mobility.enabled
                    ? 'bg-sky-700 hover:bg-sky-800 text-white'
                    : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                }`}
              >
                {mobility.enabled ? 'Turn Off' : '+ Enable'}
              </button>
            </div>

            {mobility.enabled && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-sky-950">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-sky-200">
                      <CheckCircle2 className="h-3 w-3 text-sky-600" />
                      {mobility.wheelchairNeeded ? 'Strict Step-Free' : 'Low-Impact Pace'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-sky-200">
                      <Footprints className="h-3 w-3 text-sky-600" />
                      Cap: {mobility.maxWalkKm} km
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-sky-200">
                      <Clock className="h-3 w-3 text-sky-600" />
                      Rest {mobility.restDurationMins}m
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSettings('mobility')}
                    className="text-xs font-extrabold text-sky-800 hover:underline"
                  >
                    {openSettings.mobility ? 'Hide Settings' : 'Customize'}
                  </button>
                </div>

                {openSettings.mobility && (
                  <div className="pt-3 border-t border-sky-200/80 space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Object.entries(MOBILITY_PRESETS).map(([key, preset]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            actions.updateCareAddOn('mobility', {
                              preset: key,
                              label: preset.label,
                              wheelchairNeeded: preset.wheelchairNeeded,
                              avoidStairsCobbles: preset.avoidStairsCobbles,
                              maxWalkKm: preset.maxWalkKm,
                              restTime: preset.restTime,
                              restDurationMins: preset.restDurationMins,
                              assistanceNotes: preset.assistanceNotes,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            mobility.preset === key
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-white text-[#16322B] border-[#E7E1D6]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Care Profile Label</span>
                        <input
                          type="text"
                          value={mobility.label}
                          onChange={(e) =>
                            actions.updateCareAddOn('mobility', { label: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Daily Walking Cap (km)</span>
                        <input
                          type="number"
                          min="0.5"
                          max="10"
                          step="0.5"
                          value={mobility.maxWalkKm}
                          onChange={(e) =>
                            actions.updateCareAddOn('mobility', {
                              maxWalkKm: Number(e.target.value) || 2.5,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Preferred Seated Rest</span>
                        <input
                          type="time"
                          value={mobility.restTime}
                          onChange={(e) =>
                            actions.updateCareAddOn('mobility', { restTime: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Rest Duration (mins)</span>
                        <input
                          type="number"
                          min="30"
                          max="150"
                          step="15"
                          value={mobility.restDurationMins}
                          onChange={(e) =>
                            actions.updateCareAddOn('mobility', {
                              restDurationMins: Number(e.target.value) || 60,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs font-bold text-[#16322B]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(mobility.wheelchairNeeded)}
                          onChange={(e) =>
                            actions.updateCareAddOn('mobility', {
                              wheelchairNeeded: e.target.checked,
                            })
                          }
                          className="accent-sky-700"
                        />
                        <span>Wheelchair / Strict Step-Free Only</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(mobility.avoidStairsCobbles)}
                          onChange={(e) =>
                            actions.updateCareAddOn('mobility', {
                              avoidStairsCobbles: e.target.checked,
                            })
                          }
                          className="accent-sky-700"
                        />
                        <span>Flag Steep Trails & Cobbles</span>
                      </label>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ADD-ON 2: INFANT & TODDLER CARE */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition ${
              infant.enabled
                ? 'bg-amber-50/40 border-amber-400 shadow-xs'
                : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    infant.enabled
                      ? 'bg-[#C85A32] border-[#AD4A26] text-white'
                      : 'bg-white border-[#E7E1D6] text-[#C85A32]'
                  }`}
                >
                  <Baby className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-[#16322B]">
                      Infant & Toddler Care
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        infant.enabled
                          ? 'bg-amber-100 text-amber-950'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {infant.enabled ? 'Plug-In ON' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    {infant.enabled
                      ? `${infant.name} (${infant.ageMonths} mos) · Nap @ ${formatTime12(
                          infant.napTime
                        )} (${infant.napDurationMins}m)`
                      : 'Protected nap windows, stroller vs. carrier tips, hotel crib specs, pediatric urgent care & baby packing list.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOn = !infant.enabled;
                  actions.updateCareAddOn('infant', { enabled: nextOn });
                  if (nextOn) setOpenSettings((p) => ({ ...p, infant: true }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  infant.enabled
                    ? 'bg-[#C85A32] hover:bg-[#AD4A26] text-white'
                    : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                }`}
              >
                {infant.enabled ? 'Turn Off' : '+ Enable'}
              </button>
            </div>

            {infant.enabled && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-[11px] font-semibold text-amber-950">
                    {infant.gearNotes}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSettings('infant')}
                    className="text-xs font-extrabold text-[#C85A32] hover:underline shrink-0"
                  >
                    {openSettings.infant ? 'Hide Settings' : 'Customize'}
                  </button>
                </div>

                {openSettings.infant && (
                  <div className="pt-3 border-t border-amber-200/80 space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Object.entries(INFANT_PRESETS).map(([key, preset]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            actions.updateCareAddOn('infant', {
                              preset: key,
                              ageMonths: preset.ageMonths,
                              napTime: preset.napTime,
                              napDurationMins: preset.napDurationMins,
                              gearNotes: preset.gearNotes,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            infant.preset === key
                              ? 'bg-[#C85A32] text-white border-[#C85A32]'
                              : 'bg-white text-[#16322B] border-[#E7E1D6]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Child Name</span>
                        <input
                          type="text"
                          value={infant.name}
                          onChange={(e) =>
                            actions.updateCareAddOn('infant', { name: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Age (Months)</span>
                        <input
                          type="number"
                          min="1"
                          max="48"
                          value={infant.ageMonths}
                          onChange={(e) =>
                            actions.updateCareAddOn('infant', {
                              ageMonths: Number(e.target.value) || 11,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Preferred Nap Time</span>
                        <input
                          type="time"
                          value={infant.napTime}
                          onChange={(e) =>
                            actions.updateCareAddOn('infant', { napTime: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                      <label className="text-xs font-bold text-[#6B726E] space-y-1">
                        <span>Nap Duration (mins)</span>
                        <input
                          type="number"
                          min="30"
                          max="180"
                          step="15"
                          value={infant.napDurationMins}
                          onChange={(e) =>
                            actions.updateCareAddOn('infant', {
                              napDurationMins: Number(e.target.value) || 90,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ADD-ON 3: PET / DOG-FRIENDLY TRAVEL */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition ${
              pet.enabled
                ? 'bg-emerald-50/40 border-emerald-400 shadow-xs'
                : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    pet.enabled
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : 'bg-white border-[#E7E1D6] text-emerald-700'
                  }`}
                >
                  <Heart className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-[#16322B]">
                      Pet / Dog-Friendly Travel
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        pet.enabled
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {pet.enabled ? 'Plug-In ON' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    {pet.enabled
                      ? `${pet.petName} (${pet.petType}) · Dog-friendly pub/hotel badges & 24/7 emergency vet pins`
                      : 'Flags dog-friendly Scottish pubs, hotels & trails, adds UK pet certificate countdown & 24/7 emergency vet pins.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOn = !pet.enabled;
                  actions.updateCareAddOn('pet', { enabled: nextOn });
                  if (nextOn) setOpenSettings((p) => ({ ...p, pet: true }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  pet.enabled
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                }`}
              >
                {pet.enabled ? 'Turn Off' : '+ Enable'}
              </button>
            </div>

            {pet.enabled && (
              <>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-emerald-950">{pet.notes}</span>
                  <button
                    type="button"
                    onClick={() => toggleSettings('pet')}
                    className="text-xs font-extrabold text-emerald-800 hover:underline shrink-0"
                  >
                    {openSettings.pet ? 'Hide' : 'Customize'}
                  </button>
                </div>

                {openSettings.pet && (
                  <div className="pt-3 border-t border-emerald-200 grid grid-cols-2 gap-2.5">
                    <label className="text-xs font-bold text-[#6B726E] space-y-1">
                      <span>Pet Name</span>
                      <input
                        type="text"
                        value={pet.petName}
                        onChange={(e) =>
                          actions.updateCareAddOn('pet', { petName: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      />
                    </label>
                    <label className="text-xs font-bold text-[#6B726E] space-y-1">
                      <span>Pet Type / Size</span>
                      <input
                        type="text"
                        value={pet.petType}
                        onChange={(e) =>
                          actions.updateCareAddOn('pet', { petType: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      />
                    </label>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ADD-ON 4: DIETARY, ALLERGY & TRANSLATED CHEF CARD */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition ${
              dietary.enabled
                ? 'bg-rose-50/40 border-rose-400 shadow-xs'
                : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    dietary.enabled
                      ? 'bg-rose-600 border-rose-700 text-white'
                      : 'bg-white border-[#E7E1D6] text-rose-700'
                  }`}
                >
                  <Utensils className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-[#16322B]">
                      Dietary & Chef Allergy Card
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        dietary.enabled
                          ? 'bg-rose-100 text-rose-900'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {dietary.enabled ? 'Plug-In ON' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    {dietary.enabled
                      ? `Tracking ${(dietary.allergies || []).join(', ') || 'Custom Restrictions'} · 5-language high-contrast Chef Card ready`
                      : 'Full-screen translated Chef Allergy Card (EN/FR/IT/ES/JA), restaurant allergen flags & EpiPen/snack packing reminders.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOn = !dietary.enabled;
                  actions.updateCareAddOn('dietary', { enabled: nextOn });
                  if (nextOn) setOpenSettings((p) => ({ ...p, dietary: true }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  dietary.enabled
                    ? 'bg-rose-700 hover:bg-rose-800 text-white'
                    : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                }`}
              >
                {dietary.enabled ? 'Turn Off' : '+ Enable'}
              </button>
            </div>

            {dietary.enabled && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={actions.openChefAllergyCard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-extrabold"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Open Full-Screen Chef Card
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSettings('dietary')}
                    className="text-xs font-extrabold text-rose-800 hover:underline"
                  >
                    {openSettings.dietary ? 'Hide' : 'Edit Allergies'}
                  </button>
                </div>

                {openSettings.dietary && (
                  <div className="pt-3 border-t border-rose-200 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {ALLERGY_OPTIONS.map((tag) => {
                        const active = (dietary.allergies || []).includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleAllergyTag(tag)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              active
                                ? 'bg-rose-700 text-white border-rose-700'
                                : 'bg-white text-[#16322B] border-[#E7E1D6]'
                            }`}
                          >
                            {active ? '✓ ' : ''}
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                    <label className="block text-xs font-bold text-[#6B726E] space-y-1">
                      <span>Default Chef Card Language</span>
                      <select
                        value={dietary.language || 'en'}
                        onChange={(e) =>
                          actions.updateCareAddOn('dietary', { language: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      >
                        {Object.entries(CHEF_ALLERGY_TRANSLATIONS).map(([code, pack]) => (
                          <option key={code} value={code}>
                            {pack.flag} {pack.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ADD-ON 5: EV ROAD-TRIP & RANGE TRACKER */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition ${
              ev.enabled
                ? 'bg-teal-50/40 border-teal-400 shadow-xs'
                : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    ev.enabled
                      ? 'bg-teal-600 border-teal-700 text-white'
                      : 'bg-white border-[#E7E1D6] text-teal-700'
                  }`}
                >
                  <BatteryCharging className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-[#16322B]">
                      EV Road-Trip & Range
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        ev.enabled
                          ? 'bg-teal-100 text-teal-900'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {ev.enabled ? 'Plug-In ON' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    {ev.enabled
                      ? `${ev.vehicleModel} (${ev.fullRangeMiles} mi range) · Live leg battery % & hotel EV charger badges`
                      : 'Tracks estimated battery usage per driving leg, recommends 150kW–350kW Highland hubs & flags hotel EV chargers.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOn = !ev.enabled;
                  actions.updateCareAddOn('ev', { enabled: nextOn });
                  if (nextOn) setOpenSettings((p) => ({ ...p, ev: true }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  ev.enabled
                    ? 'bg-teal-700 hover:bg-teal-800 text-white'
                    : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                }`}
              >
                {ev.enabled ? 'Turn Off' : '+ Enable'}
              </button>
            </div>

            {ev.enabled && (
              <>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-teal-950">
                    Plug: {ev.plugType} · ChargePlace Scotland & Ionity checklist active
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSettings('ev')}
                    className="text-xs font-extrabold text-teal-800 hover:underline shrink-0"
                  >
                    {openSettings.ev ? 'Hide' : 'Customize'}
                  </button>
                </div>

                {openSettings.ev && (
                  <div className="pt-3 border-t border-teal-200 grid grid-cols-2 gap-2.5">
                    <label className="text-xs font-bold text-[#6B726E] space-y-1">
                      <span>EV Model</span>
                      <input
                        type="text"
                        value={ev.vehicleModel}
                        onChange={(e) =>
                          actions.updateCareAddOn('ev', { vehicleModel: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      />
                    </label>
                    <label className="text-xs font-bold text-[#6B726E] space-y-1">
                      <span>Est. Full Range (mi)</span>
                      <input
                        type="number"
                        min="120"
                        max="450"
                        value={ev.fullRangeMiles}
                        onChange={(e) =>
                          actions.updateCareAddOn('ev', {
                            fullRangeMiles: Number(e.target.value) || 265,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      />
                    </label>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ADD-ON 6: PHOTOGRAPHY & DRONE RULES */}
          <div
            className={`rounded-2xl border p-4 space-y-3 transition ${
              photo.enabled
                ? 'bg-indigo-50/40 border-indigo-400 shadow-xs'
                : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    photo.enabled
                      ? 'bg-indigo-600 border-indigo-700 text-white'
                      : 'bg-white border-[#E7E1D6] text-indigo-700'
                  }`}
                >
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-[#16322B]">
                      Photography & Drone Rules
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        photo.enabled
                          ? 'bg-indigo-100 text-indigo-900'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {photo.enabled ? 'Plug-In ON' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    {photo.enabled
                      ? `Blue Hour alerts ON · ${photo.hasDrone ? 'UK CAA Drone badges ON' : 'Camera-only mode'}`
                      : 'Adds Blue Hour compass windows, per-stop tripod angles & Historic Scotland / UK CAA no-drone zone alerts.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOn = !photo.enabled;
                  actions.updateCareAddOn('photo', { enabled: nextOn });
                  if (nextOn) setOpenSettings((p) => ({ ...p, photo: true }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  photo.enabled
                    ? 'bg-indigo-700 hover:bg-indigo-800 text-white'
                    : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                }`}
              >
                {photo.enabled ? 'Turn Off' : '+ Enable'}
              </button>
            </div>

            {photo.enabled && (
              <>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-indigo-950">
                    Kit: {photo.cameraKit}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSettings('photo')}
                    className="text-xs font-extrabold text-indigo-800 hover:underline shrink-0"
                  >
                    {openSettings.photo ? 'Hide' : 'Customize'}
                  </button>
                </div>

                {openSettings.photo && (
                  <div className="pt-3 border-t border-indigo-200 space-y-2.5">
                    <label className="block text-xs font-bold text-[#6B726E] space-y-1">
                      <span>Camera & Lens Kit</span>
                      <input
                        type="text"
                        value={photo.cameraKit}
                        onChange={(e) =>
                          actions.updateCareAddOn('photo', { cameraKit: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16322B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(photo.hasDrone)}
                        onChange={(e) =>
                          actions.updateCareAddOn('photo', { hasDrone: e.target.checked })
                        }
                        className="accent-indigo-700"
                      />
                      <span>Traveling with Drone (Show UK CAA & No-Fly Badges)</span>
                    </label>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* 4. SIGNED-IN COLLABORATORS & LIVE TRIP ACTIVITY FEED */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Collaborators & Cloud Sync */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[#C85A32]" />
                <span>Signed-In Collaborators & Cloud Sync</span>
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Each traveler signs in with Google or Email/Password to co-edit live.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {activeCloudTripId && (
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-extrabold"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" /> Copied!
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5 text-[#C85A32]" /> {activeCloudTripId}
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => actions.openAccountModal?.()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold shadow-sm"
              >
                {cloudUser ? (
                  <>
                    <CloudUpload className="h-3.5 w-3.5 text-amber-300" />
                    {activeCloudTripId ? 'Manage Cloud' : 'Save to Cloud'}
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5 text-amber-300" />
                    Sign In
                  </>
                )}
              </button>
            </div>
          </div>

          {activeCloudTripId && collaborators.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {collaborators.map((col) => (
                <div
                  key={col.uid}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {col.photoURL ? (
                      <img
                        src={col.photoURL}
                        alt={col.displayName}
                        className="h-8 w-8 rounded-full border border-[#16322B] object-cover shrink-0"
                      />
                    ) : (
                      <span className="h-8 w-8 rounded-full bg-[#16322B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        {(col.displayName || 'RT').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#16322B] truncate">
                        {col.displayName}
                      </div>
                      <div className="text-[10px] text-[#6B726E] truncate">{col.email}</div>
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-[10px] font-extrabold text-emerald-900">
                    {col.role}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3.5 text-xs text-[#6B726E]">
              {cloudUser
                ? `Signed in as ${cloudUser.displayName} (${cloudUser.email}) — click "Save to Cloud" to generate a live invite code for your group.`
                : 'Currently saving locally in this browser. Sign in with Google or Email/Password to unlock live multi-traveler co-editing.'}
            </div>
          )}
        </div>

        {/* Right: Live Collaborative Activity Feed */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-3">
          <div>
            <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-2">
              <History className="h-4 w-4 text-[#C85A32]" />
              <span>Trip Activity Feed</span>
            </h3>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Recent itinerary, hotel, route & budget edits across your group.
            </p>
          </div>

          {activityLog.length === 0 ? (
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3 text-xs text-[#6B726E]">
              Edits made by you and your collaborators will appear here live.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {activityLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-[#FAF8F4]/80 border border-[#E7E1D6] px-3 py-2 text-xs flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-extrabold text-[#16322B]">{entry.by}</span>{' '}
                    <span className="text-[#6B726E]">{entry.text}</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-[#6B726E]">
                    {formatActivityTime(entry.at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}