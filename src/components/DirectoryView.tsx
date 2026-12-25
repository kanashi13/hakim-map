import { useMemo, useState } from 'react';
import {
  CAMPUS_LOCATIONS,
  CATEGORY_META,
  HSU_CENTER,
  haversineMeters,
} from '../data/campusLocations';
import type { CampusCategory, CampusLocation } from '../types/campus';
import {
  Bookmark,
  Box,
  LayoutGrid,
  List,
  Map as MapIcon,
  Navigation,
  Search,
} from 'lucide-react';

interface DirectoryViewProps {
  activeCategory: CampusCategory | 'all';
  onChangeCategory: (cat: CampusCategory | 'all') => void;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onOpenIn3D: (loc: CampusLocation) => void;
  onOpenInMap: (loc: CampusLocation) => void;
  onRouteTo: (loc: CampusLocation) => void;
}

export function DirectoryView({
  activeCategory,
  onChangeCategory,
  bookmarks,
  onToggleBookmark,
  onOpenIn3D,
  onOpenInMap,
  onRouteTo,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'distance' | 'area'>('distance');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const mainGate = useMemo(
    () => CAMPUS_LOCATIONS.find((l) => l.id === 'east-gate') ?? CAMPUS_LOCATIONS[0],
    []
  );

  const totalAreaSqm = useMemo(
    () => CAMPUS_LOCATIONS.reduce((sum, l) => sum + l.areaSqm, 0),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAMPUS_LOCATIONS.filter((loc) => {
      if (onlyBookmarked && !bookmarks.includes(loc.id)) return false;
      if (activeCategory !== 'all' && loc.category !== activeCategory) return false;
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.englishName.toLowerCase().includes(q) ||
        loc.zone.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q) ||
        loc.departments.some((d) => d.toLowerCase().includes(q))
      );
    })
      .map((loc) => ({
        loc,
        distFromGate: Math.round(
          haversineMeters(mainGate.lat, mainGate.lng, loc.lat, loc.lng)
        ),
      }))
      .sort((a, b) => {
        if (sortBy === 'name') return a.loc.name.localeCompare(b.loc.name, 'fa');
        if (sortBy === 'area') return b.loc.areaSqm - a.loc.areaSqm;
        return a.distFromGate - b.distFromGate;
      });
  }, [query, onlyBookmarked, activeCategory, bookmarks, sortBy, mainGate]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 pb-20 space-y-8 animate-fade-up">
      {/* Editorial Monograph Hero Header (No logo, zero pill clutter) */}
      <header className="space-y-6 border-b border-[#14181F]/12 dark:border-white/12 pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-[11px] font-medium text-[#0B6E6E] dark:text-[#2DD4BF] tracking-wide">
              فهرست مستند معماری و جغرافیایی · سبزوار، خراسان رضوی
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#14181F] dark:text-white mt-2 leading-tight [text-wrap:balance]">
              اطلس جامع فضاها و ابنیه پردیس حکیم سبزواری
            </h1>
            <p className="text-sm text-[#5A6270] dark:text-[#9CA3AF] mt-3 leading-7 max-w-2xl">
              موقعیت دقیق تمام دانشکده‌ها، ساختمان‌های اداری، مراکز فرهنگی، مجتمع‌های خوابگاهی و
              مجموعه‌های ورزشی مطابق با مختصات ماهواره‌ای و شبکه معابر رسمی دانشگاه.
            </p>
          </div>

          <div className="font-mono-num text-[11px] text-[#5A6270] dark:text-[#8C95A3] shrink-0 lg:text-left">
            <div>{HSU_CENTER.lat.toFixed(5)}°N, {HSU_CENTER.lng.toFixed(5)}°E</div>
            <div className="mt-1">EST. {HSU_CENTER.foundedYear} · ELEV. {HSU_CENTER.elevationMeters}m</div>
          </div>
        </div>

        {/* Hairline 4-column Architectural KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 border-t border-[#14181F]/10 dark:border-white/10 pt-5 gap-y-4">
          <div className="pl-4 md:border-l border-[#14181F]/10 dark:border-white/10">
            <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">مکان‌های مستند</div>
            <div className="font-mono-num text-2xl font-semibold text-[#14181F] dark:text-white mt-1">
              {CAMPUS_LOCATIONS.length}
            </div>
          </div>
          <div className="md:px-6 md:border-l border-[#14181F]/10 dark:border-white/10">
            <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">مساحت پردیس</div>
            <div className="font-mono-num text-2xl font-semibold text-[#14181F] dark:text-white mt-1">
              {HSU_CENTER.areaHectares} <span className="text-xs font-normal text-[#5A6270]">ha</span>
            </div>
          </div>
          <div className="pl-4 md:px-6 md:border-l border-[#14181F]/10 dark:border-white/10">
            <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">مجموع زیربنای ثبت‌شده</div>
            <div className="font-mono-num text-2xl font-semibold text-[#14181F] dark:text-white mt-1">
              {Math.round(totalAreaSqm / 1000)}k <span className="text-xs font-normal text-[#5A6270]">m²</span>
            </div>
          </div>
          <div className="md:pr-6">
            <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">ارتفاع از سطح دریا</div>
            <div className="font-mono-num text-2xl font-semibold text-[#0B6E6E] dark:text-[#2DD4BF] mt-1">
              1,018 <span className="text-xs font-normal text-[#5A6270] dark:text-[#8C95A3]">m</span>
            </div>
          </div>
        </div>
      </header>

      {/* Search, Sort, Bookmark & Layout Controls */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-[#8C95A3] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی دانشکده، گروه آموزشی، خوابگاه یا سالن..."
            className="w-full pr-10 pl-4 py-2.5 text-sm rounded-[4px] border border-[#D8D5CB] dark:border-white/12 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] placeholder:text-[#8C95A3] focus:outline-none focus:border-[#0B6E6E] dark:focus:border-[#2DD4BF] transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border whitespace-nowrap cursor-pointer transition-colors ${
              onlyBookmarked
                ? 'bg-[#9A3412] text-white border-[#9A3412]'
                : 'bg-white dark:bg-[#0F141B] text-[#3A414D] dark:text-[#CBD2DC] border-[#D8D5CB] dark:border-white/12 hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>نشان‌شده‌ها</span>
            <span className="font-mono-num opacity-80">({bookmarks.length})</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'distance' | 'area')}
            aria-label="مرتب‌سازی"
            className="px-3 py-2 text-xs font-medium rounded-[4px] border border-[#D8D5CB] dark:border-white/12 bg-white dark:bg-[#0F141B] text-[#3A414D] dark:text-[#CBD2DC] cursor-pointer focus:outline-none focus:border-[#0B6E6E] dark:focus:border-[#2DD4BF]"
          >
            <option value="distance">فاصله از ورودی شرقی</option>
            <option value="name">مرتب‌سازی الفبایی</option>
            <option value="area">بیشترین زیربنا</option>
          </select>

          <div
            role="group"
            aria-label="نحوه نمایش"
            className="inline-flex items-center p-0.5 rounded-[4px] border border-[#D8D5CB] dark:border-white/12 bg-white dark:bg-[#0F141B]"
          >
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="نمای شبکه‌ای"
              className={`p-1.5 rounded-[2px] cursor-pointer transition-colors ${
                layout === 'grid'
                  ? 'bg-[#14181F] text-white dark:bg-[#2DD4BF] dark:text-[#090C10]'
                  : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="نمای فهرستی"
              className={`p-1.5 rounded-[2px] cursor-pointer transition-colors ${
                layout === 'list'
                  ? 'bg-[#14181F] text-white dark:bg-[#2DD4BF] dark:text-[#090C10]'
                  : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-2 border-b border-[#E2E0D8] dark:border-white/10">
        <button
          type="button"
          onClick={() => onChangeCategory('all')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeCategory === 'all'
              ? 'bg-[#14181F] text-white dark:bg-[#2DD4BF] dark:text-[#090C10]'
              : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
          }`}
        >
          همه ({CAMPUS_LOCATIONS.length})
        </button>
        {(Object.keys(CATEGORY_META) as CampusCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onChangeCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeCategory === cat
                ? 'bg-[#0B6E6E] text-white dark:bg-[#2DD4BF] dark:text-[#090C10] font-semibold'
                : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            {CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {/* Results Area (Zero photos on cards!) */}
      {filtered.length === 0 ? (
        <div className="border border-[#E2E0D8] dark:border-white/10 bg-white dark:bg-[#0F141B] rounded-[4px] py-16 text-center text-sm text-[#5A6270] dark:text-[#8C95A3]">
          مکانی با این فیلتر یافت نشد. عبارت جستجو یا دسته‌بندی را تغییر دهید.
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(({ loc, distFromGate }, idx) => {
            const meta = CATEGORY_META[loc.category];
            const isBookmarked = bookmarks.includes(loc.id);
            const numLabel = String(idx + 1).padStart(2, '0');
            return (
              <article
                key={loc.id}
                className="group relative rounded-[4px] border border-[#DFDDD4] dark:border-white/10 bg-white dark:bg-[#0F141B] p-6 flex flex-col justify-between gap-5 hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF]/70 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-2 flex-wrap">
                        <span className="font-mono-num font-semibold text-[#14181F] dark:text-[#ECEEF2]">
                          {numLabel}
                        </span>
                        <span aria-hidden="true">/</span>
                        <span className="font-semibold" style={{ color: meta.color }}>
                          {meta.short}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{loc.zone}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{distFromGate} m</span>
                      </div>

                      <h2 className="text-lg font-bold text-[#14181F] dark:text-white mt-2 leading-snug group-hover:text-[#0B6E6E] dark:group-hover:text-[#2DD4BF] transition-colors">
                        {loc.name}
                      </h2>
                      <div className="text-[11px] text-[#8C95A3] dark:text-[#6B7280] font-mono-num mt-0.5 text-right truncate">
                        {loc.englishName}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(loc.id)}
                      aria-label="نشان کردن مکان"
                      className={`p-2 rounded-[3px] cursor-pointer transition-colors shrink-0 ${
                        isBookmarked
                          ? 'text-[#9A3412] dark:text-[#FB923C] bg-[#9A3412]/10 dark:bg-[#FB923C]/12'
                          : 'text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <p className="text-[13px] text-[#4B5563] dark:text-[#9CA3AF] leading-7 mt-3.5 line-clamp-2">
                    {loc.description}
                  </p>

                  <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] mt-4 pt-3.5 border-t border-[#ECEAE3] dark:border-white/[0.07] flex items-center justify-between gap-2 flex-wrap">
                    <span>
                      {loc.floors} طبقه · زیربنا{' '}
                      <span className="font-mono-num text-[#14181F] dark:text-[#ECEEF2] font-medium">
                        {loc.areaSqm.toLocaleString('en-US')} m²
                      </span>
                    </span>
                    <span className="font-mono-num">
                      {loc.lat.toFixed(5)}°, {loc.lng.toFixed(5)}°
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenIn3D(loc)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[3px] bg-[#14181F] dark:bg-[#2DD4BF] text-white dark:text-[#090C10] hover:bg-[#0B6E6E] dark:hover:bg-[#5EEAD4] cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>نمای سه‌بعدی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInMap(loc)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[3px] border border-[#D8D5CB] dark:border-white/14 text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    <span>نقشه</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRouteTo(loc)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[3px] border border-[#D8D5CB] dark:border-white/14 text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>مسیر</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Dense Swiss Cartographic Index Table */
        <div className="rounded-[4px] border border-[#DFDDD4] dark:border-white/10 bg-white dark:bg-[#0F141B] overflow-hidden">
          <div className="hidden md:grid grid-cols-12 px-5 py-3 text-[11px] font-semibold text-[#5A6270] dark:text-[#8C95A3] border-b border-[#E2E0D8] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0B0F15]">
            <div className="col-span-5">ردیف · نام مکان و کاربری</div>
            <div className="col-span-2">محدوده</div>
            <div className="col-span-2">مختصات</div>
            <div className="col-span-1">فاصله</div>
            <div className="col-span-2 text-left">اقدام</div>
          </div>
          <div className="divide-y divide-[#ECEAE3] dark:divide-white/[0.07]">
            {filtered.map(({ loc, distFromGate }, idx) => {
              const meta = CATEGORY_META[loc.category];
              const isBookmarked = bookmarks.includes(loc.id);
              return (
                <div
                  key={loc.id}
                  className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-3 hover:bg-[#FAF9F6] dark:hover:bg-white/[0.025] transition-colors"
                >
                  <div className="md:col-span-5 flex items-start gap-3 min-w-0">
                    <span className="font-mono-num text-xs font-semibold text-[#8C95A3] pt-0.5 shrink-0 w-6">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#14181F] dark:text-white truncate">
                        {loc.name}
                      </div>
                      <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] mt-0.5 flex items-center gap-1.5">
                        <span className="font-semibold" style={{ color: meta.color }}>
                          {meta.short}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{loc.areaSqm.toLocaleString('en-US')} m²</span>
                      </div>
                    </div>
                  </div>
                  <div className="md:col-span-2 text-xs text-[#5A6270] dark:text-[#9CA3AF] truncate">
                    {loc.zone}
                  </div>
                  <div className="md:col-span-2 font-mono-num text-[11px] text-[#5A6270] dark:text-[#8C95A3]">
                    {loc.lat.toFixed(5)}°, {loc.lng.toFixed(5)}°
                  </div>
                  <div className="md:col-span-1 font-mono-num text-xs font-semibold text-[#14181F] dark:text-[#ECEEF2]">
                    {distFromGate} m
                  </div>
                  <div className="md:col-span-2 flex items-center md:justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(loc.id)}
                      aria-label="نشان کردن"
                      className={`p-1.5 rounded-[3px] cursor-pointer ${
                        isBookmarked
                          ? 'text-[#9A3412] dark:text-[#FB923C]'
                          : 'text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenIn3D(loc)}
                      title="نمای سه‌بعدی"
                      className="p-1.5 rounded-[3px] border border-[#D8D5CB] dark:border-white/12 text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer"
                    >
                      <Box className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInMap(loc)}
                      title="نقشه جغرافیایی"
                      className="p-1.5 rounded-[3px] border border-[#D8D5CB] dark:border-white/12 text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer"
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRouteTo(loc)}
                      title="مسیریابی"
                      className="p-1.5 rounded-[3px] bg-[#14181F] dark:bg-[#2DD4BF] text-white dark:text-[#090C10] cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
