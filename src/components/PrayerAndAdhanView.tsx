import {
  Bell,
  BellOff,
  Compass,
  MapPin,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {CityOption} from '../data/islamicContent';
import {
  ARAB_CITIES,
  CALCULATION_METHODS,
  calculateQiblaBearing,
} from '../data/islamicContent';
import type {MuezzinId} from '../services/quranApi';
import {getAdhanUrl} from '../services/quranApi';
import {toArabicDigits} from '../utils/arabic';

export interface PrayerTimesPayload {
  timings: Record<string, string>;
  date: {
    readable: string;
    hijri: {
      date: string;
      day: string;
      weekday: {ar: string; en: string};
      month: {number: number; ar: string; en: string};
      year: string;
    };
    gregorian: {
      date: string;
      day: string;
      month: {number: number; en: string};
      year: string;
    };
  };
  meta: {
    latitude: number;
    longitude: number;
    timezone: string;
    method: {id: number; name: string};
  };
}

interface PrayerAndAdhanViewProps {
  prayerData: PrayerTimesPayload | null;
  loading: boolean;
  selectedCity: CityOption;
  onSelectCity: (city: CityOption) => void;
  methodId: number;
  onSelectMethod: (id: number) => void;
  onRequestGPS: () => void;
  gpsLabel: string | null;
  autoAdhanEnabled: boolean;
  onToggleAutoAdhan: () => void;
  now: Date;
}

const PRAYER_LIST = [
  {key: 'Fajr', name: 'الفجر', note: 'بداية وقت الصبح'},
  {key: 'Sunrise', name: 'الشروق', note: 'وقت الضحى بعده بـ 15 دقيقة'},
  {key: 'Dhuhr', name: 'الظهر', note: 'زوال الشمس'},
  {key: 'Asr', name: 'العصر', note: 'صلاة الوسطى'},
  {key: 'Maghrib', name: 'المغرب', note: 'غروب الشمس'},
  {key: 'Isha', name: 'العشاء', note: 'خاتمة الصلوات المكتوبة'},
];

function cleanTime(raw?: string): string {
  if (!raw) return '--:--';
  return raw.split(' ')[0];
}

function toArabic12h(hhmm: string): string {
  const parts = cleanTime(hhmm).split(':').map(Number);
  if (parts.length < 2 || parts.some(Number.isNaN)) return '--:--';
  const [h, m] = parts;
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(String(h12).padStart(2, '0'))}:${toArabicDigits(String(m).padStart(2, '0'))} ${period}`;
}

export function computeNextPrayer(
  timings: Record<string, string> | undefined,
  now: Date
): {name: string; key: string; timeStr: string; remainingText: string} {
  if (!timings) {
    return {name: 'الفجر', key: 'Fajr', timeStr: '--:--', remainingText: 'جاري الحساب...'};
  }
  const ordered = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const names: Record<string, string> = {
    Fajr: 'الفجر',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء',
  };
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  for (const key of ordered) {
    const [h, m] = cleanTime(timings[key]).split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) continue;
    const pSec = h * 3600 + m * 60;
    if (pSec > nowSec) {
      const diff = pSec - nowSec;
      const dh = Math.floor(diff / 3600);
      const dm = Math.floor((diff % 3600) / 60);
      const ds = diff % 60;
      return {
        name: names[key],
        key,
        timeStr: toArabic12h(timings[key]),
        remainingText: `${toArabicDigits(String(dh).padStart(2, '0'))}:${toArabicDigits(String(dm).padStart(2, '0'))}:${toArabicDigits(String(ds).padStart(2, '0'))}`,
      };
    }
  }

  // Otherwise next prayer is tomorrow's Fajr
  const [fh, fm] = cleanTime(timings.Fajr).split(':').map(Number);
  const diff = 24 * 3600 - nowSec + (fh || 5) * 3600 + (fm || 0) * 60;
  const dh = Math.floor(diff / 3600);
  const dm = Math.floor((diff % 3600) / 60);
  const ds = diff % 60;
  return {
    name: 'الفجر',
    key: 'Fajr',
    timeStr: toArabic12h(timings.Fajr),
    remainingText: `${toArabicDigits(String(dh).padStart(2, '0'))}:${toArabicDigits(String(dm).padStart(2, '0'))}:${toArabicDigits(String(ds).padStart(2, '0'))}`,
  };
}

export function PrayerAndAdhanView({
  prayerData,
  loading,
  selectedCity,
  onSelectCity,
  methodId,
  onSelectMethod,
  onRequestGPS,
  gpsLabel,
  autoAdhanEnabled,
  onToggleAutoAdhan,
  now,
}: PrayerAndAdhanViewProps) {
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const loadedMuezzinRef = useRef<MuezzinId | null>(null);
  const [muezzin, setMuezzin] = useState<MuezzinId>('mulla');
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanProgress, setAdhanProgress] = useState(0);
  const [adhanDuration, setAdhanDuration] = useState(0);
  const [adhanError, setAdhanError] = useState<string | null>(null);

  const nextPrayer = useMemo(
    () => computeNextPrayer(prayerData?.timings, now),
    [prayerData?.timings, now]
  );

  const qiblaBearing = useMemo(() => {
    const lat = prayerData?.meta?.latitude ?? selectedCity.lat;
    const lng = prayerData?.meta?.longitude ?? selectedCity.lng;
    return calculateQiblaBearing(lat, lng);
  }, [prayerData?.meta, selectedCity]);

  const arabicTime = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-nu-arab', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(now);
    } catch {
      return now.toLocaleTimeString('ar-EG');
    }
  }, [now]);

  const gregorianArabic = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now);
    } catch {
      return now.toDateString();
    }
  }, [now]);

  const hijriDisplay = useMemo(() => {
    if (prayerData?.date?.hijri?.month?.ar) {
      const h = prayerData.date.hijri;
      return `${h.weekday.ar}، ${toArabicDigits(h.day)} ${h.month.ar} ${toArabicDigits(h.year)} هـ`;
    }
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now);
    } catch {
      return 'التقويم الهجري';
    }
  }, [prayerData?.date?.hijri, now]);

  useEffect(() => {
    const a = adhanAudioRef.current;
    if (!a) return;
    const onTime = () => {
      setAdhanProgress(a.currentTime);
      setAdhanDuration(Number.isFinite(a.duration) ? a.duration : 0);
    };
    const onEnded = () => {
      setAdhanPlaying(false);
      setAdhanProgress(0);
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnded);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnded);
    };
  }, []);

  const toggleAdhan = () => {
    const a = adhanAudioRef.current;
    if (!a) return;
    setAdhanError(null);
    if (adhanPlaying) {
      a.pause();
      setAdhanPlaying(false);
    } else {
      const src = getAdhanUrl(muezzin);
      if (loadedMuezzinRef.current !== muezzin || !a.src) {
        a.src = src;
        loadedMuezzinRef.current = muezzin;
      }
      a.play()
        .then(() => setAdhanPlaying(true))
        .catch(() => {
          setAdhanError('تعذر تشغيل الأذان حالياً — جرب التبديل بين أصوات الأذان.');
          setAdhanPlaying(false);
        });
    }
  };

  const switchMuezzin = (next: MuezzinId) => {
    setMuezzin(next);
    setAdhanError(null);
    const a = adhanAudioRef.current;
    if (a) {
      a.pause();
      a.src = getAdhanUrl(next);
      loadedMuezzinRef.current = next;
      setAdhanProgress(0);
      setAdhanDuration(0);
      if (adhanPlaying) {
        a.play().catch(() => setAdhanPlaying(false));
      }
    }
  };

  const formatDuration = (sec: number): string => {
    if (!Number.isFinite(sec) || sec <= 0) return '٠٠:٠٠';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${toArabicDigits(String(m).padStart(2, '0'))}:${toArabicDigits(String(s).padStart(2, '0'))}`;
  };

  return (
    <div className="space-y-8">
      <audio ref={adhanAudioRef} preload="none" />

      {/* Hero Live Clock, Hijri/Gregorian Calendar & Next Prayer Countdown */}
      <div className="rounded-2xl bg-[#0F5132] text-white p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-100/90">
              <MapPin className="h-3.5 w-3.5 text-[#F3D283]" />
              <span>{gpsLabel || `${selectedCity.nameAr}، ${selectedCity.countryAr}`}</span>
              <span aria-hidden="true">·</span>
              <span>{prayerData?.meta?.method?.name || 'تقويم أم القرى'}</span>
            </div>

            <div className="font-display text-5xl sm:text-6xl font-bold tracking-tight tabular-nums">
              {arabicTime}
            </div>

            <div className="space-y-1 text-sm text-emerald-50">
              <div className="font-semibold text-[#F6DC97]">{hijriDisplay}</div>
              <div className="text-xs text-emerald-100/85">
                الموافق: {gregorianArabic}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-black/20 p-5 space-y-2 border border-white/10">
            <div className="text-xs text-emerald-100/80">الصلاة القادمة</div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-3xl font-bold text-[#F6DC97]">
                صلاة {nextPrayer.name}
              </span>
              <span className="text-lg font-semibold tabular-nums">
                {nextPrayer.timeStr}
              </span>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-emerald-100/80">المتبقي على الأذان</span>
              <span className="text-base font-bold tabular-nums text-white">
                {nextPrayer.remainingText}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Makkah Adhan Player (Sheikh Ali Ahmed Mulla) + Location Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Adhan Player Card (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E7E5E0] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#141311]">
                أذان المسجد الحرام بصوت الشيخ علي أحمد ملا
              </h2>
              <p className="mt-1 text-xs text-[#57534E]">
                شيخ مؤذني المسجد الحرام بمكة المكرمة — استمع للأذان الكامل أو فعّل التنبيه التلقائي عند دخول وقت الصلاة
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleAutoAdhan}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoAdhanEnabled
                  ? 'border-[#0F5132] bg-[#0F5132] text-white'
                  : 'border-[#E7E5E0] text-[#44403C] hover:border-[#141311]'
              }`}
            >
              {autoAdhanEnabled ? (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  <span>تنبيه الأذان التلقائي مفعّل</span>
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  <span>تفعيل الأذان التلقائي</span>
                </>
              )}
            </button>
          </div>

          {/* Muezzin switcher */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1 w-fit">
            <button
              type="button"
              onClick={() => switchMuezzin('mulla')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                muezzin === 'mulla'
                  ? 'bg-white text-[#141311] shadow-xs'
                  : 'text-[#57534E]'
              }`}
            >
              الأذان الرسمي القديم — الشيخ علي ملا
            </button>
            <button
              type="button"
              onClick={() => switchMuezzin('mulla_old')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                muezzin === 'mulla_old'
                  ? 'bg-white text-[#141311] shadow-xs'
                  : 'text-[#57534E]'
              }`}
            >
              أذان الحرم القديم الكامل
            </button>
            <button
              type="button"
              onClick={() => switchMuezzin('mulla_haram')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                muezzin === 'mulla_haram'
                  ? 'bg-white text-[#141311] shadow-xs'
                  : 'text-[#57534E]'
              }`}
            >
              أذان الحرم المكي المباشر
            </button>
          </div>

          {/* Audio Transport */}
          <div className="flex items-center gap-4 rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4">
            <button
              type="button"
              onClick={toggleAdhan}
              aria-label={adhanPlaying ? 'إيقاف الأذان' : 'تشغيل أذان الشيخ علي ملا'}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F5132] text-white hover:bg-[#0B3E26] transition-colors cursor-pointer"
            >
              {adhanPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current" />
              )}
            </button>

            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#141311] truncate">
                  {muezzin === 'mulla'
                    ? 'الأذان الرسمي القديم — الشيخ علي أحمد ملا (الحرم المكي)'
                    : muezzin === 'mulla_old'
                      ? 'أذان المسجد الحرام القديم الكامل — الشيخ علي ملا'
                      : 'أذان المغرب من مكبرية الحرم المكي — الشيخ علي ملا'}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] tabular-nums text-[#57534E]">
                    {formatDuration(adhanProgress)}
                    {adhanDuration > 0 ? ` / ${formatDuration(adhanDuration)}` : ''}
                  </span>
                  <Volume2 className="h-4 w-4 text-[#0F5132] shrink-0" />
                </div>
              </div>
              <div
                role="slider"
                aria-label="شريط تقدم الأذان"
                aria-valuemin={0}
                aria-valuemax={Math.round(adhanDuration)}
                aria-valuenow={Math.round(adhanProgress)}
                tabIndex={0}
                onClick={(e) => {
                  const a = adhanAudioRef.current;
                  if (!a || !adhanDuration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.min(
                    1,
                    Math.max(0, (rect.right - e.clientX) / rect.width)
                  );
                  a.currentTime = ratio * adhanDuration;
                  setAdhanProgress(a.currentTime);
                }}
                className="h-2 w-full overflow-hidden rounded-full bg-[#E7E5E0] cursor-pointer"
              >
                <div
                  className="h-full bg-[#0F5132] transition-all"
                  style={{
                    width:
                      adhanDuration > 0
                        ? `${Math.min(100, (adhanProgress / adhanDuration) * 100)}%`
                        : '0%',
                  }}
                />
              </div>
            </div>
          </div>

          {adhanError && (
            <div className="text-xs text-red-700">{adhanError}</div>
          )}

          {/* Authentic Dua After Adhan */}
          <div className="border-t border-[#F0EDE6] pt-4">
            <div className="text-xs font-semibold text-[#0F5132] mb-1.5">
              الدعاء المأثور بعد سماع الأذان
            </div>
            <p className="font-quran text-lg leading-[2] text-[#292524]">
              «اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ».
            </p>
          </div>
        </div>

        {/* City, Calculation Method & Qibla Compass (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E7E5E0] bg-white p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#141311]">
              المدينة واتجاه القبلة
            </h3>
            <button
              type="button"
              onClick={onRequestGPS}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>تحديد موقعي (GPS)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#57534E]">المدينة</span>
              <select
                value={selectedCity.id}
                onChange={(e) => {
                  const found = ARAB_CITIES.find((c) => c.id === e.target.value);
                  if (found) onSelectCity(found);
                }}
                className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141311] focus:border-[#0F5132] focus:outline-none"
              >
                {ARAB_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr} — {c.countryAr}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#57534E]">طريقة الحساب</span>
              <select
                value={methodId}
                onChange={(e) => onSelectMethod(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141311] focus:border-[#0F5132] focus:outline-none"
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Qibla Compass Dial */}
          <div className="flex items-center gap-5 rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-2 border-[#0F5132]/30 bg-white">
              <span className="absolute top-1 text-[10px] font-bold text-[#78716C]">
                ش
              </span>
              <span className="absolute bottom-1 text-[10px] text-[#A8A29E]">
                ج
              </span>
              <span className="absolute right-1.5 text-[10px] text-[#A8A29E]">
                ق
              </span>
              <span className="absolute left-1.5 text-[10px] text-[#A8A29E]">
                غ
              </span>
              <div
                className="flex h-16 w-16 items-center justify-center transition-transform duration-500"
                style={{transform: `rotate(${qiblaBearing}deg)`}}
              >
                <div className="relative h-14 w-1 rounded-full bg-gradient-to-b from-[#0F5132] via-[#C89535] to-[#E7E5E0]">
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 bg-[#0F5132]" />
                </div>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#141311]">
                <Compass className="h-4 w-4 text-[#0F5132]" />
                <span>اتجاه القبلة نحو الكعبة المشرفة</span>
              </div>
              <div className="text-xl font-bold text-[#0F5132] tabular-nums">
                {toArabicDigits(qiblaBearing)}° من الشمال
              </div>
              <p className="text-[11px] text-[#57534E]">
                محسوب فلكياً بدقة لإحداثيات {gpsLabel || selectedCity.nameAr}.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* All 6 Prayer Times + Night Worship Timings */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#141311]">
            مواقيت الصلاة اليوم
          </h3>
          {loading && (
            <span className="text-xs text-[#78716C]">جاري تحديث المواقيت...</span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {PRAYER_LIST.map((p) => {
            const isNext = nextPrayer.key === p.key;
            return (
              <div
                key={p.key}
                className={`rounded-2xl border p-4 transition-colors ${
                  isNext
                    ? 'border-[#0F5132] bg-[#0F5132]/[0.06]'
                    : 'border-[#E7E5E0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold text-[#141311]">
                    {p.name}
                  </span>
                  {isNext && (
                    <span className="text-[11px] font-semibold text-[#0F5132]">
                      التالية
                    </span>
                  )}
                </div>
                <div className="mt-3 text-xl font-bold tabular-nums text-[#0F5132]">
                  {toArabic12h(prayerData?.timings?.[p.key] || '')}
                </div>
                <div className="mt-1 text-[11px] text-[#78716C]">{p.note}</div>
              </div>
            );
          })}
        </div>

        {/* Supplementary Islamic Timings (Imsak, Midnight, Last Third of Night) */}
        {prayerData?.timings && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-[#57534E]">وقت الإمساك</span>
              <span className="font-semibold tabular-nums text-[#141311]">
                {toArabic12h(prayerData.timings.Imsak)}
              </span>
            </div>
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-[#57534E]">منتصف الليل الشرعي</span>
              <span className="font-semibold tabular-nums text-[#141311]">
                {toArabic12h(prayerData.timings.Midnight)}
              </span>
            </div>
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-[#57534E]">الثلث الأخير (قيام الليل)</span>
              <span className="font-semibold tabular-nums text-[#0F5132]">
                {toArabic12h(prayerData.timings.Lastthird)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
