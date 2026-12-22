import {CaseReport} from './CaseReport';
import {useEffect,useState} from 'react';
import {collection,where,limit,onSnapshot,orderBy,query} from 'firebase/firestore';
import {db} from '../lib/firebase';
import {readResult} from '../lib/caseResults';

export default function CaseResults({signedIn,teacherId}:{signedIn:boolean;teacherId?:string}) {
  const [rows,setRows]=useState<NonNullable<ReturnType<typeof readResult>>[]>();
  const [error,setError]=useState(false);
  useEffect(()=>{
    if(!signedIn) return;
    const latest=query(collection(db,'case_results'),...(teacherId?[where('teacherId','==',teacherId)]:[]),orderBy('createdAt','desc'),limit(100));
    return onSnapshot(latest,{includeMetadataChanges:true},snap=>setRows(snap.metadata.fromCache?undefined:snap.docs.map(d=>readResult(d.data())).filter(r=>r!==null)),()=>setError(true));
  },[signedIn,teacherId]);
  return <CaseReport rows={rows} signedIn={signedIn} error={error}/>;
}
