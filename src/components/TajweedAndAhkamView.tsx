import {BookOpen, Pause, Play, Volume2} from 'lucide-react';
import {useMemo, useRef, useState} from 'react';
import type {TajweedLesson} from '../data/islamicContent';
import {FIQH_AHKAM_VERSES, TAJWEED_LESSONS} from '../data/islamicContent';
import {toArabicDigits} from '../utils/arabic';
import type {Reciter} from '../data/reciters';
import {getAudioUrl, RECITERS} from '../data/reciters';

interface TajweedAndAhkamViewProps {
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  onOpenInMushaf: (surah: number, ayah: number) => void;
}

const CATEGORIES: Array<'الكل' | TajweedLesson['category']> = [
  'الكل',
  'نون وميم',
  'المدود',
  'القلقلة والصفات',
  'اللامات',
];

export function TajweedAndAhkamView({
  selectedReciter,
  onSelectReciter,
  onOpenInMushaf,
}: TajweedAndAhkamViewProps) {
  const [category, setCategory] = useState<'الكل' | TajweedLesson['category']>('الكل');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const visibleLessons = useMemo(() => {
    if (category === 'الكل') return TAJWEED_LESSONS;
    return TAJWEED_LESSONS.filter((l) => l.category === category);
  }, [category]);

  const togglePlayExample = (id: string, surah: number, ayah: number) => {
    const a = audioRef.current;
    if (!a) return;
    if (playingId === id) {
      a.pause();
      setPlayingId(null);
      return;
    }
    a.src = getAudioUrl(selectedReciter.folder, surah, ayah);
    a.play()
      .then(() => setPlayingId(id))
      .catch(() => setPlayingId(null));
  };

  return (
    <div className="space-y-10">
      <audio
        ref={audioRef}
        onEnded={() => setPlayingId(null)}
        onError={() => setPlayingId(null)}
      />

      {/* Section 1: Interactive Tajweed Rules Encyclopedia */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E5E0] pb-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-[#141311]">
              موسوعة أحكام التجويد والتلاوة التطبيقية
            </h2>
            <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
              تعرّف على أحكام النون الساكنة والتنوين والمدود والقلقلة والغنة مع أمثلة قرآنية
              بالخط العثماني وإمكانية الاستماع للتطبيق الصوتي الفوري بصوت أي شيخ من القراء الـ 18.
            </p>
          </div>

          <div className="flex items-center gap-2 min-w-[220px]">
            <Volume2 className="h-4 w-4 text-[#0F5132] shrink-0" />
            <select
              aria-label="اختيار القارئ لسماع أمثلة التجويد"
              value={selectedReciter.id}
              onChange={(e) => {
                const found = RECITERS.find((r) => r.id === e.target.value);
                if (found) onSelectReciter(found);
              }}
              className="w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-xs font-semibold text-[#141311] focus:border-[#0F5132] focus:outline-none"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1.5 w-fit">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === c
                  ? 'bg-white text-[#141311] shadow-xs'
                  : 'text-[#57534E] hover:text-[#141311]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Lessons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleLessons.map((lesson) => {
            const isPlaying = playingId === lesson.id;
            return (
              <article
                key={lesson.id}
                className="flex flex-col rounded-2xl border border-[#E7E5E0] bg-white p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#57534E]">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm"
                        style={{backgroundColor: lesson.color}}
                      />
                      <span>{lesson.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>الحروف: {lesson.letters}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-2xl font-bold text-[#141311]">
                      {lesson.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      togglePlayExample(
                        lesson.id,
                        lesson.surahNumber,
                        lesson.ayahNumber
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPlaying
                        ? 'bg-[#0F5132] text-white'
                        : 'border border-[#E7E5E0] text-[#141311] hover:border-[#0F5132] hover:text-[#0F5132]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-current" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>سماع المثال</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-sm text-[#292524] leading-relaxed">
                  {lesson.rule}
                </p>

                <div className="text-xs text-[#57534E] leading-relaxed">
                  <span className="font-semibold text-[#141311]">كيفية النطق: </span>
                  {lesson.howToRead}
                </div>

                <div className="mt-auto rounded-xl bg-[#FCF8EE] border border-[#E7DFC8] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-quran text-2xl text-[#1F1A12] leading-relaxed">
                      ﴿ {lesson.exampleText} ﴾
                    </div>
                    <div className="mt-1 text-[11px] text-[#78716C]">
                      سورة {lesson.surahName} · الآية{' '}
                      {toArabicDigits(lesson.ayahNumber)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenInMushaf(lesson.surahNumber, lesson.ayahNumber)
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>افتح في المصحف</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Selected Fiqh & Ahkam Verses */}
      <section className="space-y-5 border-t border-[#E7E5E0] pt-8">
        <div>
          <h3 className="font-display text-2xl font-bold text-[#141311]">
            آيات الأحكام الشرعية المختارة في القرآن الكريم
          </h3>
          <p className="mt-1 text-sm text-[#57534E]">
            انتقل مباشرة لقراءة وتفسير وسماع أبرز آيات الأحكام في المعاملات والأسرة والعبادات
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FIQH_AHKAM_VERSES.map((item) => {
            const isPlaying = playingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col rounded-2xl border border-[#E7E5E0] bg-white p-5 space-y-3"
              >
                <div className="text-xs text-[#0F5132] font-semibold">
                  سورة {item.surahName} · الآية {toArabicDigits(item.ayahNumber)}
                </div>
                <h4 className="text-base font-semibold text-[#141311]">
                  {item.topic}
                </h4>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  {item.summary}
                </p>
                <div className="mt-auto pt-3 border-t border-[#F0EDE6] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenInMushaf(item.surahNumber, item.ayahNumber)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#141311] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F5132] transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>القراءة والتفسير</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      togglePlayExample(item.id, item.surahNumber, item.ayahNumber)
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>استماع</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
