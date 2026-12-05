import {
  ArrowUpLeft,
  BookOpen,
  Check,
  Compass,
  Copy,
  Pause,
  Play,
  RotateCw,
  Volume2,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {
  HEART_MOOD_GUIDANCE,
  QUICK_RECITATION_PICKS,
} from '../data/heartGuidance';
import type {CityOption} from '../data/islamicContent';
import type {Reciter} from '../data/reciters';
import {getAudioUrl, RECITERS} from '../data/reciters';
import heroHaramImage from '../assets/images/home_haram_hero_1796212809801.jpg';
import lanternSanctuaryImage from '../assets/images/home_lantern_sanctuary_1796212810821.jpg';
import {SURAHS} from '../data/surahs';
import {getAdhanUrl} from '../services/quranApi';
import {toArabicDigits} from '../utils/arabic';
import type {PrayerTimesPayload} from './PrayerAndAdhanView';
import {computeNextPrayer} from './PrayerAndAdhanView';

const LAST_READ_KEY = 'noor-altilawah-last-read-v1';
const TASBIH_STORAGE_KEY = 'noor-altilawah-tasbih-total-v1';
const KHATMAH_STORAGE_KEY = 'noor-altilawah-khatmah-juz-v1';

const HERO_IMAGE = heroHaramImage;
const SANCTUARY_IMAGE = lanternSanctuaryImage;

interface HomeSanctuaryViewProps {
  now: Date;
  prayerData: PrayerTimesPayload | null;
  selectedCity: CityOption;
  gpsLabel: string | null;
  selectedReciter: Reciter;
  onSelectReciter: (r: Reciter) => void;
  onOpenInMushaf: (surah: number, ayah: number) => void;
  onNavigateTab: (tab: 'mushaf' | 'prayers' | 'tajweed' | 'ibadah') => void;
}

const OBLIGATORY_PRAYERS = [
  {key: 'Fajr', name: 'الفجر'},
  {key: 'Dhuhr', name: 'الظهر'},
  {key: 'Asr', name: 'العصر'},
  {key: 'Maghrib', name: 'المغرب'},
  {key: 'Isha', name: 'العشاء'},
];

function cleanTime(raw?: string): string {
  if (!raw) return '--:--';
  return raw.split(' ')[0];
}

function toArabic12h(hhmm?: string): string {
  const parts = cleanTime(hhmm).split(':').map(Number);
  if (parts.length < 2 || parts.some(Number.isNaN)) return '--:--';
  const [h, m] = parts;
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(String(h12).padStart(2, '0'))}:${toArabicDigits(String(m).padStart(2, '0'))} ${period}`;
}

function computePrayerArcProgress(
  timings: Record<string, string> | undefined,
  now: Date
): number {
  if (!timings) return 0.42;
  const secs = OBLIGATORY_PRAYERS.map((p) => {
    const [h, m] = cleanTime(timings[p.key]).split(':').map(Number);
    return Number.isNaN(h) || Number.isNaN(m) ? null : h * 3600 + m * 60;
  }).filter((v): v is number => v !== null);

  if (secs.length < 5) return 0.42;
  const nowSec =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  let prev = secs[secs.length - 1] - 86400;
  let next = secs[0];

  for (let i = 0; i < secs.length; i++) {
    if (secs[i] > nowSec) {
      next = secs[i];
      prev = i === 0 ? secs[secs.length - 1] - 86400 : secs[i - 1];
      break;
    }
    if (i === secs.length - 1) {
      prev = secs[i];
      next = secs[0] + 86400;
    }
  }

  const span = Math.max(1, next - prev);
  const elapsed = nowSec - prev;
  return Math.min(0.96, Math.max(0.06, elapsed / span));
}

function getTimeOfDayGreeting(hour: number): string {
  if (hour >= 4 && hour < 12) return 'صباح النور والبركة';
  if (hour >= 12 && hour < 17) return 'طاب يومك بذكر الله';
  if (hour >= 17 && hour < 21) return 'مساء السكينة والطمأنينة';
  return 'سكون الليل ومناجاة الرحمن';
}

export function HomeSanctuaryView({
  now,
  prayerData,
  selectedCity,
  gpsLabel,
  selectedReciter,
  onSelectReciter,
  onOpenInMushaf,
  onNavigateTab,
}: HomeSanctuaryViewProps) {
  // Persisted personal progress (synced with MushafReader & IbadahHubView)
  const [lastSurahNum] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(LAST_READ_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {surah?: number};
        if (parsed.surah && parsed.surah >= 1 && parsed.surah <= 114) {
          return parsed.surah;
        }
      }
    } catch {
      // ignore
    }
    return 1;
  });

  const [completedJuzCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(KHATMAH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as number[];
        if (Array.isArray(parsed)) return parsed.length;
      }
    } catch {
      // ignore
    }
    return 0;
  });

  const [tasbihTotal, setTasbihTotal] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(TASBIH_STORAGE_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const [sessionTasbih, setSessionTasbih] = useState<number>(0);

  // Spiritual Mood Guidance state ("بصيرة لقلبك")
  const [selectedMoodId, setSelectedMoodId] = useState<string>(
    HEART_MOOD_GUIDANCE[0].id
  );
  const [copiedMoodId, setCopiedMoodId] = useState<string | null>(null);

  // Unified Audio Engine for Home (Adhan, Mood Ayah, or Quick Recitation Deck)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const activeMood = useMemo(
    () =>
      HEART_MOOD_GUIDANCE.find((m) => m.id === selectedMoodId) ||
      HEART_MOOD_GUIDANCE[0],
    [selectedMoodId]
  );

  const lastSurahMeta = useMemo(
    () => SURAHS.find((s) => s.number === lastSurahNum) || SURAHS[0],
    [lastSurahNum]
  );

  const nextPrayer = useMemo(
    () => computeNextPrayer(prayerData?.timings, now),
    [prayerData?.timings, now]
  );

  const arcProgress = useMemo(
    () => computePrayerArcProgress(prayerData?.timings, now),
    [prayerData?.timings, now]
  );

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
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      setAudioProgress(a.currentTime);
      setAudioDuration(Number.isFinite(a.duration) ? a.duration : 0);
    };
    const onEnded = () => {
      setActiveAudioKey(null);
      setAudioProgress(0);
    };
    const onError = () => {
      setActiveAudioKey(null);
      setAudioError('تعذر تشغيل الصوت حالياً — يرجى المحاولة مرة أخرى.');
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnded);
    a.addEventListener('error', onError);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnded);
      a.removeEventListener('error', onError);
    };
  }, []);

  const togglePlayAudio = (key: string, src: string) => {
    const a = audioRef.current;
    if (!a) return;
    setAudioError(null);
    if (activeAudioKey === key) {
      a.pause();
      setActiveAudioKey(null);
      return;
    }
    a.pause();
    a.src = src;
    setAudioProgress(0);
    setAudioDuration(0);
    a.play()
      .then(() => setActiveAudioKey(key))
      .catch(() => {
        setActiveAudioKey(null);
        setAudioError('تعذر تشغيل التلاوة الآن — تأكد من الاتصال بالإنترنت.');
      });
  };

  // If user switches reciter while a recitation is playing, smoothly switch voice
  const handleReciterChange = (reciter: Reciter) => {
    onSelectReciter(reciter);
    if (!activeAudioKey || activeAudioKey === 'adhan') return;
    if (activeAudioKey.startsWith('mood:')) {
      const src = getAudioUrl(
        reciter.folder,
        activeMood.surahNumber,
        activeMood.ayahNumber
      );
      togglePlayAudio(`mood:${activeMood.id}`, src);
    } else if (activeAudioKey.startsWith('pick:')) {
      const pickId = activeAudioKey.replace('pick:', '');
      const pick = QUICK_RECITATION_PICKS.find((p) => p.id === pickId);
      if (pick) {
        togglePlayAudio(
          `pick:${pick.id}`,
          getAudioUrl(reciter.folder, pick.surahNumber, pick.ayahNumber)
        );
      }
    }
  };

  const handleCopyMoodVerse = async () => {
    const formatted = `﴿${activeMood.ayahText}﴾\n— سورة ${activeMood.surahName}، الآية ${toArabicDigits(activeMood.ayahNumber)}\n(تطبيق نور التلاوة)`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedMoodId(activeMood.id);
      window.setTimeout(() => setCopiedMoodId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleQuickTasbih = () => {
    const nextTotal = tasbihTotal + 1;
    setTasbihTotal(nextTotal);
    setSessionTasbih((c) => (c >= 33 ? 1 : c + 1));
    try {
      localStorage.setItem(TASBIH_STORAGE_KEY, String(nextTotal));
    } catch {
      // ignore
    }
  };

  const greeting = getTimeOfDayGreeting(now.getHours());
  const khatmahPercent = Math.round((completedJuzCount / 30) * 100);

  // SVG semicircular solar arc math
  const arcRadius = 74;
  const arcCircumference = Math.PI * arcRadius;
  const arcDashOffset = arcCircumference * (1 - arcProgress);

  return (
    <div className="space-y-10 sm:space-y-12">
      <audio ref={audioRef} preload="none" />

      {/* TIER 1: ARCHITECTURAL MAKKAH SANCTUARY HERO */}
      <section className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl bg-[#0A261B] text-white border border-[#0F3A29]">
          {/* Background Architectural Photography */}
          <img
            src={HERO_IMAGE}
            alt="المسجد الحرام بمكة المكرمة عند الفجر"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Measured Contrast Scrim for WCAG AA Readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#061A12]/96 via-[#082218]/72 to-[#061A12]/40" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#061A12]/80 via-transparent to-[#061A12]/50" />

          <div className="relative z-10 p-6 sm:p-8 lg:p-11 space-y-8">
            {/* Editorial Metadata Line (Zero Pills) */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4 text-xs sm:text-sm text-emerald-50/90">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-semibold text-[#F3D283]">{greeting}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>{hijriDisplay}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>
                  {gpsLabel || `${selectedCity.nameAr}، ${selectedCity.countryAr}`}
                </span>
              </div>

              <div className="text-xs text-emerald-100/80 tabular-nums">
                {gregorianArabic}
              </div>
            </div>

            {/* Asymmetric 12-Column Focal Composition */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              {/* Right Focal Anchor (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3">
                  <div className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold leading-[1.3] text-white max-w-2xl">
                    مصحفك اليومي وسكينة قلبك في كل وقت
                  </div>
                  <p className="text-sm sm:text-base text-emerald-50/85 max-w-xl leading-relaxed">
                    اقرأ القرآن الكريم بالخط العثماني الكامل مع التجويد الملون
                    والتفسير، واستمع لأعذب التلاوات بصوت ١٨ شيخاً وأذان الحرم
                    المكي القديم للشيخ علي أحمد ملا.
                  </p>
                </div>

                {/* Live Clock + Action Row (1 Dominant CTA + 1 Quiet Audio Trigger) */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenInMushaf(lastSurahMeta.number, 1)}
                    className="inline-flex items-center gap-2.5 rounded-xl bg-[#D4A243] px-6 py-3.5 text-sm font-bold text-[#141311] hover:bg-[#E0B158] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>
                      {lastSurahMeta.number === 1
                        ? 'ابدأ قراءة المصحف الشريف'
                        : `أكمل تلاوتك — سورة ${lastSurahMeta.name}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      togglePlayAudio('adhan', getAdhanUrl('mulla'))
                    }
                    className="inline-flex items-center gap-2.5 rounded-xl border border-white/25 bg-white/10 backdrop-blur-sm px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {activeAudioKey === 'adhan' ? (
                      <>
                        <Pause className="h-4 w-4 text-[#F3D283] fill-current" />
                        <span>إيقاف أذان الشيخ علي ملا</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4 text-[#F3D283]" />
                        <span>استمع لأذان الشيخ علي ملا القديم</span>
                      </>
                    )}
                  </button>
                </div>

                {activeAudioKey === 'adhan' && (
                  <div className="max-w-md space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-[#F3D283]">
                      <span>الأذان الرسمي القديم — المسجد الحرام بمكة</span>
                      <span className="tabular-nums text-white/80">
                        {audioDuration > 0
                          ? `${toArabicDigits(Math.round((audioProgress / audioDuration) * 100))}٪`
                          : 'جاري التشغيل...'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full bg-[#F3D283] transition-all"
                        style={{
                          width:
                            audioDuration > 0
                              ? `${Math.min(100, (audioProgress / audioDuration) * 100)}%`
                              : '12%',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Left Solar Prayer Arc Dial Card (5 cols) */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-[#071D14]/82 backdrop-blur-md border border-white/15 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs text-emerald-100/80">
                      الساعة الآن
                    </span>
                    <span className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-white">
                      {arabicTime}
                    </span>
                  </div>

                  {/* Bespoke SVG Solar Prayer Arc */}
                  <div className="relative flex flex-col items-center pt-1 pb-1">
                    <svg
                      viewBox="0 0 180 96"
                      className="w-48 h-24 overflow-visible"
                      aria-hidden="true"
                    >
                      <path
                        d="M 16 86 A 74 74 0 0 1 164 86"
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 16 86 A 74 74 0 0 1 164 86"
                        fill="none"
                        stroke="#F3D283"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={arcCircumference}
                        strokeDashoffset={arcDashOffset}
                      />
                    </svg>
                    <div className="-mt-12 text-center space-y-0.5">
                      <div className="text-[11px] text-emerald-100/75">
                        الصلاة القادمة
                      </div>
                      <div className="font-display text-2xl font-bold text-[#F3D283]">
                        صلاة {nextPrayer.name}
                      </div>
                      <div className="text-xs text-white/90 tabular-nums">
                        {nextPrayer.timeStr} · متبقي {nextPrayer.remainingText}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-3 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('prayers')}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#F3D283] hover:text-white transition-colors cursor-pointer"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>مواقيت الصلاة واتجاه القبلة</span>
                    </button>
                    <ArrowUpLeft className="h-3.5 w-3.5 text-white/60" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Integrated 5-Prayer Live Architectural Ribbon */}
        <div className="rounded-2xl border border-[#E7E5E0] bg-white overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[#EFECE5]">
            {OBLIGATORY_PRAYERS.map((p) => {
              const isNext = nextPrayer.key === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => onNavigateTab('prayers')}
                  className={`flex flex-col items-start justify-between gap-1 px-5 py-4 text-right transition-colors cursor-pointer ${
                    isNext
                      ? 'bg-[#0F5132]/[0.06]'
                      : 'hover:bg-[#FAF8F4]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`font-display text-lg font-bold ${
                        isNext ? 'text-[#0F5132]' : 'text-[#141311]'
                      }`}
                    >
                      {p.name}
                    </span>
                    {isNext && (
                      <span className="text-[11px] font-semibold text-[#0F5132]">
                        القادمة
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      isNext ? 'text-[#0F5132]' : 'text-[#57534E]'
                    }`}
                  >
                    {toArabic12h(prayerData?.timings?.[p.key])}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {audioError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {audioError}
        </div>
      )}

      {/* TIER 2: NEW SIGNATURE FEATURE — "بصيرة لقلبك" (SPIRITUAL MOOD GUIDANCE) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#9A6F1D]">
              ميزة جديدة · تفاعل روحي مع كتاب الله
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#141311]">
              بصيرة لقلبك
            </h2>
            <p className="text-sm text-[#57534E]">
              اختر ما يشعر به قلبك الآن لتقرأ وتستمع لآية كريمة تمنحك السكينة
              واليقين.
            </p>
          </div>
        </div>

        {/* Interactive Mood Selector Bar */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1.5">
          {HEART_MOOD_GUIDANCE.map((mood) => {
            const active = mood.id === activeMood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setSelectedMoodId(mood.id)}
                className={`rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F5132] shadow-xs'
                    : 'text-[#57534E] hover:text-[#141311]'
                }`}
              >
                {mood.label}
              </button>
            );
          })}
        </div>

        {/* Archival Illuminated Verse Canvas */}
        <div className="relative overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#FBF9F5] p-6 sm:p-9">
          {/* Subtle Geometric 8-Point Islamic Star Ornament (Top Left Corner) */}
          <svg
            viewBox="0 0 120 120"
            className="pointer-events-none absolute -top-6 -left-6 h-36 w-36 text-[#C6922E]/[0.12]"
            aria-hidden="true"
          >
            <polygon
              points="60,6 75,45 114,60 75,75 60,114 45,75 6,60 45,45"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <rect
              x="26"
              y="26"
              width="68"
              height="68"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              transform="rotate(45 60 60)"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Quranic Verse Column (8 cols) */}
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                <span className="font-semibold text-[#0F5132]">
                  {activeMood.title}
                </span>
                <span aria-hidden="true">·</span>
                <span>سورة {activeMood.surahName}</span>
                <span aria-hidden="true">·</span>
                <span>الآية {toArabicDigits(activeMood.ayahNumber)}</span>
              </div>

              <p className="font-quran text-2xl sm:text-3xl lg:text-[2rem] leading-[2.3] text-[#141311]">
                ﴿{activeMood.ayahText}﴾
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    togglePlayAudio(
                      `mood:${activeMood.id}`,
                      getAudioUrl(
                        selectedReciter.folder,
                        activeMood.surahNumber,
                        activeMood.ayahNumber
                      )
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F5132] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#0B3E26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {activeAudioKey === `mood:${activeMood.id}` ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" />
                      <span>إيقاف التلاوة</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>استمع بصوت {selectedReciter.shortName}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenInMushaf(activeMood.surahNumber, activeMood.ayahNumber)
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D8D1C4] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#141311] hover:border-[#0F5132] hover:text-[#0F5132] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>اقرأ في المصحف</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyMoodVerse}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-3.5 py-2.5 text-xs font-semibold text-[#57534E] hover:text-[#141311] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedMoodId === activeMood.id ? (
                    <>
                      <Check className="h-4 w-4 text-[#0F5132]" />
                      <span className="text-[#0F5132]">تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>نسخ الآية</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Reflection & Action Margin Note (4 cols) */}
            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-r border-[#E4DDD0] pt-5 lg:pt-0 lg:pr-7 space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#9A6F1D]">
                  وقفة تدبرية
                </div>
                <p className="text-sm leading-relaxed text-[#292524]">
                  {activeMood.reflection}
                </p>
              </div>

              <div className="border-t border-[#ECE6DA] pt-3.5 space-y-1">
                <div className="text-xs font-semibold text-[#0F5132]">
                  خطوة عملية الآن
                </div>
                <p className="text-xs leading-relaxed text-[#57534E]">
                  {activeMood.actionTip}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TIER 3: ASYMMETRIC SPLIT — INSTANT 18-SHEIKH RECITATION DECK + DAILY WORSHIP SANCTUARY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Right (7 cols): Instant Beloved Surahs & 18-Sheikh Live Audio Deck */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E7E5E0] bg-white p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0EDE6] pb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141311]">
                مجلس التلاوة الفوري
              </h2>
              <p className="mt-1 text-xs text-[#57534E]">
                اختر قارئك المفضل من بين ١٨ شيخاً واستمع للسور المختارة مباشرة
              </p>
            </div>

            <label className="block min-w-[210px]">
              <span className="sr-only">اختر القارئ</span>
              <select
                value={selectedReciter.id}
                onChange={(e) => {
                  const found = RECITERS.find((r) => r.id === e.target.value);
                  if (found) handleReciterChange(found);
                }}
                className="w-full rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-semibold text-[#141311] focus:border-[#0F5132] focus:outline-none cursor-pointer"
              >
                {RECITERS.map((r, idx) => (
                  <option key={r.id} value={r.id}>
                    {toArabicDigits(idx + 1)}. {r.name} ({r.country})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUICK_RECITATION_PICKS.map((pick) => {
              const isPlaying = activeAudioKey === `pick:${pick.id}`;
              return (
                <div
                  key={pick.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isPlaying
                      ? 'border-[#0F5132] bg-[#0F5132]/[0.05]'
                      : 'border-[#EDEAE3] bg-[#FCFBF9] hover:border-[#CFC9BD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          togglePlayAudio(
                            `pick:${pick.id}`,
                            getAudioUrl(
                              selectedReciter.folder,
                              pick.surahNumber,
                              pick.ayahNumber
                            )
                          )
                        }
                        aria-label={
                          isPlaying
                            ? `إيقاف ${pick.title}`
                            : `تشغيل ${pick.title}`
                        }
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          isPlaying
                            ? 'bg-[#0F5132] text-white'
                            : 'bg-[#EFECE5] text-[#141311] hover:bg-[#0F5132] hover:text-white'
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#141311] truncate">
                          {pick.title}
                        </div>
                        <div className="text-[11px] text-[#57534E] truncate">
                          {pick.subtitle}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenInMushaf(pick.surahNumber, pick.ayahNumber)
                      }
                      className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      اقرأ
                    </button>
                  </div>

                  {isPlaying && (
                    <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#E5E2DA]">
                      <div
                        className="h-full bg-[#0F5132] transition-all"
                        style={{
                          width:
                            audioDuration > 0
                              ? `${Math.min(100, (audioProgress / audioDuration) * 100)}%`
                              : '18%',
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Left (5 cols): Architectural Daily Worship & Khatmah Sanctuary */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-[#18211C] text-white flex flex-col justify-between">
          <img
            src={SANCTUARY_IMAGE}
            alt="محراب إسلامي مضاء بنور الصباح"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1D15]/96 via-[#0D231A]/82 to-[#0A1D15]/60" />

          <div className="relative z-10 p-6 sm:p-7 flex flex-col justify-between h-full space-y-6">
            <div className="space-y-5">
              <div>
                <div className="text-xs text-[#F3D283] font-semibold">
                  متابعة يومية محفوظة على جهازك
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                  وردك اليومي والختمة
                </h2>
              </div>

              {/* 30-Juz Khatmah Progress */}
              <div className="rounded-xl bg-black/30 backdrop-blur-sm border border-white/15 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-50/90 font-medium">
                    تقدم ختمة القرآن الكريم
                  </span>
                  <span className="font-bold text-[#F3D283] tabular-nums">
                    {toArabicDigits(completedJuzCount)} / ٣٠ جزءاً (
                    {toArabicDigits(khatmahPercent)}٪)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-[#F3D283] transition-all"
                    style={{width: `${Math.max(4, khatmahPercent)}%`}}
                  />
                </div>
              </div>

              {/* Interactive Instant Tasbih Widget */}
              <div className="rounded-xl bg-black/30 backdrop-blur-sm border border-white/15 p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-emerald-100/80">
                  <span>المسبحة السريعة</span>
                  <span className="tabular-nums">
                    إجمالي تسبيحاتك: {toArabicDigits(tasbihTotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="font-quran text-xl text-white">
                      سُبْحَانَ اللَّهِ وَبِحَمْدِهِ
                    </div>
                    <div className="text-xs text-[#F3D283] tabular-nums">
                      الدورة الحالية: {toArabicDigits(sessionTasbih)} / ٣٣
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleQuickTasbih}
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#D4A243] text-[#141311] font-bold text-lg hover:bg-[#E0B158] active:scale-95 transition-transform tabular-nums cursor-pointer"
                    aria-label="زيادة عداد التسبيح"
                  >
                    +١
                  </button>
                </div>
              </div>
            </div>

            {/* Clean Editorial Gateways to Tajweed & Ibadah Hub */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15">
              <button
                type="button"
                onClick={() => onNavigateTab('tajweed')}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <span className="truncate">التجويد والأحكام</span>
                <ArrowUpLeft className="h-3.5 w-3.5 shrink-0 text-[#F3D283]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('ibadah')}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <span className="truncate">الأذكار والختمة</span>
                <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#F3D283]" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
