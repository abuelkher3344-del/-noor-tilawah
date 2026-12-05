import {BookOpen, Clock, Heart, Home, Sparkles} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {HomeSanctuaryView} from './components/HomeSanctuaryView';
import {IbadahHubView} from './components/IbadahHubView';
import {MushafReader} from './components/MushafReader';
import type {PrayerTimesPayload} from './components/PrayerAndAdhanView';
import {
  computeNextPrayer,
  PrayerAndAdhanView,
} from './components/PrayerAndAdhanView';
import {
  OfflineIndicator,
  PWAInstallButton,
  PWAInstallModal,
} from './components/PWAInstallModal';
import {TajweedAndAhkamView} from './components/TajweedAndAhkamView';
import type {CityOption} from './data/islamicContent';
import {ARAB_CITIES} from './data/islamicContent';
import type {Reciter} from './data/reciters';
import {RECITERS} from './data/reciters';
import {fetchPrayerTimes, getAdhanUrl} from './services/quranApi';
import {toArabicDigits} from './utils/arabic';

type PrimaryTab = 'home' | 'mushaf' | 'prayers' | 'tajweed' | 'ibadah';

const CITY_STORAGE_KEY = 'noor-altilawah-city-v1';
const VALID_TABS: PrimaryTab[] = ['home', 'mushaf', 'prayers', 'tajweed', 'ibadah'];

function getInitialTab(): PrimaryTab {
  if (typeof window === 'undefined') return 'home';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param && VALID_TABS.includes(param as PrimaryTab)) {
    return param as PrimaryTab;
  }
  return 'home';
}

