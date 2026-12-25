import { useState } from 'react';
import {
  CAMPUS_LOCATIONS,
  CATEGORY_META,
  haversineMeters,
} from '../data/campusLocations';
import type { CampusLocation } from '../types/campus';
import {
  Bookmark,
  Box,
  Check,
  Clock,
  Copy,
  Map as MapIcon,
  Navigation,
  X,
} from 'lucide-react';

interface LocationDetailDrawerProps {
  location: CampusLocation | null;
  onClose: () => void;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onShowIn3D: (loc: CampusLocation) => void;
  onShowInMap: (loc: CampusLocation) => void;
  onRouteTo: (loc: CampusLocation) => void;
}

export function LocationDetailDrawer({
  location,
  onClose,
  isBookmarked,
  onToggleBookmark,
  onShowIn3D,
  onShowInMap,
  onRouteTo,
}: LocationDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!location) return null;

  const meta = CATEGORY_META[location.category];
  const eastGate =
    CAMPUS_LOCATIONS.find((l) => l.id === 'east-gate') ?? CAMPUS_LOCATIONS[0];
  const distGate = Math.round(
    haversineMeters(eastGate.lat, eastGate.lng, location.lat, location.lng)
  );
  const coordText = `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <aside
      className="animate-drawer-in fixed top-16 left-0 bottom-0 z-40 w-[min(410px,92vw)] bg-white dark:bg-[#0D1117] border-r border-[#DFDDD4] dark:border-white/12 shadow-2xl flex flex-col"
      aria-label="جزئیات مکان"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-[#ECEAE3] dark:border-white/[0.08] flex items-start justify-between gap-3 bg-[#FAF9F6] dark:bg-[#0B0F15]">
        <div className="min-w-0">
          <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-1.5">
            <span style={{ color: meta.color }} className="font-semibold">
              {meta.short}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{location.zone}</span>
          </div>
          <h2 className="text-lg font-extrabold text-[#14181F] dark:text-white mt-1.5 leading-snug">
            {location.name}
          </h2>
          <p className="text-[11px] text-[#8C95A3] mt-1 text-right font-mono-num">
            {location.englishName}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleBookmark(location.id)}
            aria-label="نشان کردن"
            className={`p-2 rounded-[3px] cursor-pointer transition-colors ${
              isBookmarked
                ? 'text-[#9A3412] dark:text-[#FB923C] bg-[#9A3412]/10 dark:bg-[#FB923C]/12'
                : 'text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="p-2 rounded-[3px] text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Dossier Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-6">
        {location.photoUrl && (
          <figure className="relative rounded-[3px] overflow-hidden border border-[#DFDDD4] dark:border-white/10 bg-[#ECEAE3] dark:bg-[#141923]">
            <img
              src={location.photoUrl}
              alt={location.photoCaption ?? location.name}
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover"
            />
            {location.photoCaption && (
              <figcaption className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 text-[11px] font-medium text-white bg-gradient-to-t from-black/85 via-black/45 to-transparent">
                {location.photoCaption}
              </figcaption>
            )}
          </figure>
        )}

        <p className="text-[13px] text-[#3A414D] dark:text-[#CBD2DC] leading-7">
          {location.description}
        </p>

        {/* Accession-Style Spatial Spec Grid */}
        <dl className="grid grid-cols-3 border-y border-[#ECEAE3] dark:border-white/[0.08] py-4 text-center">
          <div className="border-l border-[#ECEAE3] dark:border-white/[0.08]">
            <dt className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">طبقات</dt>
            <dd className="font-mono-num text-lg font-semibold text-[#14181F] dark:text-white mt-1">
              {location.floors}
            </dd>
          </div>
          <div className="border-l border-[#ECEAE3] dark:border-white/[0.08]">
            <dt className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">زیربنا</dt>
            <dd className="font-mono-num text-lg font-semibold text-[#14181F] dark:text-white mt-1">
              {location.areaSqm.toLocaleString('en-US')}{' '}
              <span className="text-[10px] font-normal text-[#8C95A3]">m²</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">تا ورودی شرقی</dt>
            <dd className="font-mono-num text-lg font-semibold text-[#0B6E6E] dark:text-[#2DD4BF] mt-1">
              {distGate} <span className="text-[10px] font-normal text-[#8C95A3]">m</span>
            </dd>
          </div>
        </dl>

        {/* GPS Coordinate Block */}
        <div className="corner-ticks flex items-center justify-between gap-3 px-4 py-3 rounded-[3px] border border-[#DFDDD4] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#090C10]">
          <div>
            <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">
              مختصات دقیق جغرافیایی (WGS84)
            </div>
            <div className="font-mono-num text-xs font-semibold text-[#14181F] dark:text-white mt-1">
              {coordText}
            </div>
          </div>
          <button
            type="button"
            onClick={copyCoords}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-[3px] border border-[#D8D5CB] dark:border-white/14 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer shrink-0 transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#0B6E6E] dark:text-[#2DD4BF]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'کپی شد' : 'کپی'}</span>
          </button>
        </div>

        {/* Numbered Departments / Units */}
        <div>
          <h3 className="text-xs font-bold text-[#14181F] dark:text-white mb-3">
            بخش‌ها، گروه‌ها و امکانات مستقر
          </h3>
          <ol className="divide-y divide-[#ECEAE3] dark:divide-white/[0.07] text-xs text-[#3A414D] dark:text-[#CBD2DC]">
            {location.departments.map((dept, i) => (
              <li key={dept} className="py-2.5 flex items-baseline gap-3">
                <span className="font-mono-num text-[11px] font-semibold text-[#0B6E6E] dark:text-[#2DD4BF] w-5 shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="leading-relaxed">{dept}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Hours & Access */}
        <div className="space-y-2 text-xs text-[#5A6270] dark:text-[#9CA3AF] pt-3 border-t border-[#ECEAE3] dark:border-white/[0.08]">
          <div className="flex items-start gap-2 text-[#14181F] dark:text-[#ECEEF2] font-medium">
            <Clock className="w-3.5 h-3.5 text-[#0B6E6E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
            <span>{location.hours}</span>
          </div>
          <p className="leading-6">{location.accessNote}</p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-[#ECEAE3] dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0B0F15] flex items-center gap-2">
        <button
          type="button"
          onClick={() => onRouteTo(location)}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-[3px] bg-[#14181F] dark:bg-[#2DD4BF] text-white dark:text-[#090C10] hover:bg-[#0B6E6E] dark:hover:bg-[#5EEAD4] cursor-pointer whitespace-nowrap transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>مسیریابی تا اینجا</span>
        </button>
        <button
          type="button"
          onClick={() => onShowIn3D(location)}
          title="نمایش در ماکت سه‌بعدی"
          className="inline-flex items-center justify-center p-2.5 rounded-[3px] border border-[#D8D5CB] dark:border-white/14 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer transition-colors"
        >
          <Box className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onShowInMap(location)}
          title="نمایش روی نقشه"
          className="inline-flex items-center justify-center p-2.5 rounded-[3px] border border-[#D8D5CB] dark:border-white/14 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer transition-colors"
        >
          <MapIcon className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
