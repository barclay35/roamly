import React, { useState, useEffect } from 'react';
import {
  X,
  Compass,
  Sparkles,
  Crown,
  ChevronRight,
  ChevronLeft,
  Check,
  Upload,
  Users,
  MessageSquare,
  Link2,
  UserCheck,
  Utensils,
  Calendar,
  MapPin,
  Clock,
  DollarSign,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { decodeProfileTransferCode } from './AccountAndSyncModal';

const UI_MODES = [
  {
    id: 'essential',
    title: 'Essential Mode',
    tagline: 'Simple & Stress-Free',
    description:
      'Clean layout, plain-English labels, first-time checklists, and hidden pro telemetry.',
    icon: Compass,
    accent: 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'copilot',
    title: 'Full Co-Pilot',
    tagline: 'Power Planner',
    description:
      'Full AI routing, live multi-currency FX, golden-hour solar math, receipts & map pins.',
    icon: Sparkles,
    accent: 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30',
    iconColor: 'text-teal-600 dark:text-teal-400',
  },
  {
    id: 'vip',
    title: 'VIP Presentation',
    tagline: 'White-Glove Luxury',
    description:
      'Editorial travel book, FBO/chauffeur anchors, concierge dossiers & optional Host Mode.',
    icon: Crown,
    accent: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
];

const PACE_OPTIONS = [
  { id: 'relaxed', label: 'Relaxed', desc: '1–2 key anchors per day with generous downtime.' },
  { id: 'balanced', label: 'Balanced', desc: '2–3 curated stops with flexible cafe/rest gaps.' },
  { id: 'packed', label: 'Fast-Paced', desc: 'Maximize every daylight hour and see it all.' },
];

const MORNING_OPTIONS = [
  { id: 'early', label: 'Early Bird', desc: 'Up by 6:30–7:30 AM to beat crowds & catch sunrise.' },
  { id: 'standard', label: 'Standard', desc: 'Start touring smoothly around 9:00 AM.' },
  { id: 'slow', label: 'Slow Mornings', desc: 'Coffee & leisurely breakfast; activities after 10:30 AM.' },
];

const INTEREST_OPTIONS = [
  'History & Castles',
  'Distilleries & Wine',
  'Scenic Drives & Nature',
  'Fine Dining',
  'Local Pubs & Hidden Gems',
  'Museums & Architecture',
  'Photography & Golden Hour',
  'Spa & Wellness',
  'Guided Walking Tours',
  'Shopping & Artisans',
  'Family-Friendly',
  'Live Music & Nightlife',
];

const FOOD_GENRES = [
  'Local Traditional',
  'Seafood & Coastal',
  'Fine Dining / Tasting',
  'Steakhouse & Grill',
  'Cozy Pub Fare',
  'Cafes & Bakeries',
  'Asian & Sushi',
  'Italian & Mediterranean',
  'Street Food & Markets',
];

const DIETARY_OPTIONS = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Nut Allergy',
  'Shellfish Allergy',
  'Pescatarian',
  'Halal',
  'Kosher',
  'Alcohol-Free',
];

const BUDGET_TIERS = [
  { id: 'value', label: 'Smart Value', desc: 'High-value stays, local eats & smart transit.' },
  { id: 'midrange', label: 'Mid-Range Comfort', desc: '4-star hotels, memorable dinners & tours.' },
  { id: 'upscale', label: 'Upscale', desc: 'Boutique 5-star properties & priority access.' },
  { id: 'luxury', label: 'White-Glove Luxury', desc: 'Private chauffeurs, suites & bespoke concierge.' },
];

const AVATAR_COLORS = [
  '#0f766e',
  '#0369a1',
  '#b45309',
  '#4338ca',
  '#be123c',
  '#15803d',
  '#6d28d9',
  '#334155',
];

const DEFAULT_PROFILE = {
  displayName: '',
  uiMode: 'copilot',
  pace: 'balanced',
  morningRhythm: 'standard',
  interests: ['History & Castles', 'Local Pubs & Hidden Gems'],
  foodGenres: ['Local Traditional', 'Cafes & Bakeries'],
  dietaryNeeds: [],
  budgetTier: 'midrange',
  seatPref: 'window',
  transitPref: 'car',
  homeAirport: '',
  bio: '',
  avatarColor: '#0f766e',
  completedQuiz: false,
};

/**
 * 1. Welcome Onboarding & Portable Traveler Profile Quiz Modal
 */
export function TravelerProfileQuizModal({
  isOpen,
  onClose,
  initialProfile,
  userEmail,
  isOnboarding = false,
  onSaveProfile,
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(DEFAULT_PROFILE);
  const [showImport, setShowImport] = useState(false);
  const [transferInput, setTransferInput] = useState('');
  const [transferFeedback, setTransferFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setShowImport(false);
      setTransferInput('');
      setTransferFeedback('');
      setForm({
        ...DEFAULT_PROFILE,
        ...(initialProfile || {}),
        displayName:
          initialProfile?.displayName ||
          (userEmail ? userEmail.split('@')[0] : ''),
      });
    }
  }, [isOpen, initialProfile, userEmail]);

  if (!isOpen) return null;

  const totalSteps = 6;

  const toggleArrayItem = (field, item) => {
    setForm((prev) => {
      const list = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = list.includes(item);
      return {
        ...prev,
        [field]: exists ? list.filter((i) => i !== item) : [...list, item],
      };
    });
  };

  const handleImportCode = () => {
    const decoded = decodeProfileTransferCode(transferInput);
    if (!decoded) {
      setTransferFeedback('That code looks invalid. Paste the complete ROAM-DNA-... string.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      ...decoded,
      completedQuiz: true,
    }));
    setTransferFeedback('Profile loaded! Review any step or jump straight to Save.');
    setStep(6);
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      await onSaveProfile?.({
        ...form,
        displayName: form.displayName.trim() || 'Traveler',
        completedQuiz: true,
        updatedAt: new Date().toISOString(),
      });
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Progress Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                {isOnboarding ? 'Welcome to Roamly' : 'Portable Traveler Profile'} · Step {step} of{' '}
                {totalSteps}
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {step === 1 && 'Choose Your Experience & Identity'}
                {step === 2 && 'Your Daily Pace & Morning Rhythm'}
                {step === 3 && 'What Makes a Trip Unforgettable?'}
                {step === 4 && 'Dining Style & Dietary Safeguards'}
                {step === 5 && 'Comfort Tier & Transit Preferences'}
                {step === 6 && 'Review & Save Your Portable Profile'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quiz"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Quiz Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1: Experience Mode + Identity + Transfer Import */}
          {step === 1 && (
            <div className="space-y-5">
              {/* Transferable Profile Import Shortcut */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Moving from another Roamly account? Import your portable DNA code.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowImport((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline shrink-0"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {showImport ? 'Hide' : 'Import Code'}
                  </button>
                </div>
                {showImport && (
                  <div className="mt-3 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={transferInput}
                        onChange={(e) => setTransferInput(e.target.value)}
                        placeholder="Paste ROAM-DNA-... code"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleImportCode}
                        className="px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                      >
                        Load
                      </button>
                    </div>
                    {transferFeedback && (
                      <p className="text-xs text-teal-700 dark:text-teal-300">{transferFeedback}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Adaptive Experience Mode Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Select Your Interface Mode (Switch Anytime)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {UI_MODES.map((mode) => {
                    const Icon = mode.icon;
                    const selected = form.uiMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, uiMode: mode.id }))}
                        className={`text-left p-3.5 rounded-xl border-2 transition ${
                          selected
                            ? mode.accent
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Icon className={`h-5 w-5 ${mode.iconColor}`} />
                          {selected && <Check className="h-4 w-4 text-teal-600 dark:text-teal-400" />}
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {mode.title}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                          {mode.tagline}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                          {mode.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Name & Avatar Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Traveler Display Name
                  </label>
                  <input
                    type="text"
                    value={form.displayName}
                    onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
                    placeholder="e.g., Alex Morgan"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Profile Badge Color
                  </label>
                  <div className="flex items-center gap-2 pt-1.5 flex-wrap">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, avatarColor: color }))}
                        aria-label={`Select color ${color}`}
                        className={`h-7 w-7 rounded-full transition ${
                          form.avatarColor === color
                            ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Pace & Morning Rhythm */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ideal Daily Pace
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PACE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, pace: opt.id }))}
                      className={`text-left p-3.5 rounded-xl border-2 transition ${
                        form.pace === opt.id
                          ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Morning Rhythm
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {MORNING_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, morningRhythm: opt.id }))}
                      className={`text-left p-3.5 rounded-xl border-2 transition ${
                        form.morningRhythm === opt.id
                          ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Interests */}
          {step === 3 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pick as many as fit your style. AI route optimization weighs these when ranking
                stops and side trips.
              </p>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((item) => {
                  const active = form.interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleArrayItem('interests', item)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        active
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Food & Dietary Safeguards */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Favorite Food & Dining Styles
                </label>
                <div className="flex flex-wrap gap-2">
                  {FOOD_GENRES.map((genre) => {
                    const active = form.foodGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleArrayItem('foodGenres', genre)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          active
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Dietary Needs & Allergies (Shared with Group Rosters)
                </label>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTIONS.map((need) => {
                    const active = form.dietaryNeeds.includes(need);
                    return (
                      <button
                        key={need}
                        type="button"
                        onClick={() => toggleArrayItem('dietaryNeeds', need)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          active
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {need}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Budget Tier & Transit */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Preferred Comfort & Budget Tier
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BUDGET_TIERS.map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, budgetTier: tier.id }))}
                      className={`text-left p-3.5 rounded-xl border-2 transition ${
                        form.budgetTier === tier.id
                          ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {tier.label}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{tier.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Flight Seat Preference
                  </label>
                  <select
                    value={form.seatPref}
                    onChange={(e) => setForm((prev) => ({ ...prev, seatPref: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="window">Window</option>
                    <option value="aisle">Aisle</option>
                    <option value="lie-flat">Business / Lie-Flat</option>
                    <option value="private">Private Aviation (FBO)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ground Transit Style
                  </label>
                  <select
                    value={form.transitPref}
                    onChange={(e) => setForm((prev) => ({ ...prev, transitPref: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="car">Self-Drive Rental</option>
                    <option value="rail">Rail & Public Transit</option>
                    <option value="chauffeur">Private Chauffeur / Transfer</option>
                    <option value="walking">Walkable City Core</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Home Airport (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={form.homeAirport}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, homeAirport: e.target.value.toUpperCase() }))
                    }
                    placeholder="e.g., OKC"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs uppercase font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Bio & Final Summary */}
          {step === 6 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Quick Travel Note / Bio (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                  placeholder="e.g., Loves scenic castle stops, prefers boutique hotels, avoids rushed airport layovers."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {form.displayName || 'Traveler'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 font-semibold capitalize">
                    {UI_MODES.find((m) => m.id === form.uiMode)?.title || 'Full Co-Pilot'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  <strong className="capitalize">{form.pace}</strong> pace ·{' '}
                  <strong className="capitalize">{form.morningRhythm}</strong> mornings ·{' '}
                  <strong className="capitalize">{form.budgetTier}</strong> tier
                </p>
                {form.interests.length > 0 && (
                  <p className="text-slate-500 dark:text-slate-400">
                    Interests: {form.interests.slice(0, 5).join(', ')}
                    {form.interests.length > 5 ? ` +${form.interests.length - 5} more` : ''}
                  </p>
                )}
                {form.dietaryNeeds.length > 0 && (
                  <p className="text-amber-700 dark:text-amber-300 font-semibold">
                    Dietary Safeguards: {form.dietaryNeeds.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Saved to your account profile so every invited or new itinerary adapts
                  automatically. You can export a Transfer Code anytime from Account settings.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          {step < totalSteps ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
            >
              Next Step
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 transition"
            >
              <Check className="h-4 w-4" />
              {saving ? 'Saving Profile...' : 'Save Portable Profile'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * 2. Streamlined Group Roster & Offline Text-Invite Modal
 */
export function GroupCollaboratorsModal({
  isOpen,
  onClose,
  activeTrip,
  travelers = [],
  shareUrl = '',
  onJoinTripByCode,
  onOpenAccountSharing,
}) {
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [copiedState, setCopiedState] = useState('');

  if (!isOpen) return null;

  const tripName = activeTrip?.name || 'Our Roamly Trip';
  const shareCode = activeTrip?.shareCode || activeTrip?.id || '';

  const smsMessage = `Join our "${tripName}" itinerary on Roamly! Open ${
    shareUrl || window.location.origin
  }${shareCode ? ` (Code: ${shareCode})` : ''} — your Traveler Profile & dietary preferences will sync automatically.`;

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(key);
      setTimeout(() => setCopiedState(''), 2200);
    } catch {
      setCopiedState('');
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoinError('');
    setJoining(true);
    try {
      await onJoinTripByCode?.(joinCode.trim());
      setJoinCode('');
      onClose?.();
    } catch (err) {
      setJoinError(err?.message || 'Could not find a shared trip with that code.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Travel Group & Invites
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Coordinate plans via text message; Roamly keeps everyone&apos;s profiles synced.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close group modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Quick Offline Text & Link Invites */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Invite Companions (Zero-PII Link)
              </span>
              {onOpenAccountSharing && (
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onOpenAccountSharing();
                  }}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                >
                  Manage Roles & Revoke
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => copyText(smsMessage, 'sms')}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
              >
                {copiedState === 'sms' ? (
                  <>
                    <Check className="h-4 w-4" />
                    Text Invite Copied
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-4 w-4" />
                    Copy Group Text Invite
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => copyText(shareUrl || shareCode, 'link')}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                {copiedState === 'link' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4" />
                    Copy Share Link
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Connected Traveler Roster */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Connected Traveler Roster ({travelers.length})
            </h3>
            {travelers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your Portable Traveler Profile will appear here once linked.
              </p>
            ) : (
              <div className="space-y-2">
                {travelers.map((t, idx) => (
                  <div
                    key={t.uid || t.id || idx}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: t.avatarColor || '#0f766e' }}
                      >
                        {(t.displayName || t.name || 'T').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                          {t.displayName || t.name || 'Traveler'}
                          <UserCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                          {t.pace || 'Balanced'} pace · {t.morningRhythm || 'Standard'} mornings
                        </p>
                      </div>
                    </div>

                    {Array.isArray(t.dietaryNeeds) && t.dietaryNeeds.length > 0 && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[11px] font-semibold shrink-0">
                        <Utensils className="h-3 w-3" />
                        {t.dietaryNeeds.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Join Another Trip by Code */}
          <form
            onSubmit={handleJoinSubmit}
            className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2"
          >
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Invited to Another Trip? Join with Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Paste trip code (e.g., ROAM-XXXX)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={joining || !joinCode.trim()}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-40"
              >
                {joining ? 'Joining...' : 'Join & Connect Profile'}
              </button>
            </div>
            {joinError && <p className="text-xs text-rose-600 dark:text-rose-400">{joinError}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}

/**
 * 3. Itinerary Activity / Stop Add & Edit Modal
 */
export function ItineraryActivityModal({
  isOpen,
  onClose,
  initialActivity,
  dayLabel = '',
  hostMode = false,
  uiMode = 'copilot',
  onSaveActivity,
}) {
  const [form, setForm] = useState({
    title: '',
    time: '09:30',
    durationMins: 90,
    category: 'Sightseeing',
    location: '',
    costOverride: '',
    confirmationRef: '',
    notes: '',
    vipNote: '',
  });

  useEffect(() => {
    if (isOpen) {
      setForm({
        title: initialActivity?.title || '',
        time: initialActivity?.time || '09:30',
        durationMins: initialActivity?.durationMins ?? 90,
        category: initialActivity?.category || 'Sightseeing',
        location: initialActivity?.location || '',
        costOverride:
          initialActivity?.costOverride !== undefined && initialActivity?.costOverride !== null
            ? String(initialActivity.costOverride)
            : '',
        confirmationRef: initialActivity?.confirmationRef || '',
        notes: initialActivity?.notes || '',
        vipNote: initialActivity?.vipNote || '',
      });
    }
  }, [isOpen, initialActivity]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onSaveActivity?.({
      ...(initialActivity || {}),
      title: form.title.trim(),
      time: form.time,
      durationMins: Number(form.durationMins) || 60,
      category: form.category,
      location: form.location.trim(),
      costOverride: form.costOverride === '' ? null : Number(form.costOverride),
      confirmationRef: form.confirmationRef.trim(),
      notes: form.notes.trim(),
      vipNote: form.vipNote.trim(),
    });
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {initialActivity ? 'Edit Itinerary Stop' : 'Add Itinerary Stop'}
            </h2>
            {dayLabel && <p className="text-xs text-slate-500 dark:text-slate-400">{dayLabel}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stop editor"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Activity or Reservation Title
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Edinburgh Castle Private Entry"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <Clock className="inline h-3.5 w-3.5 mr-1" />
                Start Time
              </label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                min={15}
                step={15}
                value={form.durationMins}
                onChange={(e) => setForm((p) => ({ ...p, durationMins: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <Calendar className="inline h-3.5 w-3.5 mr-1" />
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              >
                <option value="Sightseeing">Sightseeing</option>
                <option value="Dining">Dining</option>
                <option value="Distillery">Distillery / Tasting</option>
                <option value="Transit">Transit / Chauffeur</option>
                <option value="Tour">Guided Tour</option>
                <option value="Hotel">Stay / Check-In</option>
                <option value="Wellness">Spa & Leisure</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <MapPin className="inline h-3.5 w-3.5 mr-1" />
                Location / Address
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="City, venue, or street"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <FileText className="inline h-3.5 w-3.5 mr-1" />
                Booking Ref (Optional)
              </label>
              <input
                type="text"
                value={form.confirmationRef}
                onChange={(e) => setForm((p) => ({ ...p, confirmationRef: e.target.value }))}
                placeholder="e.g., HES-49201"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {!hostMode && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <DollarSign className="inline h-3.5 w-3.5 mr-1" />
                Cost Override (Optional)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.costOverride}
                onChange={(e) => setForm((p) => ({ ...p, costOverride: e.target.value }))}
                placeholder="Leave blank to use default estimate"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Dress code, parking tips, or arrival instructions"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          {uiMode === 'vip' && (
            <div>
              <label className="block text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                <Crown className="inline h-3.5 w-3.5 mr-1" />
                VIP / Concierge Briefing Note
              </label>
              <textarea
                rows={2}
                value={form.vipNote}
                onChange={(e) => setForm((p) => ({ ...p, vipNote: e.target.value }))}
                placeholder="Private entrance, host name, dietary pre-order, or chauffeur standby spot"
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
            >
              Save Stop
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default {
  TravelerProfileQuizModal,
  GroupCollaboratorsModal,
  ItineraryActivityModal,
};
