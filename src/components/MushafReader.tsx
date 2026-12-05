import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  List,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {THIRTY_JUZ} from '../data/islamicContent';
import {toArabicDigits} from '../utils/arabic';
import type {Reciter} from '../data/reciters';
import {getAudioUrl, RECITERS} from '../data/reciters';
import {SURAHS} from '../data/surahs';
import {fetchSurahBundle} from '../services/quranApi';
import type {TajweedRuleDef} from '../utils/tajweedParser';
import {
  extractDistinctTajweedRules,
  KEY_LEGEND_RULES,
  parseTajweedText,
} from '../utils/tajweedParser';

export interface RichAyah {
  number: number;
  numberInSurah: number;
  juz: number;
  page: number;
  text: string;
  tajweedText: string;
  tafsirMuyassar: string;
  tafsirJalalayn: string;
}

export interface RichSurahData {
  number: number;
  name: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: RichAyah[];
}

interface BookmarkItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  snippet: string;
}

type PaperTheme = 'alabaster' | 'parchment' | 'night';
type ReaderMode = 'mushaf' | 'cards';

interface MushafReaderProps {
  initialSurah?: number;
  initialAyah?: number | null;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  liveClockText: string;
  hijriDateText: string;
  nextPrayerSummary: string;
  onOpenPrayersTab: () => void;
}

const BOOKMARKS_KEY = 'noor-altilawah-bookmarks-v1';
const LAST_READ_KEY = 'noor-altilawah-last-read-v1';

