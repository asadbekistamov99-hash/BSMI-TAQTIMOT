import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';

// A placeholder key and a stubbed provider: no real Gemini request leaves this test.
Object.assign(process.env, {NODE_ENV:'production',VERCEL:'1',ADMIN_USERNAME:'pilot',ADMIN_PASSWORD:randomUUID(),
  ADMIN_SESSION_SECRET:randomUUID(),GEMINI_API_KEY:'test-placeholder',API_KEY:'',GEMINI_API_KEYS:''});

async function start(t, reply) {
  const realFetch = globalThis.fetch;
  const provider = [];
  t.mock.method(globalThis,'fetch',async (url,init) => {
    const target = String(url?.url ?? url);
    if (target.startsWith('http://127.0.0.1')) return realFetch(url,init);
    assert.match(target,/^https:\/\/generativelanguage\.googleapis\.com\//);
    const body = JSON.parse(init.body);
    provider.push(body);
    return Response.json({candidates:[{content:{role:'model',parts:[{text:reply(body)}]}}]});
  });
  const {createServerApp} = await import('../server.ts');
  const server = (await createServerApp()).listen(0,'127.0.0.1');
  t.after(() => server.close());
  await once(server,'listening');
  const post = (path, body, headers={}) => fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,
    {method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  const get = (path, headers={}) => fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{headers});
  const admin = async () => (await post('admin/login',{username:'pilot',password:process.env.ADMIN_PASSWORD}))
    .headers.get('set-cookie').split(';')[0];
  return {post,get,admin,provider};
}

test('guests can translate theory, but not without size and rate limits', async t => {
  const {post,provider} = await start(t, () => 'translated');
  const ip = {'x-forwarded-for':'203.0.113.1'};
  assert.equal((await post('translate-theory',{text:'a'.repeat(120001),language:'en'},ip)).status,413);
  assert.equal((await post('translate-theory',{text:{length:1},language:'en'},ip)).status,400);
  assert.equal(provider.length,0);
  for (let i=0;i<40;i++) assert.equal((await post('translate-theory',{text:'matn '+i,language:'en'},ip)).status,200);
  assert.equal((await post('translate-theory',{text:'yangi matn',language:'en'},ip)).status,429);
  assert.equal(provider.length,40);
  assert.equal((await post('translate-theory',{text:'matn 1',language:'en'},ip)).status,200,'cached text is not limited');
  assert.equal((await post('translate-theory',{text:'yangi matn',language:'en'},{'x-forwarded-for':'203.0.113.2'})).status,200,
    'another visitor is not affected');
});

test('quiz translation keeps the option order contract', async t => {
  const quizzes = [{id:'q1',question:'Savol',options:['a','b'],explanation:''}];
  let options = ['x'];
  const {post} = await start(t, () => JSON.stringify([{id:'q1',question:'Question',options,explanation:''}]));
  assert.equal((await post('translate-quizzes',{quizzes,language:'en'})).status,500);
  options = ['x','y'];
  assert.equal((await post('translate-quizzes',{quizzes,language:'en'})).status,200);
  assert.equal((await post('translate-quizzes',{quizzes:[{question:'a'.repeat(200001)}],language:'en'})).status,413);
});

test('admin-only AI calls and key diagnostics stay closed to visitors', async t => {
  const {post,get,admin,provider} = await start(t, () => 'OK');
  assert.equal((await post('generate-study-guide',{topicTitle:'Suyak'})).status,401);
  const open = await (await get('verify-face/health?check=key')).json();
  assert.equal(open.aiConfigured,true);
  assert.equal(open.keyChecks,undefined);
  assert.equal(provider.length,0);
  const closed = await get('verify-face/health?check=key',{cookie:await admin()});
  assert.equal((await closed.json()).keyCheck.ok,true);
  assert.match(closed.headers.get('permissions-policy'),/camera=\(self\)/);
});

test('chat rejects malformed input and trims long history', async t => {
  const {post,admin,provider} = await start(t, () => 'javob');
  const cookie = await admin();
  const chat = body => post('ai-chat',body,{cookie});
  for (const body of [{},{message:' '},{message:['x']},{message:'a'.repeat(20001)},{message:'x',images:[{}]},
    {message:'x',images:Array(5).fill({data:'YQ=='})},{message:'x',images:[{data:'YQ==',mimeType:'text/html'}]}])
    assert.equal((await chat(body)).status,400);
  assert.equal(provider.length,0);
  const history = Array.from({length:101},(_,i) => ({role:i%2?'user':'model',parts:[{text:'m'+i}]}));
  assert.equal((await chat({message:'savol',history:[...history,{role:'system',parts:[{text:'x'}]},{role:'user'}]})).status,200);
  const {contents} = provider[0];
  assert.ok(contents.length<=61);
  assert.equal(contents[0].role,'user');
  assert.equal(contents.at(-2).parts[0].text,'m100');
  assert.equal(contents.at(-1).parts[0].text,'savol');
});
