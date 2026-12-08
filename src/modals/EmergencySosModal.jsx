// ============================================================================
// Roamly v35.9 — Offline Emergency SOS & Nearby Services Modal
// Works with ZERO signal: Local 999/112, Nearest A&E Hospitals, Late Pharmacies,
// Embassies per city, 1-Tap GPS Coordinate Copy & Private Medevac/Insurance Card
// File: src/modals/EmergencySosModal.jsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  Phone,
  Check,
  HeartPulse,
  Lock,
  Navigation,
} from 'lucide-react';
import { getDestinationPack, getRegionProfile } from '../data/destinationPacks';

export default function EmergencySosModal({ isOpen, onClose, state }) {
  const pack = getDestinationPack(state?.destinationId || 'scotland');
  const region = getRegionProfile(state);
  const vault = pack.emergencyVault || {};
  const cityKeys = Object.keys(vault);

  const [selectedCity, setSelectedCity] = useState(cityKeys[0] || 'Edinburgh');
  const [gpsText, setGpsText] = useState('');
  const [copiedGps, setCopiedGps] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const info = vault[selectedCity] || vault[cityKeys[0]] || {};
  const ins = state?.insuranceInfo || {};
  const vip = state?.vipProtection || {};

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsText('GPS unavailable in this browser.');
      return;
    }
    setGpsText('Fetching coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        setGpsText(coords);
        navigator.clipboard?.writeText(coords);
        setCopiedGps(true);
        setTimeout(() => setCopiedGps(false), 2500);
      },
      () => setGpsText('Location permission denied — check device settings.')
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Emergency SOS and Nearby Services"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border-2 border-rose-500 shadow-2xl overflow-hidden">
        {/* High-Contrast SOS Header */}
        <div className="px-5 py-4 bg-rose-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold">
                Offline Emergency SOS — {region.countryName}
              </h2>
              <p className="text-xs text-rose-100">
                Emergency: <strong>{region.emergencyNumber}</strong> · Medical Advice:{' '}
                <strong>{region.medicalAdviceLine}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency modal"
            className="p-2 rounded-lg bg-white/15 hover:bg-white/25 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* 1-Tap Dial & Share GPS Coordinates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="tel:999"
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold min-h-[44px]"
            >
              <Phone className="h-4 w-4" />
              Call Emergency ({region.emergencyNumber})
            </a>
            <button
              type="button"
              onClick={handleLocateMe}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F7F2E8] dark:bg-slate-800 border border-[#E6DEC8] dark:border-slate-700 text-[#1F2E28] dark:text-white text-xs font-extrabold min-h-[44px]"
            >
              {copiedGps ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  GPS Copied: {gpsText}
                </>
              ) : (
                <>
                  <Navigation className="h-4 w-4 text-rose-600" />
                  {gpsText || 'Copy My GPS Coordinates'}
                </>
              )}
            </button>
          </div>

          {/* City Selector */}
          <div className="flex flex-wrap gap-1.5">
            {cityKeys.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border min-h-[36px] ${
                  selectedCity === city
                    ? 'bg-[#1F2E28] text-white border-[#1F2E28]'
                    : 'bg-[#FDFBF7] dark:bg-slate-800 text-[#1F2E28] dark:text-slate-200 border-[#E6DEC8] dark:border-slate-700'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          {/* Offline-Cached Nearby Hospitals, Pharmacy & Embassy */}
          <div className="rounded-2xl bg-[#FDFBF7] dark:bg-slate-800/60 border border-[#E6DEC8] dark:border-slate-700 p-4 space-y-2.5 text-xs">
            <div className="font-extrabold text-sm flex items-center gap-1.5">
              <HeartPulse className="h-4 w-4 text-rose-600" />
              <span>Nearby Services in {selectedCity} (Cached Offline)</span>
            </div>
            <div>
              <span className="font-bold text-rose-700 dark:text-rose-400 block text-[10px] uppercase">
                Nearest Urgent Care / A&amp;E Hospital
              </span>
              <span className="font-semibold">{info.urgentCare || 'Dial 999 / 112'}</span>
            </div>
            <div>
              <span className="font-bold text-emerald-700 dark:text-emerald-400 block text-[10px] uppercase">
                Late / 24h Pharmacy
              </span>
              <span className="font-semibold">{info.pharmacy24h || 'Local NHS Pharmacy'}</span>
            </div>
            <div>
              <span className="font-bold text-slate-500 block text-[10px] uppercase">
                Embassy / Consulate
              </span>
              <span className="font-semibold">{info.embassy || 'Check consular directory'}</span>
            </div>
          </div>

          {/* Private Medevac & Travel Insurance Card */}
          <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 p-4 space-y-1.5 text-xs">
            <div className="font-extrabold flex items-center gap-1.5 text-emerald-950 dark:text-emerald-200">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>Your Private Insurance &amp; Medevac Vault</span>
            </div>
            <p>
              <strong>Insurance:</strong> {ins.provider || 'Not entered'} · Policy:{' '}
              <code className="font-mono font-bold">{ins.policyNumber || 'N/A'}</code>
            </p>
            {ins.hotline && (
              <p>
                <strong>24/7 Hotline:</strong> {ins.hotline}
              </p>
            )}
            {vip.medevacProvider && (
              <p>
                <strong>Medevac:</strong> {vip.medevacProvider} ({vip.medevacMemberId || 'Member'}) ·{' '}
                {vip.medevacHotline}
              </p>
            )}
            {vip.cardConciergeName && (
              <p>
                <strong>Card Concierge:</strong> {vip.cardConciergeName} · {vip.cardConciergePhone}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}