import {BookOpen, Check, RotateCcw, Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {AzkarCategory} from '../data/islamicContent';
import {
  ASMA_ALLAH_AL_HUSNA,
  AZKAR_CATEGORIES,
  AZKAR_LIST,
  TASBIH_PRESETS,
  THIRTY_JUZ,
} from '../data/islamicContent';
import {toArabicDigits} from '../utils/arabic';

type IbadahTab = 'azkar' | 'tasbih' | 'khatmah' | 'asma';

interface IbadahHubViewProps {
  onOpenSurahInMushaf: (surah: number, ayah: number) => void;
}

const TASBIH_STORAGE_KEY = 'noor-altilawah-tasbih-total-v1';
const KHATMAH_STORAGE_KEY = 'noor-altilawah-khatmah-juz-v1';

export function IbadahHubView({onOpenSurahInMushaf}: IbadahHubViewProps) {
  const [activeTab, setActiveTab] = useState<IbadahTab>('azkar');

  // 1. Azkar state
  const [azkarCategory, setAzkarCategory] = useState<AzkarCategory>('morning');
  const [azkarProgress, setAzkarProgress] = useState<Record<string, number>>({});

  // 2. Digital Tasbih state
  const [tasbihPresetIdx, setTasbihPresetIdx] = useState(0);
  const [tasbihCount, setTasbihCount] = useState(0);
  const [tasbihTotal, setTasbihTotal] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(TASBIH_STORAGE_KEY)) || 0;
    } catch {
      return 0;
    }
  });

  // 3. Khatmah tracker state (completed Juz numbers)
  const [completedJuz, setCompletedJuz] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(KHATMAH_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });
  const [khatmahTargetDays, setKhatmahTargetDays] = useState(30);

  // 4. Asma Allah Al-Husna search
  const [asmaSearch, setAsmaSearch] = useState('');

  const filteredAzkar = useMemo(
    () => AZKAR_LIST.filter((z) => z.category === azkarCategory),
    [azkarCategory]
  );

  const currentPreset = TASBIH_PRESETS[tasbihPresetIdx] || TASBIH_PRESETS[0];

  const handleTasbihTap = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(18);
    }
    setTasbihCount((c) => c + 1);
    setTasbihTotal((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(TASBIH_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleJuz = (juz: number) => {
    setCompletedJuz((prev) => {
      const next = prev.includes(juz)
        ? prev.filter((j) => j !== juz)
        : [...prev, juz].sort((a, b) => a - b);
      try {
        localStorage.setItem(KHATMAH_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filteredAsma = useMemo(() => {
    const q = asmaSearch.trim();
    if (!q) return ASMA_ALLAH_AL_HUSNA;
    return ASMA_ALLAH_AL_HUSNA.filter(
      (a) => a.name.includes(q) || a.meaning.includes(q)
    );
  }, [asmaSearch]);

  const khatmahPct = Math.round((completedJuz.length / 30) * 100);
  const dailyPages = Math.ceil(604 / khatmahTargetDays);

  return (
    <div className="space-y-8">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E5E0] pb-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold text-[#141311]">
            واحة المسلم اليومية — الأذكار والمسبحة والختمة
          </h2>
          <p className="mt-2 text-sm text-[#57534E]">
            كل ما تحتاجه لوردك اليومي في مكان واحد: حصن المسلم التفاعلي، المسبحة الإلكترونية،
            متابع ختمة القرآن الكريم، وأسماء الله الحسنى.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1.5">
          {(
            [
              {id: 'azkar', label: 'أذكار المسلم'},
              {id: 'tasbih', label: 'المسبحة الإلكترونية'},
              {id: 'khatmah', label: 'متابع الختمة'},
              {id: 'asma', label: 'أسماء الله الحسنى'},
            ] as Array<{id: IbadahTab; label: string}>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#141311] shadow-xs'
                  : 'text-[#57534E] hover:text-[#141311]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Azkar Al-Muslim */}
      {activeTab === 'azkar' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1">
              {AZKAR_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAzkarCategory(cat.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    azkarCategory === cat.id
                      ? 'bg-white text-[#0F5132] font-semibold shadow-xs'
                      : 'text-[#57534E] hover:text-[#141311]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAzkarProgress({})}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141311] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>تصفير عداد الأذكار</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredAzkar.map((zikr) => {
              const done = azkarProgress[zikr.id] || 0;
              const isCompleted = done >= zikr.count;
              return (
                <div
                  key={zikr.id}
                  onClick={() => {
                    if (done < zikr.count) {
                      setAzkarProgress((p) => ({...p, [zikr.id]: done + 1}));
                    }
                  }}
                  className={`flex flex-col rounded-2xl border p-6 transition-all cursor-pointer select-none ${
                    isCompleted
                      ? 'border-[#0F5132]/40 bg-[#0F5132]/[0.04]'
                      : 'border-[#E7E5E0] bg-white hover:border-[#C9C4BA]'
                  }`}
                >
                  <p className="font-quran text-xl leading-[2.1] text-[#141311]">
                    {zikr.text}
                  </p>

                  <p className="mt-3 text-xs text-[#57534E] leading-relaxed">
                    {zikr.benefit}
                  </p>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#F0EDE6]">
                    <span className="text-xs text-[#78716C]">
                      {isCompleted ? 'أتممت هذا الذكر بحمد الله' : 'اضغط للعد'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums ${
                        isCompleted
                          ? 'bg-[#0F5132] text-white'
                          : 'bg-[#F3F1EC] text-[#141311]'
                      }`}
                    >
                      {isCompleted && <Check className="h-3.5 w-3.5" />}
                      {toArabicDigits(done)} / {toArabicDigits(zikr.count)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Digital Tasbih */}
      {activeTab === 'tasbih' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 flex flex-col items-center rounded-2xl border border-[#E7E5E0] bg-white p-8 text-center space-y-6">
            <div className="space-y-1">
              <div className="text-xs text-[#57534E]">
                الهدف الحالي: {toArabicDigits(currentPreset.target)} تسبيحة · إجمالي تسبيحاتك:{' '}
                <span className="font-semibold text-[#0F5132] tabular-nums">
                  {toArabicDigits(tasbihTotal)}
                </span>
              </div>
              <h3 className="font-quran text-2xl sm:text-3xl font-bold text-[#141311] leading-relaxed">
                {currentPreset.text}
              </h3>
            </div>

            {/* Large Tactile Circular Counter */}
            <button
              type="button"
              onClick={handleTasbihTap}
              aria-label="اضغط للتسبيح"
              className="relative flex h-56 w-56 flex-col items-center justify-center rounded-full border-4 border-[#0F5132] bg-[#FAF9F6] text-[#0F5132] shadow-sm transition-transform active:scale-95 hover:bg-[#0F5132]/[0.04] cursor-pointer select-none"
            >
              <span className="font-display text-6xl font-bold tabular-nums">
                {toArabicDigits(tasbihCount)}
              </span>
              <span className="mt-2 text-xs font-medium text-[#57534E]">
                اضغط للتسبيح
              </span>
            </button>

            <div className="w-full max-w-sm space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                <div
                  className="h-full bg-[#0F5132] transition-all"
                  style={{
                    width: `${Math.min(100, (tasbihCount / currentPreset.target) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>
                  الدورة الحالية: {toArabicDigits(Math.floor(tasbihCount / currentPreset.target))}
                </span>
                <button
                  type="button"
                  onClick={() => setTasbihCount(0)}
                  className="inline-flex items-center gap-1 font-medium text-[#44403C] hover:text-[#141311] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>تصفير العداد</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#E7E5E0] bg-white p-6 space-y-3">
            <h4 className="text-sm font-semibold text-[#141311]">
              اختر صيغة الذكر والتسبيح
            </h4>
            <div className="divide-y divide-[#F0EDE6]">
              {TASBIH_PRESETS.map((preset, idx) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setTasbihPresetIdx(idx);
                    setTasbihCount(0);
                  }}
                  className={`w-full py-3.5 text-right flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    idx === tasbihPresetIdx
                      ? 'text-[#0F5132] font-semibold'
                      : 'text-[#141311] hover:text-[#0F5132]'
                  }`}
                >
                  <span className="font-quran text-lg">{preset.text}</span>
                  <span className="text-xs text-[#78716C] tabular-nums shrink-0">
                    {toArabicDigits(preset.target)}×
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: 30-Juz Khatmah Tracker */}
      {activeTab === 'khatmah' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E7E5E0] bg-white p-6 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 flex-1 min-w-[240px]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#141311]">
                  تقدم الختمة: {toArabicDigits(completedJuz.length)} من{' '}
                  {toArabicDigits(30)} جزءاً
                </span>
                <span className="font-bold text-[#0F5132] tabular-nums">
                  {toArabicDigits(khatmahPct)}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                <div
                  className="h-full bg-[#0F5132] transition-all"
                  style={{width: `${khatmahPct}%`}}
                />
              </div>
              <div className="text-xs text-[#57534E]">
                الورد اليومي المقترح لختم القرآن في {toArabicDigits(khatmahTargetDays)} يوماً:{' '}
                <strong className="text-[#141311]">
                  {toArabicDigits(dailyPages)} صفحة يومياً
                </strong>{' '}
                (قرابة {toArabicDigits(Math.max(1, Math.round(dailyPages / 5)))} صفحات بعد كل صلاة).
              </div>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1">
              {[15, 30, 60].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setKhatmahTargetDays(days)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    khatmahTargetDays === days
                      ? 'bg-white text-[#0F5132]'
                      : 'text-[#57534E]'
                  }`}
                >
                  ختمة {toArabicDigits(days)} يوماً
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {THIRTY_JUZ.map((j) => {
              const done = completedJuz.includes(j.juz);
              return (
                <div
                  key={j.juz}
                  className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                    done
                      ? 'border-[#0F5132]/40 bg-[#0F5132]/[0.05]'
                      : 'border-[#E7E5E0] bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleJuz(j.juz)}
                    className="flex items-center gap-3 text-right flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                        done
                          ? 'bg-[#0F5132] text-white'
                          : 'bg-[#F3F1EC] text-[#44403C]'
                      }`}
                    >
                      {done ? <Check className="h-4 w-4" /> : toArabicDigits(j.juz)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#141311] truncate">
                        {j.name}
                      </div>
                      <div className="text-[11px] text-[#78716C] truncate">
                        يبدأ من سورة {j.startSurahName} ({toArabicDigits(j.startAyah)})
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSurahInMushaf(j.startSurah, j.startAyah)}
                    title="افتح في المصحف"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E7E5E0] text-[#0F5132] hover:bg-[#0F5132] hover:text-white transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Asma Allah Al-Husna */}
      {activeTab === 'asma' && (
        <div className="space-y-5">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              value={asmaSearch}
              onChange={(e) => setAsmaSearch(e.target.value)}
              placeholder="ابحث في أسماء الله الحسنى أو معانيها..."
              className="w-full rounded-xl border border-[#E7E5E0] bg-white py-2.5 pr-10 pl-4 text-xs text-[#141311] focus:border-[#0F5132] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredAsma.map((item, idx) => (
              <div
                key={item.name}
                className="rounded-2xl border border-[#E7E5E0] bg-white p-5 space-y-2"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl font-bold text-[#0F5132]">
                    {item.name}
                  </span>
                  <span className="text-[11px] text-[#A8A29E] tabular-nums">
                    {toArabicDigits(idx + 1)}
                  </span>
                </div>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  {item.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
