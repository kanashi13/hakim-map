import { CAMPUS_LOCATIONS } from '../data/campusLocations';
import type { ComputedRoute } from '../types/campus';
import { ArrowUpDown, Footprints, Navigation, Trash2, X } from 'lucide-react';

interface RoutePlannerDrawerProps {
  open: boolean;
  onClose: () => void;
  fromId: string;
  toId: string;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onSwap: () => void;
  onClear: () => void;
  route: ComputedRoute | null;
}

export function RoutePlannerDrawer({
  open,
  onClose,
  fromId,
  toId,
  onChangeFrom,
  onChangeTo,
  onSwap,
  onClear,
  route,
}: RoutePlannerDrawerProps) {
  if (!open) return null;

  return (
    <aside
      className="animate-drawer-in fixed top-16 left-0 bottom-0 z-40 w-[min(395px,92vw)] bg-white dark:bg-[#0D1117] border-r border-[#DFDDD4] dark:border-white/12 shadow-2xl flex flex-col"
      aria-label="مسیریابی درون‌پردیسی"
    >
      <div className="p-5 sm:p-6 border-b border-[#ECEAE3] dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0B0F15] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Navigation className="w-4 h-4 text-[#0B6E6E] dark:text-[#2DD4BF]" />
          <h2 className="text-base font-extrabold text-[#14181F] dark:text-white">
            مسیریابی پیاده پردیس
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن"
          className="p-2 rounded-[3px] text-[#5A6270] dark:text-[#8C95A3] hover:text-[#14181F] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-4 border-b border-[#ECEAE3] dark:border-white/[0.08]">
        <div>
          <label className="block text-[11px] font-semibold text-[#5A6270] dark:text-[#8C95A3] mb-1.5">
            مبدأ حرکت
          </label>
          <select
            value={fromId}
            onChange={(e) => onChangeFrom(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-[3px] border border-[#D8D5CB] dark:border-white/14 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] focus:outline-none focus:border-[#0B6E6E] dark:focus:border-[#2DD4BF]"
          >
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center -my-1">
          <button
            type="button"
            onClick={onSwap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-[3px] border border-[#D8D5CB] dark:border-white/12 bg-[#FAF9F6] dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] hover:border-[#0B6E6E] dark:hover:border-[#2DD4BF] cursor-pointer transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>جابه‌جایی مبدأ و مقصد</span>
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5A6270] dark:text-[#8C95A3] mb-1.5">
            مقصد نهایی
          </label>
          <select
            value={toId}
            onChange={(e) => onChangeTo(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-[3px] border border-[#D8D5CB] dark:border-white/14 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] focus:outline-none focus:border-[#0B6E6E] dark:focus:border-[#2DD4BF]"
          >
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
        {fromId === toId ? (
          <p className="text-xs text-[#5A6270] dark:text-[#8C95A3] text-center py-10">
            مبدأ و مقصد یکسان است. لطفاً یک مقصد متفاوت انتخاب کنید.
          </p>
        ) : route ? (
          <div className="space-y-6">
            <div className="corner-ticks grid grid-cols-3 py-4 border border-[#DFDDD4] dark:border-white/10 rounded-[3px] bg-[#FAF9F6] dark:bg-[#090C10] text-center">
              <div className="border-l border-[#E2E0D8] dark:border-white/10">
                <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">مسافت</div>
                <div className="font-mono-num text-lg font-bold text-[#0B6E6E] dark:text-[#2DD4BF] mt-1">
                  {route.distanceMeters} <span className="text-[10px] font-normal">m</span>
                </div>
              </div>
              <div className="border-l border-[#E2E0D8] dark:border-white/10">
                <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">زمان پیاده</div>
                <div className="font-mono-num text-lg font-bold text-[#14181F] dark:text-white mt-1">
                  {route.walkMinutes} <span className="text-[10px] font-normal">min</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">گام تقریبی</div>
                <div className="font-mono-num text-lg font-bold text-[#14181F] dark:text-white mt-1">
                  {route.stepsCount}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#14181F] dark:text-white mb-4 flex items-center gap-2">
                <Footprints className="w-3.5 h-3.5 text-[#0B6E6E] dark:text-[#2DD4BF]" />
                <span>توالی گذر از معابر پردیس</span>
              </h3>
              <ol className="relative space-y-0 text-xs text-[#3A414D] dark:text-[#CBD2DC]">
                {route.instructions.map((step, i) => {
                  const isFirst = i === 0;
                  const isLast = i === route.instructions.length - 1;
                  return (
                    <li key={`${i}-${step}`} className="relative pr-7 pb-4 last:pb-0">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="absolute right-[7px] top-4 bottom-0 w-px bg-[#DFDDD4] dark:bg-white/15"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`absolute right-[3px] top-1 w-[9px] h-[9px] rotate-45 ${
                          isFirst
                            ? 'bg-[#0B6E6E] dark:bg-[#2DD4BF]'
                            : isLast
                            ? 'bg-[#9A3412] dark:bg-[#FB923C]'
                            : 'bg-white dark:bg-[#0D1117] border border-[#0B6E6E] dark:border-[#2DD4BF]'
                        }`}
                      />
                      <span
                        className={`leading-relaxed ${
                          isFirst || isLast ? 'font-bold text-[#14181F] dark:text-white' : ''
                        }`}
                      >
                        {step}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#5A6270] dark:text-[#8C95A3] text-center py-10">
            مسیر پیاده در شبکه معابر پیدا نشد.
          </p>
        )}
      </div>

      {route && (
        <div className="p-4 border-t border-[#ECEAE3] dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0B0F15]">
          <button
            type="button"
            onClick={onClear}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-[3px] border border-[#D8D5CB] dark:border-white/14 bg-white dark:bg-[#0F141B] text-[#14181F] dark:text-[#ECEEF2] hover:border-[#9A3412] hover:text-[#9A3412] dark:hover:border-[#FB923C] dark:hover:text-[#FB923C] cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاک کردن مسیر فعال</span>
          </button>
        </div>
      )}
    </aside>
  );
}
