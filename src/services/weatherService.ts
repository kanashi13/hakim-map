import { HSU_CENTER } from '../data/campusLocations';
import type {
  AirQualityData,
  CampusWeatherBundle,
  SolarPosition,
  WeatherDaily,
  WeatherHourly,
} from '../types/campus';

const PERSIAN_WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
  'شنبه',
];

export function describeWeatherCode(code: number): {
  label: string;
  visual: 'clear' | 'cloudy' | 'rain' | 'snow' | 'dust';
} {
  if (code === 0) return { label: 'صاف و آفتابی', visual: 'clear' };
  if (code === 1) return { label: 'عمدتاً صاف', visual: 'clear' };
  if (code === 2) return { label: 'نیمه‌ابری', visual: 'cloudy' };
  if (code === 3) return { label: 'ابری کامل', visual: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'مه و غبار محلی', visual: 'dust' };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'نم‌نم باران', visual: 'rain' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { label: 'بارش باران', visual: 'rain' };
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { label: 'بارش برف', visual: 'snow' };
  if ([95, 96, 99].includes(code)) return { label: 'رعدوبرق و رگبار', visual: 'rain' };
  return { label: 'نیمه‌ابری', visual: 'cloudy' };
}

export function windDirectionLabel(deg: number): string {
  const dirs = ['شمال', 'شمال‌شرق', 'شرق', 'جنوب‌شرق', 'جنوب', 'جنوب‌غرب', 'غرب', 'شمال‌غرب'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

export function describeAqi(aqi: number): { label: string; color: string } {
  if (aqi <= 20) return { label: 'پاک و عالی', color: '#15803d' };
  if (aqi <= 40) return { label: 'قابل قبول', color: '#0d7377' };
  if (aqi <= 60) return { label: 'متوسط', color: '#b45309' };
  if (aqi <= 80) return { label: 'ناسالم برای گروه‌های حساس', color: '#c2410c' };
  return { label: 'ناسالم', color: '#b91c1c' };
}

export function computeCampusComfortNote(
  temp: number,
  windSpeed: number,
  aqi?: number | null
): string {
  if (aqi && aqi > 60) {
    return 'توصیه می‌شود در تردد بین دانشکده‌ها و فعالیت‌های ورزشی روباز احتیاط شود.';
  }
  if (temp >= 34) {
    return 'دمای بالا در محوطه باز؛ مسیرهای سایه‌دار و دسترسی به آب‌سردکن دانشکده‌ها پیشنهاد می‌شود.';
  }
  if (temp <= 4) {
    return 'هوای سرد دامنه‌های شمالی سبزوار؛ پوشش گرم برای پیاده‌روی در محور شمالی پردیس ضروری است.';
  }
  if (windSpeed >= 28) {
    return 'وزش باد قابل توجه در پردیس؛ امکان خیزش گردوخاک سبک در زمین‌های ورزشی و بوستان شمالی.';
  }
  return 'شرایط جوی مناسب برای پیاده‌روی بین دانشکده‌ها، کلاس‌های میدانی و فعالیت در صحن مرکزی.';
}

/**
 * Astronomical solar position calculation for Hakim Sabzevari University (36.3015°N, 57.6814°E, UTC+3:30)
 */
export function computeSolarPosition(hourFloat: number, dayOfYear?: number): SolarPosition {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const doy =
    dayOfYear ??
    Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  const latRad = (HSU_CENTER.lat * Math.PI) / 180;
  // Approximate solar declination
  const declDeg = -23.44 * Math.cos(((2 * Math.PI) / 365) * (doy + 10));
  const declRad = (declDeg * Math.PI) / 180;

  // Sabzevar solar offset relative to IRST (52.5°E meridian) ≈ +20.7 minutes ahead
  const solarHour = hourFloat + (HSU_CENTER.lng - 52.5) / 15;
  const hourAngleDeg = (solarHour - 12) * 15;
  const haRad = (hourAngleDeg * Math.PI) / 180;

  const sinAlt =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(haRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altitudeDeg = (altRad * 180) / Math.PI;

  const cosAz =
    (Math.sin(declRad) - Math.sin(latRad) * sinAlt) /
    (Math.cos(latRad) * Math.cos(altRad) + 1e-6);
  let azRad = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(haRad) > 0) azRad = 2 * Math.PI - azRad;
  const azimuthDeg = (azRad * 180) / Math.PI;

  const radius = 160;
  const elev = Math.max(0.06, Math.sin(altRad));
  const horiz = Math.cos(altRad) * radius;
  const sunX = Math.sin(azRad) * horiz;
  const sunZ = -Math.cos(azRad) * horiz;
  const sunY = elev * radius;

  return {
    altitudeDeg,
    azimuthDeg,
    isDaylight: altitudeDeg > -3,
    sunX,
    sunY,
    sunZ,
  };
}

export function getTehranHourFloat(): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 12);
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    return h + m / 60;
  } catch {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }
}

