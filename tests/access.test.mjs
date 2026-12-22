import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseForESLint} from '@firebase/eslint-plugin-security-rules/parser';
import {generateKeyPair,SignJWT} from 'jose';
import {verifyFirebaseAdmin} from '../server/adminAuth.ts';
import {chatAccess} from '../server/chatAccess.ts';
import {semesters,visiblePayment} from '../src/lib/entitlements.ts';

for(const path of ['firestore.rules','storage.rules']) test(path+' parses with Firebase parser',()=>{
  assert.equal(parseForESLint(fs.readFileSync(path,'utf8')).ast.type,'Program');
});

test('Firebase identity exchange checks issuer, project, role and recent login offline',async()=>{
  const {privateKey,publicKey}=await generateKeyPair('RS256');
  const {projectId}=JSON.parse(fs.readFileSync('firebase-applet-config.json','utf8'));
  const now=Math.floor(Date.now()/1000);
  async function verify(extra){
    const token=await new SignJWT({sub:'T01',iat:now,auth_time:now,exp:now+300,admin:true,
      aud:projectId,iss:'https://securetoken.google.com/'+projectId,...extra})
      .setProtectedHeader({alg:'RS256'}).sign(privateKey);
    return verifyFirebaseAdmin(token,async()=>publicKey);
  }
  assert.equal((await verify({})).sub,'T01');
  for(const extra of [{admin:false},{auth_time:now-301},{aud:'another'},{iss:'other'},{exp:now-10}])
    await assert.rejects(verify(extra));
});

test('access expires at its boundary across database timestamp formats',()=>{
  const profile={purchasedSemesters:[1,'2',2,0,99,999]};
  for(const expiryDate of [new Date(5000),new Date(5000).toISOString(),{seconds:5},5000]){
    assert.deepEqual(semesters({...profile,expiryDate},4999),[1,2,99]);
    assert.deepEqual(semesters({...profile,expiryDate},5000),[]);
  }
  for(const flag of [{isGuest:true},{isBlocked:true},{expiryDate:'invalid'},{isAnonymous:true}])
    assert.deepEqual(semesters({...profile,...flag}),[]);
});

test('older payment cannot regrant expired or revoked access or transfer to another student',()=>{
  const payment={status:'approved',userId:'T01',semesterId:1};
  const check=profile=>visiblePayment(profile,payment,'T01',1);
  assert.equal(check({purchasedSemesters:[1]}),payment);
  for(const profile of [null,{purchasedSemesters:[]},{expiryDate:1},{isBlocked:true}]) assert.equal(check(profile),null);
  assert.equal(visiblePayment({},payment,'T02',1),null);
  assert.equal(visiblePayment({},payment,'T01',2),null);
});

test('server chat quota uses the authenticated profile, ignoring client premium flags',async()=>{
  const gate=chatAccess(async()=>false,async uid=>({uid,isBlocked:uid==='blocked',
    purchasedSemesters:[1],expiryDate:uid==='active'?Date.now()+60000:1}));
  async function call(uid,userKey){
    let result=200;
    await gate({headers:{authorization:'Bearer '+uid},body:{isPaidUser:true,userKey}},
      {status(n){result=n;return this},json(){}},()=>{});
    return result;
  }
  for(let i=0;i<6;i++){
    assert.equal(await call('expired'),i===5?429:200);
    assert.equal(await call('active'),200);
  }
  assert.equal(await call('blocked'),403);
  assert.equal(await call('another'),200);
  assert.equal(await call('another','bad'),400);
});

import {paymentDecision} from '../src/lib/paymentDecision.ts';
test('payment approval, expiry, replay protection and revocation',()=>{
  const pending={userId:'T01',semesterId:2,status:'pending'};
  const now=new Date('2026-08-31T10:00:00Z');
  const result=paymentDecision(pending,{purchasedSemesters:[1]},'completed',now);
  assert.deepEqual(result.purchasedSemesters,[1,2]);
  assert.equal(result.expiryDate.toISOString(),'2027-02-28T10:00:00.000Z');
  const done={...pending,status:'completed'};
  assert.throws(()=>paymentDecision(done,result,'completed'));
  assert.throws(()=>paymentDecision(pending,null,'completed'));
  assert.throws(()=>paymentDecision(pending,{isBlocked:true},'completed'));
  assert.deepEqual(paymentDecision(done,result,'pending').purchasedSemesters,[1]);
  assert.deepEqual(paymentDecision(pending,{purchasedSemesters:[1],expiryDate:1},'completed',now).purchasedSemesters,[2]);
  assert.equal(paymentDecision(pending,{},'rejected'),null);
});
