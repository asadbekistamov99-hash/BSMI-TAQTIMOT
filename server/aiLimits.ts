import type { Request } from 'express';

export const MAX_THEORY_CHARS = 120_000;
export const MAX_QUIZ_CHARS = 200_000;
export const MAX_CHAT_MESSAGE_CHARS = 20_000;
const MAX_HISTORY_CHARS = 200_000;
const MAX_HISTORY_MESSAGES = 60;
const MAX_CHAT_IMAGES = 4;

// shortcut: counted per running instance, move to a shared store if abuse spreads across instances.
export function perClientLimit(max: number, windowMs = 60_000) {
  const rows = new Map<string, { until: number; count: number }>();
  return (req: Request): boolean => {
    const now = Date.now();
    for (const [ip, row] of rows) if (row.until <= now) rows.delete(ip);
    const ip = req.ip || 'unknown';
    const row = rows.get(ip) ?? { until: now + windowMs, count: 0 };
    rows.set(ip, row);
    return ++row.count <= max;
  };
}

/** Keeps the newest entries only, so a public endpoint cannot grow the cache without limit. */
export function cacheSet<T>(cache: Map<string, T>, key: string, value: T, max = 300) {
  cache.set(key, value);
  if (cache.size > max) cache.delete(cache.keys().next().value!);
}

/** Trims long chats instead of rejecting them: saved sessions may already be long. */
export function recentHistory(history: unknown): { role: 'user' | 'model'; parts: { text: string }[] }[] {
  if (!Array.isArray(history)) return [];
  const kept: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  let left = MAX_HISTORY_CHARS;
  for (const m of history.slice(-MAX_HISTORY_MESSAGES).reverse()) {
    if (m?.role !== 'user' && m?.role !== 'model') continue;
    const parts = (Array.isArray(m.parts) ? m.parts : [])
      .filter((p: any) => typeof p?.text === 'string').map((p: any) => ({ text: p.text }));
    if (!parts.length) continue;
    left -= parts.reduce((sum: number, p: { text: string }) => sum + p.text.length, 0);
    if (left < 0) break;
    kept.unshift({ role: m.role, parts });
  }
  // Gemini requires the conversation to start with the user.
  const first = kept.findIndex(m => m.role === 'user');
  return first < 0 ? [] : kept.slice(first);
}

export function chatInputError(message: unknown, images: unknown): string | null {
  const hasImages = Array.isArray(images) && images.length > 0;
  if (typeof message !== 'string' || (!message.trim() && !hasImages)) return 'Savol matnini kiriting.';
  if (message.length > MAX_CHAT_MESSAGE_CHARS) return 'Savol juda uzun. Uni qisqartiring.';
  if (hasImages && (images.length > MAX_CHAT_IMAGES ||
    !images.every(i => typeof i?.data === 'string' && (!i.mimeType || /^image\/[\w.+-]+$/.test(i.mimeType))))) {
    return 'Rasm noto‘g‘ri yoki rasmlar soni juda ko‘p.';
  }
  return null;
}
