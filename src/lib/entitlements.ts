type Profile = {
  isGuest?: boolean; isAnonymous?: boolean; isBlocked?: boolean;
  expiryDate?: unknown; purchasedSemesters?: unknown;
};

export function isCurrent(profile?: Profile | null, now = Date.now()): boolean {
  if (!profile || profile.isGuest || profile.isAnonymous || profile.isBlocked) return false;
  const expiry = profile.expiryDate;
  // A missing expiry is supported for legacy purchases. Invalid dates fail closed.
  if (expiry == null) return true;
  let end = NaN;
  if (typeof expiry === 'string') end = Date.parse(expiry);
  else if (expiry instanceof Date) end = expiry.getTime();
  else if (typeof expiry === 'number') end = expiry;
  else if (typeof expiry === 'object' && 'seconds' in expiry && typeof expiry.seconds === 'number')
    end = expiry.seconds * 1000;
  return Number.isFinite(end) && end > now;
}

export function semesters(profile?: Profile | null, now = Date.now()): number[] {
  if (!isCurrent(profile, now) || !Array.isArray(profile?.purchasedSemesters)) return [];
  return [1,2,3,99].filter(id => profile.purchasedSemesters instanceof Array &&
    (profile.purchasedSemesters.includes(id) || profile.purchasedSemesters.includes(String(id))));
}

export function visiblePayment(profile: Profile | null, payment: any, uid: string, semester: number) {
  if (!payment || payment.userId !== uid || Number(payment.semesterId) !== semester) return null;
  if (payment.status === 'approved' || payment.status === 'completed') {
    if (!isCurrent(profile)) return null;
    // A historical receipt must not undo an explicit revocation.
    if (Array.isArray(profile?.purchasedSemesters) && !semesters(profile).includes(semester)) return null;
  }
  return payment;
}
