import express from 'express';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_RECITERS = new Set<string>([
  'Alafasy_128kbps',
  'Abdul_Basit_Murattal_192kbps',
  'Husary_128kbps',
  'Minshawy_Murattal_128kbps',
  'MaherAlMuaiqly128kbps',
  'Abdurrahmaan_As-Sudais_192kbps',
  'Saood_ash-Shuraym_128kbps',
  'Yasser_Ad-Dussary_128kbps',
  'Nasser_Alqatami_128kbps',
  'Ghamadi_40kbps',
  'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
  'Abu_Bakr_Ash-Shaatree_128kbps',
  'Hani_Rifai_192kbps',
  'Ali_Jaber_64kbps',
  'Muhammad_Ayyoub_128kbps',
  'Fares_Abbad_64kbps',
  'Muhammad_Jibreel_128kbps',
  'Hudhaify_128kbps',
]);

const ALLOWED_ADHANS: Record<string, string> = {
  mulla:
    'https://archive.org/download/AzanAlharamAlmaki/AzanAlharamAlmaki_ali_mulla_01.mp3',
  mulla_old: 'https://archive.org/download/AzanAlHaram/AzanAlHaram.mp3',
  mulla_haram:
    'https://archive.org/download/2381435238435/%D8%A7%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%2023-8-1435%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B9%D9%84%D9%8A%20%D9%85%D9%84%D8%A7.mp3',
};

interface CachedAyah {
  numberInSurah: number;
  text: string;
}

interface CachedSurah {
  number: number;
  name: string;
  ayahs: CachedAyah[];
}

interface RichAyah {
  numberInSurah: number;
  number: number;
  juz: number;
  page: number;
  text: string;
  tajweedText: string;
  tafsirMuyassar: string;
  tafsirJalalayn: string;
}

interface RichSurah {
  number: number;
  name: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: RichAyah[];
}

