import { isValidGeminiKeyShape } from '../src/lib/aiKeyFormat.js';
import type { RequestHandler } from 'express';
import config from '../firebase-applet-config.json';
import { verifyFirebaseIdentity } from './adminAuth.js';
import { semesters } from '../src/lib/entitlements.js';

async function loadProfile(token: string) {
  const {sub} = await verifyFirebaseIdentity(token);
  const base = 'https://firestore.googleapis.com/v1/projects/' + config.projectId +
    '/databases/' + config.firestoreDatabaseId + '/documents/users/';
  const response = await fetch(base + encodeURIComponent(sub!), {
    headers:{ Authorization:'Bearer '+token }, signal:AbortSignal.timeout(5000), redirect:'error'
  });
  if (!response.ok) throw new Error('Profile unavailable');
  const {fields} = await response.json();
  const purchasedSemesters = fields.purchasedSemesters?.arrayValue?.values?.map(
    (item:{integerValue?:string;stringValue?:string}) => item.integerValue ?? item.stringValue
  );
  const expiry = fields.expiryDate;
  return {uid:sub!, isBlocked:fields.isBlocked?.booleanValue === true, purchasedSemesters,
    expiryDate: !expiry || 'nullValue' in expiry ? null : expiry.timestampValue ?? expiry.stringValue ?? ''};
}

// Each running server maintains its own UTC-day counter. Use a shared counter before scaling out.
export function chatAccess(hasSession:(cookie?:string)=>Promise<boolean>, profileFor=loadProfile):RequestHandler {
  const counts = new Map<string,number>();
  let day = '';
  return async (req,res,next) => {
    if (await hasSession(req.headers.cookie)) return next();
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) {
      res.status(401).json({error:'AI yordamchi uchun tizimga kiring.'});
      return;
    }
    try {
      const profile = await profileFor(token);
      if (profile.isBlocked) {
        res.status(403).json({error:'Hisob bloklangan.'});
        return;
      }
      if (req.body?.userKey && !isValidGeminiKeyShape(req.body.userKey)) {
        res.status(400).json({error:'Shaxsiy kalit formati noto‘g‘ri.'});
        return;
      }
      if (!req.body?.userKey && !semesters(profile).length) {
        const today = new Date().toISOString().slice(0,10);
        if (today !== day) { counts.clear(); day=today; }
        const used = counts.get(profile.uid) ?? 0;
        if (used>=5) {
          res.status(429).json({error:'Bugungi 5 ta bepul so‘rov tugadi.'});
          return;
        }
        counts.set(profile.uid,used+1);
      }
    } catch {
      res.status(403).json({error:'Hisob tekshirilmadi. Qayta kiring yoki keyinroq urinib ko‘ring.'});
      return;
    }
    next();
  };
}
