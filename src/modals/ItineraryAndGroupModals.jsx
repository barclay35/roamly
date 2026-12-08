export { TravelerProfileQuizModal, GroupCollaboratorsModal } from './ProfileAndGroupModals';
export function ItineraryActivityModal({
  isOpen,
  onClose,
  initialActivity,
  dayLabel = '',
  dayCity = '',
  dayWeather = null,
  userProfile = null,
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
        time: initialActivity?.time || initialActivity?.startTime || '09:30',
        durationMins: initialActivity?.durationMins ?? 90,
        category: initialActivity?.category || 'Sightseeing',
        location: initialActivity?.location || '',
        costOverride:
          initialActivity?.costOverride !== undefined && initialActivity?.costOverride !== null
            ? String(initialActivity.costOverride)
            : initialActivity?.costUSD
            ? String(initialActivity.costUSD)
            : '',
        confirmationRef: initialActivity?.confirmationRef || '',
        notes: initialActivity?.notes || initialActivity?.note || '',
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
      startTime: form.time,
      durationMins: Number(form.durationMins) || 60,
      category: form.category,
      location: form.location.trim(),
      costOverride: form.costOverride === '' ? null : Number(form.costOverride),
      costUSD: form.costOverride === '' ? 0 : Number(form.costOverride),
      confirmationRef: form.confirmationRef.trim(),
      notes: form.notes.trim(),
      vipNote: form.vipNote.trim(),
    });
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-[#E6DEC8] dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DEC8] dark:border-slate-800 bg-[#F7F2E8] dark:bg-slate-900">
          <div>
            <h2 className="text-base font-extrabold text-[#1F2E28] dark:text-white">
              {initialActivity ? 'Edit Itinerary Stop' : 'Add Itinerary Stop (AI Autofill)'}
            </h2>
            {dayLabel && <p className="text-xs text-[#5C6B64] dark:text-slate-400">{dayLabel}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stop editor"
            className="p-2 rounded-lg text-slate-500 hover:bg-black/5 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <SmartAutofillInput
            mode="activity"
            label="Activity or Reservation Title (Type for AI Suggestions)"
            value={form.title}
            onChange={(val) => setForm((p) => ({ ...p, title: val }))}
            onSelectSuggestion={(sug) =>
              setForm((p) => ({
                ...p,
                title: sug.title,
                category: sug.category || p.category,
                location: sug.location || p.location,
                durationMins: sug.durationMins || p.durationMins,
                costOverride: sug.costUSD > 0 ? String(sug.costUSD) : p.costOverride,
                notes: sug.notes || p.notes,
              }))
            }
            city={dayCity}
            profile={userProfile}
            weather={dayWeather}
            placeholder={`Start typing a stop in ${dayCity || 'Scotland'}...`}
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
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
                className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
              >
                <option value="Sightseeing">Sightseeing</option>
                <option value="Dining">Dining</option>
                <option value="Distillery">Distillery / Tasting</option>
                <option value="Transit">Transit / Chauffeur</option>
                <option value="Tour">Guided Tour</option>
                <option value="Hotel">Stay / Check-In</option>
                <option value="Wellness">Spa &amp; Leisure</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location / Address
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="City, venue, or street"
                className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Booking Ref (Optional)
              </label>
              <input
                type="text"
                value={form.confirmationRef}
                onChange={(e) => setForm((p) => ({ ...p, confirmationRef: e.target.value }))}
                placeholder="e.g., HES-49201"
                className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs font-mono"
              />
            </div>
          </div>

          {!hostMode && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Cost Override (USD, Optional)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.costOverride}
                onChange={(e) => setForm((p) => ({ ...p, costOverride: e.target.value }))}
                placeholder="Leave blank to use default estimate"
                className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 bg-[#FDFBF7] dark:bg-slate-800 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E6DEC8] dark:border-slate-700 text-xs font-bold min-h-[42px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#1E5647] hover:opacity-90 text-white text-xs font-extrabold min-h-[42px]"
            >
              Save Stop
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}