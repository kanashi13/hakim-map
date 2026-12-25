import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CAMPUS_BOUNDARY_LATLNG,
  CAMPUS_LOCATIONS,
  CATEGORY_META,
  HSU_CENTER,
  OFFICIAL_MAP_IMAGE,
  haversineMeters,
} from '../data/campusLocations';
import type { CampusCategory, CampusLocation, ComputedRoute } from '../types/campus';
import { Crosshair, Layers, LocateFixed, Ruler, Trash2 } from 'lucide-react';

interface CampusMapViewProps {
  selectedId: string | null;
  onSelectLocation: (loc: CampusLocation | null) => void;
  activeRoute: ComputedRoute | null;
  activeCategory: CampusCategory | 'all';
  darkMode: boolean;
}

type BaseLayerId = 'satellite' | 'osm' | 'topo' | 'carto';

const BASE_LAYERS: Record<
  BaseLayerId,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  satellite: {
    label: 'ماهواره‌ای',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri World Imagery',
    maxZoom: 19,
  },
  osm: {
    label: 'معابر (OSM)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  topo: {
    label: 'توپوگرافی',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap',
    maxZoom: 17,
  },
  carto: {
    label: 'طرح ساده',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CARTO &copy; OSM',
    maxZoom: 19,
  },
};

