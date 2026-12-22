// Run after scripts/build-vercel.mjs. No cloud services or real credentials.
import {createServer} from 'node:http';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const path=require.resolve('../build/vercel.cjs');
const password=randomUUID();
Object.assign(process.env,{ADMIN_USERNAME:'pilot',ADMIN_PASSWORD:password,DOTENV_CONFIG_PATH:'/dev/null'});
async function request(endpoint,body,cookie=''){
  delete require.cache[path];
  const server=createServer(require(path).default);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/admin/'+endpoint,{
      method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
    await res.text();
    return res;
  } finally {server.close()}
}
for(const secret of ['', 'short',randomUUID()]){
  process.env.ADMIN_SESSION_SECRET=secret;
  const login=await request('login',{username:'pilot',password});
  assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('session',undefined,cookie)).status,200);
  assert.equal((await request('login',{username:'pilot',password:'wrong'})).status,401);
}
delete process.env.ADMIN_PASSWORD;
assert.equal((await request('login',{username:'pilot',password})).status,503);
assert.equal((await request('login',{idToken:'invalid'})).status,401);
console.log('PASS Vercel admin session, independent cold starts and failed logins');

// Exercise the real token verifier offline using a disposable test issuer key.
const {SignJWT,generateKeyPair,exportJWK}=await import('jose');
const {privateKey,publicKey}=await generateKeyPair('RS256');
const {projectId}=require('../firebase-applet-config.json');
const jwk=await exportJWK(publicKey);
const realFetch=globalThis.fetch;
globalThis.fetch=(url,init)=>{
  if(String(url).startsWith('http://127.0.0.1:')) return realFetch(url,init);
  assert.equal(String(url),'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  return Promise.resolve(Response.json({keys:[{...jwk,kid:'pilot'}]}));
};
try {
  process.env.ADMIN_SESSION_SECRET='';
  const now=Math.floor(Date.now()/1000);
  for(const admin of [false,true]){
    const idToken=await new SignJWT({sub:'pilot',admin,auth_time:now,iat:now,exp:now+300,
      iss:'https://securetoken.google.com/'+projectId,aud:projectId,firebase:{sign_in_provider:'google.com'}})
      .setProtectedHeader({alg:'RS256',kid:'pilot'}).sign(privateKey);
    const login=await request('login',{idToken});
    assert.equal(login.status,admin?200:401);
    if(admin) assert.equal((await request('session',undefined,login.headers.get('set-cookie').split(';')[0])).status,200);
  }
  console.log('PASS Firebase admin exchange and student rejection without password configuration');
} finally { globalThis.fetch=realFetch; }