export function MushafReader({
  initialSurah = 1,
  initialAyah = null,
  selectedReciter,
  onSelectReciter,
  liveClockText,
  hijriDateText,
  nextPrayerSummary,
  onOpenPrayersTab,
}: MushafReaderProps) {
  const [surahNum, setSurahNum] = useState<number>(() => {
    if (initialSurah && initialSurah !== 1) return initialSurah;
    try {
      const saved = localStorage.getItem(LAST_READ_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {surah: number};
        if (parsed.surah >= 1 && parsed.surah <= 114) return parsed.surah;
      }
    } catch {
      // ignore
    }
    return 1;
  });

  const [surahData, setSurahData] = useState<RichSurahData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Reading preferences
  const [readerMode, setReaderMode] = useState<ReaderMode>('mushaf');
  const [showTajweed, setShowTajweed] = useState(true);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('parchment');
  const [fontSize, setFontSize] = useState(28);
  const [surahSearch, setSurahSearch] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'مكية' | 'مدنية'>('all');
  const [mobileIndexOpen, setMobileIndexOpen] = useState(false);

  // Tafsir & Rulings inspector
  const [selectedAyahNum, setSelectedAyahNum] = useState<number>(1);
  const [tafsirSource, setTafsirSource] = useState<'muyassar' | 'jalalayn'>('muyassar');
  const [hoveredRule, setHoveredRule] = useState<TajweedRuleDef | null>(null);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  // Bookmarks
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      return raw ? (JSON.parse(raw) as BookmarkItem[]) : [];
    } catch {
      return [];
    }
  });

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingAyahNum, setPlayingAyahNum] = useState<number>(1);
  const [repeatMode, setRepeatMode] = useState<'off' | 'ayah' | 'surah'>('off');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [audioLoading, setAudioLoading] = useState(false);

  // Respond to external navigation requests (e.g. from Tajweed / Khatmah / Fiqh links)
  useEffect(() => {
    if (initialSurah) {
      setSurahNum(initialSurah);
      if (initialAyah) {
        setSelectedAyahNum(initialAyah);
        setPlayingAyahNum(initialAyah);
      }
    }
  }, [initialSurah, initialAyah]);

  // Fetch complete Surah bundle directly client-side (Uthmani + Tajweed + Muyassar + Jalalayn)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }

    fetchSurahBundle(surahNum)
      .then((data) => {
        if (cancelled) return;
        setSurahData(data);
        setLoading(false);
        const target =
          initialAyah && initialSurah === surahNum ? initialAyah : 1;
        setSelectedAyahNum(Math.min(target, data.ayahs.length));
        setPlayingAyahNum(Math.min(target, data.ayahs.length));
        try {
          localStorage.setItem(LAST_READ_KEY, JSON.stringify({surah: surahNum}));
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'تعذر تحميل السورة.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [surahNum, initialSurah, initialAyah, retryCount]);

  const activeAyah = useMemo(() => {
    if (!surahData) return null;
    return (
      surahData.ayahs.find((a) => a.numberInSurah === selectedAyahNum) ||
      surahData.ayahs[0] ||
      null
    );
  }, [surahData, selectedAyahNum]);

  const activeAyahTajweedRules = useMemo(() => {
    if (!activeAyah) return [];
    return extractDistinctTajweedRules(activeAyah.tajweedText);
  }, [activeAyah]);

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim();
    return SURAHS.filter((s) => {
      if (revelationFilter !== 'all' && s.type !== revelationFilter) return false;
      if (!q) return true;
      return (
        s.name.includes(q) ||
        String(s.number) === q ||
        toArabicDigits(s.number) === q
      );
    });
  }, [surahSearch, revelationFilter]);

  const playAyahNumber = (ayahNumber: number, reciterOverride?: Reciter) => {
    const audio = audioRef.current;
    if (!audio || !surahData) return;
    const rec = reciterOverride || selectedReciter;
    const bounded = Math.max(1, Math.min(surahData.ayahs.length, ayahNumber));
    setPlayingAyahNum(bounded);
    setSelectedAyahNum(bounded);
    setAudioLoading(true);
    audio.src = getAudioUrl(rec.folder, surahNum, bounded);
    audio.playbackRate = playbackRate;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        setAudioLoading(false);
      })
      .catch(() => {
        setIsPlaying(false);
        setAudioLoading(false);
      });
  };

  // Smooth reciter switching while playing
  useEffect(() => {
    if (isPlaying && surahData) {
      playAyahNumber(playingAyahNum, selectedReciter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReciter.id]);

  // Playback speed sync
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const handleAudioEnded = () => {
    if (!surahData) return;
    if (repeatMode === 'ayah') {
      playAyahNumber(playingAyahNum);
      return;
    }
    if (playingAyahNum < surahData.ayahs.length) {
      playAyahNumber(playingAyahNum + 1);
    } else if (repeatMode === 'surah') {
      playAyahNumber(1);
    } else {
      setIsPlaying(false);
    }
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio || !surahData) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      const expectedUrl = getAudioUrl(
        selectedReciter.folder,
        surahNum,
        playingAyahNum
      );
      if (!audio.src || audio.src !== expectedUrl) {
        playAyahNumber(playingAyahNum);
      } else {
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => playAyahNumber(playingAyahNum));
      }
    }
  };

  const toggleBookmark = (ayah: RichAyah) => {
    if (!surahData) return;
    const exists = bookmarks.some(
      (b) => b.surahNumber === surahData.number && b.ayahNumber === ayah.numberInSurah
    );
    const updated = exists
      ? bookmarks.filter(
          (b) =>
            !(b.surahNumber === surahData.number && b.ayahNumber === ayah.numberInSurah)
        )
      : [
          {
            surahNumber: surahData.number,
            surahName: SURAHS[surahData.number - 1]?.name || surahData.name,
            ayahNumber: ayah.numberInSurah,
            snippet: ayah.text.slice(0, 72),
          },
          ...bookmarks,
        ].slice(0, 30);
    setBookmarks(updated);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const isBookmarked = (ayahNumber: number) =>
    bookmarks.some(
      (b) => b.surahNumber === surahNum && b.ayahNumber === ayahNumber
    );

  const handleCopyAyah = async (ayah: RichAyah) => {
    const sName = SURAHS[surahNum - 1]?.name || '';
    const text = `﴿ ${ayah.text} ﴾\n[سورة ${sName} - الآية ${toArabicDigits(ayah.numberInSurah)}]\nالتفسير الميسر: ${ayah.tafsirMuyassar}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAyah(ayah.numberInSurah);
      setTimeout(() => setCopiedAyah(null), 2000);
    } catch {
      // ignore
    }
  };

  const paperStyles: Record<PaperTheme, string> = {
    alabaster: 'bg-white text-[#141311] border-[#E7E5E0]',
    parchment: 'bg-[#FCF8EE] text-[#1F1A12] border-[#E7DFC8]',
    night: 'bg-[#121614] text-[#F1EFEA] border-[#26302B]',
  };

  const renderAyahText = (ayah: RichAyah) => {
    // Strip leading Basmalah from ayah 1 of surahs other than Al-Fatihah & At-Tawbah when displayed in Mushaf header
    const cleanText = (str: string) => {
      if (surahNum !== 1 && surahNum !== 9 && ayah.numberInSurah === 1) {
        return str.replace(
          /^بِسْمِ\s+ٱللَّهِ\s+ٱلرَّحْمَٰنِ\s+ٱلرَّحِيمِ\s*/,
          ''
        );
      }
      return str;
    };

    if (!showTajweed) {
      return cleanText(ayah.text);
    }

    const segments = parseTajweedText(ayah.tajweedText);
    return segments.map((seg, idx) =>
      seg.rule ? (
        <span
          key={idx}
          style={{color: paperTheme === 'night' ? undefined : seg.rule.color}}
          className={
            paperTheme === 'night'
              ? 'underline decoration-dotted decoration-amber-300/80 underline-offset-4 cursor-help'
              : 'cursor-help'
          }
          title={`${seg.rule.name}: ${seg.rule.description}`}
          onMouseEnter={() => setHoveredRule(seg.rule || null)}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedAyahNum(ayah.numberInSurah);
            setHoveredRule(seg.rule || null);
          }}
        >
          {seg.text}
        </span>
      ) : (
        <span key={idx}>{seg.text}</span>
      )
    );
  };

  const currentSurahMeta = SURAHS[surahNum - 1] || SURAHS[0];

  return (
    <div className="space-y-6">
      <audio
        ref={audioRef}
        onEnded={handleAudioEnded}
        onError={() => {
          setIsPlaying(false);
          setAudioLoading(false);
        }}
      />

      {/* Quiet Live Time, Hijri Date & Next Prayer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E5E0] bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]">
          <span className="font-semibold text-[#141311] tabular-nums">
            {liveClockText}
          </span>
          <span aria-hidden="true">·</span>
          <span>{hijriDateText}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#0F5132] font-medium">{nextPrayerSummary}</span>
        </div>

        <button
          type="button"
          onClick={onOpenPrayersTab}
          className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          أذان الشيخ علي ملا والمواقيت ←
        </button>
      </div>

      {/* Main 3-Zone Responsive Mushaf Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1: 114 Surahs Index Sidebar (Desktop visible, Mobile slide drawer) */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col rounded-2xl border border-[#E7E5E0] bg-white overflow-hidden sticky top-24 max-h-[calc(100vh-7.5rem)]">
          <div className="p-4 border-b border-[#F0EDE6] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#141311]">
                فهرس السور ({toArabicDigits(114)})
              </h2>
              <select
                aria-label="الانتقال إلى جزء"
                onChange={(e) => {
                  const j = THIRTY_JUZ.find((x) => x.juz === Number(e.target.value));
                  if (j) {
                    setSurahNum(j.startSurah);
                    setSelectedAyahNum(j.startAyah);
                  }
                }}
                defaultValue=""
                className="rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-2 py-1 text-[11px] text-[#44403C] focus:border-[#0F5132] focus:outline-none"
              >
                <option value="" disabled>
                  الأجزاء (30)
                </option>
                {THIRTY_JUZ.map((j) => (
                  <option key={j.juz} value={j.juz}>
                    {j.name} — {j.startSurahName}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
              <input
                type="text"
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
                placeholder="ابحث باسم السورة أو رقمها..."
                className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] py-2 pr-9 pl-3 text-xs text-[#141311] placeholder:text-[#A8A29E] focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1">
              {(['all', 'مكية', 'مدنية'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRevelationFilter(f)}
                  className={`flex-1 rounded-md py-1 text-[11px] font-medium cursor-pointer ${
                    revelationFilter === f
                      ? 'bg-white text-[#141311]'
                      : 'text-[#57534E]'
                  }`}
                >
                  {f === 'all' ? 'الكل' : f}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F4F1EA]">
            {filteredSurahs.map((s) => {
              const active = s.number === surahNum;
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setSurahNum(s.number)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-right transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F5132]/[0.07] text-[#0F5132]'
                      : 'hover:bg-[#FAF9F6] text-[#141311]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums ${
                        active
                          ? 'bg-[#0F5132] text-white'
                          : 'bg-[#F3F1EC] text-[#57534E]'
                      }`}
                    >
                      {toArabicDigits(s.number)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold truncate">
                        سورة {s.name}
                      </div>
                      <div className="text-[11px] text-[#78716C]">
                        {s.type} · {toArabicDigits(s.ayahCount)} آية
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Column 2: Main Mushaf Reading Canvas + 18-Sheikh Audio Bar (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          {/* Reader Toolbar & 18-Sheikh Audio Player */}
          <div className="rounded-2xl border border-[#E7E5E0] bg-white p-4 space-y-4">
            {/* Top row: Mobile Surah Drawer trigger + Mode + Tajweed + Paper theme */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileIndexOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] px-3 py-2 text-xs font-semibold text-[#141311] cursor-pointer"
                >
                  <List className="h-4 w-4 text-[#0F5132]" />
                  <span>سورة {currentSurahMeta.name}</span>
                </button>

                <div className="flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1">
                  <button
                    type="button"
                    onClick={() => setReaderMode('mushaf')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                      readerMode === 'mushaf'
                        ? 'bg-white text-[#141311]'
                        : 'text-[#57534E]'
                    }`}
                  >
                    صفحة المصحف
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderMode('cards')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                      readerMode === 'cards'
                        ? 'bg-white text-[#141311]'
                        : 'text-[#57534E]'
                    }`}
                  >
                    آية وتفسير
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowTajweed((t) => !t)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    showTajweed
                      ? 'border-[#0F5132] bg-[#0F5132]/[0.07] text-[#0F5132]'
                      : 'border-[#E7E5E0] text-[#57534E]'
                  }`}
                >
                  التجويد الملون
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(20, s - 2))}
                  aria-label="تصغير الخط"
                  className="h-8 w-8 rounded-lg border border-[#E7E5E0] text-xs font-bold text-[#44403C] hover:border-[#141311] cursor-pointer"
                >
                  أ-
                </button>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(42, s + 2))}
                  aria-label="تكبير الخط"
                  className="h-8 w-8 rounded-lg border border-[#E7E5E0] text-xs font-bold text-[#44403C] hover:border-[#141311] cursor-pointer"
                >
                  أ+
                </button>
                <div className="flex items-center gap-1 mr-1">
                  {(
                    [
                      {id: 'parchment', bg: '#FCF8EE', label: 'ورق مصحفي'},
                      {id: 'alabaster', bg: '#FFFFFF', label: 'أبيض نقي'},
                      {id: 'night', bg: '#121614', label: 'ليلي مريح'},
                    ] as Array<{id: PaperTheme; bg: string; label: string}>
                  ).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      title={th.label}
                      aria-label={th.label}
                      onClick={() => setPaperTheme(th.id)}
                      style={{backgroundColor: th.bg}}
                      className={`h-6 w-6 rounded-full border cursor-pointer ${
                        paperTheme === th.id
                          ? 'ring-2 ring-[#0F5132] ring-offset-1 border-[#0F5132]'
                          : 'border-[#C9C4BA]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Integrated 18-Sheikh Recitation Audio Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EDE6] pt-3.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F5132] text-white hover:bg-[#0B3E26] transition-colors cursor-pointer shrink-0"
                >
                  {audioLoading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => playAyahNumber(playingAyahNum - 1)}
                  aria-label="الآية السابقة"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5E0] text-[#44403C] hover:border-[#141311] cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => playAyahNumber(playingAyahNum + 1)}
                  aria-label="الآية التالية"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5E0] text-[#44403C] hover:border-[#141311] cursor-pointer"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRepeatMode((m) =>
                      m === 'off' ? 'ayah' : m === 'ayah' ? 'surah' : 'off'
                    )
                  }
                  title="وضع التكرار للحفظ"
                  className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    repeatMode !== 'off'
                      ? 'border-[#0F5132] bg-[#0F5132]/[0.07] text-[#0F5132]'
                      : 'border-[#E7E5E0] text-[#57534E]'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  <span>
                    {repeatMode === 'off'
                      ? 'تكرار'
                      : repeatMode === 'ayah'
                        ? 'تكرار الآية'
                        : 'تكرار السورة'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPlaybackRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 0.8 : 1))
                  }
                  className="h-9 rounded-lg border border-[#E7E5E0] px-2.5 text-xs font-medium tabular-nums text-[#57534E] hover:border-[#141311] cursor-pointer"
                >
                  {playbackRate}×
                </button>
              </div>

              {/* 18-Sheikh Selector Dropdown */}
              <div className="flex items-center gap-2 flex-1 min-w-[200px] sm:max-w-[260px]">
                <Volume2 className="h-4 w-4 shrink-0 text-[#0F5132]" />
                <select
                  aria-label="اختيار القارئ من بين 18 شيخاً"
                  value={selectedReciter.id}
                  onChange={(e) => {
                    const found = RECITERS.find((r) => r.id === e.target.value);
                    if (found) onSelectReciter(found);
                  }}
                  className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-2.5 py-2 text-xs font-semibold text-[#141311] focus:border-[#0F5132] focus:outline-none"
                >
                  {RECITERS.map((r, i) => (
                    <option key={r.id} value={r.id}>
                      {toArabicDigits(i + 1)}. {r.name} ({r.country})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Interactive Tajweed Color Legend */}
            {showTajweed && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#F0EDE6] pt-3 text-[11px] text-[#57534E]">
                <span className="font-semibold text-[#141311]">دليل ألوان التجويد:</span>
                {KEY_LEGEND_RULES.map((rule) => (
                  <button
                    key={rule.code}
                    type="button"
                    onClick={() => setHoveredRule(rule)}
                    className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{backgroundColor: rule.color}}
                    />
                    <span>{rule.shortName}</span>
                  </button>
                ))}
              </div>
            )}

            {hoveredRule && showTajweed && (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF9F6] border border-[#E7E5E0] px-3 py-2 text-xs">
                <div>
                  <span
                    className="font-bold ml-2"
                    style={{color: hoveredRule.color}}
                  >
                    {hoveredRule.name}:
                  </span>
                  <span className="text-[#44403C]">{hoveredRule.description}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHoveredRule(null)}
                  className="text-[#78716C] hover:text-[#141311] cursor-pointer"
                  aria-label="إغلاق شرح الحكم"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Authentic Uthmani Mushaf Page */}
          <div
            className={`rounded-2xl border p-6 sm:p-8 transition-colors ${paperStyles[paperTheme]}`}
          >
            {/* Ornamental Surah Header Banner */}
            <div className="text-center border-b border-current/12 pb-5 mb-6">
              <div className="text-xs opacity-70">
                {currentSurahMeta.type} · {toArabicDigits(currentSurahMeta.ayahCount)} آية ·
                الجزء {toArabicDigits(surahData?.ayahs[0]?.juz || 1)}
              </div>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold">
                سُورَةُ {currentSurahMeta.name}
              </h1>
              {surahNum !== 1 && surahNum !== 9 && (
                <p className="mt-4 font-quran text-2xl sm:text-3xl text-[#9A6F1D]">
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                </p>
              )}
            </div>

            {loading && (
              <div className="py-16 text-center space-y-3">
                <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#0F5132]/25 border-t-[#0F5132]" />
                <p className="text-xs opacity-75">
                  جاري تحميل السورة بالرسم العثماني والتجويد والتفسير...
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-center text-xs text-red-800 space-y-2.5">
                <div>{error}</div>
                <button
                  type="button"
                  onClick={() => setRetryCount((c) => c + 1)}
                  className="inline-flex items-center justify-center rounded-lg bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3E26] transition-colors cursor-pointer"
                >
                  إعادة المحاولة
                </button>
              </div>
            )}

            {!loading && !error && surahData && readerMode === 'mushaf' && (
              <div
                className="font-quran text-justify leading-[2.35]"
                style={{fontSize: `${fontSize}px`}}
              >
                {surahData.ayahs.map((ayah) => {
                  const isActive =
                    ayah.numberInSurah === selectedAyahNum ||
                    (isPlaying && ayah.numberInSurah === playingAyahNum);
                  return (
                    <span
                      key={ayah.numberInSurah}
                      onClick={() => setSelectedAyahNum(ayah.numberInSurah)}
                      onDoubleClick={() => playAyahNumber(ayah.numberInSurah)}
                      className={`inline cursor-pointer rounded-md px-1 transition-colors ${
                        isActive
                          ? paperTheme === 'night'
                            ? 'bg-[#0F5132]/40'
                            : 'bg-[#0F5132]/12'
                          : 'hover:bg-current/[0.04]'
                      }`}
                    >
                      {renderAyahText(ayah)}{' '}
                      <span
                        className="inline-block font-display text-[0.78em] text-[#9A6F1D] mx-1 select-none"
                        title={`الآية ${toArabicDigits(ayah.numberInSurah)}`}
                      >
                        ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                      </span>{' '}
                    </span>
                  );
                })}
              </div>
            )}

            {!loading && !error && surahData && readerMode === 'cards' && (
              <div className="divide-y divide-current/10">
                {surahData.ayahs.map((ayah) => {
                  const isActive = ayah.numberInSurah === selectedAyahNum;
                  const saved = isBookmarked(ayah.numberInSurah);
                  return (
                    <div
                      key={ayah.numberInSurah}
                      onClick={() => setSelectedAyahNum(ayah.numberInSurah)}
                      className={`py-5 first:pt-0 transition-colors cursor-pointer ${
                        isActive ? 'opacity-100' : 'opacity-95'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3 text-xs opacity-75">
                        <span className="tabular-nums font-medium">
                          الآية {toArabicDigits(ayah.numberInSurah)} · صفحة{' '}
                          {toArabicDigits(ayah.page)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playAyahNumber(ayah.numberInSurah);
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-current/10 cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>استماع</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(ayah);
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-current/10 cursor-pointer"
                          >
                            {saved ? (
                              <BookmarkCheck className="h-3.5 w-3.5 text-[#0F5132]" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" />
                            )}
                            <span>{saved ? 'محفوظة' : 'علامة'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyAyah(ayah);
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-current/10 cursor-pointer"
                          >
                            {copiedAyah === ayah.numberInSurah ? (
                              <Check className="h-3.5 w-3.5 text-[#0F5132]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>نسخ</span>
                          </button>
                        </div>
                      </div>

                      <p
                        className="font-quran leading-[2.2]"
                        style={{fontSize: `${fontSize}px`}}
                      >
                        {renderAyahText(ayah)}{' '}
                        <span className="text-[#9A6F1D] font-display text-[0.8em]">
                          ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                        </span>
                      </p>

                      <p className="mt-3 text-sm opacity-80 leading-relaxed font-sans">
                        {tafsirSource === 'muyassar'
                          ? ayah.tafsirMuyassar
                          : ayah.tafsirJalalayn}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Next / Previous Surah Footer */}
            <div className="mt-8 pt-5 border-t border-current/12 flex items-center justify-between text-xs font-semibold">
              <button
                type="button"
                disabled={surahNum <= 1}
                onClick={() => setSurahNum((n) => Math.max(1, n - 1))}
                className="disabled:opacity-35 hover:underline cursor-pointer"
              >
                → السورة السابقة
              </button>
              <span className="opacity-70 tabular-nums">
                {toArabicDigits(surahNum)} / {toArabicDigits(114)}
              </span>
              <button
                type="button"
                disabled={surahNum >= 114}
                onClick={() => setSurahNum((n) => Math.min(114, n + 1))}
                className="disabled:opacity-35 hover:underline cursor-pointer"
              >
                السورة التالية ←
              </button>
            </div>
          </div>
        </div>

        {/* Column 3: Tafsir, Extracted Tajweed Rules & Bookmarks Panel (3 cols) */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
          {/* Active Ayah Tafsir & Tajweed Inspector */}
          <div className="rounded-2xl border border-[#E7E5E0] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#0F5132]" />
                <h3 className="text-sm font-semibold text-[#141311]">
                  التفسير وأحكام الآية {toArabicDigits(selectedAyahNum)}
                </h3>
              </div>
              {activeAyah && (
                <button
                  type="button"
                  onClick={() => playAyahNumber(activeAyah.numberInSurah)}
                  className="text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer"
                >
                  استماع
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1">
              <button
                type="button"
                onClick={() => setTafsirSource('muyassar')}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                  tafsirSource === 'muyassar'
                    ? 'bg-white text-[#141311]'
                    : 'text-[#57534E]'
                }`}
              >
                التفسير الميسر
              </button>
              <button
                type="button"
                onClick={() => setTafsirSource('jalalayn')}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                  tafsirSource === 'jalalayn'
                    ? 'bg-white text-[#141311]'
                    : 'text-[#57534E]'
                }`}
              >
                تفسير الجلالين
              </button>
            </div>

            {activeAyah ? (
              <div className="space-y-4">
                <p className="text-sm text-[#292524] leading-[1.9]">
                  {tafsirSource === 'muyassar'
                    ? activeAyah.tafsirMuyassar
                    : activeAyah.tafsirJalalayn}
                </p>

                <div className="flex items-center gap-2 pt-2 border-t border-[#F0EDE6]">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(activeAyah)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E7E5E0] py-2 text-xs font-medium text-[#44403C] hover:border-[#0F5132] hover:text-[#0F5132] cursor-pointer"
                  >
                    {isBookmarked(activeAyah.numberInSurah) ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5 text-[#0F5132]" />
                        <span>علامة محفوظة</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>حفظ علامة</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyAyah(activeAyah)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E7E5E0] py-2 text-xs font-medium text-[#44403C] hover:border-[#141311] cursor-pointer"
                  >
                    {copiedAyah === activeAyah.numberInSurah ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0F5132]" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>نسخ الآية</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Auto-Extracted Tajweed Rules in this Ayah */}
                {activeAyahTajweedRules.length > 0 && (
                  <div className="border-t border-[#F0EDE6] pt-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#141311]">
                      أحكام التجويد في هذه الآية ({toArabicDigits(activeAyahTajweedRules.length)})
                    </div>
                    <div className="space-y-2 max-h-56 overflow-y-auto pl-1">
                      {activeAyahTajweedRules.map((rule) => (
                        <div
                          key={rule.code}
                          className="rounded-lg bg-[#FAF9F6] p-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2 font-semibold">
                            <span
                              className="h-2.5 w-2.5 rounded-sm shrink-0"
                              style={{backgroundColor: rule.color}}
                            />
                            <span style={{color: rule.color}}>{rule.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#57534E] leading-relaxed">
                            {rule.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#78716C]">
                اضغط على أي آية في المصحف لعرض تفسيرها وأحكام التجويد فيها.
              </p>
            )}
          </div>

          {/* Saved Bookmarks */}
          {bookmarks.length > 0 && (
            <div className="rounded-2xl border border-[#E7E5E0] bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#141311]">
                العلامات المرجعية ({toArabicDigits(bookmarks.length)})
              </h3>
              <div className="divide-y divide-[#F0EDE6] max-h-48 overflow-y-auto">
                {bookmarks.map((bm) => (
                  <button
                    key={`${bm.surahNumber}-${bm.ayahNumber}`}
                    type="button"
                    onClick={() => {
                      setSurahNum(bm.surahNumber);
                      setSelectedAyahNum(bm.ayahNumber);
                    }}
                    className="w-full py-2.5 text-right hover:text-[#0F5132] cursor-pointer"
                  >
                    <div className="text-xs font-semibold">
                      سورة {bm.surahName} · الآية {toArabicDigits(bm.ayahNumber)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#78716C] truncate font-quran">
                      {bm.snippet}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Surah Index Sheet */}
      {mobileIndexOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end bg-black/50 backdrop-blur-[1px]">
          <div className="w-full max-h-[82vh] flex flex-col rounded-t-3xl bg-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E5E0]">
              <h3 className="font-semibold text-sm text-[#141311]">
                اختر السورة (114 سورة)
              </h3>
              <button
                type="button"
                onClick={() => setMobileIndexOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 border-b border-[#F0EDE6]">
              <input
                type="text"
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
                placeholder="ابحث باسم السورة..."
                className="w-full rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-4 py-2.5 text-sm"
              />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#F0EDE6]">
              {filteredSurahs.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => {
                    setSurahNum(s.number);
                    setMobileIndexOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-5 py-3.5 text-right ${
                    s.number === surahNum ? 'bg-[#0F5132]/[0.07] text-[#0F5132]' : ''
                  }`}
                >
                  <span className="font-display text-lg font-bold">
                    {toArabicDigits(s.number)}. سورة {s.name}
                  </span>
                  <span className="text-xs text-[#78716C]">
                    {s.type} · {toArabicDigits(s.ayahCount)} آية
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
