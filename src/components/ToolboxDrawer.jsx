// ============================================================================
// Roamly v35.9 — Unified "Tools & Import" Slide-Over Drawer
// File: src/components/ToolboxDrawer.jsx
// ============================================================================

import React, { useEffect } from 'react';
import {
  X,
  Upload,
  Eye,
  ShieldAlert,
  Calendar,
  Mail,
  BookOpen,
  Sparkles,
  Wrench,
} from 'lucide-react';

export default function ToolboxDrawer({
  isOpen,
  onClose,
  easyRead = false,
  onToggleEasyRead,
  onOpenImportBooking,
  onOpenEmergencySos,
  onOpenTemplates,
  onOpenConciergeEmail,
  onExportLookbookPdf,
  onOpenProfileQuiz,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = [
    {
      id: 'import',
      title: 'Import External Booking',
      desc: 'Paste confirmation email, scan boarding pass barcode, upload .ics, or lookup Flight #.',
      icon: Upload,
      accent: 'text-[#C85A32]',
      onClick: () => {
        onClose?.();
        onOpenImportBooking?.();
      },
    },
    {
      id: 'sos',
      title: 'Offline Emergency SOS & Nearby Services',
      desc: 'Local 999/112, nearest hospitals, pharmacies, GPS copy & private Medevac card.',
      icon: ShieldAlert,
      accent: 'text-rose-600',
      onClick: () => {
        onClose?.();
        onOpenEmergencySos?.();
      },
    },
    {
      id: 'templates',
      title: 'Starter Trip Templates',
      desc: 'Load a ready-made Scotland route (Classic, Relaxed, or Family-Friendly).',
      icon: Calendar,
      accent: 'text-[#1E5647]',
      onClick: () => {
        onClose?.();
        onOpenTemplates?.();
      },
    },
    {
      id: 'lookbook',
      title: 'Export Luxury Lookbook PDF',
      desc: 'Editorial cover page, driver address cards, dress codes & Host Mode price hiding.',
      icon: BookOpen,
      accent: 'text-amber-600',
      onClick: () => {
        onClose?.();
        onExportLookbookPdf?.();
      },
    },
    {
      id: 'concierge',
      title: 'Email Hotel Concierge Dossier',
      desc: 'Pre-filled arrival, dietary, celebration & chauffeur email for your stay.',
      icon: Mail,
      accent: 'text-sky-600',
      onClick: () => {
        onClose?.();
        onOpenConciergeEmail?.();
      },
    },
    {
      id: 'profile',
      title: 'Edit Portable Traveler Profile',
      desc: 'Update pace, interests, dietary safeguards, or interface mode.',
      icon: Sparkles,
      accent: 'text-teal-600',
      onClick: () => {
        onClose?.();
        onOpenProfileQuiz?.();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Roamly Tools and Import Drawer"
    >
      <div className="w-full max-w-sm h-full bg-[#FDFBF7] dark:bg-slate-900 border-l border-[#E6DEC8] dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#E6DEC8] dark:border-slate-800 flex items-center justify-between bg-[#F7F2E8] dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#C85A32]" />
            <h2 className="text-sm font-extrabold text-[#1F2E28] dark:text-white">
              Roamly Toolbox &amp; Imports
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close toolbox"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-3">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-[#E6DEC8] dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Eye className="h-4 w-4 text-[#1E5647] dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-[#1F2E28] dark:text-white">
                  Outdoor Easy-Read Mode
                </div>
                <div className="text-[11px] text-[#5C6B64] dark:text-slate-400">
                  Larger text, high contrast &amp; reduced motion (WCAG 2.2 AA).
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={easyRead}
              onClick={() => onToggleEasyRead?.(!easyRead)}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                easyRead ? 'bg-[#1E5647]' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  easyRead ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="w-full text-left p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-[#E6DEC8] dark:border-slate-700 hover:border-[#C85A32] transition flex items-start gap-3 min-h-[56px]"
              >
                <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${item.accent}`} />
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-[#1F2E28] dark:text-white">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#5C6B64] dark:text-slate-400 leading-snug">
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}