// Isolated, synthetic accounts only. Never imported by the application server.
import express from 'express';
import {randomBytes} from 'node:crypto';
import {styles,javascript} from './assets';
import {readResult,bankVersion} from '../src/lib/caseResults';

const token=()=>randomBytes(24).toString('base64url');
const accounts=['talaba1','talaba2','ustoz','admin'].map(uid=>({uid,password:token().slice(0,16)}));
const sessions=new Map<string,{uid:string;expires:number}>();
const records=new Map<string,{teacherId?:string;result:NonNullable<ReturnType<typeof readResult>>}>();
const app=express();
app.disable('x-powered-by');
app.use((req,res,next)=>{
  if(req.headers.host!=='127.0.0.1:'+req.socket.localPort) return res.sendStatus(403);
  res.set({'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"});
  next();
});
app.get('/',(_,res)=>res.type('html').send('<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BSMI · Pilot</title><link rel="stylesheet" href="/app.css"><body><div id="root"></div><script src="/app.js"></script></body></html>'));
app.get('/app.js',(_,res)=>res.type('js').send(javascript));
app.get('/app.css',(_,res)=>res.type('css').send(styles));
app.use(express.json({limit:'4kb'}));
app.post('/login',(req,res)=>{
  const user=accounts.find(a=>a.uid===req.body?.uid && a.password===req.body?.password);
  if(!user) return res.sendStatus(401);
  const key=token();
  sessions.set(key,{uid:user.uid,expires:Date.now()+3600000});
  res.json({uid:user.uid,key});
});
app.use((req,res,next)=>{
  const key=req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]||'';
  const session=sessions.get(key);
  if(!session || session.expires<=Date.now()) return res.sendStatus(401);
  if(req.path==='/logout' && req.method==='POST'){
    sessions.delete(key);
    return res.json({});
  }
  res.locals.uid=session.uid;
  next();
});
app.post('/results',(req,res)=>{
  const uid=res.locals.uid;
  if(!uid.startsWith('talaba')) return res.sendStatus(403);
  const {id,index,answers,mode,teacherId}=req.body||{};
  if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id) ||
    (teacherId!==undefined && teacherId!=='ustoz') || typeof mode!=='string') return res.sendStatus(400);
  const result=readResult({uid,caseIndex:index,version:bankVersion,answers,mode});
  if(!result) return res.sendStatus(400);
  const key=uid+'/'+id;
  if(records.has(key)) return res.sendStatus(409);
  records.set(key,{teacherId,result:{...result,date:new Date()}});
  res.json({score:result.score});
});
app.get('/results',(_,res)=>{
  const uid=res.locals.uid;
  const rows=Array.from(records.values()).filter(r=>uid==='admin'||r.teacherId===uid||r.result.uid===uid);
  res.json(rows.reverse().slice(0,100).map(r=>r.result));
});
const server=app.listen(0,'127.0.0.1',()=>{
  const address=server.address();
  if(!address||typeof address==='string') throw new Error('Pilot port');
  const url='http://127.0.0.1:'+address.port;
  if(process.argv.includes('--qa')) console.log(JSON.stringify({url,accounts}));
  else {console.log('BSMI Anatomy · lokal pilot',url);console.table(accounts)}
});
