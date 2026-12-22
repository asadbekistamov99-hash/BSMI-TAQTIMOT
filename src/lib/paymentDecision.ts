import { semesters } from './entitlements.js';

type Decision = 'pending' | 'completed' | 'rejected';
export function paymentDecision(payment: any, profile: any, status: Decision, now = new Date()) {
  const id = Number(payment.semesterId);
  if (!payment.userId || ![1,2,3,99].includes(id)) throw new Error('To‘lov ma’lumotlari noto‘g‘ri.');
  const canChange = status === 'pending'
    ? ['completed','approved'].includes(payment.status)
    : payment.status === 'pending';
  if (!canChange) throw new Error('To‘lov holati o‘zgargan. Sahifani yangilang.');
  if (status === 'rejected') return null;
  if (!profile) throw new Error('Talaba profili topilmadi.');
  if (status === 'pending') {
    return { purchasedSemesters: (profile.purchasedSemesters ?? []).filter((s:unknown)=>Number(s)!==id) };
  }
  if (profile.isBlocked) throw new Error('Hisob bloklangan.');
  const purchased = new Set(semesters(profile,now.getTime()));
  purchased.add(id);
  // Keep the existing six-month account-wide policy, clamping end-of-month dates.
  const expiryDate = new Date(now);
  expiryDate.setUTCMonth(now.getUTCMonth()+7,0);
  expiryDate.setUTCDate(Math.min(now.getUTCDate(),expiryDate.getUTCDate()));
  return {purchasedSemesters:[...purchased],expiryDate};
}
