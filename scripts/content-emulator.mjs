// Local Firestore emulator only (demo-bsmi, 127.0.0.1:8088, repository rules).
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {connectFirestoreEmulator,getFirestore,doc,setDoc,updateDoc,collection,query,where,getDocsFromServer,getDocFromServer,terminate} from 'firebase/firestore';
import {randomUUID} from 'node:crypto';

const run=randomUUID(), apps=[];
const open=new Map();
function actor(name,extra={}) {
  if(open.has(name)) return open.get(name);
  const app=initializeApp({projectId:'demo-bsmi'},name);
  apps.push(app);
  const db=getFirestore(app);
  connectFirestoreEmulator(db,'127.0.0.1',8088,name==='visitor'?{}:{mockUserToken:{sub:name+run,email_verified:true,
    email:name+'@example.invalid',firebase:{sign_in_provider:'password',identities:{}},...extra}});
  open.set(name,db);
  return db;
}
const denied=p=>assert.rejects(p,e=>e.code==='permission-denied');
const admin=actor('admin',{admin:true});
const later=new Date(Date.now()+864e5), past=new Date(Date.now()-864e5*2);
const profiles={
  paid:{purchasedSemesters:[1],expiryDate:later}, text:{purchasedSemesters:['1'],expiryDate:new Date(Date.now()+864e5*3).toISOString()},
  legacy:{purchasedSemesters:[1]}, receipt:{expiryDate:null},
  expired:{purchasedSemesters:[1],expiryDate:past}, oldtext:{purchasedSemesters:[1],expiryDate:past.toISOString()},
  broken:{purchasedSemesters:[1],expiryDate:'soon'}, blocked:{purchasedSemesters:[1],expiryDate:later,isBlocked:true},
  other:{purchasedSemesters:[2],expiryDate:later}, unpaid:{purchasedSemesters:[]}, revoked:{purchasedSemesters:[]}
};
const topics=(db,n)=>getDocsFromServer(query(collection(db,'topics'),where('semester','==',n)));
const quizzes=(db,id)=>getDocsFromServer(query(collection(db,'quizzes'),where('topicId','==',id)));
try {
  await Promise.all([1,2].map(n=>setDoc(doc(admin,'topics',`sem_${n}_top_1`),{semester:n,order:1,theory:{uz:'x'}})));
  await setDoc(doc(admin,'topics','legacyTopic'),{semester:1,order:2});
  await setDoc(doc(admin,'quizzes','q1'),{topicId:'sem_1_top_1'});
  await setDoc(doc(admin,'quizzes','q2'),{topicId:'legacyTopic'});
  await setDoc(doc(admin,'midterms','midterm_1'),{fileUrl:'x'});
  await Promise.all(Object.entries(profiles).map(([n,p])=>setDoc(doc(admin,'users',n+run),{isBlocked:false,...p})));
  await Promise.all(['receipt','revoked'].map(async n=>{
    const path=['payments',n+run+'_1'];
    await setDoc(doc(actor(n),...path),{userId:n+run,semesterId:1,status:'pending'});
    await updateDoc(doc(admin,...path),{status:'approved'});
  }));

  for(const name of ['paid','text','legacy','receipt']) {
    const db=actor(name);
    assert.equal((await topics(db,1)).size,2,name);
    assert.equal((await quizzes(db,'sem_1_top_1')).size,1,name);
    assert.equal((await quizzes(db,'legacyTopic')).size,1,name);
    assert.ok((await getDocFromServer(doc(db,'topics','sem_1_top_1'))).exists());
    assert.ok((await getDocFromServer(doc(db,'midterms','midterm_1'))).exists());
    await denied(topics(db,2));
    await denied(getDocFromServer(doc(db,'topics','sem_2_top_1')));
    await denied(quizzes(db,'sem_2_top_1'));
    await denied(getDocsFromServer(collection(db,'topics')));
    await denied(getDocsFromServer(collection(db,'quizzes')));
  }
  for(const name of ['visitor','expired','oldtext','broken','blocked','other','unpaid','revoked']) {
    const db=actor(name);
    await denied(topics(db,1));
    await denied(getDocFromServer(doc(db,'topics','sem_1_top_1')));
    await denied(quizzes(db,'sem_1_top_1'));
    await denied(quizzes(db,'legacyTopic'));
    await denied(getDocFromServer(doc(db,'quizzes','q1')));
    await denied(getDocFromServer(doc(db,'midterms','midterm_1')));
  }
  assert.ok((await getDocsFromServer(collection(admin,'topics'))).size>=3);
  assert.ok((await getDocsFromServer(collection(admin,'quizzes'))).size>=2);
  console.log('Paid content rules verified in the local emulator.');
} finally {
  await Promise.all(apps.map(async app=>{await terminate(getFirestore(app));await deleteApp(app)}));
}
