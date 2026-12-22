import type {User} from 'firebase/auth';

// Check the active session, not just the list of linked providers.
export async function googleSessionUid(uid:string|undefined,current:Pick<User,'uid'|'isAnonymous'|'getIdTokenResult'>|null) {
  if(!uid || !current || current.isAnonymous || uid!==current.uid) return undefined;
  const token=await current.getIdTokenResult();
  return token.signInProvider==='google.com'?current.uid:undefined;
}
