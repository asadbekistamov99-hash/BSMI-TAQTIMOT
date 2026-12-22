import test from 'node:test';
import assert from 'node:assert/strict';
import {googleSessionUid} from '../src/lib/googleSession.ts';

test('dashboard requires a matching active Google sign-in, even for linked accounts',async()=>{
  const current={uid:'one',isAnonymous:false,providerData:[{providerId:'google.com'}],
    getIdTokenResult:async()=>({signInProvider:'google.com'})};
  assert.equal(await googleSessionUid('one',current),'one');
  for(const [uid,user] of [['one',null],[undefined,current],['two',current],
    ['one',{...current,isAnonymous:true}],
    ['one',{...current,getIdTokenResult:async()=>({signInProvider:'password'})}]]){
    assert.equal(await googleSessionUid(uid,user),undefined);
  }
  await assert.rejects(googleSessionUid('one',{...current,getIdTokenResult:async()=>{throw Error('offline')}}));
});
