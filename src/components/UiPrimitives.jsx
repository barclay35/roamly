// ============================================================================
// Roamly v35.3 — Shared UI Building Blocks (Weather, Modal & Error Recovery)
// Voting UI removed for a cleaner, calmer collaborative experience.
// File: src/components/UiPrimitives.jsx
// ============================================================================

import React, { Component } from 'react';
import { CloudRain, Sun, Cloud, X, AlertTriangle } from 'lucide-react';
import { STORAGE_KEY } from '../utils/formatters';

export const WeatherIcon = ({ condition, className = 'h-4 w-4' }) => {
  if (condition === 'rain') return <CloudRain className={`${className} text-sky-600`} />;
  if (condition === 'sunny') return <Sun className={`${className} text-amber-500`} />;
  return <Cloud className={`${className} text-slate-500`} />;
};

export const ModalShell = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] flex flex-col rounded-2xl bg-[#FAF8F4] border border-[#E7E1D6] shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-white border-b border-[#E7E1D6] flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#16322B]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6B726E] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#FAF8F4] hover:bg-[#F2EFE8] text-[#6B726E] hover:text-[#16322B]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-[#E7E1D6] p-6 shadow-lg space-y-3 text-center">
            <AlertTriangle className="h-8 w-8 text-[#C85A32] mx-auto" />
            <h2 className="text-base font-extrabold text-[#16322B]">Roamly Recovery Mode</h2>
            <p className="text-xs text-[#6B726E]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(STORAGE_KEY);
                } catch (_err) {
                  // ignore storage errors
                }
                window.location.reload();
              }}
              className="px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
            >
              Reset Saved Data & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
