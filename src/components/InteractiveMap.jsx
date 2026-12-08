// ============================================================================
// Roamly v35.6 — Real Zoomable Street / Topo / Satellite Map (Leaflet +
// OpenStreetMap) + Self-Contained City/Custom-Hotel Coords + Touch Pin Hint
// File: src/components/InteractiveMap.jsx
// ============================================================================

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  MapPin,
  ExternalLink,
  Car,
  Compass,
  Navigation,
  Hotel,
  Layers,
} from 'lucide-react';
import { formatTime12, sortByStartMins } from '../utils/formatters';
import {
  VENUES_BY_ID,
  LOCATION_COORDS,
  DRIVING_LEGS,
} from '../data/catalog';
import {
  getHotelById,
  getRegionProfile,
} from '../data/destinationPacks';
import { HUBS_BY_ID, TRANSPORT_HUBS } from '../data/hubs';

const CATEGORY_COLORS = {
  Dining: '#C85A32',
  Culture: '#4F46E5',
  Sightseeing: '#0284C7',
  Nature: '#059669',
  Anchor: '#16322B',
  PitStop: '#D97706',
  City: '#16322B',
};

const TILE_LAYERS = {
  streets: {
    label: 'Streets',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  topo: {
    label: 'Topo',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap (CC-BY-SA)',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

let leafletPromise = null;
const loadLeaflet = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Leaflet load timeout')), 6500);

    if (!document.getElementById('rp-leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'rp-leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.id = 'rp-leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => {
      clearTimeout(timeout);
      if (window.L) resolve(window.L);
      else reject(new Error('Leaflet missing on window'));
    };
    script.onerror = () => {
      clearTimeout(timeout);
      reject(new Error('Leaflet script failed'));
    };
    document.head.appendChild(script);
  });

  return leafletPromise;
};

const resolveCityCoord = (cityObj, state) => {
  if (
    cityObj?.coords &&
    typeof cityObj.coords.lat === 'number' &&
    typeof cityObj.coords.lng === 'number'
  ) {
    return cityObj.coords;
  }
  const hotel = getHotelById(cityObj?.hotelId, state);
  if (
    hotel?.coords &&
    typeof hotel.coords.lat === 'number' &&
    typeof hotel.coords.lng === 'number'
  ) {
    return hotel.coords;
  }
  const cityName = cityObj?.city || cityObj?.name;
  return (
    LOCATION_COORDS[cityObj?.hotelId] ||
    LOCATION_COORDS[cityName] ||
    getRegionProfile(state).defaultCoords ||
    LOCATION_COORDS.Edinburgh
  );
};

const resolveStopCoord = (stop, day, state) => {
  if (
    stop.customCoords &&
    typeof stop.customCoords.lat === 'number' &&
    typeof stop.customCoords.lng === 'number'
  ) {
    return stop.customCoords;
  }
  if (stop.venueId && LOCATION_COORDS[stop.venueId]) {
    return LOCATION_COORDS[stop.venueId];
  }
  if (stop.anchor === 'arrival') {
    return LOCATION_COORDS[state.arrivalHub?.hubId] || LOCATION_COORDS.edi;
  }
  if (stop.anchor === 'departure') {
    return LOCATION_COORDS[state.departureHub?.hubId] || LOCATION_COORDS.edi;
  }
  const cityObj = (state.cities || []).find((c) => c.id === day.cityId);
  if (
    stop.anchor === 'luggage' ||
    stop.anchor === 'checkin' ||
    stop.anchor === 'nap' ||
    stop.anchor === 'rest'
  ) {
    const hotel = getHotelById(cityObj?.hotelId, state);
    if (hotel?.coords && typeof hotel.coords.lat === 'number') {
      return hotel.coords;
    }
    return (
      LOCATION_COORDS[cityObj?.hotelId] ||
      resolveCityCoord(cityObj || { name: day.city }, state)
    );
  }
  return resolveCityCoord(cityObj || { name: day.city }, state);
};

const projectPointsSvg = (points, width = 640, height = 310, pad = 44) => {
  if (!points.length) return [];
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  let minLat = Math.min(...lats);
  let maxLat = Math.max(...lats);
  let minLng = Math.min(...lngs);
  let maxLng = Math.max(...lngs);

  const latSpan = Math.max(0.014, maxLat - minLat);
  const lngSpan = Math.max(0.022, maxLng - minLng);
  minLat -= latSpan * 0.14;
  maxLat += latSpan * 0.14;
  minLng -= lngSpan * 0.14;
  maxLng += lngSpan * 0.14;

  const placed = [];
  return points.map((pt) => {
    let x = pad + ((pt.lng - minLng) / (maxLng - minLng)) * (width - pad * 2);
    let y =
      height - pad - ((pt.lat - minLat) / (maxLat - minLat)) * (height - pad * 2);

    placed.forEach((prev) => {
      if (Math.hypot(x - prev.x, y - prev.y) < 22) {
        x += 18;
        y -= 10;
      }
    });

    const out = { ...pt, x: Math.round(x), y: Math.round(y) };
    placed.push(out);
    return out;
  });
};

export default function InteractiveMap({
  mode = 'day',
  state,
  day = null,
  activeStopId = null,
  onSelectPin,
}) {
  const [selectedPinId, setSelectedPinId] = useState(null);
  const [mapEngine, setMapEngine] = useState('leaflet');
  const [tileStyle, setTileStyle] = useState('streets');
  const [leafletReady, setLeafletReady] = useState(
    typeof window !== 'undefined' && Boolean(window.L)
  );
  const [leafletFailed, setLeafletFailed] = useState(false);

  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const overlayGroupRef = useRef(null);

  const region = getRegionProfile(state);
  const countrySuffix = region.countryName ? `, ${region.countryName}` : '';

  useEffect(() => {
    if (leafletReady || mapEngine !== 'leaflet') return;
    let mounted = true;
    loadLeaflet()
      .then(() => {
        if (mounted) setLeafletReady(true);
      })
      .catch(() => {
        if (mounted) {
          setLeafletFailed(true);
          setMapEngine('svg');
        }
      });
    return () => {
      mounted = false;
    };
  }, [leafletReady, mapEngine]);

  const rawPoints = useMemo(() => {
    if (mode === 'route') {
      const pts = [];
      (state.cities || []).forEach((c, idx) => {
        const cityName = c.city || c.name;
        const coord = resolveCityCoord(c, state);
        const hotel = getHotelById(c.hotelId, state);
        pts.push({
          id: c.id,
          label: `${idx + 1}`,
          title: c.name,
          subtitle: hotel
            ? `${hotel.name} · ${c.nights > 0 ? `${c.nights} nt` : 'Departure'}`
            : cityName,
          category: 'City',
          lat: coord.lat,
          lng: coord.lng,
          isMainRoute: true,
          query: `${hotel?.name || cityName}${countrySuffix}`,
        });
      });

      const pitCoords = {
        ps_bruar: { lat: 56.768, lng: -3.927 },
        ps_eilean: { lat: 57.2739, lng: -5.5161 },
        ps_glencoe: { lat: 56.6688, lng: -4.9854 },
      };
      const cityNamesSet = new Set(
        (state.cities || []).map((c) => c.city || c.name)
      );
      DRIVING_LEGS.forEach((leg) => {
        if (!cityNamesSet.has(leg.fromCity) || !cityNamesSet.has(leg.toCity)) return;
        const featured = leg.pitStops[0];
        if (featured && pitCoords[featured.id]) {
          pts.push({
            id: featured.id,
            label: '★',
            title: featured.name,
            subtitle: `Pit-Stop (${leg.fromCity} → ${leg.toCity}) · ${featured.durationMins}m`,
            category: 'PitStop',
            lat: pitCoords[featured.id].lat,
            lng: pitCoords[featured.id].lng,
            isMainRoute: false,
            query: `${featured.name}${countrySuffix}`,
          });
        }
      });
      return pts;
    }

    if (!day) return [];
    const sorted = sortByStartMins((day.stops || []).filter((s) => !s.skipped));
    const pts = sorted.map((stop, idx) => {
      const venue = stop.venueId ? VENUES_BY_ID[stop.venueId] : null;
      const coord = resolveStopCoord(stop, day, state);
      const title = venue?.name || stop.title || 'Stop';
      return {
        id: stop.id,
        label: String(idx + 1),
        title,
        subtitle: `${formatTime12(stop.startTime)} · ${
          venue?.neighborhood || stop.areaLabel || day.city
        }`,
        category: stop.anchor ? 'Anchor' : venue?.category || 'Sightseeing',
        lat: coord.lat,
        lng: coord.lng,
        isMainRoute: true,
        query: `${title}, ${day.city}${countrySuffix}`,
      };
    });

    const cityObj = (state.cities || []).find((c) => c.id === day.cityId);
    const hotel = getHotelById(cityObj?.hotelId, state);
    if (hotel) {
      const hotelCoord =
        (hotel.coords && typeof hotel.coords.lat === 'number' && hotel.coords) ||
        LOCATION_COORDS[hotel.id] ||
        resolveCityCoord(cityObj || { name: day.city }, state);
      pts.push({
        id: `hotel_base_${hotel.id}`,
        label: 'H',
        title: `Base Stay: ${hotel.name}`,
        subtitle: `${hotel.neighborhood || day.city} · Home Base`,
        category: 'Anchor',
        lat: hotelCoord.lat,
        lng: hotelCoord.lng,
        isMainRoute: false,
        query: `${hotel.name}, ${hotel.city || day.city}${countrySuffix}`,
      });
    }
    return pts;
  }, [mode, state, day, countrySuffix]);

  // Mount & clean up Leaflet map instance
  useEffect(() => {
    if (mapEngine !== 'leaflet' || !leafletReady || !containerRef.current || !window.L) {
      return undefined;
    }
    const L = window.L;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
    const def = region.defaultCoords || { lat: 56.7, lng: -4.4 };
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    }).setView([def.lat, def.lng], 7);

    mapRef.current = map;
    overlayGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, [mapEngine, leafletReady]);

  // Switch Leaflet Tile Layer
  useEffect(() => {
    if (!mapRef.current || !window.L || mapEngine !== 'leaflet') return;
    const L = window.L;
    const cfg = TILE_LAYERS[tileStyle] || TILE_LAYERS.streets;
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(mapRef.current);
  }, [tileStyle, mapEngine, leafletReady]);

  // Render Leaflet Markers & Route Polyline
  useEffect(() => {
    if (!mapRef.current || !overlayGroupRef.current || !window.L || mapEngine !== 'leaflet') {
      return;
    }
    const L = window.L;
    const group = overlayGroupRef.current;
    group.clearLayers();

    if (!rawPoints.length) return;

    const mainLatLngs = rawPoints
      .filter((p) => p.isMainRoute)
      .map((p) => [p.lat, p.lng]);

    if (mainLatLngs.length >= 2) {
      L.polyline(mainLatLngs, {
        color: '#C85A32',
        weight: 3.5,
        opacity: 0.85,
        dashArray: mode === 'route' ? '8 6' : null,
      }).addTo(group);
    }

    rawPoints.forEach((pin) => {
      const fill = CATEGORY_COLORS[pin.category] || '#16322B';
      const isSelected = (selectedPinId || activeStopId) === pin.id;
      const size = isSelected ? 32 : 26;
      const icon = L.divIcon({
        className: 'rp-leaflet-pin',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};color:#fff;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${
          isSelected ? 12 : 11
        }px;font-family:system-ui,sans-serif;">${pin.label}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([pin.lat, pin.lng], { icon }).addTo(group);
      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:150px;">
          <div style="font-weight:800;color:#16322B;font-size:12px;">${pin.title}</div>
          <div style="color:#6B726E;font-size:11px;margin-top:2px;">${pin.subtitle}</div>
        </div>`
      );
      marker.on('click', () => {
        setSelectedPinId(pin.id);
        if (onSelectPin && pin.isMainRoute) onSelectPin(pin.id);
      });
    });

    const bounds = L.latLngBounds(rawPoints.map((p) => [p.lat, p.lng]));
    if (bounds.isValid()) {
      mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [rawPoints, selectedPinId, activeStopId, mode, mapEngine, leafletReady]);

  const projectedSvg = useMemo(() => projectPointsSvg(rawPoints), [rawPoints]);
  const mainLinePoints = projectedSvg
    .filter((p) => p.isMainRoute)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  const focusedPin =
    rawPoints.find((p) => p.id === (selectedPinId || activeStopId)) ||
    rawPoints[0] ||
    null;

  const googleRouteUrl = useMemo(() => {
    const mainStops = rawPoints.filter((p) => p.isMainRoute);
    if (mainStops.length < 2) {
      const q = mainStops[0]?.query || `${region.defaultCity}${countrySuffix}`;
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
    }
    const origin = mainStops[0].query;
    const destination = mainStops[mainStops.length - 1].query;
    const waypoints = mainStops
      .slice(1, -1)
      .map((p) => p.query)
      .join('|');
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      origin
    )}&destination=${encodeURIComponent(destination)}${
      waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ''
    }`;
  }, [rawPoints, region.defaultCity, countrySuffix]);

  const hubInfo = HUBS_BY_ID[state.arrivalHub?.hubId] || TRANSPORT_HUBS[0];

  return (
    <div className="rounded-2xl bg-white border border-[#E7E1D6] overflow-hidden shadow-sm">
      <div className="px-4 py-2.5 bg-[#FAF8F4] border-b border-[#E7E1D6] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Compass className="h-4 w-4 text-[#C85A32]" />
          <span className="text-xs font-extrabold text-[#16322B]">
            {mode === 'route'
              ? `Live Zoomable Route Map (${hubInfo.code} Loop)`
              : `Day ${day?.dayNum} Zoomable Pin Map — ${day?.city}`}
          </span>
          {mode === 'day' && (
            <span className="hidden md:inline text-[10px] font-semibold text-[#6B726E]">
              · Tap any numbered pin to focus & scroll to card
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!leafletFailed && mapEngine === 'leaflet' && (
            <div className="inline-flex items-center gap-0.5 bg-white border border-[#E7E1D6] rounded-lg p-0.5">
              {Object.entries(TILE_LAYERS).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTileStyle(key)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition ${
                    tileStyle === key
                      ? 'bg-[#16322B] text-white'
                      : 'text-[#6B726E] hover:text-[#16322B]'
                  }`}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
          )}

          {!leafletFailed && (
            <button
              type="button"
              onClick={() =>
                setMapEngine((m) => (m === 'leaflet' ? 'svg' : 'leaflet'))
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#E7E1D6] text-[10px] font-extrabold text-[#16322B]"
              title="Switch between Live OpenStreetMap and Offline Vector Map"
            >
              <Layers className="h-3 w-3 text-[#C85A32]" />
              {mapEngine === 'leaflet' ? 'Offline SVG' : 'Live Map'}
            </button>
          )}

          <a
            href={googleRouteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16322B] hover:bg-[#1E443B] text-white text-[11px] font-extrabold"
          >
            <Navigation className="h-3 w-3" />
            Google Maps
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      {mapEngine === 'leaflet' && (
        <div className="relative">
          <div
            ref={containerRef}
            className="w-full h-64 sm:h-72 z-10 bg-[#E6EFEA]"
          />
          {!leafletReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#EEF4F0]/90 text-xs font-extrabold text-[#16322B] z-20">
              Loading live OpenStreetMap tiles...
            </div>
          )}
        </div>
      )}

      {mapEngine === 'svg' && (
        <div className="relative bg-gradient-to-br from-[#EEF4F0] via-[#F5F7F2] to-[#E6EFEA]">
          <svg
            viewBox="0 0 640 310"
            className="w-full h-56 sm:h-64 block select-none"
            role="img"
            aria-label="Interactive travel pin map"
          >
            <defs>
              <pattern id="rpGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#D6E0DA"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="640" height="310" fill="url(#rpGrid)" />
            <path
              d="M0,0 L120,0 C105,80 75,140 90,220 C100,260 65,290 40,310 L0,310 Z"
              fill="#DCEAF0"
              opacity="0.55"
            />
            {mainLinePoints && (
              <>
                <polyline
                  points={mainLinePoints}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.85"
                />
                <polyline
                  points={mainLinePoints}
                  fill="none"
                  stroke="#C85A32"
                  strokeWidth="2.8"
                  strokeDasharray={mode === 'route' ? '7 5' : 'none'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            {projectedSvg.map((pin) => {
              const isSelected = focusedPin?.id === pin.id;
              const fill = CATEGORY_COLORS[pin.category] || '#16322B';
              return (
                <g
                  key={pin.id}
                  transform={`translate(${pin.x}, ${pin.y})`}
                  onClick={() => {
                    setSelectedPinId(pin.id);
                    if (onSelectPin && pin.isMainRoute) onSelectPin(pin.id);
                  }}
                  className="cursor-pointer"
                >
                  {isSelected && <circle r="20" fill={fill} opacity="0.22" />}
                  <circle
                    r={isSelected ? 14 : 11.5}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x="0"
                    y="3.8"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {pin.label}
                  </text>
                  <g transform="translate(0, 21)">
                    <rect
                      x="-54"
                      y="-8"
                      width="108"
                      height="15"
                      rx="7"
                      fill={isSelected ? '#16322B' : '#FFFFFF'}
                      stroke={isSelected ? '#16322B' : '#D6CFC2'}
                      strokeWidth="0.9"
                      opacity="0.94"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill={isSelected ? '#FFFFFF' : '#16322B'}
                    >
                      {pin.title.length > 18 ? `${pin.title.slice(0, 17)}…` : pin.title}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {focusedPin && (
        <div className="px-4 py-2.5 bg-white border-t border-[#E7E1D6] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-6 w-6 rounded-full text-white text-[11px] font-extrabold flex items-center justify-center shrink-0"
              style={{
                backgroundColor: CATEGORY_COLORS[focusedPin.category] || '#16322B',
              }}
            >
              {focusedPin.label}
            </span>
            <div className="min-w-0">
              <div className="font-extrabold text-[#16322B] truncate">
                {focusedPin.title}
              </div>
              <div className="text-[11px] text-[#6B726E] truncate">
                {focusedPin.subtitle} · ({focusedPin.lat.toFixed(3)},{' '}
                {focusedPin.lng.toFixed(3)})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mode === 'day' && focusedPin.isMainRoute && onSelectPin && (
              <button
                type="button"
                onClick={() => onSelectPin(focusedPin.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F4] border border-[#E7E1D6] hover:border-[#16322B] text-[11px] font-extrabold text-[#16322B]"
              >
                <MapPin className="h-3 w-3 text-[#C85A32]" />
                Jump to Card
              </button>
            )}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                focusedPin.query
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-900"
            >
              {focusedPin.category === 'City' ? (
                <Car className="h-3 w-3" />
              ) : focusedPin.label === 'H' ? (
                <Hotel className="h-3 w-3" />
              ) : (
                <MapPin className="h-3 w-3" />
              )}
              Pin in Maps
            </a>
          </div>
        </div>
      )}
    </div>
  );
}