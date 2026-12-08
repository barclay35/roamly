// ============================================================================
// Roamly v35.6 — Upgraded Travel Hub Tab
// Adds "Hide Packed" & "Reset Checks" on Smart Packing, Custom Stay/Airbnb
// Support via Destination Pack Adapter & Region-Aware Lounges
// File: src/tabs/TravelHubTab.jsx
// ============================================================================

import React, { useState, useMemo } from 'react';
import {
  Link2,
  Hotel,
  Sparkles,
  Backpack,
  Plane,
  Search,
  CheckCircle2,
  Plus,
  Award,
  Baby,
  Accessibility,
  Heart,
  BatteryCharging,
  Compass,
  CalendarClock,
  Check,
  ShoppingBag,
  Trash2,
  Edit3,
  ShieldCheck,
  ShieldAlert,
  Star,
  Luggage,
  Briefcase,
  AlertTriangle,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { formatMoney, formatTime12, formatDateShort } from '../utils/formatters';
import { PARTNER_CATEGORIES } from '../data/partners';
import { HUBS_BY_ID, TRANSPORT_HUBS } from '../data/hubs';
import {
  getDestinationPack,
  getAllHotels,
} from '../data/destinationPacks';
import { computeHotelLoyalty } from '../engines/loyaltyBudget';
import { buildSmartPackingAndCountdown } from '../engines/scheduleEngine';

const HUB_SUBTABS = [
  { id: 'accounts', label: '55+ Connected Sites', icon: Link2 },
  { id: 'hotels', label: 'Stays & Points', icon: Hotel },
  { id: 'tours', label: 'Private & Group Tours', icon: Sparkles },
  { id: 'packing', label: 'Smart Packing & Bags', icon: Backpack },
  { id: 'flights', label: 'Arrival, Lounges & Delay', icon: Plane },
];

const BAG_TYPES = ['Personal Item', 'Carry-On', 'Checked'];

const getDefaultBagForItem = (item) => {
  const txt = `${item.id} ${item.label} ${item.cat}`.toLowerCase();
  if (
    txt.includes('passport') ||
    txt.includes('eta') ||
    txt.includes('license') ||
    txt.includes('med') ||
    txt.includes('epipen') ||
    txt.includes('card') ||
    txt.includes('badge') ||
    txt.includes('certificate')
  ) {
    return 'Personal Item';
  }
  if (
    txt.includes('adapter') ||
    txt.includes('charger') ||
    txt.includes('esim') ||
    txt.includes('drone') ||
    txt.includes('battery') ||
    txt.includes('lipo') ||
    txt.includes('camera') ||
    txt.includes('midge') ||
    txt.includes('rfid') ||
    txt.includes('sound machine')
  ) {
    return 'Carry-On';
  }
  return 'Checked';
};

const getBagComplianceWarning = (item, bag) => {
  const txt = `${item.id} ${item.label}`.toLowerCase();
  if (bag === 'Checked') {
    if (
      txt.includes('lipo') ||
      txt.includes('battery') ||
      txt.includes('drone') ||
      txt.includes('power bank')
    ) {
      return {
        targetBag: 'Carry-On',
        msg: 'TSA/UK CAA Rule: Lithium/LiPo batteries are banned in checked bags — move to Carry-On!',
      };
    }
    if (
      txt.includes('passport') ||
      txt.includes('med') ||
      txt.includes('epipen') ||
      txt.includes('eta')
    ) {
      return {
        targetBag: 'Personal Item',
        msg: 'Never check passports, EpiPens, or critical prescriptions — keep in Personal Item!',
      };
    }
  }
  return null;
};

export default function TravelHubTab({
  state,
  hubSubTab,
  setHubSubTab,
  bookingQueue,
  actions,
}) {
  const [partnerSearch, setPartnerSearch] = useState('');
  const [partnerCat, setPartnerCat] = useState('All');
  const [tourFilter, setTourFilter] = useState('All');
  const [newPackLabel, setNewPackLabel] = useState('');
  const [bagFilter, setBagFilter] = useState('All');
  const [hidePacked, setHidePacked] = useState(false);

  const pack = getDestinationPack(state.destinationId || 'scotland');
  const allHotels = useMemo(() => getAllHotels(state), [state]);
  const toursCatalog = pack.tours || [];

  const care = state.careAddOns || {};
  const infantOn = Boolean(care.infant?.enabled);
  const mobilityOn = Boolean(care.mobility?.enabled);
  const petOn = Boolean(care.pet?.enabled);
  const evOn = Boolean(care.ev?.enabled);
  const activeAddOnCount = Object.values(care).filter((c) => c?.enabled).length;

  const connectedMap = useMemo(
    () => Object.fromEntries((state.partners || []).map((p) => [p.id, Boolean(p.connected)])),
    [state.partners]
  );

  const connectedCount = useMemo(
    () => (state.partners || []).filter((p) => p.connected).length,
    [state.partners]
  );

  const filteredPartners = useMemo(() => {
    const q = partnerSearch.trim().toLowerCase();
    return (state.partners || []).filter((p) => {
      if (partnerCat !== 'All' && p.category !== partnerCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.tier || '').toLowerCase().includes(q)
      );
    });
  }, [state.partners, partnerCat, partnerSearch]);

  const { packingItems, countdownItems } = useMemo(
    () => buildSmartPackingAndCountdown(state),
    [state]
  );

  const enrichedPacking = useMemo(
    () =>
      packingItems.map((item) => {
        const bag = state.packingBags?.[item.id] || getDefaultBagForItem(item);
        const warning = getBagComplianceWarning(item, bag);
        const checked = Boolean(state.packingChecked?.[item.id]);
        return { ...item, bag, warning, checked };
      }),
    [packingItems, state.packingBags, state.packingChecked]
  );

  const bagCounts = useMemo(() => {
    const counts = { 'Personal Item': 0, 'Carry-On': 0, Checked: 0 };
    enrichedPacking.forEach((it) => {
      counts[it.bag] = (counts[it.bag] || 0) + 1;
    });
    return counts;
  }, [enrichedPacking]);

  const bagWarnings = useMemo(
    () => enrichedPacking.filter((it) => Boolean(it.warning)),
    [enrichedPacking]
  );

  const visiblePacking = useMemo(
    () =>
      enrichedPacking.filter((it) => {
        if (bagFilter !== 'All' && it.bag !== bagFilter) return false;
        if (hidePacked && it.checked) return false;
        return true;
      }),
    [enrichedPacking, bagFilter, hidePacked]
  );

  const packingByCat = useMemo(() => {
    const map = {};
    visiblePacking.forEach((item) => {
      if (!map[item.cat]) map[item.cat] = [];
      map[item.cat].push(item);
    });
    return Object.entries(map);
  }, [visiblePacking]);

  const packedCount = enrichedPacking.filter((item) => item.checked).length;
  const arrivalHubInfo = HUBS_BY_ID[state.arrivalHub.hubId] || TRANSPORT_HUBS[0];
  const departureHubInfo = HUBS_BY_ID[state.departureHub.hubId] || TRANSPORT_HUBS[0];

  const matchedLounges = (
    pack.airportLounges?.[state.departureHub.hubId] ||
    pack.airportLounges?.edi ||
    []
  ).map((l) => ({
    ...l,
    unlocked: l.partnerIds.some((pid) => connectedMap[pid]),
  }));

  const handleAddCustomPacking = (e) => {
    e.preventDefault();
    const cleaned = newPackLabel.trim();
    if (!cleaned) return;
    actions.addCustomPackingItem(cleaned);
    setNewPackLabel('');
  };

  const bagBadgeCls = (bag) => {
    if (bag === 'Personal Item') return 'bg-indigo-50 border-indigo-200 text-indigo-900';
    if (bag === 'Carry-On') return 'bg-emerald-50 border-emerald-200 text-emerald-900';
    return 'bg-amber-50 border-amber-200 text-amber-950';
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#E7E1D6] rounded-2xl p-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {HUB_SUBTABS.map((tab) => {
            const Icon = tab.icon;
            const active = hubSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHubSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#16322B] text-white shadow-sm'
                    : 'bg-[#FAF8F4] text-[#6B726E] hover:text-[#16322B]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {bookingQueue.length > 0 && (
          <button
            type="button"
            onClick={actions.openCheckoutModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C85A32] hover:bg-[#AD4A26] text-white text-xs font-extrabold shadow-sm"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Booking Queue ({bookingQueue.length})</span>
          </button>
        )}
      </div>

      {/* SUB-TAB 1: 55+ CONNECTED TRAVEL SITES */}
      {hubSubTab === 'accounts' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#16322B]">
                  Connected Travel Sites & Loyalty Programs
                </h3>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  <strong>{connectedCount}</strong> of {(state.partners || []).length} platforms
                  linked — auto-unlocking elite perks, airport lounges & points valuations.
                </p>
              </div>
              <button
                type="button"
                onClick={actions.openCustomPartnerModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Site
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#6B726E] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={partnerSearch}
                  onChange={(e) => setPartnerSearch(e.target.value)}
                  placeholder="Search airlines, hotels, OpenTable, Arnold Clark, Priority Pass..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-semibold text-[#16322B] focus:outline-none focus:border-[#16322B]"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {PARTNER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPartnerCat(cat)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                      partnerCat === cat
                        ? 'bg-[#16322B] text-white border-[#16322B]'
                        : 'bg-[#FAF8F4] text-[#6B726E] border-[#E7E1D6]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredPartners.map((partner) => (
              <div
                key={partner.id}
                className={`rounded-2xl border p-3.5 flex items-start justify-between gap-2 transition ${
                  partner.connected
                    ? 'bg-emerald-50/40 border-emerald-300'
                    : 'bg-white border-[#E7E1D6]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-[#16322B] truncate">
                      {partner.name}
                    </span>
                    {partner.connected && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-[#6B726E] mt-0.5">
                    {partner.category} · {partner.tier}
                  </div>
                  {partner.connected && partner.handle && (
                    <div className="text-[10px] font-bold text-emerald-800 mt-1 truncate">
                      Linked: {partner.handle}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => actions.openPartnerModal(partner)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${
                    partner.connected
                      ? 'bg-white border-emerald-300 text-emerald-900'
                      : 'bg-[#16322B] border-[#16322B] text-white'
                  }`}
                >
                  {partner.connected ? 'Manage' : 'Connect'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: STAYS, CUSTOM AIRBNBs & POINTS VALUE OPTIMIZER */}
      {hubSubTab === 'hotels' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#16322B]">
                Stays, Custom Airbnbs & Points Value Optimizer
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Compare nightly cash vs. points redemptions, or add your own Airbnb/B&B from the
                Trip tab!
              </p>
            </div>
            {state.cities.find((c) => c.nights > 0) && (
              <button
                type="button"
                onClick={() =>
                  actions.openHotelSwap(state.cities.find((c) => c.nights > 0).id)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Airbnb / Stay
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {allHotels.map((hotel) => {
              const assignedCity = state.cities.find(
                (c) => c.nights > 0 && c.hotelId === hotel.id
              );
              const matchingCity =
                assignedCity ||
                state.cities.find(
                  (c) =>
                    c.nights > 0 &&
                    (c.city || c.name).toLowerCase() === (hotel.city || '').toLowerCase()
                );
              const nights = matchingCity?.nights || 2;
              const loyalty = computeHotelLoyalty(hotel, nights, connectedMap);
              const extra = pack.hotelExtraMeta?.[hotel.id] || hotel;
              const canUsePoints = loyalty.totalPoints > 0;

              return (
                <div
                  key={hotel.id}
                  className={`rounded-2xl border p-4 space-y-3 shadow-sm ${
                    assignedCity
                      ? 'bg-emerald-50/30 border-emerald-400'
                      : 'bg-white border-[#E7E1D6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-[#16322B] text-white text-[10px] font-extrabold">
                          {hotel.city}
                        </span>
                        {hotel.isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-extrabold">
                            Custom · {hotel.loyaltyProgram}
                          </span>
                        )}
                        {assignedCity && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                            Selected for Trip ✓
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                          {hotel.rating || 4.8}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-[#16322B] mt-1">{hotel.name}</h4>
                      <p className="text-[11px] text-[#6B726E]">{hotel.neighborhood}</p>
                    </div>
                  </div>

                  <div className={`grid ${canUsePoints ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                    <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-2.5">
                      <div className="text-[10px] font-bold uppercase text-[#6B726E]">
                        Cash Rate ({nights} nt)
                      </div>
                      <div className="text-sm font-extrabold text-[#16322B]">
                        {formatMoney(loyalty.totalCash, state.currency)}
                      </div>
                      <div className="text-[11px] text-[#6B726E]">
                        {formatMoney(hotel.nightlyUSD, state.currency)}/night
                      </div>
                    </div>
                    {canUsePoints && (
                      <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-amber-900">
                          Points ({loyalty.cpp}¢/pt)
                        </div>
                        <div className="text-sm font-extrabold text-amber-950">
                          {loyalty.totalPoints.toLocaleString()} pts
                        </div>
                        <div className="text-[11px] font-bold text-amber-800">
                          {loyalty.verdict}
                        </div>
                      </div>
                    )}
                  </div>

                  {(hotel.elitePerks || []).length > 0 && (
                    <div className="rounded-xl bg-white border border-[#E7E1D6] p-2.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-900">
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3.5 w-3.5 text-emerald-600" />
                          {hotel.loyaltyProgram}{' '}
                          {canUsePoints
                            ? loyalty.isConnected
                              ? '(Linked ✓)'
                              : '(Link to unlock)'
                            : ''}
                        </span>
                        {hotel.perkValueUSD > 0 && (
                          <span>+{formatMoney(hotel.perkValueUSD, state.currency)} value</span>
                        )}
                      </div>
                      <ul className="text-[11px] text-[#6B726E] list-disc pl-4 space-y-0.5">
                        {hotel.elitePerks.map((perk, idx) => (
                          <li key={idx}>{perk}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {mobilityOn && hotel.accessibleReady && (
                    <div className="text-[11px] text-sky-950 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <Accessibility className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Accessibility:</strong> {hotel.accessibleReady}
                      </span>
                    </div>
                  )}

                  {infantOn && hotel.babyReady && (
                    <div className="text-[11px] text-amber-950 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <Baby className="h-3.5 w-3.5 text-[#C85A32] shrink-0 mt-0.5" />
                      <span>
                        <strong>{care.infant.name}:</strong> {hotel.babyReady}
                      </span>
                    </div>
                  )}

                  {petOn && extra?.petNote && (
                    <div className="text-[11px] text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <Heart className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Pet Policy ({care.pet.petName}):</strong> {extra.petNote}
                      </span>
                    </div>
                  )}

                  {evOn && extra?.evNote && (
                    <div className="text-[11px] text-teal-950 bg-teal-50 border border-teal-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <BatteryCharging className="h-3.5 w-3.5 text-teal-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>EV Charging:</strong> {extra.evNote}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {assignedCity ? (
                      canUsePoints ? (
                        <button
                          type="button"
                          onClick={() => actions.toggleCityPayMode(assignedCity.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                            assignedCity.payMode === 'points'
                              ? 'bg-[#16322B] text-white border-[#16322B]'
                              : 'bg-white text-[#16322B] border-[#E7E1D6]'
                          }`}
                        >
                          {assignedCity.payMode === 'points'
                            ? 'Mode: Points Redemption ✓'
                            : 'Mode: Cash (Switch to Points)'}
                        </button>
                      ) : (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-900">
                          Assigned to {assignedCity.name} ✓
                        </span>
                      )
                    ) : (
                      matchingCity && (
                        <button
                          type="button"
                          onClick={() => actions.assignHotelToCity(matchingCity.id, hotel.id)}
                          className="px-3 py-1.5 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
                        >
                          Use for {matchingCity.name}
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        actions.addToBookingQueue({
                          id: `q_${hotel.id}`,
                          title: `${hotel.name} (${nights} Nights)`,
                          provider: hotel.loyaltyProgram,
                          costUSD: loyalty.totalCash,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] hover:border-[#16322B] text-xs font-bold text-[#16322B]"
                    >
                      + Queue Booking
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PRIVATE EXPERIENCES & GROUP TOURS */}
      {hubSubTab === 'tours' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#16322B]">
                Private Experiences, Charters & Curated Tours
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Filter between luxury private driver-guides, after-hours castle access, Hebridean
                boat charters, seaplanes, and small-group Highland loops.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {['All', 'Private Charter', 'Group Tour'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTourFilter(f)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                    tourFilter === f
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-[#FAF8F4] text-[#6B726E] border-[#E7E1D6]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {toursCatalog
              .filter((t) => tourFilter === 'All' || t.type === tourFilter)
              .map((tour) => {
                const inQueue = bookingQueue.some((q) => q.id === tour.id);
                return (
                  <div
                    key={tour.id}
                    className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            tour.type === 'Private Charter'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-sky-100 text-sky-900'
                          }`}
                        >
                          {tour.type}
                        </span>
                        <span className="text-[11px] font-bold text-[#6B726E]">
                          {tour.city} · {tour.duration}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-[#16322B]">{tour.title}</h4>
                      <div className="text-[11px] font-semibold text-[#6B726E]">
                        Provider: {tour.provider}
                      </div>

                      <ul className="text-xs text-[#6B726E] space-y-1 pt-1">
                        {tour.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E7E1D6]">
                      <div>
                        <span className="text-sm font-extrabold text-[#16322B]">
                          {formatMoney(tour.costUSD, state.currency)}
                        </span>
                        <span className="text-[11px] text-[#6B726E]">
                          {tour.type === 'Private Charter' ? ' total charter' : ' / person'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          inQueue
                            ? actions.removeFromQueue(tour.id)
                            : actions.addToBookingQueue({
                                id: tour.id,
                                title: tour.title,
                                provider: tour.provider,
                                costUSD: tour.costUSD,
                              })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                          inQueue
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-[#16322B] hover:bg-[#1E443B] text-white'
                        }`}
                      >
                        {inQueue ? 'In Booking Queue ✓' : '+ Add to Queue'}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: SMART PACKING, BAG SORTER + "HIDE PACKED" & "RESET CHECKS" */}
      {hubSubTab === 'packing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-1.5">
                  <Luggage className="h-4 w-4 text-[#C85A32]" />
                  <span>Smart Bag Sorter & Packing List</span>
                </h3>
                <p className="text-xs text-[#6B726E]">
                  Sort into Personal Item, Carry-On & Checked with live TSA/UK compliance checks ·{' '}
                  <strong>{activeAddOnCount} Care Add-On(s)</strong> active.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-900">
                  {packedCount}/{packingItems.length} Packed
                </span>
                <button
                  type="button"
                  onClick={() => setHidePacked((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-extrabold transition ${
                    hidePacked
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-[#FAF8F4] text-[#16322B] border-[#E7E1D6]'
                  }`}
                  title="Hide items already checked off"
                >
                  <EyeOff className="h-3 w-3" />
                  {hidePacked ? 'Showing Unpacked' : 'Hide Packed'}
                </button>
                {packedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => actions.resetPackingChecks?.()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-[#E7E1D6] bg-white hover:border-rose-300 hover:text-rose-700 text-[11px] font-bold text-[#6B726E]"
                    title="Uncheck all packing items"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Bag Filter Chips with Live Counts */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBagFilter('All')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border ${
                  bagFilter === 'All'
                    ? 'bg-[#16322B] text-white border-[#16322B]'
                    : 'bg-[#FAF8F4] text-[#6B726E] border-[#E7E1D6]'
                }`}
              >
                All Bags ({enrichedPacking.length})
              </button>
              {BAG_TYPES.map((bag) => (
                <button
                  key={bag}
                  type="button"
                  onClick={() => setBagFilter(bag)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border ${
                    bagFilter === bag
                      ? 'bg-[#16322B] text-white border-[#16322B]'
                      : 'bg-[#FAF8F4] text-[#16322B] border-[#E7E1D6]'
                  }`}
                >
                  {bag === 'Personal Item' ? (
                    <Briefcase className="h-3 w-3" />
                  ) : bag === 'Carry-On' ? (
                    <Backpack className="h-3 w-3" />
                  ) : (
                    <Luggage className="h-3 w-3" />
                  )}
                  <span>
                    {bag} ({bagCounts[bag] || 0})
                  </span>
                </button>
              ))}
            </div>

            {/* TSA / UK Liquids & Battery Compliance Banner */}
            <div className="rounded-xl bg-sky-50/80 border border-sky-200 px-3 py-2 text-[11px] text-sky-950 space-y-1">
              <div className="font-extrabold flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-700" />
                <span>UK & TSA Carry-On Compliance Tips:</span>
              </div>
              <p className="text-sky-900">
                Keep <strong>Passports, Entry Docs & Prescription Meds</strong> in your Personal
                Item; keep <strong>Lithium/Drone LiPo Batteries & Power Banks</strong> in Carry-On
                (never checked!); EDI Airport allows up to 2L liquids in new 3D CT scanners, but
                keep return-flight toiletries ≤100ml just in case.
              </p>
            </div>

            {/* Active Safety Warning Alert */}
            {bagWarnings.length > 0 && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 space-y-2">
                <div className="text-xs font-extrabold text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{bagWarnings.length} Aviation Safety Warning(s)</span>
                </div>
                {bagWarnings.map((it) => (
                  <div
                    key={it.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-rose-900 bg-white/80 rounded-lg px-2.5 py-1.5"
                  >
                    <span>
                      <strong>{it.label}:</strong> {it.warning.msg}
                    </span>
                    <button
                      type="button"
                      onClick={() => actions.setPackingBag?.(it.id, it.warning.targetBag)}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-extrabold"
                    >
                      Move to {it.warning.targetBag}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#6B726E]">
              <span>Need Pet, EV, Drone, Dietary, Mobility, or Infant checklists?</span>
              <button
                type="button"
                onClick={actions.goToCareAddOns}
                className="font-extrabold text-[#16322B] underline shrink-0"
              >
                Open 6-Add-On Dock →
              </button>
            </div>

            <form onSubmit={handleAddCustomPacking} className="flex gap-2">
              <input
                type="text"
                value={newPackLabel}
                onChange={(e) => setNewPackLabel(e.target.value)}
                placeholder="Add custom item (e.g., Power bank, Compression socks)..."
                className="flex-1 px-3 py-2 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs font-semibold text-[#16322B]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                + Add
              </button>
            </form>

            {packingByCat.length === 0 ? (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-5 text-center space-y-1.5">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 mx-auto" />
                <div className="text-xs font-extrabold text-emerald-950">
                  {hidePacked
                    ? 'Everything in this bag filter is packed!'
                    : 'No items in this bag compartment yet.'}
                </div>
                {hidePacked && (
                  <button
                    type="button"
                    onClick={() => setHidePacked(false)}
                    className="text-[11px] font-extrabold text-emerald-800 underline"
                  >
                    Show all packed items
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {packingByCat.map(([cat, items]) => (
                  <div key={cat} className="space-y-1.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#C85A32]">
                      {cat}
                    </div>
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-start justify-between gap-2 p-2.5 rounded-xl border transition ${
                          item.warning
                            ? 'bg-rose-50/70 border-rose-300'
                            : item.checked
                            ? 'bg-emerald-50/50 border-emerald-200'
                            : 'bg-[#FAF8F4]/70 border-[#E7E1D6]'
                        }`}
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-[180px]">
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => actions.togglePackingItem(item.id)}
                            className="mt-0.5 rounded accent-[#16322B]"
                          />
                          <div>
                            <div
                              className={`text-xs font-bold ${
                                item.checked ? 'line-through text-[#6B726E]' : 'text-[#16322B]'
                              }`}
                            >
                              {item.label}
                            </div>
                            <div className="text-[10px] text-[#6B726E]">{item.reason}</div>
                          </div>
                        </label>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <select
                            value={item.bag}
                            onChange={(e) =>
                              actions.setPackingBag?.(item.id, e.target.value)
                            }
                            className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer ${bagBadgeCls(
                              item.bag
                            )}`}
                            title="Assign bag compartment"
                          >
                            {BAG_TYPES.map((bt) => (
                              <option key={bt} value={bt}>
                                {bt}
                              </option>
                            ))}
                          </select>

                          {cat === 'Custom Items' && (
                            <button
                              type="button"
                              onClick={() => actions.removeCustomPackingItem(item.id)}
                              className="text-rose-600 p-1"
                              title="Delete custom item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm space-y-3">
            <div>
              <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4 text-[#C85A32]" />
                <span>Pre-Trip Booking Countdown</span>
              </h3>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Calculated backwards from your <strong>{formatDateShort(state.startDate)}</strong>{' '}
                departure so you never miss entry permits, 60-day dining releases, or Add-On
                deadlines.
              </p>
            </div>

            <div className="space-y-2">
              {countdownItems.map((cd) => {
                const done = Boolean(state.countdownChecked?.[cd.id]);
                return (
                  <label
                    key={cd.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      done
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : cd.urgent
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-[#FAF8F4] border-[#E7E1D6]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => actions.toggleCountdownItem(cd.id)}
                      className="mt-1 accent-[#16322B]"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded-full bg-[#16322B] text-white text-[10px] font-extrabold">
                          T-{cd.leadDays} Days · By {formatDateShort(cd.dueDate)}
                        </span>
                        <span className="text-[10px] font-bold text-[#6B726E] uppercase">
                          {cd.category}
                        </span>
                      </div>
                      <div
                        className={`text-xs font-extrabold mt-1 ${
                          done ? 'line-through text-[#6B726E]' : 'text-[#16322B]'
                        }`}
                      >
                        {cd.title}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: ARRIVAL, LOUNGES, DELAY SHIELD & EMERGENCY VAULT */}
      {hubSubTab === 'flights' && (
        <div className="space-y-4">
          {mobilityOn && (
            <div className="rounded-2xl bg-sky-50 border border-sky-300 p-4 flex items-start gap-3">
              <Accessibility className="h-5 w-5 text-sky-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-sky-950">
                  Airport Special Assistance Reminder ({care.mobility.label})
                </div>
                <p className="text-xs text-sky-900">
                  Request free <strong>Special Assistance (WCHR / WCHS)</strong> through your
                  airline at least <strong>48 hours before departure</strong> for gate-to-curb
                  escort and priority border assistance.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-[#16322B]">
                Travel Day Protection & Zero-Signal Safety
              </h4>
              <p className="text-xs text-[#6B726E]">
                Calculate UK261/EU261 cash delay claims or download your offline SOS pocket sheet.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={actions.openFlightDelayShield}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-extrabold hover:bg-rose-100"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Flight Delayed? (UK261 Shield)
              </button>
              <button
                type="button"
                onClick={actions.openEmergencyVault}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16322B] text-white text-xs font-extrabold"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                Offline Emergency Vault
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase">
                  Inbound Arrival Hub
                </span>
                <button
                  type="button"
                  onClick={() => actions.openHubEdit('arrival')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#16322B]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
              </div>
              <div>
                <h4 className="text-base font-extrabold text-[#16322B]">
                  {arrivalHubInfo.name} ({arrivalHubInfo.code})
                </h4>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  {state.arrivalHub.carrierRef} · Lands{' '}
                  <strong>{formatTime12(state.arrivalHub.landingTime)}</strong>
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-3 text-xs space-y-1">
                <div className="font-bold text-[#16322B]">Baggage & Customs Intel:</div>
                <p className="text-[#6B726E]">{arrivalHubInfo.baggageCarousels}</p>
                <p className="text-[#6B726E]">{arrivalHubInfo.customsNotes}</p>
              </div>
              <button
                type="button"
                onClick={actions.openAirportNav}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
              >
                <Compass className="h-4 w-4" />
                Open 4-Tab Interactive Airport Navigator
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900 text-[10px] font-extrabold uppercase">
                  Outbound Hub & Matched Lounges
                </span>
                <button
                  type="button"
                  onClick={() => actions.openHubEdit('departure')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#16322B]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
              </div>
              <div>
                <h4 className="text-base font-extrabold text-[#16322B]">
                  {departureHubInfo.name} ({departureHubInfo.code})
                </h4>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  {state.departureHub.carrierRef} · Departs{' '}
                  <strong>{formatTime12(state.departureHub.departureTime)}</strong> (
                  {state.departureHub.checkInBufferMins}m buffer)
                </p>
              </div>
              <div className="space-y-1.5">
                {matchedLounges.map((l) => (
                  <div
                    key={l.name}
                    className={`rounded-xl border p-2.5 text-xs ${
                      l.unlocked
                        ? 'bg-emerald-50/50 border-emerald-300'
                        : 'bg-[#FAF8F4] border-[#E7E1D6]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-extrabold text-[#16322B]">
                      <span>{l.name}</span>
                      {l.unlocked && (
                        <span className="text-[10px] text-emerald-700">Unlocked ✓</span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#6B726E]">
                      {l.location} · {l.guestPolicy}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