const surahCache = new Map<number, CachedSurah>();
const richSurahCache = new Map<number, RichSurah>();
const adhanCache = new Map<string, Buffer>();

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Serve .well-known explicitly so Digital Asset Links (assetlinks.json) works in production
  app.use(
    '/.well-known',
    express.static(path.resolve(__dirname, 'public', '.well-known'), {
      dotfiles: 'allow',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.json')) {
          res.setHeader('Content-Type', 'application/json');
        }
      },
    })
  );

  // Serve static public files (PWA icons, manifest assets, assetlinks.json)
  app.use(express.static(path.resolve(__dirname, 'public')));

  // 1. Per-ayah Quran recitation audio proxy (18 verified Sheikhs, zero CORS)
  app.get('/api/audio', async (req, res) => {
    try {
      const reciter = String(req.query.reciter || '');
      const surah = Number(req.query.surah);
      const ayah = Number(req.query.ayah);

      if (!ALLOWED_RECITERS.has(reciter)) {
        res.status(400).json({error: 'Invalid reciter identifier'});
        return;
      }
      if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
        res.status(400).json({error: 'Invalid surah number'});
        return;
      }
      if (!Number.isInteger(ayah) || ayah < 1 || ayah > 286) {
        res.status(400).json({error: 'Invalid ayah number'});
        return;
      }

      const fileCode = `${pad3(surah)}${pad3(ayah)}.mp3`;
      const upstreamUrl = `https://everyayah.com/data/${reciter}/${fileCode}`;
      const upstream = await fetch(upstreamUrl);

      if (!upstream.ok) {
        res.status(upstream.status).json({error: 'Audio source unavailable'});
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buffer);
    } catch {
      res.status(502).json({error: 'Failed to load recitation audio'});
    }
  });

  // 2. Makkah Adhan audio proxy (Sheikh Ali Ahmed Mulla & Haramain)
  app.get('/api/adhan', async (req, res) => {
    try {
      const muezzin = String(req.query.muezzin || 'mulla');
      const upstreamUrl = ALLOWED_ADHANS[muezzin];
      if (!upstreamUrl) {
        res.status(400).json({error: 'Invalid muezzin selection'});
        return;
      }

      let buffer = adhanCache.get(muezzin);
      if (!buffer) {
        const upstream = await fetch(upstreamUrl);
        if (!upstream.ok) {
          res.status(502).json({error: 'Adhan audio unavailable'});
          return;
        }
        const ab = await upstream.arrayBuffer();
        buffer = Buffer.from(ab);
        adhanCache.set(muezzin, buffer);
      }

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buffer);
    } catch {
      res.status(502).json({error: 'Failed to load adhan audio'});
    }
  });

  // 3. Complete Surah bundle: Uthmani + Tajweed + Tafsir Muyassar + Tafsir Jalalayn
  app.get('/api/surah', async (req, res) => {
    try {
      const surah = Number(req.query.surah);
      if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
        res.status(400).json({error: 'Invalid surah number'});
        return;
      }

      let cached = richSurahCache.get(surah);
      if (!cached) {
        const upstream = await fetch(
          `https://api.alquran.cloud/v1/surah/${surah}/editions/quran-uthmani,quran-tajweed,ar.muyassar,ar.jalalayn`
        );
        if (!upstream.ok) {
          res.status(502).json({error: 'Quran editions API unavailable'});
          return;
        }
        const json = (await upstream.json()) as {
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
        };

        if (json.code !== 200 || !json.data || json.data.length < 4) {
          res.status(502).json({error: 'Incomplete Quran edition payload'});
          return;
        }

        const [uthmani, tajweed, muyassar, jalalayn] = json.data;
        cached = {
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
        richSurahCache.set(surah, cached);
      }

      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.json(cached);
    } catch {
      res.status(502).json({error: 'Failed to load Surah data'});
    }
  });

  // 4. Verse range endpoint (used by Cinema Video Studio)
  app.get('/api/verses', async (req, res) => {
    try {
      const surah = Number(req.query.surah);
      const start = Number(req.query.start);
      const end = Number(req.query.end);

      if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
        res.status(400).json({error: 'Invalid surah number'});
        return;
      }

      let surahData = surahCache.get(surah);
      if (!surahData) {
        const upstream = await fetch(
          `https://api.alquran.cloud/v1/surah/${surah}/quran-uthmani`
        );
        if (!upstream.ok) {
          res.status(502).json({error: 'Quran text API unavailable'});
          return;
        }
        const json = (await upstream.json()) as {
          code: number;
          data?: {
            number: number;
            name: string;
            ayahs: Array<{numberInSurah: number; text: string}>;
          };
        };
        if (json.code !== 200 || !json.data) {
          res.status(502).json({error: 'Invalid Quran API payload'});
          return;
        }
        surahData = {
          number: json.data.number,
          name: json.data.name,
          ayahs: json.data.ayahs.map((a) => ({
            numberInSurah: a.numberInSurah,
            text: a.text.replace(/^\uFEFF/, ''),
          })),
        };
        surahCache.set(surah, surahData);
      }

      const safeStart = Number.isInteger(start) && start >= 1 ? start : 1;
      const safeEnd =
        Number.isInteger(end) && end >= safeStart
          ? Math.min(end, surahData.ayahs.length)
          : Math.min(safeStart + 3, surahData.ayahs.length);

      const ayahs = surahData.ayahs.filter(
        (a) => a.numberInSurah >= safeStart && a.numberInSurah <= safeEnd
      );

      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.json({
        surahNumber: surahData.number,
        surahName: surahData.name,
        totalAyahs: surahData.ayahs.length,
        ayahs,
      });
    } catch {
      res.status(502).json({error: 'Failed to load Quranic verses'});
    }
  });

  // 5. Real-time Prayer Times & Hijri Calendar proxy (Aladhan API)
  app.get('/api/prayer-times', async (req, res) => {
    try {
      const lat = req.query.lat ? Number(req.query.lat) : null;
      const lng = req.query.lng ? Number(req.query.lng) : null;
      const city = String(req.query.city || 'Makkah').slice(0, 60);
      const country = String(req.query.country || 'Saudi Arabia').slice(0, 60);
      const method = Math.min(15, Math.max(1, Number(req.query.method) || 4));

      let upstreamUrl = '';
      if (
        lat !== null &&
        lng !== null &&
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180
      ) {
        upstreamUrl = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`;
      } else {
        upstreamUrl = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`;
      }

      const upstream = await fetch(upstreamUrl);
      if (!upstream.ok) {
        res.status(502).json({error: 'Prayer times API unavailable'});
        return;
      }

      const json = (await upstream.json()) as {
        code: number;
        data?: {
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
        };
      };

      if (json.code !== 200 || !json.data) {
        res.status(502).json({error: 'Invalid prayer times payload'});
        return;
      }

      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(json.data);
    } catch {
      res.status(502).json({error: 'Failed to load prayer times'});
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: hmrDisabled
        ? {middlewareMode: true, hmr: false, ws: false}
        : {middlewareMode: true, hmr: {server: httpServer}},
      appType: 'spa',
    });

    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Noor Al-Tilawah Quran App running on http://localhost:${PORT}`);
  });
}

startServer();