export async function fetchCampusWeather(): Promise<CampusWeatherBundle> {
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${HSU_CENTER.lat}&longitude=${HSU_CENTER.lng}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,cloud_cover,wind_speed_10m,visibility,uv_index` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=Asia%2FTehran&forecast_days=7`;

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${HSU_CENTER.lat}&longitude=${HSU_CENTER.lng}` +
    `&current=european_aqi,us_aqi,pm10,pm2_5,dust,nitrogen_dioxide,ozone&timezone=Asia%2FTehran`;

  try {
    const [weatherRes, aqRes] = await Promise.allSettled([
      fetch(weatherUrl),
      fetch(aqUrl),
    ]);

    if (weatherRes.status !== 'fulfilled' || !weatherRes.value.ok) {
      throw new Error('Weather API unavailable');
    }

    const wData = await weatherRes.value.json();
    const cur = wData.current;

    const currentHourIso: string = cur.time?.slice(0, 13) ?? '';
    const startIdx = Math.max(
      0,
      (wData.hourly.time as string[]).findIndex((t) => t.startsWith(currentHourIso))
    );

    const hourly: WeatherHourly[] = [];
    for (let i = startIdx; i < Math.min(startIdx + 24, wData.hourly.time.length); i++) {
      const t = wData.hourly.time[i] as string;
      hourly.push({
        time: t,
        hourLabel: t.slice(11, 16),
        temperature: Math.round(wData.hourly.temperature_2m[i] * 10) / 10,
        precipitationProbability: wData.hourly.precipitation_probability[i] ?? 0,
        windSpeed: Math.round(wData.hourly.wind_speed_10m[i] ?? 0),
        weatherCode: wData.hourly.weather_code[i] ?? 0,
        cloudCover: wData.hourly.cloud_cover[i] ?? 0,
      });
    }

    const daily: WeatherDaily[] = (wData.daily.time as string[]).map((dStr, idx) => {
      const dt = new Date(`${dStr}T12:00:00Z`);
      const dayName = idx === 0 ? 'امروز' : idx === 1 ? 'فردا' : PERSIAN_WEEKDAYS[dt.getUTCDay()];
      return {
        date: dStr,
        dayName,
        tempMax: Math.round(wData.daily.temperature_2m_max[idx]),
        tempMin: Math.round(wData.daily.temperature_2m_min[idx]),
        precipitationProbabilityMax: wData.daily.precipitation_probability_max[idx] ?? 0,
        windSpeedMax: Math.round(wData.daily.wind_speed_10m_max[idx] ?? 0),
        weatherCode: wData.daily.weather_code[idx] ?? 0,
        sunrise: (wData.daily.sunrise[idx] as string)?.slice(11, 16) ?? '06:00',
        sunset: (wData.daily.sunset[idx] as string)?.slice(11, 16) ?? '18:00',
        uvIndexMax: Math.round((wData.daily.uv_index_max[idx] ?? 0) * 10) / 10,
      };
    });

    let airQuality: AirQualityData | null = null;
    if (aqRes.status === 'fulfilled' && aqRes.value.ok) {
      const aqJson = await aqRes.value.json();
      if (aqJson.current) {
        airQuality = {
          europeanAqi: Math.round(aqJson.current.european_aqi ?? 0),
          usAqi: Math.round(aqJson.current.us_aqi ?? 0),
          pm25: Math.round((aqJson.current.pm2_5 ?? 0) * 10) / 10,
          pm10: Math.round((aqJson.current.pm10 ?? 0) * 10) / 10,
          dust: Math.round((aqJson.current.dust ?? 0) * 10) / 10,
          nitrogenDioxide: Math.round((aqJson.current.nitrogen_dioxide ?? 0) * 10) / 10,
          ozone: Math.round((aqJson.current.ozone ?? 0) * 10) / 10,
          time: aqJson.current.time ?? cur.time,
        };
      }
    }

    return {
      current: {
        temperature: Math.round(cur.temperature_2m * 10) / 10,
        feelsLike: Math.round(cur.apparent_temperature * 10) / 10,
        humidity: Math.round(cur.relative_humidity_2m),
        windSpeed: Math.round(cur.wind_speed_10m),
        windDirection: Math.round(cur.wind_direction_10m ?? 0),
        windGusts: Math.round(cur.wind_gusts_10m ?? 0),
        pressure: Math.round(cur.surface_pressure ?? 905),
        cloudCover: Math.round(cur.cloud_cover ?? 0),
        precipitation: cur.precipitation ?? 0,
        uvIndex: Math.round((wData.hourly.uv_index?.[startIdx] ?? 0) * 10) / 10,
        visibility: Math.round((wData.hourly.visibility?.[startIdx] ?? 10000) / 1000),
        weatherCode: cur.weather_code ?? 0,
        isDay: cur.is_day === 1,
        time: cur.time,
      },
      hourly,
      daily,
      airQuality,
      fetchedAt: new Date().toISOString(),
      source: 'open-meteo',
    };
  } catch {
    // Graceful offline seasonal estimate for Sabzevar clearly marked with source: 'fallback'
    const nowHour = Math.floor(getTehranHourFloat());
    const baseTemp = 12;
    const hourly: WeatherHourly[] = Array.from({ length: 24 }, (_, idx) => {
      const h = (nowHour + idx) % 24;
      return {
        time: `2026-01-01T${String(h).padStart(2, '0')}:00`,
        hourLabel: `${String(h).padStart(2, '0')}:00`,
        temperature: Math.round((baseTemp + Math.sin(((h - 8) / 24) * Math.PI * 2) * 5) * 10) / 10,
        precipitationProbability: h > 14 && h < 20 ? 15 : 5,
        windSpeed: 10 + (idx % 4) * 2,
        weatherCode: h > 6 && h < 18 ? 1 : 0,
        cloudCover: 20,
      };
    });
    const daily: WeatherDaily[] = Array.from({ length: 7 }, (_, i) => ({
      date: `روز ${i + 1}`,
      dayName: i === 0 ? 'امروز' : i === 1 ? 'فردا' : PERSIAN_WEEKDAYS[(new Date().getDay() + i) % 7],
      tempMax: 16 + (i % 3) - 1,
      tempMin: 4 + (i % 2),
      precipitationProbabilityMax: i === 3 ? 25 : 10,
      windSpeedMax: 18,
      weatherCode: i === 3 ? 2 : 0,
      sunrise: '06:32',
      sunset: '17:04',
      uvIndexMax: 4.5,
    }));
    return {
      current: {
        temperature: baseTemp,
        feelsLike: baseTemp - 1,
        humidity: 36,
        windSpeed: 12,
        windDirection: 315,
        windGusts: 20,
        pressure: 904,
        cloudCover: 18,
        precipitation: 0,
        uvIndex: 3.2,
        visibility: 10,
        weatherCode: 1,
        isDay: nowHour >= 6 && nowHour < 18,
        time: new Date().toISOString(),
      },
      hourly,
      daily,
      airQuality: null,
      fetchedAt: new Date().toISOString(),
      source: 'fallback',
    };
  }
}
