import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface ReadingInput {
  phase: string;
  bpm: number;
  spo2?: number;
  source: string;
  note?: string;
  timestamp: string;
}

interface AnalyzePayload {
  profile: {
    name?: string;
    age?: number;
    restingGoal?: number;
    conditions?: string;
  };
  readings: ReadingInput[];
  hrrSummary: {
    beforeBpm: number | null;
    afterBpm: number | null;
    recoveryBpm: number | null;
    hrrDrop: number | null;
  };
  symptoms: string[];
  criticalSymptoms: string[];
  lifestyle: {
    waterMl: number;
    steps: number;
    sleepHours: number;
    sleepQuality: number;
    caffeineCups: number;
    saltLevel: string;
    stressLevel: number;
    smoking: boolean;
    dietNotes: string;
    dietTags: string[];
    systolic?: number | null;
    diastolic?: number | null;
    weightKg?: number | null;
  };
  screenTimeMinutes: number;
  screenTimeGoalMinutes: number;
}

const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Rapor başlığı (Türkçe).' },
    summary: { type: 'string', description: 'Kullanıcının verilerine dayalı 2-4 cümlelik genel değerlendirme özeti.' },
    riskLevel: {
      type: 'string',
      enum: ['Düşük', 'Orta', 'Yüksek', 'Acil Dikkat'],
      description: 'Genel kardiyovasküler dikkat seviyesi.',
    },
    riskScore: { type: 'integer', description: '0 ile 100 arasında genel kalp sağlığı skoru (100 en iyi).' },
    phaseAnalysis: {
      type: 'object',
      properties: {
        beforeComment: { type: 'string' },
        afterComment: { type: 'string' },
        recoveryComment: { type: 'string' },
        hrrEvaluation: { type: 'string' },
      },
      required: ['beforeComment', 'afterComment', 'recoveryComment', 'hrrEvaluation'],
    },
    symptomEvaluation: { type: 'string', description: 'Seçili belirtilerin yorumu ve ne zaman doktora başvurulması gerektiği.' },
    urgentWarning: { type: 'string', description: 'Eğer kritik belirti varsa acil 112 uyarısı, yoksa boş string.' },
    dietAndLifestylePlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          action: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['category', 'action', 'reason'],
      },
      description: 'Diyet, su, uyku, ekran süresi ve egzersiz için 4-5 somut aksiyon maddesi.',
    },
    hourlyTips: {
      type: 'array',
      items: { type: 'string' },
      description: 'Kalp krizi önleme için gün içinde saatlik uygulanabilecek 3 kısa pratik uyarı.',
    },
    disclaimer: { type: 'string', description: 'Tıbbi tanı yerine geçmediğine dair net bilgilendirme.' },
  },
  required: [
    'title',
    'summary',
    'riskLevel',
    'riskScore',
    'phaseAnalysis',
    'symptomEvaluation',
    'urgentWarning',
    'dietAndLifestylePlan',
    'hourlyTips',
    'disclaimer',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const payload = req.body as AnalyzePayload | undefined;
      if (!payload || !Array.isArray(payload.readings)) {
        res.status(400).json({ error: 'Geçersiz analiz verisi gönderildi.' });
        return;
      }

      const ai = getGeminiClient();

      const promptData = {
        profil: {
          yas: payload.profile?.age ?? 'Belirtilmedi',
          hedefIstirahatNabiz: payload.profile?.restingGoal ?? 65,
          kronikDurumlar: payload.profile?.conditions || 'Belirtilmedi',
        },
        nabizFazOzet: {
          oncesiBpm: payload.hrrSummary?.beforeBpm,
          sonrasiBpm: payload.hrrSummary?.afterBpm,
          toparlanmaBpm: payload.hrrSummary?.recoveryBpm,
          toparlanmaDususuHRR: payload.hrrSummary?.hrrDrop,
        },
        sonOlcumler: payload.readings.slice(0, 20),
        belirtiler: payload.symptoms || [],
        kritikBelirtiler: payload.criticalSymptoms || [],
        yasamVeDiyet: payload.lifestyle,
        ekranSuresi: {
          bugunDakika: payload.screenTimeMinutes ?? 0,
          hedefDakika: payload.screenTimeGoalMinutes ?? 180,
        },
      };

      const systemInstruction = `Sen Diji Nabız uygulaması için çalışan, kanıta dayalı, empatik ve açık dilli bir kardiyovasküler sağlık danışmanısın.
Kurallar:
- Yanıtı tamamen doğal, sade ve anlaşılır Türkçe olarak üret.
- Kesinlikle tıbbi teşhis koyma; bunun bir sağlık takip ve farkındalık raporu olduğunu belirt.
- Eğer "kritikBelirtiler" dizisi boş değilse (göğüs ağrısı, sol kol uyuşması, nefes darlığı, soğuk terleme vb.), riskLevel değerini "Acil Dikkat" yap ve urgentWarning alanında gecikmeden 112 Acil Çağrı Merkezi'ne başvurulması gerektiğini net biçimde yaz.
- Toparlanma nabzı (HRR = Sonrası - Toparlanma) verisi varsa yorumla (genel literatürde 1. dakikada >= 12 atım düşüş olumlu kabul edilir; veri yoksa eksik olduğunu nazikçe belirt).
- Ekran süresi, su, uyku, kafein, tuz, stres ve diyet verilerine doğrudan atıfta bulunarak kişiselleştirilmiş öneriler üret.
- Abartılı korkutucu dil kullanma; somut, uygulanabilir, günlük hayatta kolayca yapılacak tavsiyeler ver.
- Tüm alanları JSON şemasına eksiksiz doldur.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Aşağıdaki Diji Nabız kullanıcı verilerini analiz ederek kapsamlı bir sağlık raporu oluştur:\n${JSON.stringify(promptData, null, 2)}`,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: REPORT_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Rapor yanıtı oluşturulamadı. Lütfen tekrar deneyin.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        report: {
          ...parsed,
          generatedAt: new Date().toISOString(),
        },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message === 'MISSING_API_KEY') {
        res.status(503).json({
          error: 'Yapay zeka servisi için API anahtarı henüz yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar panelini kontrol edin.',
        });
        return;
      }
      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'API anahtarı doğrulanamadı. Lütfen Ayarlar > Gizli Anahtarlar panelinden anahtarınızı kontrol edin.',
        });
        return;
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'İstek kotası aşıldı. Lütfen birkaç saniye bekleyip tekrar deneyin.',
        });
        return;
      }
      console.error('[Diji Nabız] /api/analyze hatası:', message);
      res.status(500).json({ error: 'Sağlık raporu oluşturulurken bir sunucu hatası oluştu.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // HMR is disabled in this runtime proxy; serve a lightweight client shim
    // so CSS injection and module imports work without failing WebSocket calls to port 24678.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url.startsWith('.') && !url.startsWith('/')) return url;
  const idx = url.indexOf('?');
  return idx === -1 ? url + '?' + queryToInject : url.slice(0, idx) + '?' + queryToInject + '&' + url.slice(idx + 1);
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Uç nokta bulunamadı.' });
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Diji Nabız] Sunucu çalışıyor: http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Sunucu başlatılamadı:', err);
  process.exit(1);
});
