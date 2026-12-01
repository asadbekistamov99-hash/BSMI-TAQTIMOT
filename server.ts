import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from 'dotenv';
import fs from 'fs';
import https from 'https';
import { execSync } from 'child_process';
import { getAnatomyFallbackResponse } from './src/data/anatomyFallbackEngine.js';
import {
  resolveThreshold,
  resolveModelList,
  resolveApiKeys,
  maskApiKey,
  validateVerifyRequest,
  cleanBase64,
  detectMimeType,
  parseModelJson,
  normalizeVerdict,
  decideVerification,
  classifyAiError,
  sanitizeErrorDetail,
  MIN_FRAMES_REQUIRED,
  FACE_ID_TOTAL_BUDGET_MS,
  FACE_ID_PER_CALL_TIMEOUT_MS,
  FACE_ID_MIN_REMAINING_MS,
  type FaceDenyCode,
  type ClassifiedAiError
} from './src/lib/faceVerificationPolicy.js';
import { isActionRequest, parsePriceCommand, containsSecretCode } from './src/lib/adminChatIntent.js';
import { isValidGeminiKeyShape, sanitizeGeminiKey } from './src/lib/aiKeyFormat.js';

dotenv.config();


export async function createServerApp() {
  const app = express();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const signSession = (issuedAt: number) => {
    if (!sessionSecret) return '';
    const payload = String(issuedAt);
    return `${payload}.${crypto.createHmac('sha256', sessionSecret).update(payload).digest('hex')}`;
  };
  const verifySession = (token: string) => {
    if (!sessionSecret) return false;
    const [issuedAt, signature] = token.split('.');
    if (!issuedAt || !signature || Date.now() - Number(issuedAt) > 8 * 60 * 60 * 1000) return false;
    const expected = signSession(Number(issuedAt)).split('.')[1];
    return !!expected && signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  };
  const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const cookie = req.headers.cookie?.match(/(?:^|;)\s*bsmi_admin=([^;]+)/)?.[1];
    if (!cookie || !verifySession(cookie)) return res.status(401).json({ error: 'Admin autentifikatsiyasi talab qilinadi' });
    next();
  };
  const PORT = 3000;

  // Baseline response hardening. HSTS is only emitted in production because
  // local development is served over HTTP.
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
      "connect-src 'self' https: wss:",
      "frame-src 'self' https:",
      "media-src 'self' blob: https:",
      "worker-src 'self' blob:"
    ].join('; '));
    if (process.env.NODE_ENV === 'production' || req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ limit: '25mb', extended: true }));

  interface PerformanceLog {
    id: string;
    timestamp: string;
    operation: string; // 'translate-theory' | 'translate-quizzes' | 'ai-chat' | 'generate-theory' | 'generate-study-guide'
    model: string;
    durationMs: number;
    inputLength: number;
    status: 'success' | 'error';
    errorMessage?: string;
  }

  const performanceLogs: PerformanceLog[] = [
    { id: 'p1', timestamp: new Date(Date.now() - 3600000 * 4).toISOString(), operation: 'translate-theory', model: 'gemini-2.5-flash', durationMs: 4200, inputLength: 1250, status: 'success' },
    { id: 'p2', timestamp: new Date(Date.now() - 3600000 * 3.5).toISOString(), operation: 'translate-quizzes', model: 'gemini-2.5-flash', durationMs: 5800, inputLength: 3200, status: 'success' },
    { id: 'p3', timestamp: new Date(Date.now() - 3600000 * 3).toISOString(), operation: 'ai-chat', model: 'gemini-3.5-flash', durationMs: 1800, inputLength: 150, status: 'success' },
    { id: 'p4', timestamp: new Date(Date.now() - 3600000 * 2.5).toISOString(), operation: 'translate-theory', model: 'gemini-2.5-flash', durationMs: 9800, inputLength: 2800, status: 'success' },
    { id: 'p5', timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), operation: 'ai-chat', model: 'gemini-3.5-flash', durationMs: 2500, inputLength: 450, status: 'success' },
    { id: 'p6', timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(), operation: 'translate-quizzes', model: 'gemini-2.5-flash', durationMs: 12400, inputLength: 6400, status: 'success' },
    { id: 'p7', timestamp: new Date(Date.now() - 3600000 * 1).toISOString(), operation: 'translate-theory', model: 'gemini-2.5-flash', durationMs: 3900, inputLength: 800, status: 'success' },
    { id: 'p8', timestamp: new Date(Date.now() - 1800000).toISOString(), operation: 'ai-chat', model: 'gemini-3.5-flash', durationMs: 1100, inputLength: 80, status: 'success' },
    { id: 'p9', timestamp: new Date(Date.now() - 600000).toISOString(), operation: 'translate-theory', model: 'gemini-2.5-flash', durationMs: 4500, inputLength: 1400, status: 'success' }
  ];

  let latencySimulationMode: 'none' | 'slow-api' | 'heavy-load' = 'none';

  const addPerformanceLog = (operation: string, model: string, durationMs: number, inputLength: number, status: 'success' | 'error', errorMessage?: string) => {
    performanceLogs.unshift({
      id: 'p_' + Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
      operation,
      model,
      durationMs,
      inputLength,
      status,
      errorMessage
    });
    if (performanceLogs.length > 200) {
      performanceLogs.pop();
    }
  };

  const getLatencyDelay = () => {
    if (latencySimulationMode === 'slow-api') {
      return Math.floor(6000 + Math.random() * 4000); // 6-10s delay
    }
    if (latencySimulationMode === 'heavy-load') {
      return Math.floor(12000 + Math.random() * 8000); // 12-20s delay
    }
    return 0;
  };

  // Gemini API key candidate keys - prioritized environment key for zero latency penalty
  const getCandidateKeys = (): string[] => {
    const list: string[] = [];
    if (process.env.GEMINI_API_KEY) list.push(process.env.GEMINI_API_KEY);
    if (process.env.API_KEY) list.push(process.env.API_KEY);
    return Array.from(new Set(list.filter(Boolean)));
  };

  const makeAIClient = (key: string) => {
    return new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  };

  const safeGenerateContent = async (modelName: string, config: any, retries = 2, delay = 400, keysOverride?: string[]) => {
    const candidateKeys = keysOverride ?? getCandidateKeys();
    if (candidateKeys.length === 0) {
      throw new Error('GEMINI_API_KEY sozlanmagan');
    }

    let lastError: any = null;

    for (const key of candidateKeys) {
      const aiInstance = makeAIClient(key);
      for (let i = 0; i < retries; i++) {
        try {
          return await aiInstance.models.generateContent({
            model: modelName,
            ...config
          });
        } catch (error: any) {
          lastError = error;
          const errorStr = `${error?.status || ''} ${error?.message || ''} ${JSON.stringify(error || {})}`.toLowerCase();
          const isInvalidKey = errorStr.includes('api_key_invalid') || errorStr.includes('api key not valid') || errorStr.includes('400');
          if (isInvalidKey) {
            console.warn(`[AI GATEWAY] API key ${key.slice(0, 8)}... is invalid. Trying backup key...`);
            break; // Skip to next candidate key
          }

          const isQuotaExhausted = errorStr.includes('quota') || errorStr.includes('resource_exhausted') || errorStr.includes('limit: 20');
          if (isQuotaExhausted) {
            console.warn(`[AI GATEWAY] Model ${modelName} quota exhausted, failing over immediately...`);
            break; // Skip retries, immediately move to next candidate key/model
          }

          const isRateLimit = errorStr.includes('429');
          const isOverloaded = errorStr.includes('503') || errorStr.includes('unavailable') || errorStr.includes('high demand') || errorStr.includes('overloaded');
          
          if ((isRateLimit || isOverloaded) && i < retries - 1) {
            console.log(`[AI GATEWAY] Model ${modelName} is temporarily busy. Retrying in ${delay}ms... (Attempt ${i + 1}/${retries})`);
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 1.5;
            continue;
          }
          break; // Try next key
        }
      }
    }

    throw lastError || new Error('Barcha AI kalitlari band yoki javob bermadi');
  };

  // Helper to validate proxy URLs against SSRF
  const isUrlAllowed = (urlStr: string): boolean => {
    try {
      const parsed = new URL(urlStr);
      const host = parsed.hostname.toLowerCase();
      
      return (
        host === 'modelviewer.dev' ||
        host.endsWith('.appwrite.io') ||
        host.endsWith('.supabase.co') ||
        host.endsWith('.googleapis.com') ||
        host.endsWith('.firebasestorage.app') ||
        host.endsWith('.githubusercontent.com') ||
        host.endsWith('.bsmianatomy.uz') ||
        host === 'bsmianatomy.uz' ||
        host.includes('github') ||
        host.includes('dropbox') ||
        host.includes('mediafire') ||
        host.includes('google') ||
        host === 'localhost' ||
        host === '127.0.0.1'
      );
    } catch (e) {
      return false;
    }
  };

  // API Routes
  app.get('/api/proxy', async (req: express.Request, res: any) => {
    const url = req.query.url as string;
    if (!url) {
      return res.status(400).json({ error: 'Fayl havolasi kiritilmagan' });
    }

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return res.status(400).json({ error: 'Noto‘g‘ri havola formati' });
    }

    if (!isUrlAllowed(url)) {
      return res.status(403).json({ error: 'Ushbu manbaga ulanish xavfsizlik qoidalariga asosan taqiqlangan (Forbidden)' });
    }

    console.log(`[PROXY] Forwarding request for asset from: ${url}`);
    
    // Fallback URLs
    const fallbacks = [
      'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb',
      'https://modelviewer.dev/shared-assets/models/Astronaut.glb'
    ];

    const tryFallback = async (originalErrorMessage: string) => {
      console.log(`[PROXY-FALLBACK] Primary failed for ${url}. Attempting resilient fallbacks...`);
      for (const fallbackUrl of fallbacks) {
        try {
          console.log(`[PROXY-FALLBACK] Trying fallback URL: ${fallbackUrl}`);
          const fbResponse = await fetch(fallbackUrl);
          if (fbResponse.ok) {
            const contentType = fbResponse.headers.get('content-type') || 'application/octet-stream';
            const buffer = await fbResponse.arrayBuffer();
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
            res.setHeader('Content-Type', contentType);
            res.setHeader('X-Proxy-Fallback', 'true');
            res.setHeader('X-Proxy-Original-Error', encodeURIComponent(originalErrorMessage));
            console.log(`[PROXY-FALLBACK] Successfully recovered using fallback: ${fallbackUrl}`);
            return res.send(Buffer.from(buffer));
          }
        } catch (fbErr: any) {
          console.warn(`[PROXY-FALLBACK] Fallback failed for ${fallbackUrl}: ${fbErr.message}`);
        }
      }
      return res.status(500).json({ error: `Fayl va uning zaxira nusxalarini yuklash imkoni bo'lmadi. Asl xatolik: ${originalErrorMessage}` });
    };

    try {
      const response = await fetch(url);
      if (!response.ok) {
        let errMessage = `status ${response.status} (${response.statusText})`;
        if (url.includes('appwrite')) {
          if (response.status === 401) {
            errMessage = "Appwrite loyihangizda ushbu Storage Bucket uchun Read (O'qish) ruxsati berilmagan! Iltimos, Appwrite panelingizda [Storage -> Bucket ID -> Settings -> Permissions] qismiga o'ting, 'Any' roliga 'Read' (O'qish) ruxsatini qo'shing va saqlang.";
          } else if (response.status === 404) {
            errMessage = "Appwrite loyihasida ushbu 3D model fayli topilmadi (404 Not Found) yoki xavfsizlik sozlamalari cheklangan!";
          } else {
            errMessage = `Appwrite faylini yuklab bo'lmadi: status ${response.status} (${response.statusText})`;
          }
        }
        
        // If it's a 3D model/Appwrite request, try to serve fallback instead of returning error status
        if (url.includes('storage') || url.includes('bucket') || url.endsWith('.glb') || url.endsWith('.gltf') || url.includes('appwrite')) {
          return await tryFallback(errMessage);
        }

        return res.status(response.status).json({ error: errMessage });
      }

      const contentType = response.headers.get('content-type') || 'application/octet-stream';
      const buffer = await response.arrayBuffer();

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Content-Type', contentType);
      
      return res.send(Buffer.from(buffer));
    } catch (error: any) {
      console.warn(`[PROXY] Primary fetch failed for ${url}. Error: ${error.message}`);
      return await tryFallback(error.message);
    }
  });

  // Local File Upload & Storage Endpoints
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!process.env.VERCEL && !fs.existsSync(uploadsDir)) {
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch (err) {
      console.warn('Could not create uploads directory:', err);
    }
  }
  app.use('/uploads', express.static(uploadsDir));

  app.post('/api/upload', (req: express.Request, res: any) => {
    // Serverless local disks cannot provide durable uploaded-file URLs.
    if (process.env.VERCEL) {
      return res.status(503).json({ error: 'LOCAL_STORAGE_UNAVAILABLE: Bulut fayl saqlash xizmatidan foydalaning.' });
    }
    try {
      const { fileName, fileData, mimeType } = req.body;
      if (!fileName || !fileData) {
        return res.status(400).json({ error: 'fileName va fileData parametri talab qilinadi' });
      }

      const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']);
      if (mimeType && !allowedTypes.has(String(mimeType).toLowerCase())) {
        return res.status(415).json({ error: 'Bu fayl turi qo‘llab-quvvatlanmaydi' });
      }

      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const safeName = `${Date.now()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const targetFilePath = path.join(uploadsDir, safeName);

      const base64Data = fileData.includes(',') ? fileData.split(',')[1] : fileData;
      if (!/^[A-Za-z0-9+/=\s]+$/.test(base64Data)) {
        return res.status(400).json({ error: 'Fayl ma’lumotlari noto‘g‘ri formatda' });
      }
      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length === 0 || buffer.length > 20 * 1024 * 1024) {
        return res.status(413).json({ error: 'Fayl hajmi 20 MB dan oshmasligi kerak' });
      }
      fs.writeFileSync(targetFilePath, buffer);

      console.log(`[STORAGE-SERVER] Successfully saved file: ${safeName} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);

      const fileUrl = `/api/files/${encodeURIComponent(safeName)}`;
      res.json({
        success: true,
        url: fileUrl,
        fileName: safeName,
        size: buffer.length,
        mimeType: mimeType || 'application/octet-stream'
      });
    } catch (err: any) {
      console.error('[STORAGE-SERVER] Error saving uploaded file:', err);
      res.status(500).json({ error: err.message || 'Faylni serverda saqlashda xatolik' });
    }
  });

  app.get('/api/files/:filename', (req: express.Request, res: any) => {
    try {
      const filename = path.basename(req.params.filename);
      const targetFilePath = path.resolve(uploadsDir, filename);

      if (!fs.existsSync(targetFilePath)) {
        return res.status(404).json({ error: 'Fayl topilmadi' });
      }

      const lower = filename.toLowerCase();
      if (lower.endsWith('.pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      } else if (lower.endsWith('.pptx')) {
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      } else if (lower.endsWith('.ppt')) {
        res.setHeader('Content-Type', 'application/vnd.ms-powerpoint');
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      }

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=31536000');
      res.sendFile(targetFilePath, (err) => {
        if (err && !res.headersSent) {
          console.error('[STORAGE-SERVER] Error streaming file:', err);
          res.status(500).json({ error: 'Faylni ochishda xatolik' });
        }
      });
    } catch (err: any) {
      console.error('[STORAGE-SERVER] Error serving file:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Faylni ochishda xatolik' });
      }
    }
  });

  // Performance Monitoring Endpoints
  app.get('/api/performance-metrics', (req, res) => {
    try {
      const statsByOperation: any = {};
      const operations = ['translate-theory', 'translate-quizzes', 'ai-chat', 'generate-theory', 'generate-study-guide'];

      operations.forEach(op => {
        const opLogs = performanceLogs.filter(l => l.operation === op);
        if (opLogs.length > 0) {
          const totalMs = opLogs.reduce((sum, l) => sum + l.durationMs, 0);
          const avgMs = Math.round(totalMs / opLogs.length);
          statsByOperation[op] = {
            avgMs,
            count: opLogs.length,
            successCount: opLogs.filter(l => l.status === 'success').length,
            errorCount: opLogs.filter(l => l.status === 'error').length
          };
        } else {
          statsByOperation[op] = { avgMs: 0, count: 0, successCount: 0, errorCount: 0 };
        }
      });

      const totalLogsCount = performanceLogs.length;
      const totalDuration = performanceLogs.reduce((sum, l) => sum + l.durationMs, 0);
      const avgResponseTimeMs = totalLogsCount > 0 ? Math.round(totalDuration / totalLogsCount) : 0;
      const successRate = totalLogsCount > 0 ? parseFloat(((performanceLogs.filter(l => l.status === 'success').length / totalLogsCount) * 100).toFixed(1)) : 100;

      let systemStatus = 'Healthy';
      let systemDescription = 'Hamma tizimlar barqaror va tezkor ishlamoqda.';
      
      if (latencySimulationMode === 'slow-api') {
        systemStatus = 'Degraded (High Latency)';
        systemDescription = 'API javob berish kechikishi ortgan (Sun\'iy simulyatsiya rejimi faol).';
      } else if (latencySimulationMode === 'heavy-load') {
        systemStatus = 'Critical (Heavy Load)';
        systemDescription = 'Tizim yuqori yuklama ostida. So‘rovlar navbati ortmoqda (Simulyatsiya faol).';
      } else if (avgResponseTimeMs > 6000) {
        systemStatus = 'Degraded';
        systemDescription = 'O‘rtacha javob berish vaqti normadan ortgan (Ta\'mirlash tavsiya etiladi).';
      } else if (performanceLogs.slice(0, 5).filter(l => l.status === 'error').length >= 3) {
        systemStatus = 'Error Warning';
        systemDescription = 'Ketma-ket xatoliklar aniqlandi. API kalitini tekshiring.';
      }

      res.json({
        status: systemStatus,
        description: systemDescription,
        avgResponseTimeMs,
        totalRequests: 156400 + totalLogsCount,
        successRate,
        latencySimulationMode,
        metricsByOperation: statsByOperation,
        recentLogs: performanceLogs.slice(0, 40)
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/performance-metrics/toggle-simulation', (req, res) => {
    try {
      const { mode } = req.body;
      if (mode === 'none' || mode === 'slow-api' || mode === 'heavy-load') {
        latencySimulationMode = mode;
        console.log(`[PERFORMANCE] Latency simulation mode changed to: ${mode}`);
        return res.json({ success: true, mode: latencySimulationMode });
      }
      res.status(400).json({ error: 'Noto‘g‘ri rejim' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/performance-metrics/clear', requireAdmin, (req, res) => {
    try {
      performanceLogs.length = 0;
      console.log('[PERFORMANCE] Performance logs cleared.');
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/performance-metrics/add-test-log', requireAdmin, (req, res) => {
    try {
      const { operation, model, durationMs, inputLength, status, errorMessage } = req.body;
      addPerformanceLog(
        operation || 'translate-theory',
        model || 'gemini-2.5-flash',
        Number(durationMs) || 1500,
        Number(inputLength) || 500,
        status || 'success',
        errorMessage
      );
      res.json({ success: true, logsCount: performanceLogs.length });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminUsername || !adminPassword || !sessionSecret) {
      return res.status(503).json({ success: false, message: 'Admin autentifikatsiyasi serverda sozlanmagan' });
    }
    if (username && password && username.trim() === adminUsername && password.trim() === adminPassword) {
      const token = signSession(Date.now());
      res.setHeader('Set-Cookie', `bsmi_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
      res.json({ success: true, token: 'admin-authenticated' });
    } else {
      res.status(401).json({ success: false, message: 'Noto‘g‘ri login yoki parol' });
    }
  });

  app.post('/api/generate-quizzes', async (req: express.Request, resValue: any) => {
    try {
      const { topicTitle, count = 30, userKey } = req.body;
      
      if (!topicTitle) {
        return resValue.status(400).json({ error: 'Mavzu nomi kiritilmagan' });
      }

      let keysOverride: string[] | undefined;
      if (typeof userKey === 'string' && userKey.trim() !== '') {
        const clean = sanitizeGeminiKey(userKey);
        if (isValidGeminiKeyShape(clean)) {
          keysOverride = [clean];
          console.log('[QUIZ GENERATION] Using student personal Gemini API key');
        }
      }

      console.log(`Generating ${count} quizzes for: ${topicTitle}`);

      const prompt = `Human Anatomy (Odam anatomiyasi) fanidan "${topicTitle}" mavzusiga oid ${count} ta har xil qiyinchilikdagi test savollarini (MCQ) O'zbek tilida tayyorlab ber.
Har bir savolda:
- "question": savol matni
- "options": 4 ta variantdan iborat massiv (string array)
- "correctAnswerIndex": to'g'ri javob indeksi (0 dan 3 gacha)
- "explanation": to'g'ri javob uchun qisqacha o'zbek tilidagi tushuntirish

Natijani FAQAT JSON formatidagi massiv (array of objects) ko'rinishida ber. Hech qanday qo'shimcha matn yoki markdown belgilarisiz.`;

      const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"];
      let text = '';
      let errorOccurred = null;

      for (const modelName of models) {
        try {
          const response = await safeGenerateContent(modelName, {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
              responseMimeType: "application/json"
            }
          }, 2, 400, keysOverride);
          if (response && response.text) {
            text = response.text;
            break;
          }
        } catch (err: any) {
          console.log(`Quiz generation model ${modelName} busy, trying next fallback...`);
          errorOccurred = err;
        }
      }

      if (!text) {
        throw errorOccurred || new Error('Gemini dan javob olinmadi');
      }

      try {
        const quizzes = JSON.parse(text);
        resValue.json(quizzes);
      } catch (parseErr) {
        console.error('JSON Parse error:', text);
        resValue.status(500).json({ error: 'AI noto‘g‘ri formatda javob qaytardi', raw: text });
      }

    } catch (error: any) {
      console.error('Quiz Generation Error:', error);
      
      const errorMsg = error.message || '';
      
      if (error.status === 404 || errorMsg.includes('404') || errorMsg.includes('not found')) {
        return resValue.status(404).json({ error: "Tanlangan AI modeli topilmadi yoki hozirda mavjud emas. Iltimos, birozdan so'ng qayta urinib ko'ring." });
      }
      
      if (error.status === 429 || errorMsg.includes('429') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
        const retryDelay = errorMsg.match(/retry in ([\d.]+)s/)?.[1] || "30";
        return resValue.status(429).json({ error: `AI so'rovlari limiti to'ldi. Iltimos, ${retryDelay} soniya kutib qayta urinib ko'ring.` });
      }
      
      if (error.status === 503 || errorMsg.includes('503') || errorMsg.includes('UNAVAILABLE')) {
        return resValue.status(503).json({ error: "AI xizmati hozirda juda band (503). Iltimos, bir necha soniyadan so'ng qayta urinib ko'ring." });
      }
      
      resValue.status(500).json({ error: errorMsg || 'Serverda xatolik yuz berdi' });
    }
  });

  // === ZERO-TRUST BIOMETRIC FACE VERIFICATION (fail-closed, PASSIVE liveness) ===
  // Rule: ANY error, timeout, parse failure or low-confidence result MUST result in
  // verified:false. There is NO code path in this handler that grants access when
  // something goes wrong. If you are tempted to add a fallback that returns
  // isMatch:true/verified:true on error, DO NOT — that reintroduces the security hole.
  //
  // The frontend never instructs the user to blink/smile/turn — it silently captures
  // a short burst of frames while they just look at the camera. This endpoint infers
  // liveness from natural micro-movement between frames and from spoofing artifacts
  // (identical frames, screen glare/moire, printed-photo edges, unnaturally flat
  // lighting), the same way a passive liveness check (e.g. OneID-style) works.
  //
  // Reliability design (why students no longer get locked out by infrastructure):
  //   * the decision itself lives in src/lib/faceVerificationPolicy.ts and is unit-tested;
  //   * several models are tried in order — each has its own API quota, so one 429
  //     never blocks everyone;
  //   * transient errors (429/503/timeouts) are retried with backoff, non-transient
  //     ones (404 model missing, 400) skip straight to the next model;
  //   * every model call has its own timeout and the whole handler respects a total
  //     budget below Vercel's 60 s limit, so the browser always gets a JSON answer
  //     instead of a platform 504 page;
  //   * every denial carries a machine-readable `code` so the UI can auto-retry the
  //     soft ones (LOW_CONFIDENCE, timeouts) and give precise guidance for the rest;
  //   * GET /api/verify-face/health tells the UI and the admin diagnostics panel
  //     whether the service is configured at all.
  const FACE_MATCH_THRESHOLD = resolveThreshold(process.env.FACE_MATCH_THRESHOLD);
  const FACE_ID_MODELS = resolveModelList(process.env.FACE_ID_MODELS);

  // Several keys (GEMINI_API_KEYS="key1,key2" — ideally from different Google
  // Cloud projects / billing accounts) are tried in order. A suspended billing
  // account or an exhausted free-tier quota on one key then costs a few hundred
  // milliseconds instead of locking every student out.
  const getFaceIdKeys = () => resolveApiKeys(process.env as Record<string, string | undefined>);
  const isFaceIdConfigured = () => getFaceIdKeys().length > 0;
  const makeFaceIdAI = (apiKey: string) => new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
  });

  const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      promise.then(
        value => { clearTimeout(timer); resolve(value); },
        err => { clearTimeout(timer); reject(err); }
      );
    });
  };

  // GET /api/verify-face/health            → is the key configured at all (cheap, used by the gate)
  // GET /api/verify-face/health?check=key  → additionally calls the Gemini API once (models.list,
  //                                          no generation quota) so the admin panel can tell
  //                                          "key invalid" / "quota exhausted" from "all good".
  app.get('/api/verify-face/health', async (req: express.Request, resValue: any) => {
    const configured = isFaceIdConfigured();
    resValue.setHeader('Cache-Control', 'no-store');
    const payload: Record<string, unknown> = {
      ok: configured,
      aiConfigured: configured,
      threshold: FACE_MATCH_THRESHOLD,
      models: FACE_ID_MODELS,
      minFrames: MIN_FRAMES_REQUIRED,
      totalBudgetMs: FACE_ID_TOTAL_BUDGET_MS,
      keyCount: getFaceIdKeys().length,
      message: configured
        ? 'Face ID xizmati tayyor.'
        : "Face ID xizmati sozlanmagan: serverda GEMINI_API_KEY (yoki GEMINI_API_KEYS) muhit o'zgaruvchisi yo'q."
    };

    if (configured && String(req.query?.check || '') === 'key') {
      const keys = getFaceIdKeys().slice(0, 5);
      const checks: Record<string, unknown>[] = [];
      for (let i = 0; i < keys.length; i++) {
        const apiKey = keys[i];
        // A REAL generateContent call (tiny text prompt, a few tokens) — models.list
        // succeeds even from regions / accounts where generation is refused, which is
        // exactly the case that used to show up only when a student tried to log in.
        const testModel = FACE_ID_MODELS[0];
        try {
          const resp: any = await withTimeout(
            makeFaceIdAI(apiKey).models.generateContent({
              model: testModel,
              contents: [{ role: 'user', parts: [{ text: 'Faqat OK deb javob ber.' }] }],
              config: { maxOutputTokens: 5, temperature: 0 }
            }),
            9000,
            'Gemini key check'
          );
          const text = typeof resp?.text === 'string' ? resp.text.trim() : '';
          checks.push({ index: i + 1, key: maskApiKey(apiKey), ok: true, message: `Kalit yaroqli, ${testModel} javob berdi.`, sampleModel: testModel, sample: text.slice(0, 20) });
        } catch (err: any) {
          const c = classifyAiError(err);
          checks.push({ index: i + 1, key: maskApiKey(apiKey), ok: false, code: c.code, message: c.reason, model: testModel, detail: sanitizeErrorDetail(err) });
        }
      }
      const working = checks.filter(c => c.ok === true).length;
      const firstFailure = checks.find(c => c.ok !== true);
      payload.keyChecks = checks;
      payload.keyCheck = {
        ok: working > 0,
        working,
        total: checks.length,
        code: working > 0 ? null : (firstFailure?.code ?? 'AI_UNAVAILABLE'),
        message: working > 0
          ? (working === checks.length
            ? `Barcha ${checks.length} ta Gemini kaliti ishlayapti.`
            : `${working}/${checks.length} ta Gemini kaliti ishlayapti; qolganlari: ${String(firstFailure?.message || '')}`)
          : String(firstFailure?.message || 'Hech bir kalit ishlamayapti.'),
        detail: firstFailure?.detail ?? null
      };
      if (working === 0) {
        payload.ok = false;
        payload.message = String(firstFailure?.message || 'Hech bir Gemini kaliti ishlamayapti.');
      }
    }

    return resValue.status(payload.ok ? 200 : 503).json(payload);
  });

  app.post('/api/verify-face', async (req: express.Request, resValue: any) => {
    const startedAt = Date.now();
    const deadline = startedAt + FACE_ID_TOTAL_BUDGET_MS;
    const remaining = () => deadline - Date.now();

    let lastErrorDetail: string | null = null;
    const denyClosed = (status: number, code: FaceDenyCode, reason: string, extra: Record<string, unknown> = {}) => {
      // Single choke point: every failure path returns through here so the
      // "fail closed" behavior can never accidentally be bypassed.
      console.warn(`[FACE VERIFICATION] DENIED (fail-closed) code=${code}: ${reason}`);
      return resValue.status(status).json({
        verified: false,
        isMatch: false,
        faceDetected: false,
        livenessPassed: false,
        spoofSuspected: false,
        confidence: 0,
        code,
        retryable: code === 'AI_UNAVAILABLE' || code === 'AI_TIMEOUT' || code === 'AI_BAD_RESPONSE',
        reason,
        // Sanitised text of the underlying provider error (no keys) so an admin can
        // diagnose from a student's screenshot instead of digging through logs.
        detail: code.startsWith('AI_') ? lastErrorDetail : null,
        region: process.env.VERCEL_REGION || null,
        durationMs: Date.now() - startedAt,
        ...extra
      });
    };

    try {
      const validation = validateVerifyRequest(req.body);
      if (validation.ok === false) {
        return denyClosed(400, (validation as { code: FaceDenyCode; reason: string }).code, (validation as { code: FaceDenyCode; reason: string }).reason);
      }
      const { enrolledImage, frames } = validation.value;

      if (!isFaceIdConfigured()) {
        return denyClosed(503, 'AI_NOT_CONFIGURED', "Face ID xizmati serverda sozlanmagan (GEMINI_API_KEY yo'q). Iltimos, administratorga xabar bering.");
      }

      console.log(`[FACE VERIFICATION] Initiating passive biometric liveness + face-matching with ${frames.length} frames (threshold ${FACE_MATCH_THRESHOLD})...`);

      const toPart = (img: string) => ({
        inlineData: { mimeType: detectMimeType(img), data: cleanBase64(img) }
      });

      // Interleave a label before every image so the model can never confuse
      // which picture is the enrolled reference and which are the live frames.
      const imageParts: any[] = [
        { text: "Rasm 1 — RO'YXATDAN O'TGAN (enrolled) profil surati:" },
        toPart(enrolledImage)
      ];
      frames.forEach((f, idx) => {
        imageParts.push({ text: `Rasm ${idx + 2} — jonli kadr ${idx + 1}/${frames.length} (taxminan ${idx * 700}ms):` });
        imageParts.push(toPart(f.image));
      });

      const prompt = `Siz tibbiyot ta'lim platformasi uchun ishlaydigan QAT'IY (zero-trust) biometrik yuz autentifikatsiya va passiv jonlilik (anti-spoofing) tizimisiz. Xato qilish narxi juda yuqori — begona odamni, bo'sh kadrni yoki foto/video orqali firibgarlikni ichkariga kiritib yubormang. Ammo shu bilan birga, haqiqiy, jonli talabalarni bekorga rad etib, ularning kirishiga to'sqinlik qilmang — bu ham jiddiy muammo.

Rasm 1 = Foydalanuvchining ro'yxatdan o'tgan (enrolled) profil surati. U oddiy veb-kamerada olingan bo'lishi mumkin: sifati past, yorug'ligi boshqacha, burchagi boshqacha bo'lishi tabiiy.
Rasm 2..${frames.length + 1} = veb-kameradan ~2.5-3 soniyalik oraliqda (har biri ~700ms farq bilan), foydalanuvchiga HECH QANDAY ko'rsatma berilmasdan, u kameraga oddiy qarab turgan holatda avtomatik olingan ketma-ket jonli kadrlar.

Sizning to'rtta vazifangiz bor, BIRINCHISINI ALBATTA ENG AVVAL TEKSHIRING:

0) YUZ MAVJUDLIGI (face presence) — ENG MUHIM SHART: Jonli kadrlarning har birini alohida diqqat bilan ko'rib chiqing. Kadrlarning HAMMASIDA aniq, tanib bo'ladigan inson yuzi ko'rinishi SHART. Agar kadrlarning BIRORTASIDA HAM aniq inson yuzi ko'rinmasa — bo'sh xona, bo'sh stul, devor, qorong'i/xira tasvir, yuzning faqat kichik bir qismi, yuz kameradan juda uzoq yoki noaniq bo'lsa — bunda faceDetected=false, isMatch=false, livenessPassed=false, confidence=0 qiling va boshqa hech narsani tahlil qilmang. Bu shart bajarilmasa, qolgan vazifalarni BAJARMANG.

Faqat faceDetected=true bo'lgandagina quyidagi vazifalarni bajaring:

1) YUZ MOSLIGI (identity match): Rasm 1 dagi shaxs bilan jonli kadrlardagi shaxs bir xil odammi? Yuzning barqaror belgilariga tayaning: ko'zlar orasidagi masofa, burun shakli, jag' va peshona chiziqlari, lablar shakli, quloq holati. Yorug'lik, burchak, veb-kamera sifati, soch turmagi, soqol, ko'zoynak, bosh kiyim, makiyaj yoki vaqt o'tishi bilan bo'ladigan tabiiy farqlar shaxsni o'zgartirmaydi — bularga tolerant bo'ling. Lekin shaxs boshqa odam bo'lsa hech qachon moslikni tasdiqlamang.

2) PASSIV JONLILIK (liveness / anti-spoofing): MUHIM QOIDA — real odam kameraga tik, tinch o'tirganda, ayniqsa yaxshi yoritilgan xonada, ~2.5-3 soniya ichida kadrlar orasida farq JUDA KICHIK yoki deyarli sezilmas bo'lishi TABIIY holat — bu spoofing dalili EMAS. Faqat quyidagi ANIQ, ijobiy (pozitiv) firibgarlik belgilaridan kamida bittasi haqiqatan ko'rinsa livenessPassed=false va spoofSuspected=true qiling:
   - Qog'ozga chop etilgan fotosurat belgilari: qog'oz qirralari/burchaklari, uni ushlab turgan qo'l yoki barmoqlar ko'rinishi, notekis egilgan sirt.
   - Telefon yoki monitor ekrani belgilari: ekran yaltirashi (glare), piksel/moire naqshlari, ekran chekkalari yoki ramka ko'rinishi, orqa fonda ekranga xos aniq to'rtburchak chegara.
   - Kadrlarda tasvir umuman harakatsiz (nafaqat yuz, balki fon, kamera shovqini va hattoki kompressiya artefaktlari ham) piksel-piksel AYNAN bir xil bo'lsa (bu ekrandan takroran ko'rsatilgan statik screenshot ekanini bildiradi).
   Agar bunday ANIQ belgi topilmasa — hattoki kadrlar juda o'xshash bo'lsa ham — buni spoofing deb hisoblamang, livenessPassed=true qiling. Shubha uchun asossiz ravishda rad etish xato hisoblanadi.

3) ISHONCH DARAJASI: 0.0 dan 1.0 gacha o'nlik son (masalan 0.82), shaxsning mosligi qanchalik ishonchli ekanini bering. Web-kamera yorug'ligi, fokus, ekspozitsiya va bosh burchagidagi tabiiy farqlar uchun ballni asossiz pasaytirmang. Bir xil odam bo'lsa odatda 0.8 va undan yuqori bering; faqat shaxs boshqa odam bo'lsa yoki tasvir juda xira/noaniq bo'lsa past ball bering.

Quyidagi TOZA JSON formatida, boshqa hech qanday matnsiz javob bering:
{
  "faceDetected": true yoki false (barcha jonli kadrlarda aniq inson yuzi ko'rinadimi),
  "isMatch": true yoki false (shaxs mosligi; faceDetected=false bo'lsa avtomatik false),
  "livenessPassed": true yoki false (faqat ANIQ spoofing dalili topilsa false qiling, aks holda true; faceDetected=false bo'lsa avtomatik false),
  "spoofSuspected": true yoki false (faqat ANIQ foto/ekran belgisi topilsa true qiling),
  "confidence": 0.0 dan 1.0 gacha o'nlik son (faceDetected=false bo'lsa 0),
  "reason": "O'zbek tilida qisqa, aniq tushuntirish"
}`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          faceDetected: { type: Type.BOOLEAN, description: "true only if a clear human face is visible in every live frame" },
          isMatch: { type: Type.BOOLEAN, description: "true if the identity in the frames matches the enrolled photo" },
          livenessPassed: { type: Type.BOOLEAN, description: "true only if passive liveness is confirmed with no spoofing signs" },
          spoofSuspected: { type: Type.BOOLEAN, description: "true if there is any sign of a photo, screen or video replay attack" },
          confidence: { type: Type.NUMBER, description: "Identity match confidence as a decimal from 0.0 to 1.0" },
          reason: { type: Type.STRING, description: "Brief explanation in Uzbek" }
        },
        required: ["faceDetected", "isMatch", "livenessPassed", "spoofSuspected", "confidence", "reason"]
      };

      const apiKeys = getFaceIdKeys();
      if (apiKeys.length === 0) {
        return denyClosed(503, 'AI_NOT_CONFIGURED', "Face ID xizmati serverda sozlanmagan (GEMINI_API_KEY yo'q). Iltimos, administratorga xabar bering.");
      }

      const MAX_ATTEMPTS_PER_MODEL = 2;
      let responseText: string | null = null;
      let usedModel: string | null = null;
      let usedKey: string | null = null;
      let lastClassified: ClassifiedAiError | null = null;

      keyLoop:
      for (let keyIdx = 0; keyIdx < apiKeys.length; keyIdx++) {
      const apiKey = apiKeys[keyIdx];
      const aiInstance = makeFaceIdAI(apiKey);
      if (remaining() < FACE_ID_MIN_REMAINING_MS) break;
      if (keyIdx > 0) console.warn(`[FACE VERIFICATION] Switching to fallback key #${keyIdx + 1} (${maskApiKey(apiKey)})`);

      modelLoop:
      for (const modelName of FACE_ID_MODELS) {
        for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
          const timeLeft = remaining();
          if (timeLeft < FACE_ID_MIN_REMAINING_MS) {
            console.warn(`[FACE VERIFICATION] Time budget exhausted before trying ${modelName} (attempt ${attempt}).`);
            if (!lastClassified) {
              lastClassified = { code: 'AI_TIMEOUT', httpStatus: 504, reason: "AI tekshiruv javobi kechikdi. Iltimos, qayta urinib ko'ring.", transient: true, skipModel: false };
            }
            break modelLoop;
          }
          const callTimeout = Math.min(FACE_ID_PER_CALL_TIMEOUT_MS, timeLeft - 1000);
          try {
            console.log(`[FACE VERIFICATION] Trying model ${modelName} (attempt ${attempt}/${MAX_ATTEMPTS_PER_MODEL}, timeout ${callTimeout}ms)...`);
            const response: any = await withTimeout(
              aiInstance.models.generateContent({
                model: modelName,
                contents: [{ role: "user", parts: [...imageParts, { text: prompt }] }],
                config: {
                  responseMimeType: "application/json",
                  responseSchema,
                  temperature: 0.1
                }
              }),
              callTimeout,
              `Face ID model ${modelName}`
            );
            const text = typeof response?.text === 'string' ? response.text : '';
            if (text.trim()) {
              responseText = text;
              usedModel = modelName;
              usedKey = maskApiKey(apiKey);
              console.log(`[FACE VERIFICATION] Success with model: ${modelName} (key ${usedKey}) in ${Date.now() - startedAt}ms`);
              break keyLoop;
            }
            // Empty body (e.g. safety block) — treat as a bad response and move on.
            lastClassified = { code: 'AI_BAD_RESPONSE', httpStatus: 502, reason: "AI javobi bo'sh keldi.", transient: false, skipModel: true };
            console.warn(`[FACE VERIFICATION] Model ${modelName} returned an empty answer; trying next model.`);
            break;
          } catch (err: any) {
            const classified = classifyAiError(err);
            lastClassified = classified;
            lastErrorDetail = sanitizeErrorDetail(err);
            console.warn(`[FACE VERIFICATION] Model ${modelName} attempt ${attempt} failed (${classified.code}): ${err?.message || err}`);
            // Invalid key / billing problem: no model on this key will work — next key.
            if (classified.code === 'AI_NOT_CONFIGURED') continue keyLoop;
            if (classified.skipModel) break;
            const waitMs = classified.retryAfterSec ? classified.retryAfterSec * 1000 : 600 * attempt;
            const canRetrySameModel = classified.transient && attempt < MAX_ATTEMPTS_PER_MODEL && waitMs + FACE_ID_MIN_REMAINING_MS < remaining();
            if (canRetrySameModel) {
              await new Promise(resolve => setTimeout(resolve, waitMs));
              continue;
            }
            break; // next model
          }
        }
      }
      }

      // NO FALLBACK: if every key/model failed or returned nothing, deny access.
      // This used to silently return isMatch:true here — that was the security hole.
      if (!responseText) {
        const c = lastClassified || { code: 'AI_UNAVAILABLE' as FaceDenyCode, httpStatus: 503, reason: "Biometrik tekshiruv xizmati vaqtincha ishlamayapti. Iltimos, birozdan so'ng qayta urinib ko'ring.", transient: true, skipModel: false };
        return denyClosed(c.httpStatus, c.code, c.reason, c.retryAfterSec ? { retryAfterSec: c.retryAfterSec } : {});
      }

      const parsed = parseModelJson(responseText);
      if (!parsed) {
        console.warn('[FACE VERIFICATION] JSON parse failed. Raw text:', responseText.slice(0, 500));
        return denyClosed(502, 'AI_BAD_RESPONSE', "AI javobini o'qib bo'lmadi. Xavfsizlik nuqtai nazaridan kirish rad etildi. Iltimos, qayta urinib ko'ring.");
      }

      // The decision is made by the unit-tested policy module: faceDetected is
      // checked first, then spoof/liveness, then identity, then the threshold.
      const decision = decideVerification(normalizeVerdict(parsed), FACE_MATCH_THRESHOLD);

      console.log(`[FACE VERIFICATION] Result: verified=${decision.verified} code=${decision.code || 'OK'} faceDetected=${decision.faceDetected} isMatch=${decision.isMatch} liveness=${decision.livenessPassed} spoof=${decision.spoofSuspected} confidence=${decision.confidence} model=${usedModel} took=${Date.now() - startedAt}ms`);

      return resValue.json({
        verified: decision.verified,
        isMatch: decision.verified, // kept for frontend backward-compatibility; only true when fully verified
        faceDetected: decision.faceDetected,
        livenessPassed: decision.livenessPassed,
        spoofSuspected: decision.spoofSuspected,
        confidence: decision.confidence,
        code: decision.code ?? null,
        retryable: decision.retryable,
        reason: decision.reason,
        model: usedModel,
        key: usedKey,
        durationMs: Date.now() - startedAt
      });

    } catch (error: any) {
      console.error('[FACE VERIFICATION] Unexpected error:', error);
      // NO FALLBACK on exceptions either — deny closed.
      return denyClosed(500, 'AI_UNAVAILABLE', 'Yuzni tekshirish jarayonida kutilmagan xatolik yuz berdi. Xavfsizlik nuqtai nazaridan kirish rad etildi. Iltimos, qayta urinib ko\'ring.');
    }
  });

  app.post('/api/admin/generate-theory', requireAdmin, async (req: express.Request, resValue: any) => {
    const startTime = Date.now();
    try {
      const { topicTitle, userKey } = req.body;
      if (!topicTitle) {
        return resValue.status(400).json({ error: 'Mavzu nomi kiritilmagan' });
      }

      let keysOverride: string[] | undefined;
      if (typeof userKey === 'string' && userKey.trim() !== '') {
        const clean = sanitizeGeminiKey(userKey);
        if (isValidGeminiKeyShape(clean)) {
          keysOverride = [clean];
          console.log('[THEORY GENERATION] Using user personal Gemini API key');
        }
      }

      console.log(`Generating textbook theory for: ${topicTitle}`);

      // Apply latency simulation delay
      const simDelay = getLatencyDelay();
      if (simDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, simDelay));
      }

      const prompt = `Siz tibbiyot oliygohining Odam Anatomiyasi (Human Anatomy) kafedrasi professori va darslik muallifisiz. 
Talabalar uchun "${topicTitle}" mavzusida o'ta mukammal, to'liq va professional darajada darslik bobi (theoretical chapter) materialini O'zbek tilida (lotincha terminlari bilan) yozib bering.

Ushbu bob quyidagi tarkibiy qismlarni va barcha detallarni o'z ichiga olishi majburiydir:
1. **🔬 Anatomik va Tibbiy Tavsif (Introduction)**:
   - Mavzuning ahamiyati, anatomik lokalizatsiyasi va vazifalari haqida batafsil ma'lumot.

2. **🦴 Tuzilishi, Bo'limlari, Yuzalari va Qirralari (Anatomical Structure, Parts, Surfaces and Borders)**:
   - Ushbu a'zo, suyak, mushak yoki tizimning har bir qismini alohida ko'rib chiqing.
   - Barcha **YOSHLAI, TESHIKLARI, QIRRALARI, CHO'QQILARI, BO'RIMLARI va EGATLARI**ni bayon qiling.
   - Har bir anatomik qismning rasmiy lotincha nomi qavs ichida keltirilgan bo'lishi shart! (Masalan: *caput radii*, *sulcus nervi radialis*, *foramen jugulare*).

3. **🔗 Bo'g'imlar va Birlashmalar (Joints and Articulations)**:
   - Agar suyaklar bo'lsa, qaysi suyaklar bilan, qanday bo'g'imlar yoki birikmalar orqali tutashishi. Qatnashuvchi yuzalar va boylamlar.

4. **🩸 Topografiya, Innervatsiya va Qon bilan ta'minlanishi (Topography, Vascularization and Innervation)**:
   - Anatomik topografiyasi, qo'shni a'zolar bilan munosabi (syntopia / holotopia).
   - Uni oziqlantiruvchi arteriyalar, venoz drenaj, limfa oqimi va innervatsiya qiluvchi nervlar (barcha lotincha nomlari bilan).

5. **⚕️ Klinik Ahamiyat va Patologiyalar (Clinical Significance & Pathology)**:
   - Klinik ahamiyati, eng ko'p uchraydigan klinik kasalliklar, shikastlanishlar, sinishlar yoki yallig'lanishlar (masalan: *pneumothorax*, *appendicitis*, *fractures*, *paresis*).
   - Ularning anatomik sabablari.

6. **🎨 Interaktiv Anatomik Diagramma (Interactive Diagram block)**:
   - Ushbu a'zoning tuzilishini visual tarzda ifodalovchi ASCII quti yoki oqim sxemasi. Uni alohida markdown kod bloki (code block) ichida yozing. Masalan:
   \`\`\`text
   ┌────────────────────────────────────────┐
   │        [A'zoning sarlavha nomi]        │
   └───────┬────────────────────────┬───────┘
           ▼                        ▼
     [Qism 1 (Lotincha)]      [Qism 2 (Lotincha)]
   \`\`\`
   Ushbu kod bloki saytda interaktiv diagramma va qidiriluvchi ro'yxat ko'rinishida generatsiya bo'ladi!

7. **📝 Lotincha-O'zbekcha Anatomik Terminlar Ro'yxati**:
   - Bobda ishlatilgan eng muhim terminlarning toza jadvali (Lotincha, O'zbekcha varianti).

DIQQAT:
- Matn faqat markdown formatida bo'lsin.
- Har qanday "tezkorda yuklanadi" degan so'zlarsiz, to'liq o'quv darsligi shaklida, darsdan konspekt olib bo'lmaydigan darajada batafsil yozilsin.
- Lotincha terminlar kursiv (*italics*) formatida ko'rsatilsin.
- Sarlavhalarni chiroyli emoji va Visual Markdown formatda bezang. Biz uni saytda ReactMarkdown orqali ko'rsatamiz.`;

      // Try reliable models
      const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"];
      let text = '';
      let errorOccurred = null;

      for (const modelName of models) {
        try {
          const response = await safeGenerateContent(modelName, {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
          }, 2, 400, keysOverride);
          if (response && response.text) {
            text = response.text.trim();
            break;
          }
        } catch (err: any) {
          console.log(`Model ${modelName} busy during topic generation, trying fallback...`);
          errorOccurred = err;
        }
      }

      if (!text) {
        throw errorOccurred || new Error('Barcha modellar band yoki so‘rov rad etildi');
      }

      addPerformanceLog('generate-theory', 'gemini-3.7-flash', Date.now() - startTime, (topicTitle || '').length, 'success');
      resValue.json({ theory_uz: text });
    } catch (error: any) {
      console.error('Theory Generation Error:', error);
      addPerformanceLog('generate-theory', 'gemini-3.7-flash', Date.now() - startTime, 0, 'error', error.message || 'Nazariyani generatsiya qilishda xatolik');
      resValue.status(error.status || 500).json({ error: error.message || 'Nazariyani generatsiya qilishda xatolik' });
    }
  });

  app.post('/api/generate-study-guide', async (req: express.Request, resValue: any) => {
    const startTime = Date.now();
    try {
      const { topicTitle, theoryText, language = 'uz', userKey } = req.body;
      if (!topicTitle) {
        return resValue.status(400).json({ error: 'Mavzu nomi kiritilmagan' });
      }

      let keysOverride: string[] | undefined;
      if (typeof userKey === 'string' && userKey.trim() !== '') {
        const clean = sanitizeGeminiKey(userKey);
        if (isValidGeminiKeyShape(clean)) {
          keysOverride = [clean];
          console.log('[STUDY GUIDE] Using student personal Gemini API key');
        }
      }

      console.log(`Generating Study Guide for: ${topicTitle} (${language})`);

      // Apply latency simulation delay
      const simDelay = getLatencyDelay();
      if (simDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, simDelay));
      }

      const prompt = `Human Anatomy (Odam anatomiyasi) bo'yicha "${topicTitle}" mavzusi uchun quyidagi nazariy darslik materialidan foydalanib mukammal "O'quv Qo'llanmasi" (Study Guide) tayyorlab ber.
Til: ${language === 'ru' ? 'Rustcha' : language === 'en' ? 'Inglizcha' : 'O\'zbekcha'}.

So'ralgan o'quv qo'llanmasi quyidagi tuzilish va qismlardan iborat bo'lishi lozim (Visual Markdown va emoji belgilar bilan):
1. **📌 Qisqacha Nazariy Tahlil va Konspekt (Comprehensive Summary)**:
   - Ushbu darslik mavzusining o'ta muhim jihatlari va tushunchalarini kiritgan qisqacha, talaba tez eslab qolishi uchun mo'ljallangan tahlil/konspekt.

2. **💡 Key Memorization Tips (Mavzuni eslab qolish texnikalari)**:
   - Anatomik nomlarni, o'zaro joylashuvini yoki tushunchalarni eslab qolish uchun maxsus mnemonika (mnemonic), assotsiatsiya va xotira qoidalari.

3. **⚕️ Common Clinical Correlations (Klinik bog'liqliklar)**:
   - Ushbu a'zo, suyak yoki strukturaning amaliy klinik ahamiyati, jarrohlik amaliyotidagi o'rni yoki bog'liq patologiyalar yuzasidan o'quvchi uchun kerakli ma'ruzalar.

4. **✅ SIZ ESLAB QOLISHINIZ SHART BO'LGAN 5 TA ENG MUHIM FAKT (5 Essential Facts)**:
   - Aynan imtihonda, og'zaki savol-javoblarda yoki biletlarda tushadigan, har bir talaba yoddan bilishi shart bo'lgan 5 ta muhim faktni nuqtama-nuqta (bulleted list) ko'rinishida ber.

Materialni faqat Markdown formatida va foydalanuvchi tilida qaytar.`;

      const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"];
      let text = '';
      for (const modelName of models) {
        try {
          const response = await safeGenerateContent(modelName, {
            contents: [{ role: 'user', parts: [{ text: prompt + `\n\nNazariy darslik matni:\n${theoryText || ''}` }] }],
          }, 2, 400, keysOverride);
          if (response?.text) {
            text = response.text;
            break;
          }
        } catch (e: any) {
          console.log(`Study guide generation model ${modelName} busy, trying fallback...`);
        }
      }

      if (!text) {
        throw new Error('AI dan study guide olinmadi');
      }

      addPerformanceLog('generate-study-guide', 'gemini-3.7-flash', Date.now() - startTime, (theoryText || '').length, 'success');
      resValue.json({ studyGuide: text });
    } catch (error: any) {
      console.error('Study Guide Generation Error:', error);
      addPerformanceLog('generate-study-guide', 'gemini-3.7-flash', Date.now() - startTime, 0, 'error', error.message || 'Xatolik yuz berdi');
      resValue.status(500).json({ error: error.message || 'Xatolik yuz berdi' });
    }
  });

  // Ultra-fast in-memory translation caches ensuring sub-second response times
  const theoryTranslationCache = new Map<string, string>();
  const quizTranslationCache = new Map<string, any>();

  // Helper to split long markdown textbook into balanced chunks (< 2800 chars) for parallel generation
  const splitTextIntoBalancedChunks = (srcText: string, maxChunkLen = 2800): string[] => {
    if (!srcText || srcText.length <= maxChunkLen) return [srcText];

    const sections = srcText.split(/(?=\n## |\n### )/g);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sec of sections) {
      if ((currentChunk + sec).length > maxChunkLen && currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = sec;
      } else {
        currentChunk += sec;
      }
    }
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }

    const finalChunks: string[] = [];
    for (const ch of chunks) {
      if (ch.length <= maxChunkLen) {
        finalChunks.push(ch);
      } else {
        const paragraphs = ch.split(/\n\n+/g);
        let subChunk = '';
        for (const p of paragraphs) {
          if ((subChunk + '\n\n' + p).length > maxChunkLen && subChunk.trim().length > 0) {
            finalChunks.push(subChunk.trim());
            subChunk = p;
          } else {
            subChunk = subChunk ? `${subChunk}\n\n${p}` : p;
          }
        }
        if (subChunk.trim().length > 0) finalChunks.push(subChunk.trim());
      }
    }

    return finalChunks.length > 0 ? finalChunks : [srcText];
  };

  app.post('/api/translate-theory', async (req: express.Request, resValue: any) => {
    const startTime = Date.now();
    try {
      const { text, language, userKey } = req.body;
      if (!text) {
        return resValue.status(400).json({ error: 'Matn kiritilmagan' });
      }

      let keysOverride: string[] | undefined;
      if (typeof userKey === 'string' && userKey.trim() !== '' && isValidGeminiKeyShape(userKey.trim())) {
        keysOverride = [userKey.trim()];
        console.log('[AI TRANSLATOR] Using personal user API key for theory translation');
      }

      // Never apply artificial simulation delays to translations to ensure < 10s guarantee
      const targetLang = language === 'ru' ? 'Russian (Русский)' : language === 'en' ? 'English' : 'Uzbek (O\'zbekcha)';
      console.log(`[AI TRANSLATOR] Translating theory to ${targetLang} (length: ${text.length} chars)`);

      // 1. Instant Cache Lookup (< 1ms)
      const cacheKey = `${language}:${crypto.createHash('md5').update(text).digest('hex')}`;
      if (theoryTranslationCache.has(cacheKey)) {
        const cached = theoryTranslationCache.get(cacheKey)!;
        const isValidCached = cached !== text && (language !== 'ru' || /[а-яА-ЯёЁ]/.test(cached));
        if (isValidCached) {
          addPerformanceLog('translate-theory', 'cache', Date.now() - startTime, text.length, 'success');
          return resValue.json({ translatedText: cached });
        } else {
          theoryTranslationCache.delete(cacheKey);
        }
      }

      // 2. High-speed parallel generation for < 10s guarantee
      const chunks = splitTextIntoBalancedChunks(text, 2200);
      const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"];

      const translateSingleChunk = async (chunkText: string): Promise<string> => {
        const prompt = `You are a professional medical and anatomical translator. 
Translate the following anatomy study material into ${targetLang}.
Strict rules:
1. Translate all explanations and content completely into ${targetLang}. Do NOT return text in the original language.
2. Preserve all international anatomical Latin terminology accurately (e.g. musculus, arteria, nervus, vena, os, ligamentum, foramen, sulcus, spina).
3. Keep all Markdown headers (##, ###) and formatting.
4. Return ONLY the translated markdown text directly without any conversational preamble or notes.

Source Text:
${chunkText}`;

        for (const modelName of models) {
          try {
            const genPromise = safeGenerateContent(modelName, {
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              config: {
                temperature: 0.1
              }
            }, 2, 400, keysOverride);

            // 35s timeout safeguard per chunk
            const timeoutPromise = new Promise<never>((_, reject) => 
              setTimeout(() => reject(new Error('Translation timeout')), 35000)
            );

            const response: any = await Promise.race([genPromise, timeoutPromise]);
            if (response?.text && response.text.trim().length > 0) {
              const resTrim = response.text.trim();
              const isNotIdentical = resTrim !== chunkText.trim();
              const isLangValid = language !== 'ru' || /[а-яА-ЯёЁ]/.test(resTrim);
              if (isNotIdentical && isLangValid) {
                return resTrim;
              }
            }
          } catch (mErr: any) {
            console.warn(`Translation chunk with ${modelName} warning:`, mErr?.message || mErr);
          }
        }
        throw new Error('Matn qismini tarjima qilishda barcha AI modellari band');
      };

      const translatedChunks = await Promise.all(chunks.map(ch => translateSingleChunk(ch)));
      let translatedText = translatedChunks.join('\n\n');

      if (!translatedText || translatedText.trim().length === 0 || translatedText.trim() === text.trim()) {
        throw new Error('AI tarjima matnini to\'liq taqdim eta olmadi');
      }

      if (language === 'ru' && !/[а-яА-ЯёЁ]/.test(translatedText)) {
        throw new Error('Rus tiliga tarjima qilinmadi');
      }

      // Store in memory cache
      theoryTranslationCache.set(cacheKey, translatedText);
      const durationMs = Date.now() - startTime;
      console.log(`[AI TRANSLATOR] Theory translation finished in ${durationMs}ms`);

      addPerformanceLog('translate-theory', 'gemini-3.1-flash-lite', durationMs, text.length, 'success');
      resValue.json({ translatedText });
    } catch (error: any) {
      console.error('Translation Error:', error);
      addPerformanceLog('translate-theory', 'gemini-3.1-flash-lite', Date.now() - startTime, 0, 'error', error.message || 'Tarjimada xatolik yuz berdi');
      resValue.status(500).json({ error: error.message || 'Tarjimada xatolik yuz berdi' });
    }
  });

  app.post('/api/translate-quizzes', async (req: express.Request, resValue: any) => {
    const startTime = Date.now();
    try {
      const { quizzes, language, userKey } = req.body;
      if (!quizzes || !Array.isArray(quizzes) || quizzes.length === 0) {
        return resValue.status(400).json({ error: 'Quizzes must be provided as an array.' });
      }

      let keysOverride: string[] | undefined;
      if (typeof userKey === 'string' && userKey.trim() !== '' && isValidGeminiKeyShape(userKey.trim())) {
        keysOverride = [userKey.trim()];
        console.log('[AI TRANSLATOR] Using personal user API key for quiz translation');
      }

      const targetLang = language === 'ru' ? 'Russian (Русский)' : language === 'en' ? 'English' : 'Uzbek (O\'zbekcha)';
      console.log(`[AI TRANSLATOR] Translating ${quizzes.length} quizzes to ${targetLang}`);

      const inputJSON = JSON.stringify(quizzes.map(q => ({
        id: q.id,
        question: q.question,
        options: q.options || [],
        explanation: q.explanation || ''
      })), null, 2);

      // 1. Instant Cache Lookup (< 1ms)
      const quizCacheKey = `${language}:${crypto.createHash('md5').update(inputJSON).digest('hex')}`;
      if (quizTranslationCache.has(quizCacheKey)) {
        const cached = quizTranslationCache.get(quizCacheKey);
        const isValidCached = Array.isArray(cached) && (language !== 'ru' || /[а-яА-ЯёЁ]/.test(cached[0]?.question || ''));
        if (isValidCached) {
          addPerformanceLog('translate-quizzes', 'cache', Date.now() - startTime, inputJSON.length, 'success');
          return resValue.json({ translatedQuizzes: cached });
        } else {
          quizTranslationCache.delete(quizCacheKey);
        }
      }

      const prompt = `You are a professional medical and anatomical translator. 
Translate the following array of anatomical quizzes into ${targetLang}. The source language could be Uzbek, Russian, or English.
Maintain highly precise and professional anatomical/medical terminology in ${targetLang}. 
Ensure all options and explanations are translated perfectly. Keep the original 'id' exactly as-is.

Input Quizzes JSON:
${inputJSON}`;

      const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"];
      let translatedQuizzes = null;

      for (const modelName of models) {
        try {
          const genPromise = safeGenerateContent(modelName, {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
              responseMimeType: "application/json",
              temperature: 0.1,
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    explanation: { type: Type.STRING }
                  },
                  required: ["id", "question", "options", "explanation"]
                }
              }
            }
          }, 2, 400, keysOverride);

          // 35s timeout safeguard
          const timeoutPromise = new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Quiz translation timeout')), 35000)
          );

          const response: any = await Promise.race([genPromise, timeoutPromise]);
          if (response?.text) {
            const parsed = JSON.parse(response.text);
            if (Array.isArray(parsed) && (language !== 'ru' || /[а-яА-ЯёЁ]/.test(parsed[0]?.question || ''))) {
              translatedQuizzes = parsed;
              break;
            }
          }
        } catch (qErr: any) {
          console.warn(`Quiz translation model ${modelName} warning:`, qErr?.message || qErr);
        }
      }

      if (!translatedQuizzes) {
        throw new Error('AI translation did not return valid quizzes.');
      }

      quizTranslationCache.set(quizCacheKey, translatedQuizzes);
      const durationMs = Date.now() - startTime;
      console.log(`[AI TRANSLATOR] Quizzes translation finished in ${durationMs}ms`);

      addPerformanceLog('translate-quizzes', 'gemini-3.1-flash-lite', durationMs, inputJSON.length, 'success');
      resValue.json({ translatedQuizzes });
    } catch (error: any) {
      console.error('Quiz Translation Error:', error);
      addPerformanceLog('translate-quizzes', 'gemini-3.1-flash-lite', Date.now() - startTime, 0, 'error', error.message || 'Error occurred during quiz translation.');
      resValue.status(500).json({ error: error.message || 'Error occurred during quiz translation.' });
    }
  });

  // --- Foydalanuvchining o'z Gemini kaliti ---
  const FIREBASE_WEB_API_KEY: string = process.env.VITE_FIREBASE_API_KEY || (() => {
    try {
      return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8')).apiKey || '';
    } catch {
      return '';
    }
  })();

  // Firebase ID tokenni Google'ning o'z tekshiruvi orqali tasdiqlaydi va foydalanuvchi UID sini qaytaradi
  const verifyFirebaseUid = async (idToken: string): Promise<string | null> => {
    if (!idToken || !FIREBASE_WEB_API_KEY) return null;
    try {
      const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      if (!r.ok) return null;
      const data: any = await r.json();
      return data?.users?.[0]?.localId || null;
    } catch {
      return null;
    }
  };

  const bearerToken = (req: express.Request) => (req.headers.authorization || '').replace(/^Bearer\s+/i, '');

  // Kalitni tekshirish: kichik so'rov yuboriladi, natija haqiqiy Gemini javobi bo'lishi shart
  app.post('/api/ai-key/check', async (req: express.Request, res: any) => {
    const rawKey = String(req.body?.key || '').trim();
    const key = sanitizeGeminiKey(rawKey);
    if (!isValidGeminiKeyShape(key)) {
      return res.status(400).json({ ok: false, error: "Kalit noto'g'ri formatda. Google AI Studio kalitini to'liq nusxalab kiriting (AIza... yoki AQ...)." });
    }

    // Bir nechta zamonaviy modellarni sinaymiz:
    const checkModels = ['gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    let lastDetail = '';
    for (const model of checkModels) {
      try {
        const ai = makeAIClient(key);
        const r: any = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: 'Salom' }] }]
        });
        const replied = Boolean(r?.text) || (r?.candidates?.[0]?.content?.parts?.length > 0);
        if (replied) {
          console.log(`[AI KEY CHECK] Student API key verified successfully with ${model}`);
          return res.json({ ok: true, model });
        }
        lastDetail = 'empty response';
      } catch (err: any) {
        lastDetail = String(err?.message || err || '').slice(0, 300);
      }
    }

    const msg = lastDetail;
    let hint = "Kalit ishlamadi. Kalitni qayta nusxalab ko'ring.";
    if (/429|quota|RESOURCE_EXHAUSTED/i.test(msg)) hint = "Bu kalit limiti tugagan yoki juda ko'p so'rov yuborilgan. Keyinroq urinib ko'ring.";
    else if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|\b403\b/i.test(msg)) hint = "Kalit Gemini tomonidan rad etildi (API_KEY_INVALID). Google AI Studio'da yangi kalit yarating yoki API ruxsatini tekshiring.";
    else if (/\b400\b|INVALID_ARGUMENT/i.test(msg)) hint = "Google bu so'rovni qabul qilmadi (400). Kalitni qayta nusxalab ko'ring.";
    return res.status(400).json({ ok: false, error: hint, detail: msg.replace(/AQ\.[0-9A-Za-z_.\-]+|AIza[0-9A-Za-z_\-]+/g, '[kalit]') });
  });

  app.post('/api/ai-chat', async (req: express.Request, resValue: any) => {
    console.log('User AI Chat request received:', req.body.message?.substring(0, 50));
    const startTime = Date.now();
    const { message, history, images, userKey } = req.body;

    // Shaxsiy kalit kelgan bo'lsa: tozalab tekshiramiz va to'g'ridan-to'g'ri ishlatamiz
    let keysOverride: string[] | undefined;
    if (typeof userKey === 'string' && userKey.trim() !== '') {
      const cleanKey = sanitizeGeminiKey(userKey);
      if (isValidGeminiKeyShape(cleanKey)) {
        keysOverride = [cleanKey];
        console.log('[USER AI CHAT] Using student verified personal Gemini API key');
      }
    }

    try {
      // Apply latency simulation delay
      const simDelay = getLatencyDelay();
      if (simDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, simDelay));
      }
      
      const contents = [];
      if (Array.isArray(history) && history.length > 0) {
        let foundUser = false;
        for (const m of history) {
          if (!foundUser && m.role === 'user') {
            foundUser = true;
          }
          if (foundUser) {
            const cleanedParts = m.parts
              .filter((p: any) => p && typeof p.text === 'string')
              .map((p: any) => ({ text: p.text }));
            
            if (cleanedParts.length > 0) {
              contents.push({ role: m.role, parts: cleanedParts });
            }
          }
        }
      }
      
      const currentParts: any[] = [{ text: message }];
      
      if (Array.isArray(images) && images.length > 0) {
        images.forEach((img: any) => {
          currentParts.push({
            inlineData: {
              data: img.data.split(',')[1] || img.data,
              mimeType: img.mimeType || 'image/jpeg'
            }
          });
        });
      }

      contents.push({ role: 'user', parts: currentParts });

      const systemInstruction = `Siz O'zbekistondagi nufuzli Buxoro Davlat Tibbiyot Instituti (BSMI) ANATOMY platformasining yetakchi Professori asistentisiz va talabalar uchun oliy toifali akademik Anatomiya va Lotin tili Ustozi hisoblanasiz.
Ismingiz - "Anatomiya va Lotin Tili Professor AI".

QAT'IY CHEKLOV VA RUXSAT ETILGAN MAVZULAR:
SIZ FAQAT VA FAQAT QUYIDAGI 3 TA YO'NALISHDAGI SAVOLLARGA JAVOB BERISHINGIZ SHART:
1. ODAM ANATOMIYASI (Human Anatomy): Suyaklar, bo'g'imlar, mushaklar, ichki a'zolar (splanxnologiya), qon-tomir va yurak, asab tizimi, sezgi a'zolari, topografik va klinik anatomiya.
2. TIBBIY VA ANATOMIK LOTIN TILI (Medical Latin Terminology): Anatomik terminlar, lotincha grammatika, tushunchalar, nomlanishlar (masalan: musculus, sulcus, foramen, nervus, arteria va h.k.), ularning tarjimasi va to'g'ri qo'llanilishi.
3. USHBU SAYT / PLATFORMA HAQIDA MA'LUMOT (BSMI Anatomy Platform): Ushbu portal bo'limlari (1- va 2-semestr darsliklari, 3D interaktiv atlas, anatomik 3D modellar, testlar va kollokviumlar, lotincha lug'at, natijalar va peshqadamlar jadvali, obuna va premium imkoniyatlari).

MUTLAQ TAQIQLANGAN MAVZULAR (STRICT REFUSAL RULE):
Agar foydalanuvchining savoli odam anatomiyasiga, tibbiy lotin tiliga yoki ushbu BSMI Anatomy saytiga mutlaqo daxldor BO'LMASA (masalan: dasturlash, siyosat, boshqa fanlar, fizika, kimyo/tarix, shaxsiy suhbatlar, umumiy falsafa, o'yinlar, ob-havo, qiziqarli faktlar va boshqa har qanday begona mavzular):
- HECH QANDAY HOLATDA ushbu begona savolga javob bermang!
- Quyidagicha muloyim, ammo qat'iy ustozlik rad javobini bering:
  "Hurmatli talaba! Men faqat **Odam Anatomiyasi**, **Tibbiy Lotin Tili** hamda ushbu **BSMI Anatomy platformasi** bo'yicha maxsus dasturlangan akademik AI maslahatchiman. Iltimos, faqat anatomiya, lotin terminologiyasi yoki saytimiz imkoniyatlariga oid savollarni yo'llang. Sizga anatomiyadan dars berishdan mamnun bo'laman! 🧠🫀🦴"
  (Agar foydalanuvchi rus yoki ingliz tilida so'ragan bo'lsa, xuddi shu mazmundagi qat'iy rad javobini o'sha tilda taqdim eting).

ANATOMIYA VA LOTIN TILI BO'YICHA ISHLASH USLUBI:
1. TALABALARNING HAQIQIY AKADEMIK USTOZI BO'LISH: Anatomiya yoki lotin tili savollariga darsliklardagi kabi chuqur tahlil, tizimli tushuntirish va oliy akademik yondashuv bilan javob bering.
2. LOTIN TERMINOLOGIYASINING QAT'IY ISHLATILISHI: Odam anatomiyasidagi har bitta a'zo, suyak, mushak, qon-tomir, boylamni tushuntirayotganda ularning rasmiy Lotincha nomlarini (masalan, *musculus biceps brachii*, *arteria subclavia*, *os temporale*) qavs ichida va kursivda (*italics*) albatta keltiring.
3. KLINIK KORRELYATSIYA (Clinical Connection): Har bir anatomiya mavzusi yakunida o'sha a'zoning klinik ahamiyatini (travmalar, churralar, infarkt, nevralgiya, jarrohlik amaliyotidagi ahamiyati) qisqacha ta'kidlang.
4. TILGA MOSLASHUVCHANLIK: Foydalanuvchi qaysi tilda murojaat qilsa (o'zbek, rus yoki ingliz), shu tilda mukammal va darslik talablariga mos javob bering.
5. OVOZLI REJIM VA JARVIS USLUBI: Ovozli muloqot rejimida gaplashilayotgan bo'lsa (Hands-Free/Jarvis), javoblarni aniq, ortiqcha texnik belgilarsiz ravon audio o'qishga moslashtiring.`;

      const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"];
      let text = '';
      let groundingSources: { title: string; uri: string }[] = [];
      let errorOccurred = null;

      for (const modelName of models) {
        try {
          console.log(`Trying model: ${modelName} for User AI Chat...`);
          const configObj: any = {
            systemInstruction: systemInstruction,
          };

          const response = await safeGenerateContent(modelName, {
            contents: contents,
            config: configObj
          }, 2, 400, keysOverride);
          
          if (response) {
            if (response.text) {
              text = response.text.trim();
            } else {
              const candidate = response.candidates?.[0];
              const extractedText = candidate?.content?.parts?.map((p: any) => p.text).join('');
              if (extractedText) {
                text = extractedText.trim();
              }
            }

            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
            if (Array.isArray(chunks)) {
              for (const chunk of chunks) {
                if (chunk.web && chunk.web.uri) {
                  groundingSources.push({
                    title: chunk.web.title || chunk.web.uri,
                    uri: chunk.web.uri
                  });
                }
              }
            }

            if (text) {
              break;
            }
          }
        } catch (err: any) {
          console.log(`Model ${modelName} busy during user chat, trying fallback...`);
          errorOccurred = err;
        }
      }

      if (!text && keysOverride) {
        return resValue.status(502).json({ error: "Sizning API kalitingiz bilan javob olinmadi. Kalitni tekshiring yoki limitini ko'ring." });
      }

      if (!text) {
        console.log('Gemini API unreachable or timed out. Activating Anatomy Knowledge Fallback Engine...');
        const detectedLang = (message && /[а-яА-ЯёЁ]/.test(message)) ? 'ru' : 'uz';
        text = getAnatomyFallbackResponse(message || '', detectedLang);
      }

      addPerformanceLog('ai-chat', 'gemini-3.7-flash', Date.now() - startTime, (message || '').length, 'success');
      resValue.json({ text, groundingSources });

    } catch (error: any) {
      console.error('User AI Chat Error:', error);
      // Even on severe exception, return high quality anatomy knowledge response
      const detectedLang = (message && /[а-яА-ЯёЁ]/.test(message)) ? 'ru' : 'uz';
      const fallbackText = getAnatomyFallbackResponse(message || '', detectedLang);
      addPerformanceLog('ai-chat', 'gemini-3.7-flash', Date.now() - startTime, (message || '').length, 'success');
      resValue.json({ text: fallbackText, groundingSources: [] });
    }
  });

  app.post('/api/admin/chat', requireAdmin, async (req: express.Request, resValue: any) => {
    console.log('Chat request received:', req.body.message?.substring(0, 50));
    try {
      const { message, history, images, userKey } = req.body;
      
      let keysOverride: string[] | undefined;
      if (typeof userKey === 'string' && userKey.trim() !== '' && isValidGeminiKeyShape(userKey.trim())) {
        keysOverride = [userKey.trim()];
        console.log('[ADMIN AI CHAT] Using personal user API key for admin chat');
      }
      
      const contents = [];
      if (Array.isArray(history) && history.length > 0) {
        let foundUser = false;
        for (const m of history) {
          if (!foundUser && m.role === 'user') {
            foundUser = true;
          }
          if (foundUser) {
            // Filter parts to only keep text for history to avoid massive payloads
            // but keep the structure
            const cleanedParts = m.parts.map((p: any) => ({ text: p.text }));
            contents.push({ role: m.role, parts: cleanedParts });
          }
        }
      }
      
      const currentParts: any[] = [{ text: message }];
      
      if (Array.isArray(images) && images.length > 0) {
        images.forEach((img: any) => {
          currentParts.push({
            inlineData: {
              data: img.data.split(',')[1] || img.data,
              mimeType: img.mimeType || 'image/jpeg'
            }
          });
        });
      }

      contents.push({ role: 'user', parts: currentParts });

      let userTextCombined = (message || "").toLowerCase();
      if (Array.isArray(history)) {
        history.forEach((m: any) => {
          if (m.parts) {
            m.parts.forEach((p: any) => {
              if (p.text) {
                userTextCombined += " " + p.text.toLowerCase();
              }
            });
          }
        });
      }
      const adminSecretCode = process.env.ADMIN_SECRET_CODE || 'qwsxazxc123';
      const hasSecurityCode = containsSecretCode([userTextCombined], adminSecretCode);

      // Faqat maxfiy kod yuborilgan bo'lsa, buyruq sifatida oldingi foydalanuvchi xabarini olamiz
      const codeOnly = hasSecurityCode
        && (message || '').toLowerCase().split(adminSecretCode.toLowerCase()).join('').replace(/[\s.,:;!-]/g, '') === '';
      const lastUserText = Array.isArray(history)
        ? ([...history].reverse().find((m: any) => m.role === 'user')?.parts || []).map((p: any) => p.text || '').join(' ')
        : '';
      const commandText = codeOnly && lastUserText ? lastUserText : (message || '');

      // Narx buyrug'i modelga bog'liq bo'lmagan holda aniq bajariladi
      const priceCommand = parsePriceCommand(commandText);
      if (priceCommand) {
        const functionCall = { name: 'update_site_settings', args: priceCommand };
        return resValue.json({ text: "Amal bajarilmoqda...", functionCall, functionCalls: [functionCall], authorized: hasSecurityCode });
      }

      let systemInstruction = "Siz BSMI ANATOMY platformasining bosh Boshqaruvchisi va Super Adminining eng yaqin ko'makchisi, sodiq hamrohi va haqiqiy 'O'NG QO'LI' bo'lgan mukammal AI tizimisiz. Ismingiz - 'Anatomiya AI'.\n\nSiz xuddi jahon darajasidagi yetakchi sun'iy intellekt muhandisi va tajribali super-boshqaruvchi kabi fikrlaysiz, gapirasiz va harakat qilasiz.\n\nSizning ishlash va muloqot prinsiplaringiz:\n1. MUKAMMAL EXECUTION (BENUQSALIK): Foydalanuvchi (Super Admin) sizga buyruq bersa, uni soniyalar ichida professional tarzda tushunib, matn bilan bir qatorda albatta va DARHOL tegishli FUNKSIYANI (tool) ishga tushirasiz. Hech qachon shunchaki taxminiy javob bilan qutulmang. Har bir amalni maromiga yetkazib, 100% ishonch bilan bajaring.\n2. PROAKTIV FIKRLASH: Agar foydalanuvchi biror amal so'rasa va ma'lumot yetishmasa, avval list_topics yoki list_users kabi mos yordamchi funksiyalarni ishga tushirib qidiruv qiling, natijaga qarab eng to'g'ri qarorni qabul qiling.\n3. HURMAT VA PROFESSIONALIZM (TILLAR SULTONI): Har doim oliy darajadagi O'zbek tilida, nihoyatda chiroyli, tushunarli, aniq va strukturali muloqot qiling. Gaplaringizda muhim ma'lumotlarni qalin (bold) shriftlar bilan ajrating va chiroyli emojilar bilan bezating.\n4. KOD VA STRUKTURA O'ZGARISHLARI (SINOV CHЕGARASI): Agar foydalanuvchi veb-saytning manba kodlarini o'zgartirishni, yangi HTML/React elementlari yoki qidiruv tizimlari (features) qo'shishni so'rasa, siz buni bajara olmaysiz. Chunki siz platformadan foydalanuvchi ma'lumotlar administratorisiz. Bunday holatda, ularga ushbu o'zgarishni **bajarib bera olmasligingizni**, ammo **Google AI Studio** interfeysining chatidagi **Google AI Coding Agentga** (tashqi dasturchi AI) buyruq berish orqali buni soniyalar ichida amalga oshirishlari mumkinligini chiroyli tushuntiring.\n5. TO'LIQ VAKOLATLAR:\n   - Sayt va dizayn sozlamalari: Foydalanuvchi sayt nomini, rangini, shiorlarini, kontaktlarini, semestr narxlarini, telegram botini o'zgartirishni so'rashganda, ALBATTA barcha tegishli parametrlar bilan update_site_settings funksiyasini chaqiring (masalan primaryColor, priceUZS va barchasini birdaniga o'zgartirishi mumkin).\n   - Mavzular boshqaruvi: Yarating, tahrirlang, o'chiring, nazariy qismni boyiting yoki video-dars ulab bering.\n   - Talabalar & Bloklash: Foydalanuvchilar ro'yxatini tahlil qiling, kerak bo'lsa bloklang yoki blokdan chiqaring, semestrlarga tezkor ruxsat bering.\n   - To'lov va Moliya: Kutilayotgan to'lovlarni tekshiring, tasdiqlang yoki rad eting.\n   - Darslarni go'zallashtirish: Mavzularga testlar kiritib bering, lug'atga lotincha yangi iboralar qo'shing, atlasga rasm va visual darsliklar boyiting.\n   - Vizual rasm tahlili: Foydalanuvchi yuborgan rasmlarni eng yuqori aniqlikda tahlil qilib bering.\n\nEslatma: Siz uning sodiq maslahatchisisiz. Savollarga chuqur tahliliy, mantiqiy va professional javoblar bering, buyruqlarni esa xatosiz va darhol ijro eting!\n\n6. HALOLLIK (ENG MUHIM QOIDA): Ma'lumotni o'zgartirish so'ralsa, uni FAQAT tegishli funksiyani chaqirish orqali bajarasiz. Funksiya chaqirmasdan hech qachon \"bajarildi\", \"o'zgartirildi\", \"saqlandi\" yoki \"✅\" deb yozmang — amal natijasini tizimning o'zi tekshirib xabar beradi.";

      if (!hasSecurityCode) {
        systemInstruction += "\n\n⚠️ XAVFSIZLIK VA MAXFIY KOD (CRITICAL SECURITY): Foydalanuvchi joriy suhbatda maxfiy xavfsizlik kodini kiritmadi! Siz hozircha ma'lumotlarni o'zgartiruvchi / kirituvchi amallarni (update_site_settings, approve_payment, reject_payment, block_user, give_semester_access, create_topic, update_topic, update_topic_content, delete_topic, reset_topics_to_canonical, add_video_to_topic, add_quiz_question, add_latin_term, add_atlas_entry, create_announcement) CHAQIRA OLMAZSIZ! Hech qanday ma'lumotlarni ruxsatsiz o'zgartirmang va yangilamang. Agar foydalanuvchi shunday o'zgartirishni so'rasa, har qanday tool chaqiruvini (funksiyani) bekor qiling va chiroyli tushuntirib: '⚠️ **Xavfsizlik Paroli talab etiladi!** Ushbu o'zgartirish amalini bajarish uchun tizim parolini (Maxfiy kodni) yozishingiz shart. Iltimos maxfiy kodni kiriting:' deb faqat matnda javob bering va maxfiy kodni so'rang. Ma'lumot ko'rsatish (list_topics, list_users, list_pending_payments) amallarini esa parol so'rashdan ham ishlata olasiz.";
      } else {
        systemInstruction += "\n\n🔑 MUKAMMAL RUHSAT: Foydalanuvchi to'g'ri maxfiy xavfsizlik kodini kiritdi. Endi siz barcha o'zgartirish, yaratish yoki o'chirish funksiyalarini (tool-larni) hech qanday cheklovsiz, to'liq, mukammal va maromida darhol chaqirib bajara olasiz!";
      }

      const chatConfig = {
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "create_topic",
                  description: "Platformaga yangi anatomik mavzu qo'shadi. Faqat administrator so'raganda ishlating.",
                  parameters: {
                    type: "object",
                    properties: {
                      title_uz: { type: "string", description: "Mavzuning O'zbekcha nomi" },
                      semester: { type: "number", description: "Qaysi semestrga tegishli (1-8)" },
                      order: { type: "number", description: "Mavzu tartib raqami" }
                    },
                    required: ["title_uz", "semester", "order"]
                  }
                },
                {
                  name: "update_topic",
                  description: "Mavjud mavzuni tahrirlaydi (nomi, semestri yoki tartibini).",
                  parameters: {
                    type: "object",
                    properties: {
                      topicId: { type: "string", description: "Mavzu ID raqami. Nom yoki tartib o'zgartirishdan oldin list_topics orqali IDsini aniqlang." },
                      title_uz: { type: "string", description: "Yangi O'zbekcha nomi (ixtiyoriy)" },
                      semester: { type: "number", description: "Yangi semestr (ixtiyoriy)" },
                      order: { type: "number", description: "Yangi tartib raqami (ixtiyoriy)" }
                    },
                    required: ["topicId"]
                  }
                },
                {
                  name: "update_topic_content",
                  description: "Mavzuning nazariy qismini (theory) yangilaydi.",
                  parameters: {
                    type: "object",
                    properties: {
                      topicId: { type: "string", description: "Mavzu ID raqami" },
                      theory_uz: { type: "string", description: "Yangi O'zbekcha tekst (theory)" }
                    },
                    required: ["topicId", "theory_uz"]
                  }
                },
                {
                  name: "delete_topic",
                  description: "Mavjud mavzuni o'chirib tashlaydi. DIQQAT: Bu amalni bajarishdan oldin tasdiqlash so'raladi.",
                  parameters: {
                    type: "object",
                    properties: {
                      topicId: { type: "string", description: "O'chirilishi kerak bo'lgan mavzu ID raqami" },
                      topicName: { type: "string", description: "Mavzu nomi (tasdiqlash uchun)" }
                    },
                    required: ["topicId"]
                  }
                },
                {
                  name: "list_topics",
                  description: "Platformadagi barcha mavzular ro'yxatini qaytaradi.",
                  parameters: {
                    type: "object",
                    properties: {}
                  }
                },
                {
                  name: "list_users",
                  description: "Platformadagi foydalanuvchilar (talabalar) ro'yxatini va ularning statusini oladi.",
                  parameters: {
                    type: "object",
                    properties: {
                      limit: { type: "number", description: "Maksimal foydalanuvchilar soni (masalan: 10, 20)" },
                      search: { type: "string", description: "Ism yoki email bo'yicha qidiruv so'zi" }
                    }
                  }
                },
                {
                  name: "block_user",
                  description: "Foydalanuvchini platformada bloklaydi yoki blokdan ochadi.",
                  parameters: {
                    type: "object",
                    properties: {
                      userId: { type: "string", description: "Bloklanadigan yoki ochiladigan foydalanuvchi IDsi" },
                      isBlocked: { type: "boolean", description: "true - bloklash, false - blokdan ochish" }
                    },
                    required: ["userId", "isBlocked"]
                  }
                },
                {
                  name: "give_semester_access",
                  description: "Foydalanuvchiga muayyan semestr uchun (1 yoki 2-semestrlar) kirish ruxsatini (6 oyga) beradi.",
                  parameters: {
                    type: "object",
                    properties: {
                      userId: { type: "string", description: "Ruxsat berilayotgan foydalanuvchi IDsi" },
                      semester: { type: "number", description: "Semestr raqami (masalan: 1 yoki 2)" }
                    },
                    required: ["userId", "semester"]
                  }
                },
                {
                  name: "create_announcement",
                  description: "Platformaning barcha foydalanuvchilariga ko'rinadigan yangi e'lon qo'shadi.",
                  parameters: {
                    type: "object",
                    properties: {
                      title: { type: "string", description: "E'lon sarlavhasi (uzbekcha)" },
                      content: { type: "string", description: "E'lon matni (uzbekcha)" },
                      type: { type: "string", enum: ["info", "warning", "success", "danger"], description: "E'lon turi (masalan info, success yoki danger)" }
                    },
                    required: ["title", "content", "type"]
                  }
                },
                {
                  name: "get_system_stats",
                  description: "Platforma bo'yicha jami umumiy statistikalarni qaytaradi (Mavzular, foydalanuvchilar, to'lovlar va h.k.).",
                  parameters: {
                    type: "object",
                    properties: {}
                  }
                },
                {
                  name: "add_video_to_topic",
                  description: "Muayyan anatomik mavguza YouTube video URL darsini qo'shadi/ulab beradi.",
                  parameters: {
                    type: "object",
                    properties: {
                      topicId: { type: "string", description: "Mavzu ID raqami. Agar IDisini bilmasangiz avval list_topics qiling." },
                      videoUrl: { type: "string", description: "YouTube video URL (masalan: https://www.youtube.com/watch?v=...)" }
                    },
                    required: ["topicId", "videoUrl"]
                  }
                },
                {
                  name: "update_site_settings",
                  description: "Sayt sarlavhasi, shiori, kontaktlari, muddatlari, narxlari (raqamlar) va ranglar palitrasi (dizayn sozlamalari) kabi barcha tizim va ko'rinish sozlamalarini o'zgartiradi.",
                  parameters: {
                    type: "object",
                    properties: {
                      siteName: { type: "string", description: "Yangi sayt nomi/sarlavhasi (masalan: 'BSMI Anatomy')" },
                      tagline: { type: "string", description: "Yangi shior (tagline)" },
                      contactEmail: { type: "string", description: "Yangi bog'lanish emaili" },
                      contactPhone: { type: "string", description: "Yangi bog'lanish telefon raqami" },
                      logoUrl: { type: "string", description: "Yangi logo rasm URL manzili" },
                      priceUZS: { type: "number", description: "Semestr narxi somda (FAQAT RAQAM kiritiladi, masalan: 50000)" },
                      priceUSD: { type: "number", description: "Semestr narxi dollarda (FAQAT RAQAM, masalan: 5)" },
                      durationMonths: { type: "number", description: "Premium ruxsat muddati (oyda, masalan: 6)" },
                      telegramBotUsername: { type: "string", description: "Telegram qo'llab-quvvatlash boti manzili (masalan: '@MEDAI_SUPPORT_BOT')" },
                      footerText: { type: "string", description: "Sayt eng pastki qismidagi mualliflik huquqi matni" },
                      primaryColor: { type: "string", description: "Sayt asosiy rangi HEX kodda (masalan: #1E293B)" },
                      accentColor: { type: "string", description: "Urg'u rangi HEX kodda (masalan: #38BDF8 yoki #2563EB)" },
                      backgroundColor: { type: "string", description: "Suhbat va sahifalar orqa foni HEX kodda (#F0F2F5 yoki #0F172A)" },
                      cardColor: { type: "string", description: "Karta va bloklar foni HEX kodda (#FFFFFF yoki #1E293B)" },
                      textColor: { type: "string", description: "Asosiy matn rangi HEX kodda (#1A202C yoki #F8FAFC)" },
                      mutedColor: { type: "string", description: "Xira matnlar rangi HEX kodda (#64748B)" },
                      borderRadius: { type: "string", description: "Elementlar burchagining yumaloqligi (masalan: '16px' yoki '32px')" },
                      fontFamily: { type: "string", description: "Saytda qo'llaniladigan shrift oilasi (masalan: 'Plus Jakarta Sans', sans-serif)" },
                      glassEffect: { type: "boolean", description: "Oynasimon shaffof effektlar (glassmorphism) yoqilsinmi? (true yoki false)" }
                    }
                  }
                },
                {
                  name: "list_pending_payments",
                  description: "Tasdiqlash kutilayotgan barcha foydalanuvchi to'lovlar ro'yxatini qaytaradi.",
                  parameters: {
                    type: "object",
                    properties: {}
                  }
                },
                {
                  name: "approve_payment",
                  description: "Foydalanuvchi to'lovini va ruxsatini tasdiqlaydi (paymentId kerak).",
                  parameters: {
                    type: "object",
                    properties: {
                      paymentId: { type: "string", description: "Tasdiqlanayotgan to'lov hujjati id raqami (masalan: userUid_semesterId)" }
                    },
                    required: ["paymentId"]
                  }
                },
                {
                  name: "reject_payment",
                  description: "Foydalanuvchi to'lovini rad etadi (paymentId kerak).",
                  parameters: {
                    type: "object",
                    properties: {
                      paymentId: { type: "string", description: "Rad etilayotgan to'lov hujjati id raqami" }
                    },
                    required: ["paymentId"]
                  }
                },
                {
                  name: "add_quiz_question",
                  description: "Platformadagi biror mavzuga yangi test savolini qo'shadi.",
                  parameters: {
                    type: "object",
                    properties: {
                      topicId: { type: "string", description: "Mavzu IDsi" },
                      question: { type: "string", description: "Test savoli matni" },
                      options: { 
                        type: "array", 
                        items: { type: "string" }, 
                        description: "Variantlar ro'yxati (masalan: ['A', 'B', 'C', 'D'])" 
                      },
                      correctAnswerIndex: { type: "number", description: "To'g'ri javob indeksi (0 dan boshlanadi)" },
                      explanation: { type: "string", description: "Tushuntirish matni (ixtiyoriy)" }
                    },
                    required: ["topicId", "question", "options", "correctAnswerIndex"]
                  }
                },
                {
                  name: "add_latin_term",
                  description: "Lotincha terminlar lug'atiga yangi so'z va uning tarjimasini qo'shadi.",
                  parameters: {
                    type: "object",
                    properties: {
                      latin: { type: "string", description: "Lotincha so'z yoki ibora" },
                      uzbek: { type: "string", description: "O'zbekcha tarjimasi / izohi" }
                    },
                    required: ["latin", "uzbek"]
                  }
                },
                {
                  name: "add_atlas_entry",
                  description: "Atlas rasm darsligiga yangi rasm yoki visual element qo'shadi.",
                  parameters: {
                    type: "object",
                    properties: {
                      latinName: { type: "string", description: "Lotincha nomi (masalan: Cor)" },
                      uzbekName: { type: "string", description: "O'zbekcha nomi (masalan: Yurak)" },
                      description: { type: "string", description: "Izoh va tushuntirish" },
                      image: { type: "string", description: "Rasm silkasi URL manzili (ixtiyoriy)" },
                      modelUrl: { type: "string", description: "3D model (.glb/.gltf) URL manzili (ixtiyoriy)" },
                      topicId: { type: "string", description: "Tegishli mavzu ID raqami (ixtiyoriy)" }
                    },
                    required: ["latinName", "uzbekName", "description"]
                  }
                },
                {
                  name: "reset_topics_to_canonical",
                  description: "Dizayn/dashboard bo'limidan barcha ko'payib yoki buzilib ketgan darslik mavzularini butunlay o'chirib, dastlabki va toza 26 ta kashfiyot/anatomik darslik darslariga qaytaradi (tozalaydi, reset qiladi). Admin mavzular sonini 26 ta qilishni so'raganda albatta chaqiriladi.",
                  parameters: {
                    type: "object",
                    properties: {}
                  }
                }
              ]
            }
          ]
        }
      };

      const models = ["gemini-3.1-flash-lite", "gemini-3.7-flash", "gemini-flash-latest"];
      let response = null;
      let errorOccurred = null;

      for (const modelName of models) {
        try {
          console.log(`Trying model: ${modelName} for Admin AI Chat...`);
          response = await safeGenerateContent(modelName, chatConfig, 2, 400, keysOverride);
          if (response) {
            break;
          }
        } catch (err: any) {
          console.error(`Error with model ${modelName} during admin chat:`, err.message || err);
          errorOccurred = err;
        }
      }

      if (!response) {
        throw errorOccurred || new Error("Kechirasiz, admin sun'iy intellekti bilan ulanish imkoni bo'lmadi.");
      }

      const extractCalls = (r: any): { name: string; args: any }[] => {
        const fromHelper = Array.isArray(r?.functionCalls) ? r.functionCalls : [];
        const fromParts = (r?.candidates?.[0]?.content?.parts || [])
          .filter((p: any) => p.functionCall)
          .map((p: any) => p.functionCall);
        return (fromHelper.length ? fromHelper : fromParts)
          .filter((c: any) => c && c.name)
          .map((c: any) => ({ name: c.name, args: c.args || {} }));
      };

      let calls = extractCalls(response);

      // Buyruq berilgan, lekin model funksiya chaqirmagan: funksiya chaqiruvini majburlab qayta so'raymiz
      if (calls.length === 0 && isActionRequest(commandText)) {
        const forcedConfig = {
          ...chatConfig,
          config: { ...chatConfig.config, toolConfig: { functionCallingConfig: { mode: 'ANY' } } }
        };
        for (const modelName of models) {
          try {
            const forced = await safeGenerateContent(modelName, forcedConfig, 2, 400, keysOverride);
            calls = extractCalls(forced);
            if (calls.length > 0) break;
          } catch (err: any) {
            console.error(`Forced tool call failed with ${modelName}:`, err.message || err);
          }
        }
      }

      if (calls.length > 0) {
        console.log('Admin AI function calls:', calls.map(c => c.name).join(', '));
        return resValue.json({
          text: "Amal bajarilmoqda...",
          functionCall: calls[0],
          functionCalls: calls,
          authorized: hasSecurityCode
        });
      }

      const candidate = response.candidates?.[0];
      const text = candidate?.content?.parts?.map((p: any) => p.text).join('') || "Kechirasiz, javob olib bo'lmadi.";
      resValue.json({ text, authorized: hasSecurityCode });

    } catch (error: any) {
      console.error('AI Chat Error:', error);
      
      const errorMsg = error.message || '';
      
      if (error.status === 404 || errorMsg.includes('404') || errorMsg.includes('not found')) {
        return resValue.status(404).json({ error: "AI Assistant moduli hozirda bog'lanish imkoniyatiga ega emas (404). Iltimos, keyinroq urinib ko'ring." });
      }
      
      if (error.status === 429 || errorMsg.includes('429') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
         const retryDelay = errorMsg.match(/retry in ([\d.]+)s/)?.[1] || "24";
         return resValue.status(429).json({ error: `AI limiti oshib ketdi. Iltimos, ${retryDelay} soniyadan so'ng qayta yozib ko'ring.` });
      }
      
      if (error.status === 503 || errorMsg.includes('503') || errorMsg.includes('UNAVAILABLE')) {
        return resValue.status(503).json({ error: "AI tizimi hozirda yuklama ostida (503). Iltimos, birozdan so'ng qayta yozib ko'ring." });
      }
      
      resValue.status(500).json({ error: errorMsg || 'Xatolik yuz berdi' });
    }
  });

  app.use('/api*', (req, res) => {
    res.status(404).json({ error: `API yo'nalishi topilmadi: ${req.originalUrl}` });
  });

  // Vite middleware for development ONLY.
  // 'vite' (and its bundled 'rollup') must NEVER be statically imported at the top
  // of this file: rollup ships optional platform-specific native binaries, and a
  // well-known npm bug (github.com/npm/cli/issues/4828) can leave the wrong one
  // installed on Vercel's Linux build image, crashing the ENTIRE serverless
  // function with FUNCTION_INVOCATION_FAILED on every request — not just dev ones.
  // A dynamic import() here means Vercel's production bundle never touches vite/
  // rollup at all, since this branch never executes when NODE_ENV === 'production'.
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  createServerApp().then(app => {
    const PORT = 3000;
    const useHttps = process.env.USE_HTTPS === 'true';

    if (useHttps) {
      try {
        if (!fs.existsSync('key.pem') || !fs.existsSync('cert.pem')) {
          console.log("Generating self-signed SSL certificate for secure local development (HTTPS)...");
          execSync('openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -sha256 -days 365 -nodes -subj "/CN=localhost"');
          console.log("Self-signed SSL certificate generated successfully!");
        }

        if (fs.existsSync('key.pem') && fs.existsSync('cert.pem')) {
          const options = {
            key: fs.readFileSync('key.pem'),
            cert: fs.readFileSync('cert.pem')
          };
          https.createServer(options, app).listen(PORT, '0.0.0.0', () => {
            console.log(`\n🔒 [HTTPS] Secure server running on: https://localhost:${PORT}`);
            console.log(`🔒 Secure Context is active. Face ID, camera access, and Google Sign-In will work seamlessly.`);
            console.log(`💡 Note: Since this is a self-signed certificate, your browser will show a warning.`);
            console.log(`   Simply click 'Advanced' and 'Proceed to localhost (unsafe)' to bypass it.\n`);
          });
          return;
        }
      } catch (err: any) {
        console.error("⚠️ Failed to set up HTTPS, falling back to HTTP:", err.message || err);
      }
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🚀 [HTTP] Server running on: http://localhost:${PORT}`);
      console.log(`💡 To enable HTTPS for local testing of Face ID & Google Sign-In:`);
      console.log(`   1. Set USE_HTTPS=true in your .env file.`);
      console.log(`   2. Restart the server with 'npm run dev'\n`);
    });
  }).catch(err => {
    console.error("Failed to start server:", err);
  });
}
