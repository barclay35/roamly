// ============================================================================
// Roamly v35.8 — Airport Navigator, Hub Edit (+ Private Aviation FBO, Chauffeur
// & VIP Greeter!), Hotel Swap (+ Custom Airbnb/B&B), Partner Connector, Backup,
// Booking Queue Checkout & Quick Receipt Modals
// File: src/modals/AirportAndTripModals.jsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  Compass,
  Luggage,
  Car,
  Baby,
  CheckCircle2,
  Award,
  Download,
  Upload,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Receipt,
  MapPin,
  Plus,
  Hotel,
  Home,
  Sparkles,
} from 'lucide-react';
import { formatMoney, formatTime12 } from '../utils/formatters';
import { TRANSPORT_HUBS, HUBS_BY_ID } from '../data/hubs';
import { PARTNER_CATEGORIES } from '../data/partners';
import { getAllHotels } from '../data/destinationPacks';
import { computeHotelLoyalty } from '../engines/loyaltyBudget';
import { ModalShell } from '../components/UiPrimitives';

// ----------------------------------------------------------------------------
// 1. 4-TAB INTERACTIVE ARRIVAL AIRPORT NAVIGATOR
// ----------------------------------------------------------------------------
export function AirportNavModal({ open, onClose, state, onReserveTransfer }) {
  const [navTab, setNavTab] = useState('map');
  const hub = HUBS_BY_ID[state.arrivalHub.hubId] || TRANSPORT_HUBS[0];
  const [selectedZoneId, setSelectedZoneId] = useState(
    hub.terminalZones?.[0]?.id || 'gates'
  );

  useEffect(() => {
    if (hub.terminalZones?.length) {
      setSelectedZoneId(hub.terminalZones[0].id);
    }
  }, [hub.id]);

  const activeZone =
    hub.terminalZones.find((z) => z.id === selectedZoneId) || hub.terminalZones[0];

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`${hub.name} (${hub.code}) — Interactive Arrival Navigator`}
      subtitle={`${state.arrivalHub.carrierRef} · Lands ${formatTime12(
        state.arrivalHub.landingTime
      )} · Terminal walkthrough, baggage & ground transit`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'map', label: 'Terminal Map', icon: Compass },
            { id: 'baggage', label: 'Baggage & Customs', icon: Luggage },
            { id: 'transit', label: 'Ground Transit', icon: Car },
            { id: 'facilities', label: 'Facilities & Care', icon: Baby },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNavTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                  navTab === tab.id
                    ? 'bg-[#16322B] text-white border-[#16322B]'
                    : 'bg-white text-[#6B726E] border-[#E7E1D6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {navTab === 'map' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-white border border-[#E7E1D6] p-3.5">
              <div className="text-[11px] font-extrabold uppercase text-[#6B726E] mb-2">
                Click any zone along your Arrivals Path:
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hub.terminalZones.map((zone, idx) => (
                  <React.Fragment key={zone.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedZoneId(zone.id)}
                      className={`px-3 py-2 rounded-xl border text-left transition ${
                        selectedZoneId === zone.id
                          ? 'bg-[#16322B] text-white border-[#16322B] shadow-sm'
                          : 'bg-[#FAF8F4] text-[#16322B] border-[#E7E1D6] hover:border-[#16322B]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">
                        {idx + 1}. {zone.label}
                      </div>
                      <div
                        className={`text-[10px] font-semibold ${
                          selectedZoneId === zone.id ? 'text-emerald-200' : 'text-[#6B726E]'
                        }`}
                      >
                        {zone.walk}
                      </div>
                    </button>
                    {idx < hub.terminalZones.length - 1 && (
                      <span className="text-[#C85A32] font-extrabold text-xs">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {activeZone && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#16322B]">
                    {activeZone.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-[11px] font-bold text-emerald-900">
                    {activeZone.walk}
                  </span>
                </div>
                <p className="text-xs text-[#16322B]/90 leading-relaxed">{activeZone.desc}</p>
              </div>
            )}
          </div>
        )}

        {navTab === 'baggage' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-white border border-[#E7E1D6] p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-[#16322B]">
                Baggage Carousels & Oversize Drop
              </div>
              <p className="text-xs text-[#6B726E]">{hub.baggageCarousels}</p>
            </div>
            <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-amber-950">
                Immigration, eGates & Assistance Lane Guidance
              </div>
              <p className="text-xs text-amber-950/90 leading-relaxed">{hub.customsNotes}</p>
            </div>
          </div>
        )}

        {navTab === 'transit' && (
          <div className="space-y-2.5">
            {hub.transitOptions.map((opt, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border border-[#E7E1D6] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-extrabold text-[#16322B]">{opt.name}</div>
                  <div className="text-[11px] text-[#6B726E] mt-0.5">
                    ~{opt.mins} mins · {opt.detail}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-[#16322B]">
                    {opt.costUSD > 0 ? formatMoney(opt.costUSD, state.currency) : 'Free'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onReserveTransfer(opt, hub)}
                    className="px-3 py-1.5 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
                  >
                    + Reserve Transfer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {navTab === 'facilities' && (
          <div className="space-y-2.5">
            {hub.facilities.map((fac, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border border-[#E7E1D6] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#16322B]">{fac.name}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C85A32]">
                    <MapPin className="h-3 w-3" /> {fac.loc}
                  </span>
                </div>
                <p className="text-xs text-[#6B726E]">{fac.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 2. ARRIVAL / DEPARTURE HUB EDITOR (+ PRIVATE AVIATION FBO, CHAUFFEUR & VIP!)
// ----------------------------------------------------------------------------
export function HubEditModal({ modal, onClose, onSave }) {
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (modal?.draft) setDraft({ ...modal.draft });
  }, [modal]);

  if (!modal || !draft) return null;
  const isArrival = modal.kind === 'arrival';

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(modal.kind, draft);
    onClose();
  };

  return (
    <ModalShell
      open={Boolean(modal)}
      onClose={onClose}
      title={
        isArrival
          ? 'Edit Arrival Hub, Chauffeur & VIP Greeter'
          : 'Edit Departure Hub, FBO & Transfer'
      }
      subtitle="Supports commercial airlines, Private Aviation (FBO), Chauffeur details & VIP Fast-Track."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-[#6B726E] space-y-1">
            <span>Airport / Rail Station</span>
            <select
              value={draft.hubId}
              onChange={(e) => setDraft({ ...draft, hubId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              {TRANSPORT_HUBS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.code}) · {h.mode}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-bold text-[#6B726E] space-y-1">
            <span>Flight / Train Reference</span>
            <input
              type="text"
              value={draft.carrierRef || ''}
              onChange={(e) => setDraft({ ...draft, carrierRef: e.target.value })}
              placeholder="e.g., UA 36 · EWR → EDI"
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
          </label>
        </div>

        {isArrival ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <label className="text-xs font-bold text-[#6B726E] space-y-1">
              <span>Landing Time</span>
              <input
                type="time"
                value={draft.landingTime}
                onChange={(e) => setDraft({ ...draft, landingTime: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>
            <label className="text-xs font-bold text-[#6B726E] space-y-1">
              <span>Hotel Check-In</span>
              <input
                type="time"
                value={draft.hotelCheckInTime}
                onChange={(e) => setDraft({ ...draft, hotelCheckInTime: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>
            <label className="text-xs font-bold text-[#6B726E] space-y-1">
              <span>Customs (mins)</span>
              <input
                type="number"
                min="0"
                max="120"
                value={draft.customsMins}
                onChange={(e) =>
                  setDraft({ ...draft, customsMins: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>
            <label className="text-xs font-bold text-[#6B726E] space-y-1">
              <span>Transfer (mins)</span>
              <input
                type="number"
                min="5"
                max="120"
                value={draft.transferMins}
                onChange={(e) =>
                  setDraft({ ...draft, transferMins: Number(e.target.value) || 15 })
                }
                className="w-full px-2.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-[#6B726E] space-y-1">
              <span>Departure Time</span>
              <input
                type="time"
                value={draft.departureTime}
                onChange={(e) => setDraft({ ...draft, departureTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>
            <label className="text-xs font-bold text-[#6B726E] space-y-1">
              <span>Check-In Buffer (mins)</span>
              <input
                type="number"
                min="15"
                max="240"
                value={draft.checkInBufferMins}
                onChange={(e) =>
                  setDraft({ ...draft, checkInBufferMins: Number(e.target.value) || 120 })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
              />
            </label>
          </div>
        )}

        {/* WHITE-GLOVE: PRIVATE AVIATION (FBO) & CHAUFFEUR / VIP GREETER */}
        <div className="rounded-2xl bg-amber-50/50 border border-amber-200 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#16322B] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
              White-Glove Aviation (FBO) & Chauffeur Dossier (Optional)
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16322B] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.isPrivateAviation)}
                onChange={(e) =>
                  setDraft({ ...draft, isPrivateAviation: e.target.checked })
                }
                className="accent-[#16322B]"
              />
              <span>Private Aviation / FBO</span>
            </label>
          </div>

          {draft.isPrivateAviation && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="font-bold text-[#6B726E] space-y-1">
                <span>FBO Terminal Name</span>
                <input
                  type="text"
                  value={draft.fboName || ''}
                  onChange={(e) => setDraft({ ...draft, fboName: e.target.value })}
                  placeholder="e.g., Signature Aviation EDI"
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white font-bold text-[#16322B]"
                />
              </label>
              <label className="font-bold text-[#6B726E] space-y-1">
                <span>Aircraft Tail Number</span>
                <input
                  type="text"
                  value={draft.tailNumber || ''}
                  onChange={(e) => setDraft({ ...draft, tailNumber: e.target.value })}
                  placeholder="e.g., N650RM"
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white font-mono font-bold uppercase text-[#16322B]"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="font-bold text-[#6B726E] space-y-1">
              <span>Chauffeur / Driver Name</span>
              <input
                type="text"
                value={draft.chauffeurName || ''}
                onChange={(e) => setDraft({ ...draft, chauffeurName: e.target.value })}
                placeholder="e.g., Callum MacLeod (Executive)"
                className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white font-bold text-[#16322B]"
              />
            </label>
            <label className="font-bold text-[#6B726E] space-y-1">
              <span>Chauffeur Mobile / WhatsApp</span>
              <input
                type="text"
                value={draft.chauffeurPhone || ''}
                onChange={(e) => setDraft({ ...draft, chauffeurPhone: e.target.value })}
                placeholder="e.g., +44 131 555 0192"
                className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white text-[#16322B]"
              />
            </label>
            <label className="font-bold text-[#6B726E] space-y-1">
              <span>Vehicle & Plate</span>
              <input
                type="text"
                value={draft.chauffeurVehicle || ''}
                onChange={(e) => setDraft({ ...draft, chauffeurVehicle: e.target.value })}
                placeholder="e.g., Black Mercedes V-Class"
                className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white text-[#16322B]"
              />
            </label>
            {isArrival && (
              <label className="font-bold text-[#6B726E] space-y-1">
                <span>Meet-and-Greet Sign Name</span>
                <input
                  type="text"
                  value={draft.signName || ''}
                  onChange={(e) => setDraft({ ...draft, signName: e.target.value })}
                  placeholder="e.g., The Barclay Party"
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white text-[#16322B]"
                />
              </label>
            )}
          </div>

          {isArrival && (
            <label className="block text-xs font-bold text-[#6B726E] space-y-1">
              <span>VIP Airport Greeter / Fast-Track Escort</span>
              <input
                type="text"
                value={draft.vipGreeter || ''}
                onChange={(e) => setDraft({ ...draft, vipGreeter: e.target.value })}
                placeholder="e.g., EDI Fast-Track Gate Escort / Windsor Suite"
                className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7E1D6] bg-white text-[#16322B]"
              />
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            Save & Sync Timeline
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 3. HOTEL SWAP + CUSTOM AIRBNB / B&B / BOUTIQUE STAY MODAL
// ----------------------------------------------------------------------------
export function HotelSwapModal({
  cityId,
  state,
  onClose,
  onSelectHotel,
  onAddCustomHotel,
}) {
  const [tab, setTab] = useState('catalog');
  const [customDraft, setCustomDraft] = useState({
    name: '',
    neighborhood: '',
    nightlyUSD: '220',
    platform: 'Airbnb',
    confirmationCode: '',
    stepFree: false,
    babyFriendly: false,
    petFriendly: false,
    evCharging: false,
    notes: '',
  });

  useEffect(() => {
    if (cityId) setTab('catalog');
  }, [cityId]);

  if (!cityId) return null;
  const cityObj = state.cities.find((c) => c.id === cityId);
  if (!cityObj) return null;

  const cityName = cityObj.city || cityObj.name;
  const connectedMap = Object.fromEntries(
    (state.partners || []).map((p) => [p.id, Boolean(p.connected)])
  );
  const allHotels = getAllHotels(state);
  const cityOptions = allHotels.filter(
    (h) => (h.city || '').toLowerCase() === cityName.toLowerCase()
  );
  const displayOptions = cityOptions.length > 0 ? cityOptions : allHotels;

  const handleSaveCustomStay = (e) => {
    e.preventDefault();
    if (!customDraft.name.trim()) return;
    const nightly = Math.max(0, Number(customDraft.nightlyUSD) || 0);
    const customHotel = {
      id: `h_custom_${Date.now()}`,
      isCustom: true,
      name: customDraft.name.trim(),
      city: cityName,
      neighborhood: customDraft.neighborhood.trim() || `${cityName} Centre`,
      nightlyUSD: nightly,
      pointsPerNight: 0,
      loyaltyProgram: customDraft.platform || 'Direct Stay',
      partnerId:
        customDraft.platform === 'Airbnb'
          ? 'airbnb'
          : customDraft.platform === 'Vrbo'
          ? 'vrbo'
          : customDraft.platform === 'Booking.com'
          ? 'booking'
          : '',
      rating: 4.8,
      elitePerks: customDraft.notes.trim() ? [customDraft.notes.trim()] : [],
      perkValueUSD: 0,
      accessibleReady: customDraft.stepFree
        ? 'Verified step-free / accessible entry noted by traveler.'
        : '',
      babyReady: customDraft.babyFriendly
        ? 'Crib / family-ready stay noted by traveler.'
        : '',
      petFriendly: Boolean(customDraft.petFriendly),
      petNote: customDraft.petFriendly ? 'Pet-friendly stay confirmed by traveler.' : '',
      evCharging: Boolean(customDraft.evCharging),
      evNote: customDraft.evCharging ? 'On-site / overnight EV charging available.' : '',
      coords: cityObj.coords || null,
    };

    onAddCustomHotel?.(
      cityObj.id,
      customHotel,
      customDraft.confirmationCode.trim().toUpperCase()
    );
    setCustomDraft({
      name: '',
      neighborhood: '',
      nightlyUSD: '220',
      platform: 'Airbnb',
      confirmationCode: '',
      stepFree: false,
      babyFriendly: false,
      petFriendly: false,
      evCharging: false,
      notes: '',
    });
    onClose();
  };

  return (
    <ModalShell
      open={Boolean(cityId)}
      onClose={onClose}
      title={`Choose Stay in ${cityObj.name} (${cityObj.nights} Nights)`}
      subtitle="Pick a curated hotel with Points/FHR comparison, or enter your own Airbnb, B&B, or boutique hotel."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
              tab === 'catalog'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : 'bg-white text-[#6B726E] border-[#E7E1D6]'
            }`}
          >
            <Hotel className="h-3.5 w-3.5" />
            Hotels & Saved Stays ({displayOptions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
              tab === 'custom'
                ? 'bg-[#16322B] text-white border-[#16322B]'
                : 'bg-white text-[#6B726E] border-[#E7E1D6]'
            }`}
          >
            <Home className="h-3.5 w-3.5 text-amber-300" />
            + Custom Airbnb / B&B
          </button>
        </div>

        {tab === 'catalog' && (
          <div className="space-y-3">
            {cityOptions.length === 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 font-semibold flex items-center justify-between gap-2">
                <span>
                  No catalog hotels specifically for <strong>{cityName}</strong> yet — add your real
                  Airbnb/B&B or pick a fallback below!
                </span>
                <button
                  type="button"
                  onClick={() => setTab('custom')}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-[#16322B] text-white text-[11px] font-extrabold"
                >
                  + Add {cityName} Stay
                </button>
              </div>
            )}

            {displayOptions.map((hotel) => {
              const loyalty = computeHotelLoyalty(hotel, cityObj.nights || 1, connectedMap);
              const isCurrent = cityObj.hotelId === hotel.id;
              return (
                <div
                  key={hotel.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    isCurrent ? 'bg-emerald-50/50 border-emerald-400' : 'bg-white border-[#E7E1D6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold text-[#16322B]">
                          {hotel.name}
                        </span>
                        {hotel.isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-extrabold">
                            Custom Stay · {hotel.loyaltyProgram}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#6B726E]">
                        {hotel.city} · {hotel.neighborhood} · ★ {hotel.rating}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectHotel(cityObj.id, hotel.id);
                        onClose();
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                        isCurrent
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                      }`}
                    >
                      {isCurrent ? 'Selected ✓' : 'Select Stay'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-[#FAF8F4] border border-[#E7E1D6] font-bold text-[#16322B]">
                      {formatMoney(loyalty.totalCash, state.currency)} cash (
                      {formatMoney(hotel.nightlyUSD, state.currency)}/nt)
                    </span>
                    {loyalty.totalPoints > 0 && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 font-bold text-amber-900">
                        {loyalty.totalPoints.toLocaleString()} pts ({loyalty.cpp}¢/pt ·{' '}
                        {loyalty.verdict})
                      </span>
                    )}
                    {hotel.perkValueUSD > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-bold text-emerald-900">
                        <Award className="h-3 w-3" />+
                        {formatMoney(hotel.perkValueUSD, state.currency)} perks
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'custom' && (
          <form onSubmit={handleSaveCustomStay} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Property / Airbnb Name *</span>
                <input
                  type="text"
                  required
                  value={customDraft.name}
                  onChange={(e) => setCustomDraft({ ...customDraft, name: e.target.value })}
                  placeholder={`e.g., Cozy ${cityName} Harbour Loft`}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Neighborhood / Area</span>
                <input
                  type="text"
                  value={customDraft.neighborhood}
                  onChange={(e) =>
                    setCustomDraft({ ...customDraft, neighborhood: e.target.value })
                  }
                  placeholder="e.g., Old Town / Waterfront"
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Nightly Rate (USD $)</span>
                <input
                  type="number"
                  min="0"
                  value={customDraft.nightlyUSD}
                  onChange={(e) =>
                    setCustomDraft({ ...customDraft, nightlyUSD: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                />
              </label>
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Booking Platform</span>
                <select
                  value={customDraft.platform}
                  onChange={(e) => setCustomDraft({ ...customDraft, platform: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
                >
                  <option value="Airbnb">Airbnb</option>
                  <option value="Vrbo">Vrbo</option>
                  <option value="Booking.com">Booking.com</option>
                  <option value="Boutique Hotel">Boutique Hotel</option>
                  <option value="Direct B&B">Direct B&B / Cottage</option>
                </select>
              </label>
              <label className="text-xs font-bold text-[#6B726E] space-y-1">
                <span>Confirmation Code (Optional)</span>
                <input
                  type="text"
                  value={customDraft.confirmationCode}
                  onChange={(e) =>
                    setCustomDraft({ ...customDraft, confirmationCode: e.target.value })
                  }
                  placeholder="Auto-saves to Wallet"
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white font-mono text-xs font-bold uppercase text-[#16322B]"
                />
              </label>
            </div>

            <div className="rounded-xl bg-white border border-[#E7E1D6] p-3 space-y-2">
              <div className="text-[11px] font-extrabold text-[#16322B]">
                Care Add-On Amenities (Optional):
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-bold text-[#16322B]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customDraft.stepFree}
                    onChange={(e) =>
                      setCustomDraft({ ...customDraft, stepFree: e.target.checked })
                    }
                    className="accent-[#16322B]"
                  />
                  <span>♿ Step-Free / Ground Floor</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customDraft.babyFriendly}
                    onChange={(e) =>
                      setCustomDraft({ ...customDraft, babyFriendly: e.target.checked })
                    }
                    className="accent-[#16322B]"
                  />
                  <span>👶 Crib / Family-Ready</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customDraft.petFriendly}
                    onChange={(e) =>
                      setCustomDraft({ ...customDraft, petFriendly: e.target.checked })
                    }
                    className="accent-[#16322B]"
                  />
                  <span>🐾 Pet-Friendly</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customDraft.evCharging}
                    onChange={(e) =>
                      setCustomDraft({ ...customDraft, evCharging: e.target.checked })
                    }
                    className="accent-[#16322B]"
                  />
                  <span>⚡ Overnight EV Charger</span>
                </label>
              </div>
            </div>

            <label className="block text-xs font-bold text-[#6B726E] space-y-1">
              <span>Check-In / Host Notes (Optional)</span>
              <input
                type="text"
                value={customDraft.notes}
                onChange={(e) => setCustomDraft({ ...customDraft, notes: e.target.value })}
                placeholder="e.g., Lockbox code arrives 24h prior · Free driveway parking"
                className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs text-[#16322B]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
              >
                <Plus className="h-3.5 w-3.5" />
                Save & Assign to {cityName}
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 4. CONNECT PARTNER & ADD CUSTOM SITE MODALS
// ----------------------------------------------------------------------------
export function PartnerConnectModal({ partner, onClose, onSave }) {
  const [handle, setHandle] = useState('');
  const [tier, setTier] = useState('');

  useEffect(() => {
    if (partner) {
      setHandle(partner.handle || '');
      setTier(partner.tier || 'Member');
    }
  }, [partner]);

  if (!partner) return null;

  return (
    <ModalShell
      open={Boolean(partner)}
      onClose={onClose}
      title={`${partner.connected ? 'Manage' : 'Connect'} ${partner.name}`}
      subtitle={`${partner.category} · Link loyalty details for points valuation & elite perks`}
      maxWidth="max-w-md"
    >
      <div className="space-y-3">
        <label className="block text-xs font-bold text-[#6B726E] space-y-1">
          <span>Account Email / Member Number</span>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="you@email.com or member #"
            className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          />
        </label>
        <label className="block text-xs font-bold text-[#6B726E] space-y-1">
          <span>Status Tier</span>
          <input
            type="text"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          />
        </label>
        <div className="flex items-center justify-between pt-2">
          {partner.connected ? (
            <button
              type="button"
              onClick={() => {
                onSave(partner.id, { connected: false, handle: '' });
                onClose();
              }}
              className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold"
            >
              Disconnect
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => {
              onSave(partner.id, { connected: true, handle: handle.trim(), tier: tier.trim() });
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Save & Link Account
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function CustomPartnerModal({ open, onClose, onAdd }) {
  const [draft, setDraft] = useState({
    name: '',
    category: 'Tours & Perks',
    tier: 'Member',
    handle: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onAdd(draft);
    setDraft({ name: '', category: 'Tours & Perks', tier: 'Member', handle: '' });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Add Custom Travel Site or Loyalty Program"
      subtitle="Track regional ferries, boutique hotel programs, or local booking platforms."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block text-xs font-bold text-[#6B726E] space-y-1">
          <span>Platform Name</span>
          <input
            type="text"
            required
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="e.g., Historic Scotland Explorer Pass"
            className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Category</span>
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            >
              {PARTNER_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold text-[#6B726E] space-y-1">
            <span>Tier / Plan</span>
            <input
              type="text"
              value={draft.tier}
              onChange={(e) => setDraft({ ...draft, tier: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            + Add & Connect
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// 5. JSON BACKUP / RESTORE, BOOKING QUEUE CHECKOUT & QUICK RECEIPT MODALS
// ----------------------------------------------------------------------------
export function BackupModal({ open, onClose, state, lastSavedAt, onImportJson, onResetTrip }) {
  const [importText, setImportText] = useState('');

  const handleDownload = () => {
    const slug = (state.tripTitle || 'roamly-trip')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Auto-Save, JSON Backup & Trip Restore"
      subtitle={`Last auto-saved locally at ${lastSavedAt}`}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            <Download className="h-3.5 w-3.5" />
            Download Trip JSON
          </button>
          <button
            type="button"
            onClick={() => {
              onResetTrip();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Clean Slate Scotland
          </button>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#E7E1D6]">
          <div className="text-xs font-extrabold text-[#16322B]">Restore from Backup JSON</div>
          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste exported Roamly JSON here..."
            className="w-full p-3 rounded-xl border border-[#E7E1D6] bg-white font-mono text-[11px] text-[#16322B]"
          />
          <button
            type="button"
            onClick={() => {
              if (onImportJson(importText)) {
                setImportText('');
                onClose();
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-extrabold"
          >
            <Upload className="h-3.5 w-3.5" />
            Import & Restore Trip
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function CheckoutQueueModal({
  open,
  onClose,
  queue,
  currency,
  onRemove,
  onConfirmAll,
}) {
  const totalUSD = queue.reduce((s, item) => s + (Number(item.costUSD) || 0), 0);
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Booking Queue Checkout"
      subtitle="Confirm queued hotels, charters & tours directly into your Bookings Wallet."
      maxWidth="max-w-lg"
    >
      <div className="space-y-3">
        {queue.length === 0 ? (
          <p className="text-xs text-[#6B726E]">Your booking queue is empty.</p>
        ) : (
          <>
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#E7E1D6]"
              >
                <div>
                  <div className="text-xs font-extrabold text-[#16322B]">{item.title}</div>
                  <div className="text-[11px] text-[#6B726E]">{item.provider}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-[#16322B]">
                    {formatMoney(item.costUSD, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className="p-1 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-3 border-t border-[#E7E1D6]">
              <div className="text-sm font-extrabold text-[#16322B]">
                Total: {formatMoney(totalUSD, currency)}
              </div>
              <button
                type="button"
                onClick={() => {
                  onConfirmAll();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Confirm & Save to Wallet
              </button>
            </div>
          </>
        )}
      </div>
    </ModalShell>
  );
}

export function QuickExpenseModal({ open, onClose, state, selectedDayId, onAddExpense }) {
  const [draft, setDraft] = useState({
    dayId: selectedDayId || 'd1',
    title: '',
    category: 'Dining',
    amountUSD: '',
    paidBy: state.travelers[0]?.id || 't_owner',
    splitMode: 'equal',
  });

  useEffect(() => {
    if (open) {
      setDraft((d) => ({
        ...d,
        dayId: selectedDayId || state.days[0]?.id || 'd1',
        paidBy: state.travelers[0]?.id || 't_owner',
      }));
    }
  }, [open, selectedDayId, state.days, state.travelers]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const amt = parseFloat(draft.amountUSD);
    if (!draft.title.trim() || !amt || amt <= 0) return;
    onAddExpense({ ...draft, title: draft.title.trim(), amountUSD: amt });
    setDraft((d) => ({ ...d, title: '', amountUSD: '' }));
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Quick Log Receipt"
      subtitle="Adds directly to your Actual Spend Ledger & Live Expense Settlement."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          required
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          placeholder="What did you pay for? (e.g., Highland Coffee & Scones)"
          className="w-full px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={draft.amountUSD}
            onChange={(e) => setDraft({ ...draft, amountUSD: e.target.value })}
            placeholder="Amount (USD)"
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          />
          <select
            value={draft.dayId}
            onChange={(e) => setDraft({ ...draft, dayId: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          >
            {state.days.map((d) => (
              <option key={d.id} value={d.id}>
                Day {d.dayNum} ({d.city})
              </option>
            ))}
          </select>
          <select
            value={draft.paidBy}
            onChange={(e) => setDraft({ ...draft, paidBy: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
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
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#16322B]"
          >
            <option value="equal">Split Equally</option>
            <option value="personal">Personal Expense</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl border border-[#E7E1D6] bg-white text-xs font-bold text-[#6B726E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
          >
            <Receipt className="h-3.5 w-3.5" />
            Save Receipt
          </button>
        </div>
      </form>
    </ModalShell>
  );
}