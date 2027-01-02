import type { Express, RequestHandler } from 'express';
import { verifyFirebaseIdentity } from './adminAuth.js';
import { perClientLimit } from './aiLimits.js';
import { hasApprovedPayment, loadProfile } from './chatAccess.js';
import { ALL_TOPICS, lesson, semesterQuizzes } from './content/index.js';
import { isCurrent, semesters } from '../src/lib/entitlements.js';

const sources = { identify: verifyFirebaseIdentity, profileFor: loadProfile, paymentFor: hasApprovedPayment };

/** Lets a request through only for an admin session or a student whose subscription covers :semester. */
export function requireSemester(
  hasSession: (cookie?: string) => Promise<boolean>, { identify, profileFor, paymentFor } = sources
): RequestHandler {
  return async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const semester = Number(req.params.semester);
    if (![1, 2, 3].includes(semester)) {
      res.status(404).json({ error: 'Semestr topilmadi.' });
      return;
    }
    if (await hasSession(req.headers.cookie)) return next();
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    try {
      if (!token) throw new Error();
      await identify(token);
    } catch {
      res.status(401).json({ error: 'Dars materiallari uchun tizimga kiring.' });
      return;
    }
    try {
      const profile = await profileFor(token);
      // Same rule as visiblePayment(): an approved payment counts only while the profile has no list at all.
      const paid = semesters(profile).includes(semester) ||
        (isCurrent(profile) && !Array.isArray(profile.purchasedSemesters) &&
          await paymentFor(token, profile.uid, semester));
      if (!paid) {
        res.status(403).json({ error: 'Bu semestr uchun faol obuna topilmadi.' });
        return;
      }
    } catch {
      res.status(503).json({ error: 'Obuna tekshirilmadi. Birozdan keyin qayta urinib ko‘ring.' });
      return;
    }
    next();
  };
}

export function installContent(
  app: Express, requireAdmin: RequestHandler, hasSession: (cookie?: string) => Promise<boolean>, from = sources
) {
  const allow = perClientLimit(300); // a whole classroom can share one IP
  const limit: RequestHandler = (req, res, next) => {
    if (allow(req)) return next();
    res.status(429).json({ error: 'So‘rovlar ko‘paydi. Bir daqiqadan keyin qayta urining.' });
  };
  const access = requireSemester(hasSession, from);
  app.get('/api/content/:semester/lesson/:order', limit, access, (req, res) => {
    // A lesson the admin added has no built-in content; its text comes from the database.
    res.json(lesson(Number(req.params.semester), Number(req.params.order)));
  });
  app.get('/api/content/:semester/quizzes', limit, access, (req, res) => {
    res.json(semesterQuizzes(Number(req.params.semester)));
  });
  app.get('/api/admin/content', requireAdmin, (_req, res) => {
    res.set('Cache-Control', 'private, no-store').json(ALL_TOPICS);
  });
}
