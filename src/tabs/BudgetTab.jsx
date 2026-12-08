// ============================================================================
// Roamly v35.6 — Upgraded Budget Tab
// Adds Inline Receipt Editing, 8-Currency Live ECB FX Strip, Custom Stay/Airbnb
// Handling, Target Budget Cap, Visual Category Spend Chart & Venmo Split Copy
// File: src/tabs/BudgetTab.jsx
// ============================================================================

import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Award,
  Receipt,
  CheckCircle2,
  Trash2,
  Plus,
  ArrowRight,
  Sparkles,
  Scale,
  Target,
  RefreshCw,
  Copy,
  Check,
  BarChart3,
  AlertTriangle,
  Edit3,
  X,
} from 'lucide-react';
import { formatMoney, FX_RATES, FX_SYMBOLS } from '../utils/formatters';
import {
  computeTripBudget,
  computeExpenseSettlement,
} from '../engines/loyaltyBudget';

const EXPENSE_CATEGORIES = ['Dining', 'Transit', 'Activities', 'Lodging', 'Gear & Baby', 'Other'];

export default function BudgetTab({ state, liveSync, actions }) {
  const [copiedSplit, setCopiedSplit] = useState(false);
  const [editingCap, setEditingCap] = useState(false);
  const [capInput, setCapInput] = useState(String(state.budgetCapUSD || 4500));

  // Inline Receipt Editing state (v35.6)
  const [editingExId, setEditingExId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);

  const [draft, setDraft] = useState({
    dayId: state.days[0]?.id || 'd1',
    title: '',
    category: 'Dining',
    amountUSD: '',
    paidBy: state.travelers[0]?.id || 't_owner',
    splitMode: 'equal',
  });

  const budget = useMemo(() => computeTripBudget(state), [state]);
  const settlement = useMemo(
    () =>
      computeExpenseSettlement(
        state.expenses,
        state.travelers,
        state.settledTransfers
      ),
    [state.expenses, state.travelers, state.settledTransfers]
  );

  const budgetCapUSD = Number(state.budgetCapUSD) || 4500;
  const capUsagePct =
    budgetCapUSD > 0
      ? Math.round((budget.totalEstimatedCashUSD / budgetCapUSD) * 100)
      : 0;
  const overCapUSD = budget.totalEstimatedCashUSD - budgetCapUSD;

  const categoryBreakdown = useMemo(() => {
    const total = Math.max(1, budget.totalEstimatedCashUSD);
    return [
      {
        label: 'Flights & Car Rental',
        amountUSD: budget.transportWalletUSD,
        pct: Math.round((budget.transportWalletUSD / total) * 100),
        color: 'bg-[#16322B]',
      },
      {
        label: 'Hotels & Stays (Cash)',
        amountUSD: budget.lodgingCashUSD,
        pct: Math.round((budget.lodgingCashUSD / total) * 100),
        color: 'bg-[#C85A32]',
      },
      {
        label: 'Dining & Tastings',
        amountUSD: budget.estDiningUSD,
        pct: Math.round((budget.estDiningUSD / total) * 100),
        color: 'bg-amber-500',
      },
      {
        label: 'Activities & Sightseeing',
        amountUSD: budget.estActivitiesUSD,
        pct: Math.round((budget.estActivitiesUSD / total) * 100),
        color: 'bg-emerald-600',
      },
    ];
  }, [budget]);

  const handleAddReceipt = (e) => {
    e.preventDefault();
    const amt = parseFloat(draft.amountUSD);
    if (!draft.title.trim() || !amt || amt <= 0) return;
    actions.addExpense({
      dayId: draft.dayId,
      title: draft.title.trim(),
      category: draft.category,
      amountUSD: amt,
      paidBy: draft.paidBy,
      splitMode: draft.splitMode,
    });
    setDraft((d) => ({ ...d, title: '', amountUSD: '' }));
  };

  const startEditReceipt = (ex) => {
    setEditingExId(ex.id);
    setEditDraft({
      title: ex.title,
      amountUSD: String(ex.amountUSD),
      dayId: ex.dayId,
      category: ex.category || 'Dining',
      paidBy: ex.paidBy,
      splitMode: ex.splitMode || 'equal',
    });
  };

  const saveEditReceipt = (e) => {
    e.preventDefault();
    if (!editingExId || !editDraft) return;
    const amt = parseFloat(editDraft.amountUSD);
    if (!editDraft.title.trim() || !amt || amt <= 0) return;
    actions.updateExpense?.(editingExId, {
      title: editDraft.title.trim(),
      amountUSD: amt,
      dayId: editDraft.dayId,
      category: editDraft.category,
      paidBy: editDraft.paidBy,
      splitMode: editDraft.splitMode,
    });
    setEditingExId(null);
    setEditDraft(null);
  };

  const handleSaveCap = (e) => {
    e.preventDefault();
    const val = Math.max(500, Number(capInput) || 4500);
    actions.updateBudgetCap?.(val);
    setEditingCap(false);
  };

  const handleCopySettlementText = () => {
    const lines = [
      `💸 ${state.tripTitle} — Expense Split Summary`,
      `Total Logged Receipts: ${formatMoney(budget.totalActualLoggedUSD, state.currency)}`,
      '',
      ...settlement.balances.map(
        (b) =>
          `• ${b.name}: Paid ${formatMoney(b.paidUSD, state.currency)} (Share ${formatMoney(
            b.shareUSD,
            state.currency
          )})`
      ),
      '',
      settlement.transfers.length === 0
        ? '✅ Everyone is completely settled up!'
        : 'Recommended Transfers:',
      ...settlement.transfers.map(
        (tr) =>
          `→ ${tr.fromName} sends ${tr.toName} ${formatMoney(tr.amountUSD, state.currency)}${
            tr.settled ? ' [Settled ✓]' : ''
          }`
      ),
    ];

    try {
      navigator.clipboard?.writeText(lines.join('\n'));
    } catch (_err) {
      // ignore clipboard restrictions
    }
    setCopiedSplit(true);
    setTimeout(() => setCopiedSplit(false), 2000);
  };

  const getTravelerName = (id) =>
    state.travelers.find((t) => t.id === id)?.name || 'Traveler';

  const activeCurrencyNote =
    state.currency !== 'USD' && FX_RATES[state.currency]
      ? ` · 1 USD = ${FX_SYMBOLS[state.currency]}${FX_RATES[state.currency]} ${state.currency}`
      : '';

  return (
    <div className="space-y-5">
      {/* 0. LIVE GLOBAL FX RATE BAR */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              liveSync?.fxLive
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-[#FAF8F4] border border-[#E7E1D6] text-[#6B726E]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                liveSync?.fxLive ? 'bg-emerald-600' : 'bg-slate-400'
              }`}
            />
            {liveSync?.fxLive ? `Live ECB FX (${liveSync.fxDate})` : 'Baseline FX Rates'}
          </span>
          <span className="font-bold text-[#16322B]">
            $1 USD = £{FX_RATES.GBP} GBP · €{FX_RATES.EUR} EUR · C${FX_RATES.CAD} CAD · A$
            {FX_RATES.AUD} AUD · ¥{FX_RATES.JPY} JPY
            {state.currency === 'CHF' || state.currency === 'MXN' ? activeCurrencyNote : ''}
          </span>
        </div>
        {actions.syncLiveData && (
          <button
            type="button"
            onClick={actions.syncLiveData}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
          >
            <RefreshCw className={`h-3 w-3 ${liveSync?.syncing ? 'animate-spin' : ''}`} />
            Refresh Live FX
          </button>
        )}
      </div>

      {/* 1. TOP 4 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[#16322B] text-white p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-emerald-200 flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Estimated Cash Total</span>
          </div>
          <div className="text-2xl font-extrabold mt-1">
            {formatMoney(budget.totalEstimatedCashUSD, state.currency)}
          </div>
          <div className="text-xs text-emerald-100/90 mt-0.5">
            {formatMoney(budget.perAdultEstimatedUSD, state.currency)} / adult ({budget.adults}{' '}
            adult{budget.adults > 1 ? 's' : ''})
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-amber-800 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span>Points Redeemed</span>
          </div>
          <div className="text-2xl font-extrabold text-[#16322B] mt-1">
            {budget.totalPointsBurned.toLocaleString()} pts
          </div>
          <div className="text-xs text-emerald-700 font-bold mt-0.5">
            Saves {formatMoney(budget.cashSavedByPointsUSD, state.currency)} in hotel cash
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-emerald-800 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-emerald-600" />
            <span>Elite & FHR Perks</span>
          </div>
          <div className="text-2xl font-extrabold text-[#16322B] mt-1">
            +{formatMoney(budget.totalPerkValueUSD, state.currency)}
          </div>
          <div className="text-xs text-[#6B726E] mt-0.5">
            Breakfasts, dining credits & late checkout
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase text-[#C85A32] flex items-center gap-1.5">
            <Receipt className="h-3.5 w-3.5" />
            <span>Actual Receipts Logged</span>
          </div>
          <div className="text-2xl font-extrabold text-[#16322B] mt-1">
            {formatMoney(budget.totalActualLoggedUSD, state.currency)}
          </div>
          <div className="text-xs text-[#6B726E] mt-0.5">
            {(state.expenses || []).length} receipt{(state.expenses || []).length === 1 ? '' : 's'}{' '}
            tracked live
          </div>
        </div>
      </div>

      {/* 2. TARGET BUDGET CAP & VISUAL SPEND BREAKDOWN CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#16322B] flex items-center gap-1.5">
                <Target className="h-4 w-4 text-[#C85A32]" />
                <span>Target Trip Budget Cap</span>
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Track estimated cash spend against your personal comfort ceiling.
              </p>
            </div>
            {!editingCap && (
              <button
                type="button"
                onClick={() => {
                  setCapInput(String(budgetCapUSD));
                  setEditingCap(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] text-[11px] font-extrabold text-[#16322B]"
              >
                Edit Cap
              </button>
            )}
          </div>

          {editingCap ? (
            <form onSubmit={handleSaveCap} className="flex items-center gap-2">
              <input
                type="number"
                min="500"
                step="100"
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-sm font-extrabold text-[#16322B]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                Save USD Cap
              </button>
            </form>
          ) : (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-black text-[#16322B]">
                  {formatMoney(budget.totalEstimatedCashUSD, state.currency)}{' '}
                  <span className="text-xs font-bold text-[#6B726E]">
                    / {formatMoney(budgetCapUSD, state.currency)} cap
                  </span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    overCapUSD > 0
                      ? 'bg-rose-100 text-rose-900'
                      : 'bg-emerald-100 text-emerald-900'
                  }`}
                >
                  {capUsagePct}% Used
                </span>
              </div>

              <div className="h-3 rounded-full bg-[#E7E1D6] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    overCapUSD > 0
                      ? 'bg-rose-500'
                      : capUsagePct >= 85
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, capUsagePct)}%` }}
                />
              </div>

              <div className="text-xs font-bold">
                {overCapUSD > 0 ? (
                  <span className="text-rose-700 inline-flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Over target cap by {formatMoney(overCapUSD, state.currency)} — try toggling a
                    hotel to Points below!
                  </span>
                ) : (
                  <span className="text-emerald-800">
                    ✓ {formatMoney(Math.abs(overCapUSD), state.currency)} comfortably under your
                    target budget cap.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#16322B] flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-[#C85A32]" />
              <span>Estimated Cash Breakdown by Category</span>
            </h3>
            <span className="text-[11px] font-bold text-[#6B726E]">
              100% = {formatMoney(budget.totalEstimatedCashUSD, state.currency)}
            </span>
          </div>

          <div className="h-3.5 rounded-full overflow-hidden flex bg-[#E7E1D6]">
            {categoryBreakdown.map((cat) => (
              <div
                key={cat.label}
                className={`${cat.color} h-full transition-all`}
                style={{ width: `${Math.max(0, cat.pct)}%` }}
                title={`${cat.label}: ${cat.pct}%`}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {categoryBreakdown.map((cat) => (
              <div
                key={cat.label}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${cat.color}`} />
                  <span className="font-bold text-[#16322B] truncate">{cat.label}</span>
                </div>
                <div className="shrink-0 font-extrabold text-[#16322B]">
                  {formatMoney(cat.amountUSD, state.currency)}{' '}
                  <span className="text-[10px] font-bold text-[#6B726E]">({cat.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. POINTS & LOYALTY VALUE OPTIMIZER (Supports Custom Airbnbs/B&Bs Cleanly) */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-[#16322B]">
            Stays & Points Value Optimizer (Cash vs. Points)
          </h3>
          <p className="text-xs text-[#6B726E]">
            Toggle loyalty hotels between Cash and Points, or view your Custom Airbnb / B&B totals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {budget.hotelBreakdowns.map((hb) => (
            <div
              key={hb.cityId}
              className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-[#6B726E]">
                  <span>
                    {hb.cityName} · {hb.nights} nt
                  </span>
                  {hb.canUsePoints ? (
                    <span className="text-amber-800 font-extrabold">{hb.cpp}¢/pt</span>
                  ) : (
                    <span className="text-[#C85A32] font-extrabold">
                      {hb.hotel.loyaltyProgram || 'Custom Stay'}
                    </span>
                  )}
                </div>
                <div className="text-sm font-extrabold text-[#16322B] mt-0.5">
                  {hb.hotel.name}
                </div>
                <div className="text-xs text-[#6B726E] mt-1">
                  {formatMoney(hb.totalCash, state.currency)} cash
                  {hb.canUsePoints && (
                    <>
                      {' '}
                      vs. <strong>{hb.totalPoints.toLocaleString()} pts</strong>
                    </>
                  )}
                </div>
                {hb.canUsePoints && (
                  <div className="text-[11px] font-bold text-emerald-800 mt-1">
                    {hb.verdict}
                    {hb.perkValueUSD > 0
                      ? ` · +${formatMoney(hb.perkValueUSD, state.currency)} perks`
                      : ''}
                  </div>
                )}
              </div>

              {hb.canUsePoints ? (
                <button
                  type="button"
                  onClick={() => actions.toggleCityPayMode(hb.cityId)}
                  className={`w-full py-1.5 rounded-xl text-xs font-extrabold border transition ${
                    hb.payMode === 'points'
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-white text-[#16322B] border-[#E7E1D6] hover:border-[#16322B]'
                  }`}
                >
                  {hb.payMode === 'points'
                    ? 'Burning Points ✓ (Switch to Cash)'
                    : 'Paying Cash (Burn Points)'}
                </button>
              ) : (
                <div className="w-full py-1.5 px-2.5 rounded-xl bg-white border border-[#E7E1D6] text-center text-[11px] font-bold text-[#6B726E]">
                  Direct Cash Stay (Swap on Trip tab)
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 4. ESTIMATED vs. ACTUAL SPEND BY DAY */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-[#16322B]">
            Estimated vs. Actual Spend by Day
          </h3>
          <p className="text-xs text-[#6B726E]">
            Live estimates reflect inline stop cost overrides, custom stops, and Divide & Conquer
            tracks.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {budget.dayRows.map((row) => {
            const pct =
              row.estimatedUSD > 0
                ? Math.min(100, Math.round((row.actualUSD / row.estimatedUSD) * 100))
                : row.actualUSD > 0
                ? 100
                : 0;
            const overBudget = row.actualUSD > row.estimatedUSD && row.estimatedUSD > 0;
            return (
              <div
                key={row.dayId}
                className="rounded-xl border border-[#E7E1D6] bg-[#FAF8F4]/70 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-[#16322B]">
                  <span>
                    Day {row.dayNum} · {row.city}
                  </span>
                  <span className={overBudget ? 'text-rose-700' : 'text-emerald-800'}>
                    {formatMoney(row.actualUSD, state.currency)} /{' '}
                    {formatMoney(row.estimatedUSD, state.currency)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E7E1D6] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      overBudget ? 'bg-rose-500' : 'bg-[#16322B]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#6B726E]">
                  {row.actualUSD === 0
                    ? 'No receipts logged yet'
                    : overBudget
                    ? `Over estimate by ${formatMoney(row.varianceUSD, state.currency)}`
                    : `${formatMoney(Math.abs(row.varianceUSD), state.currency)} remaining under est.`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. ACTUAL SPEND LEDGER (WITH INLINE EDITING!) & LIVE SETTLEMENT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#16322B]">
              Actual Spend Ledger (Log & Edit Real Receipts)
            </h3>
            <p className="text-xs text-[#6B726E]">
              Record expenses on the road and tap the pencil icon anytime to fix amounts or splits.
            </p>
          </div>

          <form
            onSubmit={handleAddReceipt}
            className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#FAF8F4] border border-[#E7E1D6] p-3 rounded-xl"
          >
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Receipt item (e.g., Portree Fish & Chips)"
              className="col-span-2 sm:col-span-3 px-2.5 py-2 rounded-lg border border-[#E7E1D6] bg-white text-xs font-semibold text-[#16322B]"
            />
            <input
              type="number"
              min="1"
              step="0.01"
              value={draft.amountUSD}
              onChange={(e) => setDraft({ ...draft, amountUSD: e.target.value })}
              placeholder="USD ($)"
              className="col-span-1 px-2.5 py-2 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
            <select
              value={draft.dayId}
              onChange={(e) => setDraft({ ...draft, dayId: e.target.value })}
              className="col-span-1 sm:col-span-2 px-2 py-2 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              {state.days.map((d) => (
                <option key={d.id} value={d.id}>
                  Day {d.dayNum} ({d.city})
                </option>
              ))}
            </select>

            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className="col-span-1 sm:col-span-2 px-2 py-2 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={draft.paidBy}
              onChange={(e) => setDraft({ ...draft, paidBy: e.target.value })}
              className="col-span-1 sm:col-span-2 px-2 py-2 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              {state.travelers.map((t) => (
                <option key={t.id} value={t.id}>
                  Paid by: {t.name}
                </option>
              ))}
            </select>
            <select
              value={draft.splitMode}
              onChange={(e) => setDraft({ ...draft, splitMode: e.target.value })}
              className="col-span-1 px-2 py-2 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              <option value="equal">Split Equal</option>
              <option value="personal">Personal</option>
            </select>
            <button
              type="submit"
              className="col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
            >
              <Plus className="h-3.5 w-3.5" /> Log
            </button>
          </form>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {(state.expenses || []).length === 0 ? (
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-dashed border-[#D6CFC2] text-center text-xs text-[#6B726E]">
                No receipts logged yet — add your first trip expense above!
              </div>
            ) : (
              (state.expenses || []).map((ex) => {
                const dayObj = state.days.find((d) => d.id === ex.dayId);
                const isEditing = editingExId === ex.id && editDraft;

                if (isEditing) {
                  return (
                    <form
                      key={ex.id}
                      onSubmit={saveEditReceipt}
                      className="p-3 rounded-xl border-2 border-[#16322B]/40 bg-amber-50/40 space-y-2"
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                        <input
                          type="text"
                          required
                          value={editDraft.title}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, title: e.target.value })
                          }
                          className="col-span-2 sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                        <input
                          type="number"
                          required
                          min="0.01"
                          step="0.01"
                          value={editDraft.amountUSD}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, amountUSD: e.target.value })
                          }
                          className="col-span-1 px-2.5 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        />
                        <select
                          value={editDraft.dayId}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, dayId: e.target.value })
                          }
                          className="col-span-1 sm:col-span-2 px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        >
                          {state.days.map((d) => (
                            <option key={d.id} value={d.id}>
                              Day {d.dayNum} ({d.city})
                            </option>
                          ))}
                        </select>
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, category: e.target.value })
                          }
                          className="col-span-1 sm:col-span-2 px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        >
                          {EXPENSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editDraft.paidBy}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, paidBy: e.target.value })
                          }
                          className="col-span-1 sm:col-span-2 px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        >
                          {state.travelers.map((t) => (
                            <option key={t.id} value={t.id}>
                              Paid by: {t.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editDraft.splitMode}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, splitMode: e.target.value })
                          }
                          className="col-span-2 px-2 py-1.5 rounded-lg border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                        >
                          <option value="equal">Split Equal</option>
                          <option value="personal">Personal</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExId(null);
                            setEditDraft(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E7E1D6] bg-white text-[11px] font-bold text-[#6B726E]"
                        >
                          <X className="h-3 w-3" /> Cancel
                        </button>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#16322B] text-white text-[11px] font-extrabold"
                        >
                          <Check className="h-3 w-3" /> Save Receipt
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4]/50"
                  >
                    <div>
                      <div className="text-xs font-extrabold text-[#16322B]">{ex.title}</div>
                      <div className="text-[11px] text-[#6B726E]">
                        Day {dayObj?.dayNum || '?'} · {ex.category} · Paid by{' '}
                        <strong>{getTravelerName(ex.paidBy)}</strong> ·{' '}
                        {ex.splitMode === 'personal' ? 'Personal' : 'Split Equal'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-extrabold text-[#16322B] mr-1">
                        {formatMoney(ex.amountUSD, state.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditReceipt(ex)}
                        className="p-1.5 text-[#16322B] hover:bg-white rounded-lg border border-transparent hover:border-[#E7E1D6]"
                        title="Edit receipt"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.deleteExpense(ex.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Delete receipt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Who Owes Whom + 1-Tap Copy Venmo / Text Split */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-1.5">
                <Scale className="h-4 w-4 text-[#C85A32]" />
                <span>Live Expense Settlement</span>
              </h3>
              <p className="text-xs text-[#6B726E]">
                Auto-calculated balances & 1-tap text summary.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySettlementText}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
            >
              {copiedSplit ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#C85A32]" /> Copy for Venmo
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            {settlement.balances.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D6]"
              >
                <div>
                  <div className="text-xs font-extrabold text-[#16322B]">{b.name}</div>
                  <div className="text-[11px] text-[#6B726E]">
                    Paid {formatMoney(b.paidUSD, state.currency)} · Share{' '}
                    {formatMoney(b.shareUSD, state.currency)}
                  </div>
                </div>
                <span
                  className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    b.netUSD > 0.5
                      ? 'bg-emerald-100 text-emerald-900'
                      : b.netUSD < -0.5
                      ? 'bg-rose-100 text-rose-900'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {b.netUSD > 0.5
                    ? `+${formatMoney(b.netUSD, state.currency)}`
                    : b.netUSD < -0.5
                    ? `-${formatMoney(Math.abs(b.netUSD), state.currency)}`
                    : 'Even'}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E7E1D6] space-y-2">
            <div className="text-xs font-extrabold text-[#16322B]">Recommended Transfers</div>
            {settlement.transfers.length === 0 ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                ✓ Everyone is completely settled up!
              </div>
            ) : (
              settlement.transfers.map((tr) => (
                <div
                  key={tr.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    tr.settled
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-amber-50/70 border-amber-200'
                  }`}
                >
                  <div className="text-xs font-bold text-[#16322B] flex items-center gap-1.5 flex-wrap">
                    <span>{tr.fromName}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C85A32]" />
                    <span>{tr.toName}</span>
                    <strong className="ml-1">
                      {formatMoney(tr.amountUSD, state.currency)}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => actions.toggleSettledTransfer(tr.id)}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                      tr.settled
                        ? 'bg-emerald-700 text-white'
                        : 'bg-[#16322B] text-white'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {tr.settled ? 'Settled ✓' : 'Mark Settled'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}