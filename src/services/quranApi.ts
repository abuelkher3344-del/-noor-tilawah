import type {RichSurahData} from '../components/MushafReader';
import type {PrayerTimesPayload} from '../components/PrayerAndAdhanView';

export type MuezzinId = 'mulla' | 'mulla_old' | 'mulla_haram';

export const ADHAN_AUDIO_URLS: Record<MuezzinId, string> = {
  mulla:
    'https://archive.org/download/AzanAlharamAlmaki/AzanAlharamAlmaki_ali_mulla_01.mp3',
  mulla_old: 'https://archive.org/download/AzanAlHaram/AzanAlHaram.mp3',
  mulla_haram:
    'https://archive.org/download/2381435238435/%D8%A7%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%2023-8-1435%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B9%D9%84%D9%8A%20%D9%85%D9%84%D8%A7.mp3',
};

export function getAdhanUrl(muezzin: MuezzinId = 'mulla'): string {
  return ADHAN_AUDIO_URLS[muezzin] || ADHAN_AUDIO_URLS.mulla;
}

const SURAH_CACHE_PREFIX = 'noor-altilawah-surah-v1-';
const SURAH_CACHE_INDEX_KEY = 'noor-altilawah-surah-index-v1';
const MAX_CACHED_SURAHS = 8;
const PRAYER_CACHE_PREFIX = 'noor-altilawah-prayer-v1-';

const surahMemoryCache = new Map<number, RichSurahData>();

function readSurahLocalCache(surah: number): RichSurahData | null {
  try {
    const raw = localStorage.getItem(`${SURAH_CACHE_PREFIX}${surah}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RichSurahData;
    if (parsed && Array.isArray(parsed.ayahs) && parsed.ayahs.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

function writeSurahLocalCache(surah: number, data: RichSurahData): void {
  try {
    const rawIndex = localStorage.getItem(SURAH_CACHE_INDEX_KEY);
    let index: number[] = rawIndex ? (JSON.parse(rawIndex) as number[]) : [];
    if (!Array.isArray(index)) index = [];
    index = [surah, ...index.filter((n) => n !== surah)];

    while (index.length > MAX_CACHED_SURAHS) {
      const removed = index.pop();
      if (removed !== undefined) {
        localStorage.removeItem(`${SURAH_CACHE_PREFIX}${removed}`);
      }
    }

    localStorage.setItem(`${SURAH_CACHE_PREFIX}${surah}`, JSON.stringify(data));
    localStorage.setItem(SURAH_CACHE_INDEX_KEY, JSON.stringify(index));
  } catch {
    // ignore quota errors
  }
}

interface AlQuranEditionResponse {
  code: number;
  data?: Array<{
    number: number;
    name: string;
    revelationType: string;
    numberOfAyahs: number;
    ayahs: Array<{
      number: number;
      numberInSurah: number;
      juz: number;
      page: number;
      text: string;
    }>;
  }>;
}

interface AlQuranSingleEditionResponse {
  code: number;
  data?: {
    number: number;
    name: string;
    revelationType: string;
    numberOfAyahs: number;
    ayahs: Array<{
      number: number;
      numberInSurah: number;
      juz: number;
      page: number;
      text: string;
    }>;
  };
}

/**
 * Fetches a complete Surah directly from AlQuran.cloud public HTTPS API (CORS enabled)
 * with Uthmani text, Tajweed markup, Tafsir Al-Muyassar, and Tafsir Al-Jalalayn.
 * Uses in-memory + localStorage caching for instant repeat views and offline reading.
 */
export async function fetchSurahBundle(surahNum: number): Promise<RichSurahData> {
  const safeSurah = Math.min(114, Math.max(1, Math.floor(surahNum)));

  const mem = surahMemoryCache.get(safeSurah);
  if (mem) return mem;

  const localCached = readSurahLocalCache(safeSurah);

  try {
    const res = await fetch(
      `https://api.alquran.cloud/v1/surah/${safeSurah}/editions/quran-uthmani,quran-tajweed,ar.muyassar,ar.jalalayn`
    );
    if (!res.ok) {
      throw new Error('Quran editions API returned non-OK status');
    }

    const json = (await res.json()) as AlQuranEditionResponse;
    if (json.code !== 200 || !json.data || json.data.length < 4) {
      throw new Error('Incomplete Quran editions payload');
    }

    const [uthmani, tajweed, muyassar, jalalayn] = json.data;
    const bundle: RichSurahData = {
      number: uthmani.number,
      name: uthmani.name,
      revelationType: uthmani.revelationType,
      numberOfAyahs: uthmani.numberOfAyahs,
      ayahs: uthmani.ayahs.map((a, idx) => ({
        number: a.number,
        numberInSurah: a.numberInSurah,
        juz: a.juz,
        page: a.page,
        text: a.text.replace(/^\uFEFF/, ''),
        tajweedText: (tajweed.ayahs[idx]?.text || a.text).replace(/^\uFEFF/, ''),
        tafsirMuyassar: muyassar.ayahs[idx]?.text || '',
        tafsirJalalayn: jalalayn.ayahs[idx]?.text || '',
      })),
    };

    surahMemoryCache.set(safeSurah, bundle);
    writeSurahLocalCache(safeSurah, bundle);
    return bundle;
  } catch {
    if (localCached) {
      surahMemoryCache.set(safeSurah, localCached);
      return localCached;
    }

    // Secondary fallback: single Uthmani edition
    const fallbackRes = await fetch(
      `https://api.alquran.cloud/v1/surah/${safeSurah}/quran-uthmani`
    );
    if (!fallbackRes.ok) {
      throw new Error(
        'تعذر تحميل السورة الكريمة حالياً — تحقق من اتصالك بالإنترنت وحاول مجدداً.'
      );
    }
    const fallbackJson = (await fallbackRes.json()) as AlQuranSingleEditionResponse;
    if (fallbackJson.code !== 200 || !fallbackJson.data) {
      throw new Error('تعذر قراءة بيانات السورة الكريمة.');
    }

    const u = fallbackJson.data;
    const minimalBundle: RichSurahData = {
      number: u.number,
      name: u.name,
      revelationType: u.revelationType,
      numberOfAyahs: u.numberOfAyahs,
      ayahs: u.ayahs.map((a) => ({
        number: a.number,
        numberInSurah: a.numberInSurah,
        juz: a.juz,
        page: a.page,
        text: a.text.replace(/^\uFEFF/, ''),
        tajweedText: a.text.replace(/^\uFEFF/, ''),
        tafsirMuyassar: 'يتوفر التفسير الكامل عند استقرار الاتصال بالإنترنت.',
        tafsirJalalayn: 'يتوفر تفسير الجلالين عند استقرار الاتصال بالإنترنت.',
      })),
    };

    surahMemoryCache.set(safeSurah, minimalBundle);
    return minimalBundle;
  }
}

