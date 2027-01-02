import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {readFile,readdir} from 'node:fs/promises';
import express from 'express';
import {installContent} from '../server/contentAccess.ts';
import {ALL_TOPICS,lesson,outline,semesterQuizzes} from '../server/content/index.ts';
import {TOPIC_OUTLINES} from '../src/data/topicOutlines.ts';
import {ALL_39_TOPICS} from '../src/data/allSemesterTopics.ts';
import {getTheoryQuestionsForTopic} from '../src/data/controlQuestions.ts';

const later=new Date(Date.now()+864e5).toISOString(), past=new Date(Date.now()-864e5).toISOString();
const profiles={
  paid:{purchasedSemesters:['1'],expiryDate:later}, legacy:{purchasedSemesters:[1],expiryDate:null},
  receipt:{expiryDate:null}, noReceipt:{expiryDate:null}, staleReceipt:{expiryDate:past},
  expired:{purchasedSemesters:[1],expiryDate:past}, broken:{purchasedSemesters:[1],expiryDate:''},
  blocked:{purchasedSemesters:[1],expiryDate:later,isBlocked:true}, revoked:{purchasedSemesters:[],expiryDate:later},
  other:{purchasedSemesters:[2,99],expiryDate:later}
};
async function serve(t) {
  const app=express(), hasSession=async cookie=>cookie==='admin';
  installContent(app,async(req,res,next)=>await hasSession(req.headers.cookie)?next():res.sendStatus(401),hasSession,{
    identify:async token=>{ if(token==='forged') throw new Error(); return {sub:token}; },
    profileFor:async token=>{ if(token==='offline') throw new Error(); return {uid:token,isBlocked:false,...profiles[token]}; },
    paymentFor:async(_t,uid,semester)=>/^(receipt|staleReceipt|revoked)$/.test(uid)&&semester===1
  });
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  return (path,token,cookie='')=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,
    {headers:{cookie,...(token&&{Authorization:'Bearer '+token})}});
}

test('lessons and questions need an active subscription for that semester',async t=>{
  const get=await serve(t);
  for(const path of ['content/1/lesson/1','content/1/quizzes']) {
    const status=async(...a)=>{
      const r=await get(path,...a);
      if(!r.ok) assert.deepEqual(Object.keys(await r.json()),['error']);
      assert.match(r.headers.get('cache-control'),/no-store/);
      return r.status;
    };
    assert.equal(await status(),401);
    assert.equal(await status('forged'),401);
    for(const who of ['expired','broken','blocked','revoked','other','noReceipt','staleReceipt']) assert.equal(await status(who),403,who);
    assert.equal(await status('offline'),503);
    for(const who of ['paid','legacy','receipt']) assert.equal(await status(who),200,who);
    assert.equal(await status(undefined,'admin'),200);
  }
  assert.equal((await get('content/2/lesson/1','paid')).status,403);
  for(const bad of ['99','0','1.5','x']) assert.equal((await get('content/'+bad+'/quizzes',undefined,'admin')).status,404);
  assert.equal((await get('admin/content','paid')).status,401);
  assert.equal((await (await get('admin/content',undefined,'admin')).json()).length,39);
  const body=await (await get('content/1/lesson/1','paid')).json();
  assert.ok(body.theory.uz.length>1000 && body.quizzes.length>=30 && body.theoryQuestions.length);
});

test('every lesson has content; an added lesson returns an empty one',()=>{
  for(const t of ALL_39_TOPICS) {
    const found=lesson(t.semester,t.order);
    assert.ok(found.theory.uz.length>1000 && found.quizzes.length>=20,t.id);
    assert.ok(getTheoryQuestionsForTopic(t,found.theoryQuestions).length>=12,t.id);
  }
  for(const s of [1,2,3]) assert.equal(semesterQuizzes(s).length,13);
  assert.deepEqual(lesson(1,99),{theory:{},theoryQuestions:[],quizzes:[]});
});

test('the public list is current and carries titles only',()=>{
  // If this fails: npx tsx scripts/build-outlines.mjs
  assert.deepEqual(JSON.parse(JSON.stringify(TOPIC_OUTLINES)),
    JSON.parse(JSON.stringify(ALL_TOPICS.map(t=>({...outline(t),theory:{}})))));
});

test('browser code never imports paid content and source maps stay private',async()=>{
  for(const file of await readdir('src',{recursive:true})) {
    if(!/\.tsx?$/.test(file)) continue;
    assert.doesNotMatch(await readFile('src/'+file,'utf8'),/(from|import\()\s*['"][^'"]*server\//,file);
  }
  assert.match(await readFile('vite.config.ts','utf8'),/sourcemap: false/);
});
