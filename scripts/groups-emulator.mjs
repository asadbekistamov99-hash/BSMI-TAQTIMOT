// Local Firestore emulator only (demo-bsmi, 127.0.0.1:8088, repository rules).
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {connectFirestoreEmulator,getFirestore,doc,setDoc,updateDoc,getDocFromServer,serverTimestamp} from 'firebase/firestore';
import {randomUUID} from 'node:crypto';

const run=randomUUID(), apps=[];
function actor(name) {
  const app=initializeApp({projectId:'demo-bsmi'},name);
  apps.push(app);
  const db=getFirestore(app);
  connectFirestoreEmulator(db,'127.0.0.1',8088,{mockUserToken:{sub:name+run,email_verified:true,
    email:name+'@example.invalid',firebase:{sign_in_provider:'password',identities:{}}}});
  return db;
}
const denied=p=>assert.rejects(p,e=>e.code==='permission-denied');
const leader=actor('leader'), student=actor('student'), other=actor('other');
const ref=db=>doc(db,'academic_groups','g'+run);
const member=(name,score,role='member')=>({userId:name+run,displayName:name,score,role});
const state=(...members)=>({members,membersCount:members.length,totalScore:members.reduce((n,m)=>n+m.score,0)});
const L=member('leader',100,'leader'), S=member('student',70), O=member('other',50);
const group={groupName:'A',createdBy:'leader'+run,createdAt:serverTimestamp()};
try {
  await denied(setDoc(ref(student),{...group,...state(L)}));
  await denied(setDoc(ref(leader),{...group,...state(L,S)}));
  await setDoc(ref(leader),{...group,...state(L)});

  await denied(updateDoc(ref(student),{totalScore:99999}));
  await denied(updateDoc(ref(student),state(L,O)));
  await denied(updateDoc(ref(student),state({...L,score:1},S)));
  await denied(updateDoc(ref(student),{...state(L,S),totalScore:99999}));
  await denied(updateDoc(ref(student),{...state(L,S),groupName:'B'}));
  await denied(updateDoc(ref(student),state(S)));
  await denied(updateDoc(ref(student),state()));
  await updateDoc(ref(student),state(L,S));
  await updateDoc(ref(other),state(L,S,O));

  await denied(updateDoc(ref(student),state(L,{...S,score:9000},O)));
  await denied(updateDoc(ref(student),state(L,S)));
  await denied(updateDoc(ref(leader),state({...L,score:9000},S,O)));
  await updateDoc(ref(leader),{groupName:'B'});
  await updateDoc(ref(student),state(L,O));
  await updateDoc(ref(leader),state(O));
  assert.deepEqual((await getDocFromServer(ref(other))).data().members,[O]);
  console.log('Group rules verified in the local emulator.');
} finally {
  await Promise.all(apps.map(deleteApp));
}
