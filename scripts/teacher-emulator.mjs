// Local Firestore emulator only. Use an isolated demo project and the repository rules.
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {connectFirestoreEmulator, getFirestore, doc, setDoc, getDocFromServer,
  collection, query, where, orderBy, limit, getDocsFromServer, serverTimestamp} from 'firebase/firestore';
import {randomUUID} from 'node:crypto';

const apps=[];
const run=randomUUID();
function actor(name,admin=false) {
  const app=initializeApp({projectId:'demo-bsmi'},name);
  apps.push(app);
  const db=getFirestore(app);
  connectFirestoreEmulator(db,'127.0.0.1',8088,{mockUserToken:{
    sub:name+run,admin,email_verified:true,email:name+'@example.invalid',
    firebase:{sign_in_provider:'password',identities:{}}
  }});
  return db;
}
const denied=p=>assert.rejects(p,e=>e.code==='permission-denied');
const admin=actor('admin',true), student=actor('student'), teacher=actor('teacher'), other=actor('other');
const uid='teacher'+run;
const grant=(db,id,enabled)=>setDoc(doc(db,'teachers',id),{enabled,updatedAt:serverTimestamp()});
const read=(db,id)=>getDocFromServer(doc(db,'case_results',id+run));
const share=(id,extra)=>setDoc(doc(student,'case_results',id+run),{
  uid:'student'+run,version:'plexus-v2',caseIndex:0,answers:[0,1],mode:'choice',createdAt:serverTimestamp(),...extra
});
try {
  for (const id of [uid,'other'+run]) await setDoc(doc(admin,'users',id),{isBlocked:false});
  const learner='student'+run;
  await setDoc(doc(admin,'users',learner),{isBlocked:false});
  const id=randomUUID();
  const attempt=db=>doc(db,'users',learner,'study_attempts',id);
  const row={id,mode:'topic',topicId:'sem_1_top_1',topicNameUz:'Anatomiya',
    semester:1,total:2,score:1,percentageVal:50,date:new Date().toISOString()};
  await denied(setDoc(attempt(student),{...row,score:3}));
  await setDoc(attempt(student),row);
  await setDoc(attempt(student),row);
  assert.equal((await getDocFromServer(attempt(student))).data().score,1);
  await denied(setDoc(attempt(student),{...row,score:2}));
  await denied(getDocFromServer(attempt(teacher)));
  await denied(getDocFromServer(attempt(other)));
  await denied(grant(student,uid,true));
  await denied(grant(teacher,uid,true));
  await denied(share('unauthorized',{teacherId:uid}));
  await grant(admin,uid,true);
  await grant(admin,'other'+run,true);
  await share('private',{});
  await share('shared',{teacherId:uid});
  await denied(read(teacher,'private'));
  await denied(read(other,'shared'));
  await denied(read(student,'shared'));
  await denied(getDocsFromServer(collection(teacher,'case_results')));
  assert.ok((await read(admin,'private')).exists());
  const results=await getDocsFromServer(query(collection(teacher,'case_results'),
    where('teacherId','==',uid),orderBy('createdAt','desc'),limit(100)));
  assert.equal(results.size,1);
  await grant(admin,uid,false);
  await denied(read(teacher,'shared'));
  console.log('Teacher permissions PASS');
} finally {await Promise.all(apps.map(app=>deleteApp(app)))}