/* -------------------------------------------------------------------------- */
/*  Client-side Prayer Times (Direct AlAdhan HTTPS + Cache + Offline Math)    */
/* -------------------------------------------------------------------------- */

export interface FetchPrayerParams {
  lat?: number | null;
  lng?: number | null;
  city: string;
  country: string;
  method: number;
  fallbackLat: number;
  fallbackLng: number;
}

const METHOD_PARAMS: Record<
  number,
  {name: string; fajrAngle: number; ishaAngle?: number; ishaMinutes?: number}
> = {
  3: {name: 'رابطة العالم الإسلامي', fajrAngle: 18, ishaAngle: 17},
  4: {name: 'تقويم أم القرى (مكة المكرمة)', fajrAngle: 18.5, ishaMinutes: 90},
  5: {name: 'الهيئة المصرية العامة للمساحة', fajrAngle: 19.5, ishaAngle: 17.5},
  8: {name: 'منطقة الخليج والإمارات', fajrAngle: 19.5, ishaMinutes: 90},
  9: {name: 'الكويت', fajrAngle: 18, ishaAngle: 17.5},
  10: {name: 'قطر', fajrAngle: 18, ishaMinutes: 90},
  13: {name: 'رئاسة الشؤون الدينية التركية', fajrAngle: 18, ishaAngle: 17},
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function fixHour(h: number): number {
  let out = h % 24;
  if (out < 0) out += 24;
  return out;
}

function formatHour24(hoursFloat: number): string {
  const fixed = fixHour(hoursFloat + 0.5 / 60);
  const h = Math.floor(fixed);
  const m = Math.floor((fixed - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function computeOfflinePrayerTimes(
  lat: number,
  lng: number,
  methodId: number,
  date: Date
): PrayerTimesPayload {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Julian Date
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524.5;

  // Sun position (declination & equation of time)
  const d = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * d) % 360;
  const q = (280.459 + 0.98564736 * d) % 360;
  const L =
    (q + 1.915 * Math.sin(toRad(g)) + 0.02 * Math.sin(toRad(2 * g))) % 360;
  const e = 23.439 - 0.00000036 * d;
  const RA =
    toDeg(Math.atan2(Math.cos(toRad(e)) * Math.sin(toRad(L)), Math.cos(toRad(L)))) /
    15;
  const decl = toDeg(Math.asin(Math.sin(toRad(e)) * Math.sin(toRad(L))));
  let eqt = q / 15 - fixHour(RA);
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;

  const tzOffsetHours = -date.getTimezoneOffset() / 60;
  const dhuhr = fixHour(12 + tzOffsetHours - lng / 15 - eqt);

  const hourAngleFor = (angleDeg: number): number => {
    const cosVal =
      (-Math.sin(toRad(angleDeg)) -
        Math.sin(toRad(lat)) * Math.sin(toRad(decl))) /
      (Math.cos(toRad(lat)) * Math.cos(toRad(decl)));
    const clamped = Math.max(-1, Math.min(1, cosVal));
    return toDeg(Math.acos(clamped)) / 15;
  };

  const params = METHOD_PARAMS[methodId] || METHOD_PARAMS[4];
  const sunriseOffset = hourAngleFor(0.833);
  const fajr = dhuhr - hourAngleFor(params.fajrAngle);
  const sunrise = dhuhr - sunriseOffset;
  const maghrib = dhuhr + sunriseOffset;

  // Standard (Shafi'i/Maliki/Hanbali) Asr shadow factor = 1
  const asrAlt = toDeg(
    Math.atan(1 / (1 + Math.tan(toRad(Math.abs(lat - decl)))))
  );
  const asr = dhuhr + hourAngleFor(-asrAlt);

  const isha = params.ishaMinutes
    ? maghrib + params.ishaMinutes / 60
    : dhuhr + hourAngleFor(params.ishaAngle ?? 17.5);

  const imsak = fajr - 10 / 60;
  const nightSpan = fixHour(fajr - maghrib);
  const midnight = maghrib + nightSpan / 2;
  const lastThird = fajr - nightSpan / 3;

  // Client-side Hijri date via Intl API
  let hijriDay = '1';
  let hijriMonthAr = '';
  let hijriYear = '';
  let weekdayAr = '';
  try {
    const parts = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatToParts(date);
    weekdayAr = parts.find((p) => p.type === 'weekday')?.value || '';
    hijriDay = parts.find((p) => p.type === 'day')?.value || '1';
    hijriMonthAr = parts.find((p) => p.type === 'month')?.value || '';
    hijriYear = (parts.find((p) => p.type === 'year')?.value || '').replace(
      /[^\d٠-٩]/g,
      ''
    );
  } catch {
    // ignore Intl fallback
  }

  return {
    timings: {
      Fajr: formatHour24(fajr),
      Sunrise: formatHour24(sunrise),
      Dhuhr: formatHour24(dhuhr),
      Asr: formatHour24(asr),
      Maghrib: formatHour24(maghrib),
      Isha: formatHour24(isha),
      Imsak: formatHour24(imsak),
      Midnight: formatHour24(midnight),
      Lastthird: formatHour24(lastThird),
    },
    date: {
      readable: date.toDateString(),
      hijri: {
        date: `${hijriDay}-${hijriMonthAr}-${hijriYear}`,
        day: hijriDay,
        weekday: {ar: weekdayAr, en: ''},
        month: {number: 1, ar: hijriMonthAr, en: ''},
        year: hijriYear,
      },
      gregorian: {
        date: `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`,
        day: String(day),
        month: {number: month, en: ''},
        year: String(year),
      },
    },
    meta: {
      latitude: lat,
      longitude: lng,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      method: {id: methodId, name: params.name},
    },
  };
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Fetches Prayer Times & Hijri date directly from AlAdhan public HTTPS API (CORS enabled).
 * Falls back cleanly to today's localStorage cache or accurate client-side astronomical math.
 */
export async function fetchPrayerTimes(
  params: FetchPrayerParams
): Promise<PrayerTimesPayload> {
  const safeMethod = Math.min(15, Math.max(1, Math.floor(params.method || 4)));
  const hasGps =
    params.lat !== null &&
    params.lat !== undefined &&
    params.lng !== null &&
    params.lng !== undefined &&
    Number.isFinite(params.lat) &&
    Number.isFinite(params.lng) &&
    Math.abs(params.lat) <= 90 &&
    Math.abs(params.lng) <= 180;

  const cacheId = hasGps
    ? `gps_${params.lat!.toFixed(2)}_${params.lng!.toFixed(2)}_m${safeMethod}`
    : `city_${params.city}_${params.country}_m${safeMethod}`;
  const storageKey = `${PRAYER_CACHE_PREFIX}${cacheId}`;
  const today = getTodayKey();

  const upstreamUrl = hasGps
    ? `https://api.aladhan.com/v1/timings?latitude=${params.lat}&longitude=${params.lng}&method=${safeMethod}`
    : `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(params.city)}&country=${encodeURIComponent(params.country)}&method=${safeMethod}`;

  try {
    const res = await fetch(upstreamUrl);
    if (!res.ok) throw new Error('AlAdhan API unavailable');
    const json = (await res.json()) as {
      code: number;
      data?: PrayerTimesPayload;
    };
    if (json.code !== 200 || !json.data) {
      throw new Error('Invalid AlAdhan response');
    }
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({day: today, payload: json.data})
      );
    } catch {
      // ignore storage errors
    }
    return json.data;
  } catch {
    // 1. Try cached API response for today (or latest available)
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          day?: string;
          payload?: PrayerTimesPayload;
        };
        if (parsed.payload && parsed.day === today) {
          return parsed.payload;
        }
      }
    } catch {
      // ignore
    }

    // 2. Accurate on-device astronomical fallback (100% offline-capable)
    const lat = hasGps ? params.lat! : params.fallbackLat;
    const lng = hasGps ? params.lng! : params.fallbackLng;
    return computeOfflinePrayerTimes(lat, lng, safeMethod, new Date());
  }
}
