import {doc,serverTimestamp,setDoc} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import {bankVersion} from '../lib/caseResults';
import {CasePractice,type Submission} from '../components/CasePractice';

async function share({uid,id,index,answers,mode,teacherId}:Submission){
  if(auth.currentUser?.uid!==uid || !navigator.onLine) throw new Error('Session unavailable');
  await setDoc(doc(db,'case_results',id),{
    uid,version:bankVersion,caseIndex:index,answers,mode,createdAt:serverTimestamp(),
    ...(teacherId?{teacherId}:{})
  });
}

export default function ClinicalCases({uid}:{uid?:string}){
  return <CasePractice uid={uid} submit={share}/>;
}
