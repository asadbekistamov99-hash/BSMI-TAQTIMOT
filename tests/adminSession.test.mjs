import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';

test('isolated admin session, restricted writes and logout', async t => {
  Object.assign(process.env, {NODE_ENV:'production',VERCEL:'1',ADMIN_USERNAME:'pilot',
    ADMIN_PASSWORD:randomUUID(), ADMIN_SESSION_SECRET:randomUUID()});
  const {createServerApp} = await import('../server.ts');
  const app = await createServerApp();
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server,'listening');
  const request = (path, method='GET', cookie='', body) =>
    fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,
      {method, headers:{cookie,'Content-Type':'application/json'}, body:JSON.stringify(body)});
  assert.equal((await request('admin/session')).status,401);
  assert.equal((await request('performance-metrics')).status,401);
  assert.equal((await request('performance-metrics/toggle-simulation','POST')).status,401);
  assert.equal((await request('upload','POST')).status,401);
  assert.equal((await request('admin/login','POST','',{username:[],password:'wrong'})).status,401);
  const login = await request('admin/login','POST','',{username:'pilot',password:process.env.ADMIN_PASSWORD});
  assert.equal(login.status,200);
  const header = login.headers.get('set-cookie');
  for(const flag of ['HttpOnly','SameSite=Strict','Secure']) assert.ok(header.includes(flag));
  const cookie = header.split(';')[0];
  assert.equal((await request('admin/session','GET',cookie)).status,200);
  const metrics=await (await request('performance-metrics','GET',cookie)).json();
  assert.equal(metrics.totalRequests,0);
  assert.equal(metrics.successRate,null);
  for(const route of ['toggle-simulation','add-test-log'])
    assert.equal((await request('performance-metrics/'+route,'POST',cookie,{})).status,410);
  assert.equal((await request('proxy')).status,400);
  assert.equal((await request('proxy?url='+encodeURIComponent('https://example.invalid/lesson.glb'))).status,403);
  const logout = await request('admin/logout','POST',cookie);
  assert.equal(logout.status,204);
  assert.equal((await request('admin/session','GET',cookie)).status,401);
  assert.equal((await request('ai-chat','POST','',{message:'test'})).status,401);
  for (let i=0;i<8;i++) await request('admin/login','POST','',{});
  assert.equal((await request('admin/login','POST','',{})).status,429);
  assert.match(logout.headers.get('set-cookie'),/bsmi_admin=;.*1970/);
});

test('session guard rejects SPA HTML and requires explicit JSON success', async t => {
  const {checkAdminSession} = await import('../src/lib/adminSession.ts');
  const mock = t.mock.method(globalThis,'fetch',async () => new Response('<html/>',{headers:{'content-type':'text/html'}}));
  assert.equal(await checkAdminSession(),false);
  mock.mock.mockImplementation(async () => Response.json({success:false}));
  assert.equal(await checkAdminSession(),false);
  mock.mock.mockImplementation(async () => Response.json({success:true}));
  assert.equal(await checkAdminSession(),true);
});
