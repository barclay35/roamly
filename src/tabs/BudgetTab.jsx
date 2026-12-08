import React, { useState } from 'react';
import {
  DollarSign,
  Receipt,
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  EyeOff,
  Eye,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../utils/formatters';

const EXPENSE_CATEGORIES = [
  'Lodging',
  'Dining',
  'Tours & Tickets',
  'Transit & Fuel',
  'Flights & FBO',
  'Shopping',
  'Other',
];

export function BudgetTab({
  expenses = [],
  estimatedActivityTotal = 0,
  stayTotal = 0,
  budgetCap = 5000,
  currency = 'USD',
  uiMode = 'copilot',
  hostMode = false,
  isOwner = true,
  canEdit = true,
  formatMoney,
  onChangeCurrency,
  onUpdateBudgetCap,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onToggleHostMode,
}) {
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState('Dining');
  const [newPayer, setNewPayer] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    amountUSD: '',
    category: 'Dining',
    paidBy: '',
  });

  const isEssential = uiMode === 'essential';

  // Host Mode Shield: Completely conceals financial data for VIP/surprise presentation
  if (hostMode) {
    return (
      <div className="p-8 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 text-center space-y-3">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-700 dark:text-amber-300">
          <EyeOff className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Host Mode Is Active — Pricing Hidden
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          All hotel totals, activity costs, and receipt breakdowns are masked for white-glove client
          or guest viewing.
        </p>
        {isOwner && onToggleHostMode && (
          <button
            type="button"
            onClick={() => onToggleHostMode(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
          >
            <Eye className="h-3.5 w-3.5" />
            Turn Off Host Mode to View Budget
          </button>
        )}
      </div>
    );
  }

  const fmt = (amount) => {
    const val = Number(amount) || 0;
    if (typeof formatMoney === 'function') return formatMoney(val, currency);
    return `${currency} ${val.toLocaleString()}`;
  };

  const loggedReceiptsTotal = expenses.reduce(
    (sum, e) => sum + (Number(e.amountUSD ?? e.amount) || 0),
    0
  );
  const projectedTotal =
    loggedReceiptsTotal + Number(estimatedActivityTotal || 0) + Number(stayTotal || 0);
  const cap = Number(budgetCap) || 0;
  const pctUsed = cap > 0 ? Math.min(100, Math.round((projectedTotal / cap) * 100)) : 0;
  const overBudget = cap > 0 && projectedTotal > cap;

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAmount) return;
    onAddExpense?.({
      title: newTitle.trim(),
      amountUSD: Number(newAmount),
      category: newCategory,
      paidBy: newPayer.trim() || 'Shared',
      date: new Date().toISOString().slice(0, 10),
    });
    setNewTitle('');
    setNewAmount('');
    setNewPayer('');
  };

  const startInlineEdit = (expense) => {
    setEditingId(expense.id);
    setEditDraft({
      title: expense.title || '',
      amountUSD: String(expense.amountUSD ?? expense.amount ?? ''),
      category: expense.category || 'Dining',
      paidBy: expense.paidBy || expense.payer || '',
    });
  };

  const saveInlineEdit = (id) => {
    if (!editDraft.title.trim()) return;
    onUpdateExpense?.(id, {
      title: editDraft.title.trim(),
      amountUSD: Number(editDraft.amountUSD) || 0,
      category: editDraft.category,
      paidBy: editDraft.paidBy.trim() || 'Shared',
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-teal-600" />
              {isEssential ? 'Trip Spending Summary' : 'Global Multi-Currency Budget & Receipts'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Combines custom stays, itinerary estimates, and logged receipts.
            </p>
          </div>

          {onChangeCurrency && (
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-400" />
              <select
                value={currency}
                onChange={(e) => onChangeCurrency(e.target.value)}
                aria-label="Display currency"
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Projected Total
            </span>
            <span
              className={`text-lg font-bold ${
                overBudget
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {fmt(projectedTotal)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Logged Receipts
            </span>
            <span className="text-lg font-bold text-teal-700 dark:text-teal-400">
              {fmt(loggedReceiptsTotal)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Target Budget Cap (USD)
            </span>
            {canEdit && onUpdateBudgetCap ? (
              <input
                type="number"
                min={0}
                step={100}
                value={budgetCap}
                onChange={(e) => onUpdateBudgetCap(Number(e.target.value) || 0)}
                className="w-full mt-0.5 bg-transparent text-lg font-bold text-slate-900 dark:text-white focus:outline-none focus:underline"
              />
            ) : (
              <span className="text-lg font-bold text-slate-900 dark:text-white">{fmt(cap)}</span>
            )}
          </div>
        </div>

        {cap > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                {overBudget ? 'Over target budget' : `${pctUsed}% of target budget`}
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {fmt(Math.max(0, cap - projectedTotal))} remaining
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  overBudget ? 'bg-rose-500' : pctUsed > 85 ? 'bg-amber-500' : 'bg-teal-600'
                }`}
                style={{ width: `${pctUsed}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {isEssential && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            Tip: Always pay in local currency (GBP) at UK terminals to skip 4–7% card-machine
            conversion markups.
          </span>
        </div>
      )}

      {canEdit && onAddExpense && (
        <form
          onSubmit={handleAddSubmit}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Receipt / Expense
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., The Kitchin Dinner"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Amount (USD)
            </label>
            <input
              type="number"
              required
              min={0}
              step="0.01"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Paid By
            </label>
            <input
              type="text"
              value={newPayer}
              onChange={(e) => setNewPayer(e.target.value)}
              placeholder="Shared"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Log
            </button>
          </div>
        </form>
      )}

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-teal-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Logged Receipts ({expenses.length})
          </h3>
        </div>

        {expenses.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
            No receipts logged yet. Add one above—you can edit any entry inline anytime.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {expenses.map((exp) => {
              const isEditing = editingId === exp.id;
              return (
                <div key={exp.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        value={editDraft.title}
                        onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.amountUSD}
                        onChange={(e) => setEditDraft((d) => ({ ...d, amountUSD: e.target.value }))}
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <select
                        value={editDraft.category}
                        onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value }))}
                        className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      >
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editDraft.paidBy}
                        onChange={(e) => setEditDraft((d) => ({ ...d, paidBy: e.target.value }))}
                        placeholder="Paid by"
                        className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => saveInlineEdit(exp.id)}
                          aria-label="Save receipt"
                          className="p-1.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel edit"
                          className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {exp.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {exp.category || 'Other'} · Paid by {exp.paidBy || exp.payer || 'Shared'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
                          {fmt(exp.amountUSD ?? exp.amount)}
                        </span>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => startInlineEdit(exp)}
                              aria-label="Edit receipt"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteExpense?.(exp.id)}
                              aria-label="Delete receipt"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default BudgetTab;