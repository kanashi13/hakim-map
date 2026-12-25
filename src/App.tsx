import { useCallback, useEffect, useMemo, useState } from 'react';
import { Campus3DView } from './components/Campus3DView';
import { CampusMapView } from './components/CampusMapView';
import { DirectoryView } from './components/DirectoryView';
import { LocationDetailDrawer } from './components/LocationDetailDrawer';
import { RoutePlannerDrawer } from './components/RoutePlannerDrawer';
import { WeatherView } from './components/WeatherView';
import {
  CAMPUS_LOCATIONS,
  CATEGORY_META,
  computeShortestRoute,
} from './data/campusLocations';
import { fetchCampusWeather } from './services/weatherService';
import type {
  AppView,
  CampusCategory,
  CampusLocation,
  CampusWeatherBundle,
} from './types/campus';
import { Moon, Navigation, Sun } from 'lucide-react';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: '3d', label: 'ماکت سه‌بعدی' },
  { id: 'map', label: 'نقشه جغرافیایی' },
  { id: 'directory', label: 'فهرست مکان‌ها' },
  { id: 'weather', label: 'هواشناسی' },
];

export default function App() {
  const [view, setView] = useState<AppView>('3d');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hsu_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [activeCategory, setActiveCategory] = useState<CampusCategory | 'all'>('all');
  const [selectedLoc, setSelectedLoc] = useState<CampusLocation | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);
  const [routeFromId, setRouteFromId] = useState('east-gate');
  const [routeToId, setRouteToId] = useState('faculty-engineering');
  const [routeActive, setRouteActive] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('hsu_bookmarks');
      return raw ? JSON.parse(raw) : ['central-library', 'faculty-engineering'];
    } catch {
      return [];
    }
  });

  const [weather, setWeather] = useState<CampusWeatherBundle | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('hsu_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Persist bookmarks
  useEffect(() => {
    try {
      localStorage.setItem('hsu_bookmarks', JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  const loadWeather = useCallback(async () => {
    setWeatherLoading(true);
    try {
      const bundle = await fetchCampusWeather();
      setWeather(bundle);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather();
    const timer = window.setInterval(loadWeather, 10 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [loadWeather]);

  const computedRoute = useMemo(() => {
    if (!routeActive) return null;
    return computeShortestRoute(routeFromId, routeToId);
  }, [routeActive, routeFromId, routeToId]);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleSelectLocation = useCallback((loc: CampusLocation | null) => {
    setSelectedLoc(loc);
    if (loc) setRouteOpen(false);
  }, []);

  const handleRouteTo = useCallback(
    (loc: CampusLocation) => {
      setSelectedLoc(null);
      setRouteToId(loc.id);
      if (loc.id === routeFromId) {
        setRouteFromId(loc.id === 'east-gate' ? 'central-admin' : 'east-gate');
      }
      setRouteActive(true);
      setRouteOpen(true);
      if (view === 'directory' || view === 'weather') {
        setView('3d');
      }
    },
    [routeFromId, view]
  );

  const handleOpenIn3D = useCallback((loc: CampusLocation) => {
    setView('3d');
    setRouteOpen(false);
    setSelectedLoc(loc);
  }, []);

  const handleOpenInMap = useCallback((loc: CampusLocation) => {
    setView('map');
    setRouteOpen(false);
    setSelectedLoc(loc);
  }, []);

  const openRouteDrawer = () => {
    setSelectedLoc(null);
    setRouteOpen((prev) => {
      const next = !prev;
      if (next) setRouteActive(true);
      return next;
    });
    if (view === 'weather') setView('3d');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F2EE] dark:bg-[#090C10] text-[#14181F] dark:text-[#ECEEF2]">
      {/* Strict 3-Zone Editorial Top Bar */}
      <header className="h-16 sticky top-0 z-50 px-5 sm:px-8 bg-[#FFFFFF] dark:bg-[#0D1117] border-b border-[#E2E0D8] dark:border-white/10 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line display wordmark (zero logo image) */}
        <button
          type="button"
          onClick={() => setView('3d')}
          dir="ltr"
          className="text-[17px] font-extrabold tracking-tight text-[#14181F] dark:text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-[#0B6E6E] dark:hover:text-[#2DD4BF] transition-colors"
        >
          hakim world
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="منوی اصلی"
          className="flex items-center gap-5 sm:gap-8 h-full overflow-x-auto custom-scroll"
        >
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative h-full inline-flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0B6E6E] dark:text-[#2DD4BF]'
                    : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 right-0 left-0 h-[2px] bg-[#0B6E6E] dark:bg-[#2DD4BF] transition-opacity duration-150 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={openRouteDrawer}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#14181F] dark:bg-[#2DD4BF] text-white dark:text-[#090C10] hover:bg-[#0B6E6E] dark:hover:bg-[#5EEAD4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>مسیریابی</span>
          </button>
        </div>
      </header>

      {/* Secondary Workspace Filter Toolbar (3D, Map, and global theme toggle) */}
      {(view === '3d' || view === 'map' || view === 'directory' || view === 'weather') && (
        <div className="h-11 px-5 sm:px-8 bg-[#FAF9F6] dark:bg-[#0B0F15] border-b border-[#E2E0D8] dark:border-white/[0.07] flex items-center justify-between gap-4 shrink-0">
          {view === '3d' || view === 'map' ? (
            <div className="flex items-center gap-1 overflow-x-auto custom-scroll">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeCategory === 'all'
                    ? 'bg-[#14181F] text-white dark:bg-[#ECEEF2] dark:text-[#090C10]'
                    : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                همه <span className="font-mono-num opacity-75">({CAMPUS_LOCATIONS.length})</span>
              </button>
              <span className="w-px h-4 bg-[#E2E0D8] dark:bg-white/10 mx-1 shrink-0" aria-hidden="true" />
              {(Object.keys(CATEGORY_META) as CampusCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeCategory === cat
                      ? 'bg-[#0B6E6E] text-white dark:bg-[#2DD4BF] dark:text-[#090C10] font-semibold'
                      : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {CATEGORY_META[cat].short}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-2 whitespace-nowrap overflow-hidden">
              <span>پردیس اصلی دانشگاه حکیم سبزواری</span>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline">توحیدشهر، سبزوار</span>
              {weather && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="font-mono-num text-[#0B6E6E] dark:text-[#2DD4BF] font-medium">
                    {weather.current.temperature}°C
                  </span>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'حالت روشن' : 'حالت تاریک'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-[3px] border border-[#D8D5CB] dark:border-white/12 text-[#3A414D] dark:text-[#CBD2DC] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] hover:text-[#0B6E6E] dark:hover:text-[#2DD4BF] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{darkMode ? 'روز' : 'شب'}</span>
          </button>
        </div>
      )}

      {/* Main Content Stage */}
      <main className="flex-1 relative">
        {view === '3d' && (
          <div className="w-full h-[calc(100vh-6.75rem)] min-h-[540px]">
            <Campus3DView
              selectedId={selectedLoc?.id ?? null}
              onSelectLocation={handleSelectLocation}
              activeRoute={computedRoute}
              weather={weather}
              activeCategory={activeCategory}
              darkMode={darkMode}
            />
          </div>
        )}

        {view === 'map' && (
          <div className="w-full h-[calc(100vh-6.75rem)] min-h-[540px]">
            <CampusMapView
              selectedId={selectedLoc?.id ?? null}
              onSelectLocation={handleSelectLocation}
              activeRoute={computedRoute}
              activeCategory={activeCategory}
              darkMode={darkMode}
            />
          </div>
        )}

        {view === 'directory' && (
          <div className="atlas-grid-bg min-h-[calc(100vh-6.75rem)]">
            <DirectoryView
              activeCategory={activeCategory}
              onChangeCategory={setActiveCategory}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              onOpenIn3D={handleOpenIn3D}
              onOpenInMap={handleOpenInMap}
              onRouteTo={handleRouteTo}
            />
          </div>
        )}

        {view === 'weather' && (
          <div className="atlas-grid-bg min-h-[calc(100vh-6.75rem)]">
            <WeatherView
              weather={weather}
              loading={weatherLoading}
              onRefresh={loadWeather}
            />
          </div>
        )}
      </main>

      {/* Slide-over Documentation Drawer */}
      <LocationDetailDrawer
        location={selectedLoc}
        onClose={() => setSelectedLoc(null)}
        isBookmarked={selectedLoc ? bookmarks.includes(selectedLoc.id) : false}
        onToggleBookmark={toggleBookmark}
        onShowIn3D={handleOpenIn3D}
        onShowInMap={handleOpenInMap}
        onRouteTo={handleRouteTo}
      />

      {/* Slide-over Dijkstra Campus Route Planner */}
      <RoutePlannerDrawer
        open={routeOpen}
        onClose={() => setRouteOpen(false)}
        fromId={routeFromId}
        toId={routeToId}
        onChangeFrom={(id) => {
          setRouteFromId(id);
          setRouteActive(true);
        }}
        onChangeTo={(id) => {
          setRouteToId(id);
          setRouteActive(true);
        }}
        onSwap={() => {
          setRouteFromId(routeToId);
          setRouteToId(routeFromId);
          setRouteActive(true);
        }}
        onClear={() => {
          setRouteActive(false);
          setRouteOpen(false);
        }}
        route={computedRoute}
      />
    </div>
  );
}
