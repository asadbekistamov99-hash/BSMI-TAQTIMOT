import { SignJWT, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey, type JWTPayload } from 'jose';
import { randomUUID } from 'node:crypto';
import type { Express, RequestHandler } from 'express';
import config from '../firebase-applet-config.json';


const keys = createRemoteJWKSet(new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
));
export async function verifyFirebaseIdentity(token: string, resolver: JWTVerifyGetKey = keys) {
  const {payload} = await jwtVerify(token, resolver, {
    algorithms: ['RS256'], audience: config.projectId,
    issuer: 'https://securetoken.google.com/' + config.projectId,
    requiredClaims: ['exp','iat','sub','auth_time'], maxTokenAge: '1h'
  });
  if (!payload.sub || payload.sub.length > 128 || payload.sub.includes('/') || ['.','..'].includes(payload.sub)) {
    throw new Error('Invalid user id');
  }
  return payload;
}

export async function verifyFirebaseAdmin(token: string, resolver: JWTVerifyGetKey = keys) {
  const payload = await verifyFirebaseIdentity(token,resolver);
  const owner = payload.email_verified === true && typeof payload.email === 'string' &&
    payload.email.toLowerCase() === 'asadbekistamov99@gmail.com';
  const now = Math.floor(Date.now()/1000);
  if (!(owner || payload.admin === true) ||
      typeof payload.auth_time !== 'number' || payload.auth_time > now || now - payload.auth_time > 300) {
    throw new Error('Admin reauthentication required');
  }
  return payload;
}

declare const __BSMI_DEPLOYMENT_KEY__:string;

export function installAdminAuth(app: Express) {
  const configured=process.env.ADMIN_SESSION_SECRET;
  const secret=configured && configured.trim().length>=32 ? configured :
    typeof __BSMI_DEPLOYMENT_KEY__==='string' ? __BSMI_DEPLOYMENT_KEY__ : undefined;
  const key = secret && secret.length >= 32 ? new TextEncoder().encode(secret) : null;
  const options = {httpOnly:true, sameSite:'strict' as const, path:'/', secure:process.env.NODE_ENV==='production'};
  const revoked = new Map<string,number>();
  const attempts = new Map<string,{until:number,count:number}>();
  const throttle: RequestHandler = (req,res,next) => {
    const now = Date.now();
    for (const [ip,row] of attempts) if (row.until <= now) attempts.delete(ip);
    const ip = req.ip || 'unknown';
    const row = attempts.get(ip) ?? {until:now+60000,count:0};
    attempts.set(ip,row);
    if (++row.count > 10) {
      res.set('Retry-After',String(Math.ceil((row.until-now)/1000))).status(429)
        .json({success:false,message:'Urinishlar ko‘paydi. Bir daqiqadan keyin qayta urining.'});
      return;
    }
    next();
  };
  async function session(cookie=''):Promise<JWTPayload|null> {
    const token = cookie.match(/(?:^|;)\s*bsmi_admin=([^;]+)/)?.[1];
    if (!token || !key) return null;
    try {
      const {payload} = await jwtVerify(token,key,{algorithms:['HS256'],issuer:'bsmi',audience:'admin',
        requiredClaims:['exp','iat','jti','sub']});
      return payload.jti && !revoked.has(payload.jti) ? payload : null;
    } catch { return null; }
  }
  const requireAdmin:RequestHandler = async (req,res,next) => {
    if (!await session(req.headers.cookie)) {
      res.status(401).json({error:'Admin autentifikatsiyasi talab qilinadi'});
      return;
    }
    next();
  };
  app.get('/api/admin/session',requireAdmin,(_req,res)=>{
    res.set('Cache-Control','no-store').json({success:true});
  });
  app.post('/api/admin/logout',async(req,res)=>{
    const claims=await session(req.headers.cookie);
    for (const [id,exp] of revoked) if (exp*1000<=Date.now()) revoked.delete(id);
    if (claims?.jti && claims.exp) revoked.set(claims.jti,claims.exp);
    res.clearCookie('bsmi_admin',options).sendStatus(204);
  });
  app.post('/api/admin/login', throttle, async(req,res)=>{
    const {username,password,idToken}=req.body ?? {};
    const {ADMIN_USERNAME,ADMIN_PASSWORD}=process.env;
    if (idToken===undefined && (!ADMIN_USERNAME || !ADMIN_PASSWORD)) {
      res.status(503).json({success:false,message:'Serverda admin login yoki paroli sozlanmagan. Google orqali kiring.'});
      return;
    }
    if (!key) {
      res.status(503).json({success:false,message:'Admin sessiyasi sozlanmagan'});
      return;
    }
    try {
      let subject='password-admin';
      let ttl=28800;
      if (idToken !== undefined) {
        if (typeof idToken!=='string' || idToken.length>16384) throw new Error();
        const claims=await verifyFirebaseAdmin(idToken);
        subject='firebase:'+claims.sub;
        ttl=Math.min(3600,claims.exp!-Math.floor(Date.now()/1000));
        if (ttl<=0) throw new Error();
      } else if (!ADMIN_USERNAME || !ADMIN_PASSWORD || typeof username!=='string' ||
          username.trim()!==ADMIN_USERNAME || password!==ADMIN_PASSWORD) throw new Error();
      const token=await new SignJWT({}).setProtectedHeader({alg:'HS256'}).setIssuer('bsmi')
        .setAudience('admin').setSubject(subject).setJti(randomUUID()).setIssuedAt()
        .setExpirationTime(Math.floor(Date.now()/1000)+ttl).sign(key);
      res.cookie('bsmi_admin',token,{...options,maxAge:ttl*1000}).set('Cache-Control','no-store').json({success:true});
    } catch {
      res.status(401).json({success:false,message:'Admin hisobi tasdiqlanmadi'});
    }
  });
  return { requireAdmin, hasSession: async (cookie?:string) => !!(await session(cookie)) };
}
