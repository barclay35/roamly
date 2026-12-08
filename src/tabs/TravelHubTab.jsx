import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Circle,
  RotateCcw,
  Plus,
  ShieldCheck,
  Plane,
  Car,
  Crown,
  Compass,
  AlertTriangle,
  Phone,
  Lock,
  Building2,
  Mail,
} from 'lucide-react';
import {
  FIRST_TIME_FLYER_GUIDE,
  HIDDEN_COSTS_WATCHLIST,
} from '../data/defaultTrip';

export function TravelHubTab({
  trip,
  packingItems = [],
  uiMode = 'copilot',
  hostMode = false,
  privateVaultSummary = null,
  onTogglePackingItem,
  onAddPackingItem,
  onResetPackingChecks,
  onOpenPrivateVault,
  onOpenStayModal,
  onOpenHubModal,
  onOpenConciergeEmail,
}) {
  const [hidePacked, setHidePacked] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Essentials');

  const isEssential = uiMode === 'essential';
  const isVip = uiMode === 'vip';

  const packedCount = packingItems.filter((i) => i.packed || i.checked).length;
  const totalCount = packingItems.length;
  const progressPct = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  const visibleItems = hidePacked
    ? packingItems.filter((i) => !(i.packed || i.checked))
    : packingItems;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newItemLabel.trim()) return;
    onAddPackingItem?.({
      label: newItemLabel.trim(),
      category: newItemCategory,
    });
    setNewItemLabel('');
  };

  const stay = trip?.activeStay || null;
  const arrHub = trip?.arrivalHub || {};

  return (
    <div className="space-y-5">
      {/* Private Document & White-Glove Vault Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white border border-slate-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Private Account Vault (Never Shared)
            </span>
          </div>
          <h2 className="text-base font-bold">
            {isVip
              ? 'Medevac, Card Concierge & Private Credentials'
              : 'Passports, Known Traveler (KTN) & Emergency Contacts'}
          </h2>
          <p className="text-xs text-slate-300 max-w-xl">
            Stored exclusively in your private <code className="font-mono">users/&#123;uid&#125;</code>{' '}
            record and stripped automatically from shared links and collaborator views.
          </p>
          {privateVaultSummary && (
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-emerald-200">
              {privateVaultSummary.hasInsurance && (
                <span className="px-2 py-0.5 rounded bg-white/10">Insurance Saved</span>
              )}
              {privateVaultSummary.hasMedevac && (
                <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200">
                  Medevac & Concierge Active
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {onOpenPrivateVault && (
            <button
              type="button"
              onClick={onOpenPrivateVault}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Private Vault
            </button>
          )}
          {isVip && onOpenConciergeEmail && (
            <button
              type="button"
              onClick={onOpenConciergeEmail}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
            >
              <Mail className="h-4 w-4" />
              Concierge Dossier
            </button>
          )}
        </div>
      </div>

      {/* Essential Mode: First-Time Flyer Guide & Hidden-Fee Watchlist */}
      {isEssential && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900 space-y-3">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                First-Time International Flyer Guide
              </h3>
            </div>
            <div className="space-y-2.5">
              {FIRST_TIME_FLYER_GUIDE.map((item) => (
                <div key={item.id} className="text-xs">
                  <span className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-400">
                    {item.timing}
                  </span>
                  <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-slate-600 dark:text-slate-300">{item.tip}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Hidden-Fee Watchlist
              </h3>
            </div>
            <div className="space-y-2.5 text-xs">
              {HIDDEN_COSTS_WATCHLIST.map((fee, i) => (
                <div key={i}>
                  <p className="font-bold text-slate-900 dark:text-white">{fee.title}</p>
                  <p className="text-slate-600 dark:text-slate-300">{fee.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Stay & VIP Aviation / Chauffeur Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Primary Stay / Airbnb / Hotel
              </h3>
            </div>
            {onOpenStayModal && (
              <button
                type="button"
                onClick={onOpenStayModal}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                Swap / Custom
              </button>
            )}
          </div>
          {stay?.name ? (
            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">{stay.name}</p>
              {stay.neighborhood && <p>{stay.neighborhood}</p>}
              {!hostMode && stay.nightlyUSD > 0 && (
                <p className="font-semibold text-teal-700 dark:text-teal-400">
                  Rate: ${stay.nightlyUSD}/night
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add a custom hotel, boutique B&amp;B, or Airbnb address to anchor daily routing.
            </p>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isVip ? (
                <Crown className="h-4 w-4 text-amber-600" />
              ) : (
                <Plane className="h-4 w-4 text-teal-600" />
              )}
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isVip ? 'Private Aviation (FBO) & Chauffeur' : 'Flights & Ground Transfers'}
              </h3>
            </div>
            {onOpenHubModal && (
              <button
                type="button"
                onClick={onOpenHubModal}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                Edit Arrival
              </button>
            )}
          </div>

          <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
            {arrHub.isPrivateAviation && arrHub.fboName ? (
              <p className="flex items-center gap-1.5">
                <Plane className="h-3.5 w-3.5 text-amber-600" />
                <strong>FBO:</strong> {arrHub.fboName}
                {arrHub.tailNumber ? ` (${arrHub.tailNumber})` : ''}
              </p>
            ) : (
              <p>{arrHub.carrierRef || 'Inbound Flight to EDI'}</p>
            )}
            {arrHub.chauffeurName && (
              <p className="flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-amber-600" />
                <strong>Chauffeur:</strong> {arrHub.chauffeurName}
                {arrHub.chauffeurPhone ? ` · ${arrHub.chauffeurPhone}` : ''}
              </p>
            )}
            {arrHub.vipGreeter && (
              <p className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-amber-600" />
                <strong>VIP Greeter:</strong> {arrHub.vipGreeter}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Packing Checklist with Hide Packed & Reset Checks */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Briefcase className="h-5 w-5 text-teal-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Packing Checklist ({packedCount}/{totalCount} packed)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {progressPct}% ready for departure
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHidePacked((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                hidePacked
                  ? 'bg-teal-600 border-teal-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {hidePacked ? 'Showing Unpacked' : 'Hide Packed'}
            </button>

            {packedCount > 0 && onResetPackingChecks && (
              <button
                type="button"
                onClick={onResetPackingChecks}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Checks
              </button>
            )}
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-teal-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {onAddPackingItem && (
          <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Add item (e.g., Waterproof shell jacket)"
              className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <select
              value={newItemCategory}
              onChange={(e) => setNewItemCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            >
              <option value="Essentials">Essentials</option>
              <option value="Clothing">Clothing</option>
              <option value="Tech">Tech</option>
              <option value="Documents">Documents</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        )}

        {visibleItems.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
            {totalCount > 0 && hidePacked
              ? 'Everything is packed! Toggle "Showing Unpacked" to review your full list.'
              : 'No packing items yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {visibleItems.map((item) => {
              const isPacked = Boolean(item.packed || item.checked);
              return (
                <button
                  key={item.id || item.label}
                  type="button"
                  onClick={() => onTogglePackingItem?.(item.id)}
                  className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border text-left transition ${
                    isPacked
                      ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-70'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-teal-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isPacked ? (
                      <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs font-medium truncate ${
                        isPacked
                          ? 'line-through text-slate-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {item.category && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                      {item.category}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default TravelHubTab;
