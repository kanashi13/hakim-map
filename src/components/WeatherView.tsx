import { HSU_CENTER } from '../data/campusLocations';
import {
  computeCampusComfortNote,
  computeSolarPosition,
  describeAqi,
  describeWeatherCode,
  getTehranHourFloat,
  windDirectionLabel,
} from '../services/weatherService';
import type { CampusWeatherBundle } from '../types/campus';
import {
  Cloud,
  CloudRain,
  CloudSnow,
  Droplets,
  Gauge,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';

interface WeatherViewProps {
  weather: CampusWeatherBundle | null;
  loading: boolean;
  onRefresh: () => void;
}

function WeatherIcon({ code, className = 'w-5 h-5' }: { code: number; className?: string }) {
  const { visual } = describeWeatherCode(code);
  if (visual === 'clear') return <Sun className={`${className} text-amber-500`} />;
  if (visual === 'rain') return <CloudRain className={`${className} text-sky-600 dark:text-sky-400`} />;
  if (visual === 'snow') return <CloudSnow className={`${className} text-cyan-500`} />;
  if (visual === 'dust') return <Wind className={`${className} text-amber-700 dark:text-amber-400`} />;
  return <Cloud className={`${className} text-[#5A6270] dark:text-[#8C95A3]`} />;
}

export function WeatherView({ weather, loading, onRefresh }: WeatherViewProps) {
  if (!weather) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center text-sm text-[#5A6270] dark:text-[#8C95A3]">
        در حال دریافت اطلاعات زنده هواشناسی و کیفیت هوای پردیس دانشگاه حکیم سبزواری...
      </div>
    );
  }

  const { current, hourly, daily, airQuality } = weather;
  const condition = describeWeatherCode(current.weatherCode);
  const aqiMeta = airQuality ? describeAqi(airQuality.europeanAqi) : null;
  const hourNow = getTehranHourFloat();
  const solarNow = computeSolarPosition(hourNow);
  const comfortNote = computeCampusComfortNote(
    current.temperature,
    current.windSpeed,
    airQuality?.europeanAqi
  );

  // Solar arc SVG position (6:00 sunrise -> 18:00 sunset heuristic mapped with real altitude)
  const dayProgress = Math.max(0, Math.min(1, (hourNow - 5.5) / 13));
  const arcAngle = Math.PI * (1 - dayProgress);
  const sunArcX = 110 + Math.cos(arcAngle) * 86;
  const sunArcY = 92 - Math.sin(arcAngle) * 68;
  const isDaytime = solarNow.altitudeDeg > -1;

  // Hourly SVG temperature & precipitation curve
  const temps = hourly.map((h) => h.temperature);
  const minT = Math.min(...temps) - 1.5;
  const maxT = Math.max(...temps) + 1.5;
  const spanT = Math.max(1, maxT - minT);
  const chartW = 920;
  const chartH = 200;
  const padX = 32;
  const padY = 26;
  const pts = hourly.map((h, i) => {
    const x = padX + (i / Math.max(1, hourly.length - 1)) * (chartW - padX * 2);
    const y = padY + (1 - (h.temperature - minT) / spanT) * (chartH - padY * 2);
    return { x, y, h };
  });
  const linePath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${chartH - padY} L ${pts[0].x.toFixed(1)} ${chartH - padY} Z`;

  // Weekly range bounds
  const weekMin = Math.min(...daily.map((d) => d.tempMin));
  const weekMax = Math.max(...daily.map((d) => d.tempMax));
  const weekSpan = Math.max(1, weekMax - weekMin);

  // Wind compass degree ticks
  const compassTicks = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 pb-20 space-y-8 animate-fade-up">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 border-b border-[#14181F]/12 dark:border-white/12 pb-7">
        <div>
          <p className="text-[11px] font-medium text-[#0B6E6E] dark:text-[#2DD4BF] flex items-center gap-2">
            <span>رصدخانه اقلیمی پردیس اصلی</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {HSU_CENTER.lat.toFixed(4)}°N, {HSU_CENTER.lng.toFixed(4)}°E
            </span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#14181F] dark:text-white mt-2 leading-tight [text-wrap:balance]">
            وضعیت زنده جوی، کیفیت هوا و مدار خورشید
          </h1>
          <p className="text-xs text-[#5A6270] dark:text-[#8C95A3] mt-2">
            {weather.source === 'open-meteo'
              ? 'دریافت زنده از Open-Meteo بر اساس مختصات واقعی دانشگاه حکیم سبزواری'
              : 'برآورد فصلی آفلاین (عدم دسترسی لحظه‌ای به سرور هواشناسی)'}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-[4px] border border-[#14181F] dark:border-[#2DD4BF] bg-[#14181F] dark:bg-[#2DD4BF] text-white dark:text-[#090C10] hover:bg-[#0B6E6E] hover:border-[#0B6E6E] dark:hover:bg-[#5EEAD4] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>به‌روزرسانی داده‌ها</span>
        </button>
      </header>

      {/* Primary Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Main Temperature & Solar Path Panel */}
        <section className="corner-ticks lg:col-span-8 rounded-[4px] border border-[#DFDDD4] dark:border-white/10 bg-white dark:bg-[#0F141B] p-6 sm:p-8 flex flex-col justify-between gap-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-[4px] border border-[#ECEAE3] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#090C10] flex items-center justify-center shrink-0">
                <WeatherIcon code={current.weatherCode} className="w-9 h-9" />
              </div>
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-6xl font-semibold text-[#14181F] dark:text-white tracking-tighter leading-none">
                    {current.temperature}°
                  </span>
                  <span className="text-sm text-[#5A6270] dark:text-[#8C95A3]">سانتی‌گراد</span>
                </div>
                <div className="text-sm font-semibold text-[#14181F] dark:text-[#ECEEF2] mt-2 flex items-center gap-2">
                  <span>{condition.label}</span>
                  <span aria-hidden="true" className="text-[#8C95A3]">·</span>
                  <span className="text-xs font-normal text-[#5A6270] dark:text-[#8C95A3]">
                    دمای حسی <span className="font-mono-num font-medium">{current.feelsLike}°C</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Precision SVG Solar Arc Tracker */}
            <div className="w-full md:w-[225px] shrink-0 border border-[#ECEAE3] dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#090C10] rounded-[3px] p-3">
              <svg viewBox="0 0 220 112" className="w-full h-auto" aria-label="مدار لحظه‌ای خورشید">
                {/* Horizon baseline */}
                <line
                  x1="14"
                  y1="92"
                  x2="206"
                  y2="92"
                  stroke="currentColor"
                  className="text-[#D8D5CB] dark:text-white/20"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                {/* Sky trajectory arc */}
                <path
                  d="M 24 92 A 86 68 0 0 1 196 92"
                  fill="none"
                  stroke="currentColor"
                  className="text-[#CBD2DC] dark:text-white/15"
                  strokeWidth="1.5"
                />
                {/* Active elapsed arc */}
                {isDaytime && (
                  <path
                    d={`M 24 92 A 86 68 0 0 1 ${sunArcX.toFixed(1)} ${sunArcY.toFixed(1)}`}
                    fill="none"
                    stroke="#0B6E6E"
                    strokeWidth="2"
                  />
                )}
                {/* Live sun marker */}
                <circle
                  cx={isDaytime ? sunArcX : 110}
                  cy={isDaytime ? sunArcY : 92}
                  r="6"
                  fill={isDaytime ? '#D97706' : '#64748B'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text x="24" y="106" textAnchor="middle" fontSize="9.5" className="fill-[#5A6270] dark:fill-[#8C95A3] font-mono">
                  {daily[0]?.sunrise ?? '06:00'}
                </text>
                <text x="196" y="106" textAnchor="middle" fontSize="9.5" className="fill-[#5A6270] dark:fill-[#8C95A3] font-mono">
                  {daily[0]?.sunset ?? '18:00'}
                </text>
                <text x="110" y="14" textAnchor="middle" fontSize="10" className="fill-[#14181F] dark:fill-[#ECEEF2] font-mono">
                  ALT {solarNow.altitudeDeg.toFixed(1)}° · AZ {solarNow.azimuthDeg.toFixed(0)}°
                </text>
              </svg>
            </div>
          </div>

          <p className="text-[13px] text-[#3A414D] dark:text-[#CBD2DC] leading-7 pt-5 border-t border-[#ECEAE3] dark:border-white/[0.07]">
            {comfortNote}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-5 border-t border-[#ECEAE3] dark:border-white/[0.07]">
            <div>
              <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5" />
                <span>رطوبت نسبی</span>
              </div>
              <div className="font-mono-num text-xl font-semibold text-[#14181F] dark:text-white mt-1.5">
                {current.humidity}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5" />
                <span>سرعت باد</span>
              </div>
              <div className="font-mono-num text-xl font-semibold text-[#14181F] dark:text-white mt-1.5">
                {current.windSpeed} <span className="text-xs font-normal text-[#8C95A3]">km/h</span>
              </div>
              <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">
                {windDirectionLabel(current.windDirection)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                <span>فشار هوا</span>
              </div>
              <div className="font-mono-num text-xl font-semibold text-[#14181F] dark:text-white mt-1.5">
                {current.pressure} <span className="text-xs font-normal text-[#8C95A3]">hPa</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5" />
                <span>شاخص فرابنفش</span>
              </div>
              <div className="font-mono-num text-xl font-semibold text-[#14181F] dark:text-white mt-1.5">
                {current.uvIndex}
              </div>
              <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3]">
                دید افقی <span className="font-mono-num">{current.visibility} km</span>
              </div>
            </div>
          </div>
        </section>

        {/* Air Quality & Precision Wind Compass Rose */}
        <section className="corner-ticks lg:col-span-4 rounded-[4px] border border-[#DFDDD4] dark:border-white/10 bg-white dark:bg-[#0F141B] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#14181F] dark:text-white">
                کیفیت هوا و آلاینده‌ها
              </h2>
              <span className="font-mono-num text-[11px] text-[#8C95A3]">AQI · EU</span>
            </div>

            {airQuality && aqiMeta ? (
              <div className="mt-4">
                <div className="flex items-baseline gap-3">
                  <span
                    className="font-mono-num text-5xl font-semibold leading-none"
                    style={{ color: aqiMeta.color }}
                  >
                    {airQuality.europeanAqi}
                  </span>
                  <span className="text-sm font-bold text-[#14181F] dark:text-white">
                    {aqiMeta.label}
                  </span>
                </div>
                <div className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] mt-1.5">
                  شاخص آمریکا (US AQI):{' '}
                  <span className="font-mono-num font-medium">{airQuality.usAqi}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-5 gap-y-3 mt-5 pt-4 border-t border-[#ECEAE3] dark:border-white/[0.07] text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6270] dark:text-[#8C95A3]">PM2.5</span>
                    <span className="font-mono-num font-semibold">{airQuality.pm25} µg</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6270] dark:text-[#8C95A3]">PM10</span>
                    <span className="font-mono-num font-semibold">{airQuality.pm10} µg</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6270] dark:text-[#8C95A3]">گردوخاک</span>
                    <span className="font-mono-num font-semibold">{airQuality.dust} µg</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6270] dark:text-[#8C95A3]">NO₂</span>
                    <span className="font-mono-num font-semibold">{airQuality.nitrogenDioxide} µg</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#5A6270] dark:text-[#8C95A3] mt-3 leading-6">
                داده‌های لحظه‌ای آلاینده‌ها در حالت آفلاین در دسترس نیست.
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-[#ECEAE3] dark:border-white/[0.07] flex items-center justify-between gap-4">
            <div className="space-y-1.5 text-xs">
              <div className="text-[#5A6270] dark:text-[#8C95A3]">جهت و پوشش ابر</div>
              <div className="font-mono-num text-[#14181F] dark:text-[#ECEEF2] font-semibold">
                {current.windDirection}° · ابر {current.cloudCover}%
              </div>
              {daily[0] && (
                <div className="flex items-center gap-3 text-[11px] text-[#5A6270] dark:text-[#8C95A3] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                    <span className="font-mono-num">{daily[0].sunrise}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Sunset className="w-3.5 h-3.5 text-orange-500" />
                    <span className="font-mono-num">{daily[0].sunset}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Precision Degree-Tick Wind Compass Rose */}
            <svg viewBox="0 0 88 88" className="w-20 h-20 shrink-0" aria-label="قطب‌نمای باد">
              <circle
                cx="44"
                cy="44"
                r="38"
                fill="none"
                stroke="currentColor"
                className="text-[#E2E0D8] dark:text-white/15"
                strokeWidth="1"
              />
              {compassTicks.map((deg) => {
                const rad = ((deg - 90) * Math.PI) / 180;
                const major = deg % 90 === 0;
                const r1 = major ? 31 : 34;
                const r2 = 38;
                return (
                  <line
                    key={deg}
                    x1={(44 + Math.cos(rad) * r1).toFixed(1)}
                    y1={(44 + Math.sin(rad) * r1).toFixed(1)}
                    x2={(44 + Math.cos(rad) * r2).toFixed(1)}
                    y2={(44 + Math.sin(rad) * r2).toFixed(1)}
                    stroke="currentColor"
                    className={major ? 'text-[#0B6E6E] dark:text-[#2DD4BF]' : 'text-[#CBD2DC] dark:text-white/20'}
                    strokeWidth={major ? 1.8 : 1}
                  />
                );
              })}
              <text x="44" y="21" textAnchor="middle" fontSize="8" fontWeight="700" className="fill-[#14181F] dark:fill-[#ECEEF2] font-mono">N</text>
              <text x="69" y="47" textAnchor="middle" fontSize="7.5" className="fill-[#5A6270] dark:fill-[#8C95A3] font-mono">E</text>
              <text x="44" y="72" textAnchor="middle" fontSize="7.5" className="fill-[#5A6270] dark:fill-[#8C95A3] font-mono">S</text>
              <text x="19" y="47" textAnchor="middle" fontSize="7.5" className="fill-[#5A6270] dark:fill-[#8C95A3] font-mono">W</text>
              <g transform={`rotate(${current.windDirection} 44 44)`}>
                <polygon points="44,18 39,47 44,41 49,47" fill="#0B6E6E" />
                <polygon points="44,64 41,45 44,41 47,45" fill="#9A3412" opacity="0.6" />
              </g>
              <circle cx="44" cy="44" r="2.5" fill="#FFFFFF" stroke="#14181F" strokeWidth="1" />
            </svg>
          </div>
        </section>
      </div>

      {/* 24-Hour Temperature Curve & Precipitation Bars */}
      <section className="rounded-[4px] border border-[#DFDDD4] dark:border-white/10 bg-white dark:bg-[#0F141B] p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-sm font-bold text-[#14181F] dark:text-white">
              منحنی ۲۴ ساعت آینده دما و احتمال بارش
            </h2>
            <p className="text-[11px] text-[#5A6270] dark:text-[#8C95A3] mt-0.5">
              ساعت محلی تهران / سبزوار
            </p>
          </div>
          <div className="font-mono-num text-[11px] text-[#5A6270] dark:text-[#8C95A3]">
            MIN {Math.round(Math.min(...temps))}° · MAX {Math.round(Math.max(...temps))}°
          </div>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <svg
            viewBox={`0 0 ${chartW} ${chartH + 42}`}
            className="w-full min-w-[680px] h-auto"
          >
            <defs>
              <linearGradient id="hsuTempFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0B6E6E" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0B6E6E" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {/* Horizontal hairline grid guides */}
            {[0, 0.33, 0.66, 1].map((t) => {
              const gy = padY + t * (chartH - padY * 2);
              return (
                <line
                  key={t}
                  x1={padX}
                  y1={gy}
                  x2={chartW - padX}
                  y2={gy}
                  stroke="currentColor"
                  className="text-[#ECEAE3] dark:text-white/[0.06]"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
              );
            })}
            {/* Precipitation micro-bars */}
            {pts.map((p) => {
              const bh = Math.max(0, (p.h.precipitationProbability / 100) * 32);
              return bh > 0 ? (
                <rect
                  key={`bar-${p.h.time}`}
                  x={p.x - 4}
                  y={chartH - padY - bh}
                  width="8"
                  height={bh}
                  fill="#0284C7"
                  opacity="0.25"
                />
              ) : null;
            })}
            <path d={areaPath} fill="url(#hsuTempFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#0B6E6E"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {pts.map((p, i) => {
              const showLabel = i % 3 === 0 || i === pts.length - 1;
              return (
                <g key={p.h.time}>
                  {showLabel && (
                    <>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="3.5"
                        fill="#0B6E6E"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={p.x}
                        y={p.y - 10}
                        textAnchor="middle"
                        fontSize="11"
                        className="fill-[#14181F] dark:fill-[#ECEEF2] font-mono font-semibold"
                      >
                        {Math.round(p.h.temperature)}°
                      </text>
                      <text
                        x={p.x}
                        y={chartH + 4}
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-[#5A6270] dark:fill-[#8C95A3] font-mono"
                      >
                        {p.h.hourLabel}
                      </text>
                      {p.h.precipitationProbability > 0 && (
                        <text
                          x={p.x}
                          y={chartH + 20}
                          textAnchor="middle"
                          fontSize="9.5"
                          className="fill-sky-600 dark:fill-sky-400 font-mono"
                        >
                          {p.h.precipitationProbability}%
                        </text>
                      )}
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 7-Day Forecast Ledger */}
      <section className="rounded-[4px] border border-[#DFDDD4] dark:border-white/10 bg-white dark:bg-[#0F141B] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECEAE3] dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0B0F15] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#14181F] dark:text-white">
            پیش‌بینی ۷ روز آینده پردیس
          </h2>
          <span className="font-mono-num text-[11px] text-[#8C95A3]">
            7-DAY OUTLOOK
          </span>
        </div>
        <div className="divide-y divide-[#ECEAE3] dark:divide-white/[0.07]">
          {daily.map((d) => {
            const leftPct = ((d.tempMin - weekMin) / weekSpan) * 100;
            const widthPct = Math.max(8, ((d.tempMax - d.tempMin) / weekSpan) * 100);
            const meta = describeWeatherCode(d.weatherCode);
            return (
              <div
                key={d.date}
                className="px-6 py-4 grid grid-cols-12 items-center gap-3 text-sm hover:bg-[#FAF9F6] dark:hover:bg-white/[0.02] transition-colors"
              >
                <div className="col-span-3 sm:col-span-2 font-bold text-[#14181F] dark:text-white">
                  {d.dayName}
                </div>
                <div className="col-span-4 sm:col-span-3 flex items-center gap-2 text-xs text-[#5A6270] dark:text-[#9CA3AF]">
                  <WeatherIcon code={d.weatherCode} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{meta.label}</span>
                </div>
                <div className="col-span-5 sm:col-span-5 flex items-center gap-3">
                  <span className="font-mono-num text-xs text-[#8C95A3] w-7 text-left">
                    {d.tempMin}°
                  </span>
                  <div className="relative flex-1 h-[3px] bg-[#E2E0D8] dark:bg-white/10">
                    <div
                      className="absolute top-0 bottom-0 bg-gradient-to-l from-[#D97706] via-[#0B6E6E] to-[#0284C7]"
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#14181F] dark:text-white w-7">
                    {d.tempMax}°
                  </span>
                </div>
                <div className="hidden sm:flex col-span-2 justify-end gap-3 text-xs text-[#5A6270] dark:text-[#8C95A3]">
                  <span className="font-mono-num text-sky-600 dark:text-sky-400">
                    {d.precipitationProbabilityMax}%
                  </span>
                  <span className="font-mono-num">{d.windSpeedMax} km/h</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
