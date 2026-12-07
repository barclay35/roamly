// ============================================================================
// Roamly v33 — Shared UI Building Blocks (Weather, Modal, Votes, Recovery)
// File: src/components/UiPrimitives.jsx
// ============================================================================

import React, { Component } from 'react';
import {
  CloudRain,
  Sun,
  Cloud,
  X,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { STORAGE_KEY } from '../utils/formatters';

export const WeatherIcon = ({ condition, className = 'h-4 w-4' }) => {
  if (condition === 'rain')
    return <CloudRain className={`${className} text-sky-600`} />;
  if (condition === 'sunny')
    return <Sun className={`${className} text-amber-500`} />;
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
            <h3 className="text-sm sm:text-base font-extrabold text-[#16322B]">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[#6B726E] mt-0.5">{subtitle}</p>
            )}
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

export const VoteBar = ({
  itemId,
  votes = {},
  activeVoter,
  onVote,
  compact = false,
}) => {
  const itemVotes = votes[itemId] || {};
  const upCount = Object.values(itemVotes).filter((v) => v === 'up').length;
  const downCount = Object.values(itemVotes).filter((v) => v === 'down').length;
  const myVote = itemVotes[activeVoter];

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onVote(itemId, 'up')}
        className={`inline-flex items-center gap-1 rounded-lg border font-bold transition ${
          compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-xs'
        } ${
          myVote === 'up'
            ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
            : 'bg-white border-[#E7E1D6] text-[#6B726E] hover:border-[#16322B]'
        }`}
        title="Vote thumbs up"
      >
        <ThumbsUp className="h-3 w-3" />
        <span>{upCount}</span>
      </button>
      <button
        type="button"
        onClick={() => onVote(itemId, 'down')}
        className={`inline-flex items-center gap-1 rounded-lg border font-bold transition ${
          compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-xs'
        } ${
          myVote === 'down'
            ? 'bg-rose-50 border-rose-400 text-rose-800'
            : 'bg-white border-[#E7E1D6] text-[#6B726E] hover:border-[#16322B]'
        }`}
        title="Vote thumbs down"
      >
        <ThumbsDown className="h-3 w-3" />
        <span>{downCount}</span>
      </button>
    </div>
  );
};

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected render error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-[#E7E1D6] p-6 shadow-lg space-y-3 text-center">
            <AlertTriangle className="h-8 w-8 text-[#C85A32] mx-auto" />
            <h2 className="text-base font-extrabold text-[#16322B]">
              Roamly Recovery Mode
            </h2>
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
