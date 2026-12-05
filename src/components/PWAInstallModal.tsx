import {Check, Copy, Download, ExternalLink, Smartphone, WifiOff, X} from 'lucide-react';
import {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {triggerBlobDownload} from '../utils/arabic';

interface PWAInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#92400E] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>وضع عدم الاتصال — يتم استخدام السور والمواقيت المحفوظة</span>
    </div>
  );
}

interface PWAInstallButtonProps {
  onOpenGuide: () => void;
}

export function PWAInstallButton({onOpenGuide}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, install} = usePWAInstall();

  if (isInstalled) {
    return (
      <button
        type="button"
        onClick={onOpenGuide}
        className="inline-flex items-center gap-2 rounded-lg border border-[#0F5132]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F5132] hover:bg-[#0F5132] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="h-3.5 w-3.5" />
        <span>حزمة جوجل بلاي</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (isInstallable) {
          install().then((accepted) => {
            if (!accepted) onOpenGuide();
          });
        } else {
          onOpenGuide();
        }
      }}
      className="inline-flex items-center gap-2 rounded-lg bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3E26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      <Download className="h-3.5 w-3.5" />
      <span>تثبيت التطبيق</span>
    </button>
  );
}

export function PWAInstallModal({open, onClose}: PWAInstallModalProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [tab, setTab] = useState<'install' | 'playstore'>('install');
  const [packageId, setPackageId] = useState('io.github.abuelkher3344_del.twa');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const basePath = import.meta.env.BASE_URL || './';
  const resolvedBaseUrl =
    typeof window !== 'undefined'
      ? new URL(basePath, window.location.href).href
      : 'https://abuelkher3344-del.github.io/-noor-tilawah/';
  const normalizedBaseUrl = resolvedBaseUrl.endsWith('/')
    ? resolvedBaseUrl
    : `${resolvedBaseUrl}/`;
  const parsedBase = new URL(normalizedBaseUrl);
  const host = parsedBase.host;
  const startUrl = parsedBase.pathname;

  const twaManifestObj = {
    packageId,
    host,
    name: 'نور التلاوة — القرآن الكريم والأذان والتفسير',
    launcherName: 'نور التلاوة',
    display: 'standalone',
    themeColor: '#0F5132',
    themeColorDark: '#082E1C',
    navigationColor: '#0F5132',
    backgroundColor: '#F7F4EE',
    enableNotifications: true,
    startUrl,
    iconUrl: `${normalizedBaseUrl}pwa-512x512.png`,
    maskableIconUrl: `${normalizedBaseUrl}pwa-maskable-512x512.png`,
    webManifestUrl: `${normalizedBaseUrl}manifest.webmanifest`,
    appVersionName: '1.0.0',
    appVersionCode: 1,
    orientation: 'portrait',
    features: {
      locationDelegation: {enabled: true},
    },
  };

  const bubblewrapCommand = `npx @bubblewrap/cli init --manifest="${normalizedBaseUrl}manifest.webmanifest" && npx @bubblewrap/cli build`;

  const handleDownloadTwa = () => {
    const blob = new Blob([JSON.stringify(twaManifestObj, null, 2)], {
      type: 'application/json',
    });
    triggerBlobDownload(blob, 'twa-manifest.json');
  };

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="تثبيت التطبيق والنشر على متجر جوجل بلاي"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#E7E5E0] bg-white p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={`${basePath}pwa-192x192.png`}
              alt="أيقونة نور التلاوة"
              className="h-12 w-12 rounded-xl border border-[#E7E5E0]"
            />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#141311]">
                تثبيت «نور التلاوة» والنشر على جوجل بلاي
              </h3>
              <p className="text-xs text-[#57534E]">
                تطبيق ويب تقدمي كامل (PWA + Android TWA) يعمل دون إنترنت وبأيقونة مستقلة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#141311] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1.5 rounded-xl bg-[#EFECE5] p-1">
          <button
            type="button"
            onClick={() => setTab('install')}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'install'
                ? 'bg-white text-[#141311] shadow-xs'
                : 'text-[#57534E] hover:text-[#141311]'
            }`}
          >
            التثبيت الفوري على الجوال
          </button>
          <button
            type="button"
            onClick={() => setTab('playstore')}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'playstore'
                ? 'bg-white text-[#141311] shadow-xs'
                : 'text-[#57534E] hover:text-[#141311]'
            }`}
          >
            التجهيز والنشر على Google Play
          </button>
        </div>

        {tab === 'install' && (
          <div className="space-y-4">
            {/* Direct Open-in-New-Tab & Copy App Link Box */}
            <div className="rounded-xl border border-[#0F5132]/25 bg-[#0F5132]/[0.04] p-4 space-y-2.5 text-xs">
              <div className="font-semibold text-[#0F5132]">
                الخطوة الأولى: افتح التطبيق في نافذة متصفح مستقلة
              </div>
              <p className="text-[#44403C] leading-relaxed">
                اضغط على الزر الأخضر بالأسفل لفتح التطبيق في نافذة مستقلة (Tab جديد)، أو انسخ
                الرابط وأرسله لجوالك عبر واتساب ثم افتحه في Chrome أو Safari:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={normalizedBaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5132] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3E26] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>افتح التطبيق في نافذة جديدة</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText('app-url', normalizedBaseUrl)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-xs font-medium text-[#141311] hover:border-[#0F5132] cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === 'app-url' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0F5132]" />
                      <span>تم نسخ الرابط</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>نسخ رابط التطبيق</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {isInstalled ? (
              <div className="rounded-xl bg-[#0F5132]/[0.07] p-4 text-xs font-medium text-[#0F5132]">
                التطبيق مثبت بالفعل ويعمل بوضع الشاشة المستقلة (Standalone) على جهازك.
              </div>
            ) : isInstallable ? (
              <div className="space-y-3">
                <p className="text-xs text-[#44403C] leading-relaxed">
                  جهازك يدعم التثبيت الفوري بنقرة واحدة ليظهر التطبيق بأيقونته الكاملة على الشاشة
                  الرئيسية ويعمل بسلاسة مع التخزين المؤقت للسور والأذكار والمواقيت.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0B3E26] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>تثبيت التطبيق الآن على جهازي</span>
                </button>
              </div>
            ) : isIOS ? (
              <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 space-y-2 text-xs text-[#44403C] leading-relaxed">
                <div className="font-semibold text-[#141311]">
                  خطوات التثبيت على iPhone و iPad (Safari):
                </div>
                <p>1. اضغط على زر «مشاركة» (Share) في شريط Safari السفلي.</p>
                <p>2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</p>
                <p>3. اضغط «إضافة» وسيعمل التطبيق بوضع الشاشة الكاملة كأي تطبيق أصلي.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 space-y-2 text-xs text-[#44403C] leading-relaxed">
                <div className="font-semibold text-[#141311]">
                  خطوات التثبيت على الكمبيوتر وجوال Android (متصفح Chrome):
                </div>
                <p>
                  1. اضغط «افتح التطبيق في نافذة جديدة» بالأعلى لفتح التطبيق في تبويب Chrome مستقل.
                </p>
                <p>
                  2. على الكمبيوتر: اضغط أيقونة التثبيت الصغيرة في شريط العنوان بالأعلى، أو اضغط
                  قائمة المتصفح (⋮) ثم «تثبيت نور التلاوة».
                </p>
                <p>
                  3. على جوال أندرويد: افتح الرابط في Chrome ثم اضغط النقاط الثلاث (⋮) واختر
                  «تثبيت التطبيق / Install App».
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#F0EDE6] text-xs">
              <div>
                <div className="font-semibold text-[#141311]">الأيقونات القياسية</div>
                <div className="text-[#57534E] mt-0.5">
                  192×192 · 512×512 · Maskable · iOS 180×180
                </div>
              </div>
              <div>
                <div className="font-semibold text-[#141311]">العمل دون اتصال</div>
                <div className="text-[#57534E] mt-0.5">
                  تخزين ذكي للخطوط والسور المقروءة والمواقيت
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'playstore' && (
          <div className="space-y-4 text-xs text-[#44403C] leading-relaxed">
            {/* Direct Clickable Publishing & Monetization Links */}
            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 space-y-2.5">
              <div className="font-semibold text-[#141311]">
                الروابط المباشرة للتحويل والنشر على Google Play (اضغط للدخول مباشرة):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href="https://www.pwabuilder.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E7E5E0] bg-white px-3 py-2.5 font-medium text-[#141311] hover:border-[#0F5132] hover:text-[#0F5132] transition-colors"
                >
                  <span>1. موقع PWABuilder (لصنع ملف .aab)</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <a
                  href="https://play.google.com/console"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E7E5E0] bg-white px-3 py-2.5 font-medium text-[#141311] hover:border-[#0F5132] hover:text-[#0F5132] transition-colors"
                >
                  <span>2. لوحة Google Play Console</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <a
                  href={`${normalizedBaseUrl}privacy.html`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E7E5E0] bg-white px-3 py-2.5 font-medium text-[#141311] hover:border-[#0F5132] hover:text-[#0F5132] transition-colors"
                >
                  <span>3. صفحة سياسة الخصوصية (Privacy)</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <a
                  href={`${normalizedBaseUrl}manifest.webmanifest`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E7E5E0] bg-white px-3 py-2.5 font-medium text-[#141311] hover:border-[#0F5132] hover:text-[#0F5132] transition-colors"
                >
                  <span>4. فحص ملف Manifest الجاهز</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="font-semibold text-[#141311]">
                معرّف الحزمة على جوجل بلاي (Android Package ID)
              </span>
              <input
                type="text"
                dir="ltr"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-2 text-xs text-left text-[#141311] focus:border-[#0F5132] focus:outline-none"
              />
            </label>

            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 space-y-2">
              <div className="font-semibold text-[#141311]">
                أمر التحويل الاحترافي عبر Bubblewrap CLI (بديل PWABuilder):
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[#141311] px-3 py-2.5 text-[11px] text-stone-200 font-mono" dir="ltr">
                <span className="truncate">{bubblewrapCommand}</span>
                <button
                  type="button"
                  onClick={() => handleCopyText('cmd', bubblewrapCommand)}
                  className="shrink-0 text-[#F3D283] hover:text-white cursor-pointer"
                  aria-label="نسخ أمر البناء"
                >
                  {copiedKey === 'cmd' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleDownloadTwa}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F5132] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E26] transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>تنزيل ملف twa-manifest.json الجاهز</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