export default function App() {
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>(getInitialTab);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const privacyHref = `${import.meta.env.BASE_URL}privacy.html`;

  // Shared 18-Sheikh reciter state across Home, Mushaf, and Tajweed
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(RECITERS[0]);

  // Mushaf deep-link target (from Home, Tajweed, Khatmah, or Fiqh Ahkam)
  const [mushafTarget, setMushafTarget] = useState<{
    surah: number;
    ayah: number | null;
  }>({surah: 1, ayah: null});

  // Live Arabic Clock + Prayer Times + Auto-Adhan state
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedCity, setSelectedCity] = useState<CityOption>(() => {
    try {
      const savedId = localStorage.getItem(CITY_STORAGE_KEY);
      const found = ARAB_CITIES.find((c) => c.id === savedId);
      if (found) return found;
    } catch {
      // ignore
    }
    return ARAB_CITIES[0]; // Makkah Al-Mukarramah default
  });
  const [methodId, setMethodId] = useState<number>(selectedCity.method);
  const [gpsCoords, setGpsCoords] = useState<{lat: number; lng: number} | null>(
    null
  );
  const [gpsLabel, setGpsLabel] = useState<string | null>(null);
  const [prayerData, setPrayerData] = useState<PrayerTimesPayload | null>(null);
  const [loadingPrayers, setLoadingPrayers] = useState(false);
  const [autoAdhanEnabled, setAutoAdhanEnabled] = useState(false);
  const autoAdhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastTriggeredPrayerRef = useRef<string>('');

  // Tick live clock every second
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch prayer times + Hijri date directly client-side whenever city/GPS/method changes
  useEffect(() => {
    let cancelled = false;
    setLoadingPrayers(true);

    fetchPrayerTimes({
      lat: gpsCoords?.lat,
      lng: gpsCoords?.lng,
      city: selectedCity.cityEn,
      country: selectedCity.countryEn,
      method: methodId,
      fallbackLat: selectedCity.lat,
      fallbackLng: selectedCity.lng,
    })
      .then((data) => {
        if (cancelled) return;
        setPrayerData(data);
        setLoadingPrayers(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingPrayers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCity, methodId, gpsCoords]);

  // Auto-trigger Sheikh Ali Mulla classic Adhan when clock hits any obligatory prayer time
  useEffect(() => {
    if (!autoAdhanEnabled || !prayerData?.timings) return;
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    for (const p of prayers) {
      const pTime = (prayerData.timings[p] || '').split(' ')[0];
      const key = `${now.toDateString()}-${p}`;
      if (pTime === hhmm && lastTriggeredPrayerRef.current !== key) {
        lastTriggeredPrayerRef.current = key;
        if (autoAdhanAudioRef.current) {
          autoAdhanAudioRef.current.src = getAdhanUrl('mulla');
          autoAdhanAudioRef.current.play().catch(() => {});
        }
      }
    }
  }, [now, autoAdhanEnabled, prayerData]);

  const handleSelectCity = (city: CityOption) => {
    setSelectedCity(city);
    setMethodId(city.method);
    setGpsCoords(null);
    setGpsLabel(null);
    try {
      localStorage.setItem(CITY_STORAGE_KEY, city.id);
    } catch {
      // ignore
    }
  };

  const handleRequestGPS = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({lat: pos.coords.latitude, lng: pos.coords.longitude});
        setGpsLabel('موقعك الحالي (GPS)');
      },
      () => {
        setGpsLabel(null);
      }
    );
  };

  const liveClockText = useMemo(() => {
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

  const hijriDateText = useMemo(() => {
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
      return 'التاريخ الهجري';
    }
  }, [prayerData, now]);

  const nextPrayerInfo = useMemo(
    () => computeNextPrayer(prayerData?.timings, now),
    [prayerData?.timings, now]
  );

  const handleOpenInMushaf = useCallback((surah: number, ayah: number) => {
    setMushafTarget({surah, ayah});
    setPrimaryTab('mushaf');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleNavigateTab = useCallback((tab: PrimaryTab) => {
    setPrimaryTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const NAV_ITEMS: Array<{
    id: PrimaryTab;
    label: string;
    mobileLabel: string;
    icon: typeof BookOpen;
  }> = [
    {id: 'home', label: 'الرئيسية', mobileLabel: 'الرئيسية', icon: Home},
    {id: 'mushaf', label: 'المصحف', mobileLabel: 'المصحف', icon: BookOpen},
    {id: 'prayers', label: 'الأذان والمواقيت', mobileLabel: 'الأذان', icon: Clock},
    {id: 'tajweed', label: 'التجويد والأحكام', mobileLabel: 'الأحكام', icon: Sparkles},
    {id: 'ibadah', label: 'أذكار وختمة', mobileLabel: 'أذكار', icon: Heart},
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EE] text-[#141311] pb-20 md:pb-0">
      <audio ref={autoAdhanAudioRef} preload="none" />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E5E0D5] bg-[#F7F4EE]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6 h-14 sm:h-16">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigateTab('home')}
            className="font-display text-2xl font-bold tracking-tight text-[#141311] whitespace-nowrap shrink-0 cursor-pointer"
          >
            نور التلاوة
          </button>

          {/* Zone 2: 5 Clean Single-Line Text Navigation Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleNavigateTab(nav.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  primaryTab === nav.id
                    ? 'text-[#0F5132] font-semibold'
                    : 'text-[#57534E] hover:text-[#141311]'
                }`}
              >
                {nav.label}
                {primaryTab === nav.id && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0F5132]" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action (In-App PWA Install / Google Play) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton onOpenGuide={() => setInstallModalOpen(true)} />
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {primaryTab === 'home' && (
          <HomeSanctuaryView
            now={now}
            prayerData={prayerData}
            selectedCity={selectedCity}
            gpsLabel={gpsLabel}
            selectedReciter={selectedReciter}
            onSelectReciter={setSelectedReciter}
            onOpenInMushaf={handleOpenInMushaf}
            onNavigateTab={handleNavigateTab}
          />
        )}

        {primaryTab === 'mushaf' && (
          <MushafReader
            initialSurah={mushafTarget.surah}
            initialAyah={mushafTarget.ayah}
            selectedReciter={selectedReciter}
            onSelectReciter={setSelectedReciter}
            liveClockText={liveClockText}
            hijriDateText={hijriDateText}
            nextPrayerSummary={`الصلاة القادمة: ${nextPrayerInfo.name} (${nextPrayerInfo.timeStr}) · متبقي ${nextPrayerInfo.remainingText}`}
            onOpenPrayersTab={() => handleNavigateTab('prayers')}
          />
        )}

        {primaryTab === 'prayers' && (
          <PrayerAndAdhanView
            prayerData={prayerData}
            loading={loadingPrayers}
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            methodId={methodId}
            onSelectMethod={setMethodId}
            onRequestGPS={handleRequestGPS}
            gpsLabel={gpsLabel}
            autoAdhanEnabled={autoAdhanEnabled}
            onToggleAutoAdhan={() => setAutoAdhanEnabled((v) => !v)}
            now={now}
          />
        )}

        {primaryTab === 'tajweed' && (
          <TajweedAndAhkamView
            selectedReciter={selectedReciter}
            onSelectReciter={setSelectedReciter}
            onOpenInMushaf={handleOpenInMushaf}
          />
        )}

        {primaryTab === 'ibadah' && (
          <IbadahHubView onOpenSurahInMushaf={handleOpenInMushaf} />
        )}
      </main>

      {/* Quiet Editorial Footer (Visible on both Mobile & Desktop for Privacy Policy compliance) */}
      <footer className="border-t border-[#E5E0D5] mt-10 md:mt-12">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-5 sm:py-6 text-xs text-[#78716C]">
          <span>
            نور التلاوة — القرآن الكريم بالخط العثماني بصوت ١٨ شيخاً وأذان الحرم
            المكي للشيخ علي أحمد ملا
          </span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => handleNavigateTab('mushaf')}
              className="hover:text-[#141311] transition-colors cursor-pointer"
            >
              المصحف الشريف
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleNavigateTab('prayers')}
              className="hover:text-[#141311] transition-colors cursor-pointer"
            >
              الأذان والمواقيت
            </button>
            <span aria-hidden="true">·</span>
            <a
              href={privacyHref}
              className="hover:text-[#0F5132] hover:underline transition-colors"
            >
              سياسة الخصوصية
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className="text-[#0F5132] font-medium hover:underline cursor-pointer"
            >
              تثبيت التطبيق
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Navigation (<= 15% mobile sticky cap) */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E5E0D5] bg-[#F7F4EE]/98 backdrop-blur-md"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((nav) => {
            const Icon = nav.icon;
            const active = primaryTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleNavigateTab(nav.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#0F5132]' : 'text-[#57534E]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-full px-1">
                  {nav.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <PWAInstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
