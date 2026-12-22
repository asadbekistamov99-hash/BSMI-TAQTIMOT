import {cases,percent} from '../data/clinicalCases';
export const bankVersion='plexus-v2';
export function readResult(row:any){
  if(row?.version!==bankVersion || !Number.isInteger(row.caseIndex) || !Array.isArray(row.answers)
    || typeof row.uid!=='string' || !row.uid || !['choice','text','mixed'].includes(row.mode)) return null;
  const lesson=cases[row.caseIndex];
  if(!lesson || row.answers.length!==lesson.steps.length) return null;
  try {
    return {title:lesson.title, score:percent(lesson,[...row.answers]), uid:row.uid as string,
      mode:String(row.mode), date:row.createdAt?.toDate?.() as Date|undefined};
  } catch { return null; }
}