export function CampusMapView({
  selectedId,
  onSelectLocation,
  activeRoute,
  activeCategory,
  darkMode,
}: CampusMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const [baseLayer, setBaseLayer] = useState<BaseLayerId>(() => {
    try {
      const saved = localStorage.getItem('hsu_map_layer') as BaseLayerId | null;
      if (saved && saved in BASE_LAYERS) return saved;
    } catch {
      // ignore
    }
    return 'satellite';
  });
  const [cursorCoord, setCursorCoord] = useState<{ lat: number; lng: number }>({
    lat: HSU_CENTER.lat,
    lng: HSU_CENTER.lng,
  });
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<L.LatLng[]>([]);
  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;

  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [showOfficialOverlay, setShowOfficialOverlay] = useState(false);
  const officialOverlayRef = useRef<L.ImageOverlay | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [HSU_CENTER.lat, HSU_CENTER.lng],
      zoom: 16,
      zoomControl: false,
    });
    L.control.zoom({ position: 'topleft' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false, metric: true }).addTo(map);

    const cfg = BASE_LAYERS[baseLayer];
    const tileUrl =
      baseLayer === 'carto' && darkMode
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : cfg.url;
    tileRef.current = L.tileLayer(tileUrl, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);

    // Campus perimeter polygon aligned to real perimeter walls on satellite imagery
    const boundaryPoly = L.polygon(CAMPUS_BOUNDARY_LATLNG, {
      color: '#14b8a6',
      weight: 2,
      dashArray: '6 5',
      fillColor: '#0d7377',
      fillOpacity: 0.06,
    }).addTo(map);

    // Official HSU map image overlay aligned tightly to the built campus footprint (toggled by user)
    const bounds = boundaryPoly.getBounds();
    officialOverlayRef.current = L.imageOverlay(OFFICIAL_MAP_IMAGE, bounds, {
      opacity: 0.72,
      interactive: false,
    });
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    measureLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoord({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (measureModeRef.current) {
        setMeasurePoints((prev) => [...prev, e.latlng]);
      }
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 180);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    const cfg = BASE_LAYERS[baseLayer];
    const tileUrl =
      baseLayer === 'carto' && darkMode
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : cfg.url;
    tileRef.current = L.tileLayer(tileUrl, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    try {
      localStorage.setItem('hsu_map_layer', baseLayer);
    } catch {
      // ignore
    }
  }, [baseLayer, darkMode]);

  useEffect(() => {
    const map = mapRef.current;
    const ov = officialOverlayRef.current;
    if (!map || !ov) return;
    if (showOfficialOverlay) {
      ov.addTo(map);
    } else {
      map.removeLayer(ov);
    }
  }, [showOfficialOverlay]);

  // Render campus markers
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const loc of CAMPUS_LOCATIONS) {
      if (activeCategory !== 'all' && loc.category !== activeCategory && loc.id !== selectedId) {
        continue;
      }
      const meta = CATEGORY_META[loc.category];
      const isSelected = loc.id === selectedId;
      const size = isSelected ? 18 : loc.featured ? 12 : 9;

      const icon = L.divIcon({
        className: 'hsu-marker-icon',
        html: `<div style="
          width:${size}px;height:${size}px;
          transform:rotate(45deg);
          border-radius:2px;
          background:${isSelected ? '#0B6E6E' : meta.color};
          border:${isSelected ? '2.5px' : '1.5px'} solid #ffffff;
          box-shadow:0 3px 10px rgba(0,0,0,0.45);
          transition:transform 150ms cubic-bezier(0.16,1,0.3,1);
        "></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([loc.lat, loc.lng], { icon }).addTo(group);
      marker.bindTooltip(loc.shortLabel, {
        direction: 'top',
        offset: [0, -size / 2 - 4],
        permanent: Boolean(isSelected || (loc.featured && activeCategory === 'all')),
      });
      marker.on('click', () => {
        if (!measureModeRef.current) {
          onSelectRef.current(loc);
        }
      });
    }
  }, [activeCategory, selectedId]);

  // Focus selected building
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === selectedId);
    if (loc) {
      map.flyTo([loc.lat, loc.lng], Math.max(map.getZoom(), 17), { duration: 0.7 });
    }
  }, [selectedId]);

  // Draw active walking route polyline
  useEffect(() => {
    const group = routeLayerRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();
    if (!activeRoute || activeRoute.nodes.length < 2) return;

    const coords: [number, number][] = activeRoute.nodes.map((n) => [n.lat, n.lng]);
    L.polyline(coords, { color: '#ffffff', weight: 7, opacity: 0.9 }).addTo(group);
    const poly = L.polyline(coords, { color: '#0B6E6E', weight: 4, opacity: 1 }).addTo(group);
    L.circleMarker(coords[0], {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#15803d',
      fillOpacity: 1,
    }).addTo(group);
    L.circleMarker(coords[coords.length - 1], {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#b45309',
      fillOpacity: 1,
    }).addTo(group);
    map.fitBounds(poly.getBounds(), { padding: [60, 60] });
  }, [activeRoute]);

  // Draw distance measure points
  useEffect(() => {
    const group = measureLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (measurePoints.length === 0) return;
    measurePoints.forEach((p) => {
      L.circleMarker(p, {
        radius: 5,
        color: '#ffffff',
        weight: 2,
        fillColor: '#b45309',
        fillOpacity: 1,
      }).addTo(group);
    });
    if (measurePoints.length > 1) {
      L.polyline(measurePoints, {
        color: '#b45309',
        weight: 3,
        dashArray: '5 5',
      }).addTo(group);
    }
  }, [measurePoints]);

  const totalMeasuredMeters = (() => {
    let total = 0;
    for (let i = 1; i < measurePoints.length; i++) {
      total += haversineMeters(
        measurePoints[i - 1].lat,
        measurePoints[i - 1].lng,
        measurePoints[i].lat,
        measurePoints[i].lng
      );
    }
    return Math.round(total);
  })();

  const locateUser = () => {
    if (!navigator.geolocation) {
      setGpsStatus('مرورگر شما از موقعیت‌یاب پشتیبانی نمی‌کند.');
      return;
    }
    setGpsStatus('در حال دریافت موقعیت...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const map = mapRef.current;
        const group = userLayerRef.current;
        if (map && group) {
          group.clearLayers();
          L.circleMarker([latitude, longitude], {
            radius: 8,
            color: '#ffffff',
            weight: 3,
            fillColor: '#0284c7',
            fillOpacity: 1,
          })
            .bindTooltip('موقعیت فعلی شما')
            .addTo(group);
          map.flyTo([latitude, longitude], 14, { duration: 0.8 });
        }
        const distKm = (
          haversineMeters(latitude, longitude, HSU_CENTER.lat, HSU_CENTER.lng) / 1000
        ).toFixed(1);
        setGpsStatus(`فاصله تا پردیس دانشگاه: ${distKm} کیلومتر`);
      },
      () => {
        setGpsStatus('دسترسی به موقعیت‌یاب رد شد یا در دسترس نیست.');
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        ref={containerRef}
        className={`w-full h-full ${measureMode ? 'cursor-crosshair' : ''}`}
      />

      {/* Top-right architectural layer & survey tool bar */}
      <div className="absolute top-4 right-4 z-[450] flex flex-col items-end gap-2 max-w-[calc(100vw-32px)]">
        <div className="corner-ticks flex items-center gap-0.5 p-1 rounded-[3px] bg-white/95 dark:bg-[#090C10]/94 border border-[#14181F]/14 dark:border-white/15 shadow-lg overflow-x-auto">
          <Layers className="w-3.5 h-3.5 text-[#5A6270] dark:text-[#8C95A3] mx-1.5 shrink-0" />
          {(Object.keys(BASE_LAYERS) as BaseLayerId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setBaseLayer(id)}
              className={`px-3 py-1.5 text-[11px] font-medium rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                baseLayer === id
                  ? 'bg-[#0B6E6E] text-white dark:bg-[#2DD4BF] dark:text-[#090C10] font-semibold'
                  : 'text-[#3A414D] dark:text-[#9CA3AF] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              {BASE_LAYERS[id].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => setShowOfficialOverlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-[3px] border shadow-md whitespace-nowrap cursor-pointer transition-colors ${
              showOfficialOverlay
                ? 'bg-[#0B6E6E] text-white border-[#0B6E6E] dark:bg-[#2DD4BF] dark:text-[#090C10] dark:border-[#2DD4BF]'
                : 'bg-white/95 dark:bg-[#090C10]/94 text-[#14181F] dark:text-[#ECEEF2] border-[#14181F]/14 dark:border-white/15 hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF]'
            }`}
          >
            <span>روکش نقشه رسمی</span>
          </button>
          <button
            type="button"
            onClick={() => setMeasureMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-[3px] border shadow-md whitespace-nowrap cursor-pointer transition-colors ${
              measureMode
                ? 'bg-[#9A3412] text-white border-[#9A3412]'
                : 'bg-white/95 dark:bg-[#090C10]/94 text-[#14181F] dark:text-[#ECEEF2] border-[#14181F]/14 dark:border-white/15 hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>{measureMode ? 'پایان اندازه‌گیری' : 'اندازه‌گیری فاصله'}</span>
          </button>
          {measurePoints.length > 0 && (
            <button
              type="button"
              onClick={() => setMeasurePoints([])}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-[3px] bg-white/95 dark:bg-[#090C10]/94 border border-[#14181F]/14 dark:border-white/15 text-[#14181F] dark:text-[#ECEEF2] shadow-md cursor-pointer"
              title="پاک کردن نقاط"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={locateUser}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-[3px] bg-white/95 dark:bg-[#090C10]/94 text-[#14181F] dark:text-[#ECEEF2] border border-[#14181F]/14 dark:border-white/15 shadow-md hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] whitespace-nowrap cursor-pointer transition-colors"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>موقعیت من</span>
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.flyTo([HSU_CENTER.lat, HSU_CENTER.lng], 16)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-[3px] bg-white/95 dark:bg-[#090C10]/94 text-[#14181F] dark:text-[#ECEEF2] border border-[#14181F]/14 dark:border-white/15 shadow-md hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] whitespace-nowrap cursor-pointer transition-colors"
            title="بازگشت به مرکز پردیس"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
        </div>

        {measurePoints.length > 0 && (
          <div className="px-3.5 py-1.5 rounded-[3px] bg-[#FEF3C7] dark:bg-[#431407]/95 border border-[#D97706]/50 text-xs text-[#7C2D12] dark:text-[#FED7AA] shadow-md">
            {measurePoints.length === 1 ? (
              <span>نقطه دوم را روی نقشه انتخاب کنید</span>
            ) : (
              <span>
                فاصله کل:{' '}
                <strong className="font-mono-num">
                  {totalMeasuredMeters >= 1000
                    ? `${(totalMeasuredMeters / 1000).toFixed(2)} km`
                    : `${totalMeasuredMeters} m`}
                </strong>
              </span>
            )}
          </div>
        )}

        {gpsStatus && (
          <div className="px-3.5 py-1.5 rounded-[3px] bg-white/95 dark:bg-[#090C10]/94 border border-[#14181F]/14 dark:border-white/15 text-xs text-[#14181F] dark:text-[#ECEEF2] shadow-md">
            {gpsStatus}
          </div>
        )}
      </div>

      {/* Bottom-right precision GIS coordinate strip */}
      <div className="corner-ticks absolute bottom-4 right-4 z-[450] px-3.5 py-2 rounded-[3px] bg-white/95 dark:bg-[#090C10]/94 border border-[#14181F]/14 dark:border-white/15 shadow-lg text-[11px] flex items-center gap-3">
        <span className="font-mono-num font-medium text-[#14181F] dark:text-[#ECEEF2]">
          {cursorCoord.lat.toFixed(5)}°N, {cursorCoord.lng.toFixed(5)}°E
        </span>
        <span className="w-px h-3 bg-[#14181F]/15 dark:bg-white/15" aria-hidden="true" />
        <span className="text-[#5A6270] dark:text-[#8C95A3]">
          ارتفاع: <span className="font-mono-num text-[#0B6E6E] dark:text-[#2DD4BF] font-semibold">1,018 m</span>
        </span>
      </div>
    </div>
  );
}
