export const MAX_PRESENTATION_BYTES = 25 * 1024 * 1024;
export const PRESENTATION_BUCKET = 'presentations';

export function validatePresentation(file: { name: string; size: number }): 'pdf' | 'pptx' {
  const extension = file.name.split('.').pop()?.toLowerCase();
  // Legacy PowerPoint .ppt files are also supported by the Office viewer.
  if (extension !== 'pdf' && extension !== 'pptx' && extension !== 'ppt') throw new Error('Faqat PPT, PPTX yoki PDF fayl tanlang.');
  if (file.size === 0) throw new Error('Tanlangan fayl bo‘sh.');
  if (file.size > MAX_PRESENTATION_BYTES) throw new Error('Fayl hajmi 25 MB dan oshmasligi kerak.');
  return extension === 'ppt' ? 'pptx' : extension;
}

export interface PresentationUploadResult {
  url: string;
  fileName: string;
  fileType: 'pdf' | 'pptx';
  fileSize: number;
}

/** One storage service that can receive a file (Supabase, Firebase Storage, Appwrite, local server...). */
export interface StorageBackend<T> {
  name: string;
  upload: (file: File, onProgress?: (percent: number) => void) => Promise<T>;
}

export type PresentationBackend = StorageBackend<PresentationUploadResult>;

/**
 * Try each storage backend in order and return the first successful upload.
 * Validation runs once up front; a validation error never triggers a fallback.
 * If every backend fails, the thrown error lists what each service reported so the
 * administrator can see which configuration to fix.
 */
export async function uploadWithFallbacks<T>(
  file: File,
  backends: StorageBackend<T>[],
  onProgress?: (percent: number) => void,
  validate: (file: { name: string; size: number }) => unknown = validatePresentation,
): Promise<T & { backend: string }> {
  validate(file);
  if (backends.length === 0) {
    throw new Error('Fayl saqlash xizmati sozlanmagan. VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY ni tekshiring.');
  }
  const failures: string[] = [];
  for (const backend of backends) {
    try {
      const result = await backend.upload(file, onProgress);
      return { ...result, backend: backend.name };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[UPLOAD] ${backend.name} failed, trying next storage...`, error);
      failures.push(`${backend.name}: ${message}`);
      onProgress?.(0);
    }
  }
  throw new Error(
    'Faylni birorta saqlash xizmatiga yuklab bo‘lmadi.\n' +
    failures.map(f => `• ${f}`).join('\n') +
    '\nMuqobil yechim: faylni Google Drive yoki YouTube’ga yuklab, havolasini kiriting.',
  );
}

export function storageUploadError(status: number, body: string): Error {
  let message = '';
  try { const parsed = JSON.parse(body); message = String(parsed.message || parsed.error || ''); } catch {}
  if (/bucket.*not found/i.test(message)) return new Error(`Supabase Storage’da ${PRESENTATION_BUCKET} bucket’i topilmadi.`);
  if (status === 401 || status === 403 || /row.level|unauthorized|permission/i.test(message)) {
    return new Error('Supabase Storage yozishga ruxsat bermadi. Bucket siyosati va Supabase sessiyasini tekshiring. Firebase login Supabase sessiyasi o‘rnini bosmaydi.');
  }
  if (status === 413 || /maximum.*size|too large|size.*exceed/i.test(message)) return new Error('Supabase bucket hajm chegarasi faylni qabul qilmadi. Limitni 25 MB ga moslang.');
  return new Error(`Supabase Storage yuklash xatosi (${status}). Bucket sozlamalarini tekshiring.`);
}

export function uploadToSupabasePresentation(
  file: File,
  config: { url: string; key: string; token: string },
  onProgress?: (percent: number) => void,
  makeRequest: () => XMLHttpRequest = () => new XMLHttpRequest(),
): Promise<PresentationUploadResult> {
  const fileType = validatePresentation(file);
  const baseUrl = config.url.replace(/\/$/, '');
  const host = baseUrl.replace(/^https?:\/\//, '');
  if (!baseUrl.startsWith('https://') || !config.key || !config.token) throw new Error('Supabase URL yoki kaliti noto‘g‘ri sozlangan.');
  // Storage object keys must not depend on user-provided Unicode names.
  // Keep the original name only in Firestore metadata for display/download.
  const sourceExtension = file.name.split('.').pop()?.toLowerCase();
  const safeExtension = sourceExtension === 'pdf' ? 'pdf' : sourceExtension === 'ppt' ? 'ppt' : 'pptx';
  const filename = `${crypto.randomUUID()}.${safeExtension}`;
  const objectPath = `presentations/${encodeURIComponent(filename)}`;
  return new Promise((resolve, reject) => {
    const xhr = makeRequest();
    let finished = false;
    let sent = 0;
    let idle: ReturnType<typeof setTimeout>;
    const cleanup = () => { finished = true; clearTimeout(idle); };
    const fail = (error: Error) => { if (finished) return; cleanup(); reject(error); };
    const resetIdle = () => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        fail(new Error('Supabase javob bermayapti. Loyiha URL’i, internet aloqasi va Storage holatini tekshiring.'));
        xhr.abort();
      }, 20000);
    };
    xhr.open('POST', `${baseUrl}/storage/v1/object/${PRESENTATION_BUCKET}/${objectPath.replace(/^presentations\//, '')}`, true);
    xhr.setRequestHeader('apikey', config.key);
    xhr.setRequestHeader('Authorization', `Bearer ${config.token}`);
    xhr.setRequestHeader('Content-Type', fileType === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.timeout = 300000;
    xhr.upload.onprogress = event => {
      if (finished) return;
      if (event.loaded > sent) { sent = event.loaded; resetIdle(); }
      if (event.lengthComputable) onProgress?.(Math.min(99, Math.round(event.loaded / event.total * 100)));
    };
    xhr.onload = () => {
      if (finished) return;
      if (xhr.status < 200 || xhr.status >= 300) { fail(storageUploadError(xhr.status, xhr.responseText)); return; }
      cleanup();
      onProgress?.(100);
      const publicPath = objectPath.replace(/^presentations\//, '');
      resolve({ url: `${baseUrl}/storage/v1/object/public/${PRESENTATION_BUCKET}/${publicPath}`, fileName: file.name, fileType, fileSize: file.size });
    };
    xhr.onerror = () => fail(new Error(`Supabase manziliga (${host}) ulanib bo‘lmadi. VITE_SUPABASE_URL to‘g‘riligini, loyiha faol (pause qilinmagan) ekanini, DNS va internet aloqasini tekshiring.`));
    xhr.ontimeout = () => fail(new Error('Supabase yuklash vaqti tugadi. Qayta urinib ko‘ring.'));
    xhr.onabort = () => fail(new Error('Fayl yuklash bekor qilindi.'));
    resetIdle();
    onProgress?.(0);
    try { xhr.send(file); } catch { fail(new Error('Faylni Supabase’ga yuborib bo‘lmadi.')); }
  });
}
