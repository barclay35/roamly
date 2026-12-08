// ============================================================================
// Roamly v35.8 — Privacy Policy & Terms of Service Modal, 1-Click Hotel
// Concierge Pre-Trip Email Dossier Modal & Starter Trip Template Picker Modal
// File: src/modals/LegalAndConciergeModals.jsx
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  Mail,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
  Compass,
  Clock,
  Lock,
} from 'lucide-react';
import { getHotelById } from '../data/destinationPacks';
import { STARTER_TRIP_TEMPLATES } from '../data/defaultTrip';
import { buildConciergeEmailBundle } from '../utils/exportAndParsers';
import { ModalShell } from '../components/UiPrimitives';

// ----------------------------------------------------------------------------
// 1. PRIVACY POLICY, TERMS OF SERVICE & IP NOTICE MODAL
// ----------------------------------------------------------------------------
export function PrivacyAndTermsModal({ open, onClose, initialTab = 'privacy' }) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Roamly Privacy Policy, Security & Terms of Service"
      subtitle="Transparent data protection for travelers & intellectual property terms"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
              tab === 'privacy'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : 'bg-white text-[#6B726E] border-[#E7E1D6]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Privacy & Client Protection
          </button>
          <button
            type="button"
            onClick={() => setTab('terms')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
              tab === 'terms'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : 'bg-white text-[#6B726E] border-[#E7E1D6]'
            }`}
          >
            <FileText className="h-3.5 w-3.5 text-amber-400" />
            Terms of Service & IP
          </button>
        </div>

        {tab === 'privacy' ? (
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 space-y-3 text-xs text-[#16322B] leading-relaxed">
            <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
              <Lock className="h-4 w-4 text-emerald-600" />
              <span>How Roamly Protects Your Travel Data</span>
            </div>
            <p className="text-[#6B726E]">
              <strong>Last Updated:</strong> 2026 · Roamly collects only the minimum data needed
              to build, sync, and personalize your itineraries.
            </p>
            <ul className="space-y-2 list-disc pl-4">
              <li>
                <strong>Private Personal Vault (`users/{'{uid}'}):</strong> Your email address,
                passport expiration date, Known Traveler Number (KTN), travel insurance policy, and
                medevac details are stored strictly inside your private account record. They are{' '}
                <strong>automatically stripped</strong> before saving to shared group trips or
                generating shareable links.
              </li>
              <li>
                <strong>What We Never Ask For:</strong> Please never enter full passport numbers,
                Social Security numbers, or full credit card numbers into Roamly.
              </li>
              <li>
                <strong>Cloud Infrastructure & Analytics:</strong> Authentication and encrypted
                real-time trip syncing are powered by Google Firebase (Auth & Cloud Firestore).
                Anonymous, cookieless page & feature usage metrics are provided by Vercel Web
                Analytics without cross-site advertising trackers.
              </li>
              <li>
                <strong>Your Control & Deletion Rights (GDPR / UK GDPR / CCPA):</strong> You can
                export your full trip JSON, revoke/rotate shared invite codes, remove collaborators,
                or permanently delete your entire Roamly account and cloud data in 1 click inside
                the <strong>Account</strong> modal at any time.
              </li>
            </ul>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 space-y-3 text-xs text-[#16322B] leading-relaxed">
            <div className="font-extrabold text-sm">Roamly Terms of Service & IP Notice</div>
            <ul className="space-y-2 list-disc pl-4">
              <li>
                <strong>Intellectual Property:</strong> All Roamly software code, UI design,
                curated venue/accessibility/concierge editorial notes, and optimization algorithms
                are proprietary copyrighted works of Roamly. Automated scraping, bulk copying,
                reverse-engineering, or unauthorized commercial resale is strictly prohibited.
              </li>
              <li>
                <strong>Travel Information Accuracy:</strong> Opening hours, visa/ETA rules,
                weather forecasts, exchange rates, accessibility shuttles, and UK261/EU261
                compensation estimates are provided for planning convenience. Always verify final
                entry requirements, reservations, and flight times directly with official carriers
                and venues.
              </li>
              <li>
                <strong>Medical & Safety Disclaimer:</strong> Offline Emergency Vault pins and
                Translated Chef Allergy Cards are traveler aids—always confirm severe allergies
                directly with restaurant staff and dial local emergency services (999 / 112 / 911)
                in an emergency.
              </li>
              <li>
                <strong>Acceptable Use:</strong> You retain full ownership of your personal trip
                notes and itineraries, and agree to share invite codes only with authorized travel
                companions or clients.
              </li>
            </ul>
            <div className="pt-2 border-t border-[#E7E1D6] text-[11px] font-bold text-[#6B726E]">
              © {new Date().getFullYear()} Roamly. All rights reserved.
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 2. 1-CLICK "EMAIL HOTEL CONCIERGE" PRE-TRIP DOSSIER MODAL
// ----------------------------------------------------------------------------
export function ConciergeEmailModal({ open, onClose, state, cityId }) {
  const [conciergeEmail, setConciergeEmail] = useState('');
  const [confirmationCode, setConfirmationCode] = useState('');
  const [celebrationNote, setCelebrationNote] = useState(state.celebrationNote || '');
  const [customNotes, setCustomNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const cityObj =
    (state.cities || []).find((c) => c.id === cityId) ||
    (state.cities || []).find((c) => c.nights > 0);
  const hotel = cityObj ? getHotelById(cityObj.hotelId, state) : null;

  useEffect(() => {
    if (open) {
      setCelebrationNote(state.celebrationNote || '');
      const match = (state.wallet || []).find(
        (w) => hotel && w.title.toLowerCase().includes(hotel.name.split(' ')[0].toLowerCase())
      );
      setConfirmationCode(match?.code || '');
    }
  }, [open, state.celebrationNote, state.wallet, hotel]);

  const dossier = useMemo(
    () =>
      buildConciergeEmailBundle(state, hotel, cityObj, {
        conciergeEmail,
        confirmationCode,
        celebrationNote,
        customNotes,
      }),
    [state, hotel, cityObj, conciergeEmail, confirmationCode, celebrationNote, customNotes]
  );

  if (!open || !hotel) return null;

  const handleCopy = () => {
    try {
      navigator.clipboard?.writeText(`Subject: ${dossier.subject}\n\n${dossier.body}`);
    } catch (_err) {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`Email Concierge — ${hotel.name}`}
      subtitle="Pre-filled from your Portable Traveler Profiles, Care Add-Ons & Chauffeur details"
      maxWidth="max-w-xl"
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <label className="font-bold text-[#6B726E] space-y-1">
            <span>Hotel Concierge Email (Optional)</span>
            <input
              type="email"
              value={conciergeEmail}
              onChange={(e) => setConciergeEmail(e.target.value)}
              placeholder="concierge@hotel.com"
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white font-bold text-[#16322B]"
            />
          </label>
          <label className="font-bold text-[#6B726E] space-y-1">
            <span>Booking Reference</span>
            <input
              type="text"
              value={confirmationCode}
              onChange={(e) => setConfirmationCode(e.target.value)}
              placeholder="e.g., RF-99412"
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white font-mono font-bold text-[#16322B]"
            />
          </label>
          <label className="font-bold text-[#6B726E] space-y-1">
            <span>Special Occasion / Celebration</span>
            <input
              type="text"
              value={celebrationNote}
              onChange={(e) => setCelebrationNote(e.target.value)}
              placeholder="e.g., 10th Anniversary / Milestone Birthday"
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white font-bold text-[#16322B]"
            />
          </label>
          <label className="font-bold text-[#6B726E] space-y-1">
            <span>Extra Request (Pillows, Champagne, etc.)</span>
            <input
              type="text"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="e.g., Extra firm pillows & quiet high floor"
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-[#16322B]"
            />
          </label>
        </div>

        <div className="rounded-xl bg-white border border-[#E7E1D6] p-3.5 space-y-1.5">
          <div className="text-[11px] font-extrabold text-[#C85A32]">
            Subject: {dossier.subject}
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-[#16322B] leading-relaxed max-h-56 overflow-y-auto">
            {dossier.body}
          </pre>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white hover:border-[#16322B] text-xs font-extrabold text-[#16322B]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied Dossier!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#C85A32]" /> Copy Email Text
              </>
            )}
          </button>
          <a
            href={dossier.mailtoUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
          >
            <Mail className="h-3.5 w-3.5 text-amber-300" />
            Open in Mail App
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 3. 1-CLICK STARTER TRIP TEMPLATE PICKER (FOR CASUAL TRAVELERS!)
// ----------------------------------------------------------------------------
export function StarterTemplatesModal({
  open,
  onClose,
  onSelectTemplate,
  onStartBlank,
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Start With a Ready-Made Scotland Plan"
      subtitle="Skip the blank page—pick a stress-free starter itinerary and customize anything you like."
      maxWidth="max-w-xl"
    >
      <div className="space-y-3">
        {STARTER_TRIP_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => {
              onSelectTemplate?.(tpl.id);
              onClose();
            }}
            className="w-full text-left rounded-2xl bg-white border border-[#E7E1D6] hover:border-[#16322B] hover:bg-emerald-50/30 p-4 transition space-y-1.5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#C85A32]" />
                <span className="text-sm font-extrabold text-[#16322B]">{tpl.title}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-extrabold">
                {tpl.badge}
              </span>
            </div>
            <p className="text-xs text-[#6B726E]">{tpl.desc}</p>
            <div className="flex items-center gap-3 text-[11px] font-bold text-emerald-800 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> {tpl.days} Days
              </span>
              <span className="inline-flex items-center gap-1">
                <Compass className="h-3 w-3" /> {tpl.pace} Pace
              </span>
            </div>
          </button>
        ))}

        <div className="pt-2 border-t border-[#E7E1D6] flex items-center justify-between">
          <span className="text-xs text-[#6B726E]">Prefer building completely from scratch?</span>
          <button
            type="button"
            onClick={() => {
              onStartBlank?.();
              onClose();
            }}
            className="px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-xs font-extrabold text-[#16322B]"
          >
            Start Blank Canvas
          </button>
        </div>
      </div>
    </ModalShell>
  );
}