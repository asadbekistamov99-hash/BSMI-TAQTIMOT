import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {uuid_ossp} from '@electric-sql/pglite/contrib/uuid_ossp';

const student='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const extensions={uuid_ossp};
test('isolated PostgreSQL policies and restore into a second cluster',async t=>{
  const db=new PGlite({extensions});
  t.after(()=>db.close());
  // Only the Supabase-managed namespaces are stubbed. PostgreSQL enforces RLS.
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql as
      $$ select nullif(current_setting('pilot.uid',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql as
      $$ select current_setting('pilot.claims',true)::jsonb $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
  `);
  await db.exec(await readFile('supabase-schema.sql','utf8'));
  await db.exec(`
    grant usage on schema storage,auth to authenticated,anon;
    grant select,insert,update,delete on all tables in schema public,storage to authenticated,anon;
    insert into auth.users values ('${student}','student@example.invalid','{}'),('${other}','other@example.invalid','{}');
    set role authenticated;
    set pilot.uid='${student}';
    set pilot.claims='{"app_metadata":{}}';
  `);
  const rows=async(sql)=> (await db.query(sql)).rows;
  const denied=sql=>assert.rejects(db.query(sql),e=>e.code==='42501');
  assert.deepEqual(await rows('select id from profiles'),[{id:student}]);
  await db.exec("update profiles set display_name='Pilot'");
  await denied("update profiles set is_admin=true");
  await denied("update profiles set purchased_semesters=array[1]");
  await denied("insert into storage.objects values ('presentations','slides.pdf')");
  const pay=(id,user,status)=>`insert into payments(id,user_id,semester_id,status) values ('${id}','${user}',1,'${status}')`;
  await denied(pay('a',student,'approved'));
  await denied(pay('b',other,'pending'));
  await db.exec(pay(student+'_1',student,'pending'));
  assert.equal((await rows("update payments set status='approved' returning id")).length,0);
  await db.exec(`set pilot.claims='{"app_metadata":{"role":"admin"}}';
    update payments set status='approved';
    insert into storage.objects values ('presentations','slides.pdf'),('payments','receipt.pdf'),('atlas_models','bone.glb');
    insert into topics(semester,"order",title,theory) values (1,1,'{}','{}');
    insert into quizzes(topic_id,question,options,answer_index) values ('sem_1_top_1','{}','{}',0)`);
  assert.equal((await rows('select id from topics')).length,1);
  assert.equal((await rows('select id from profiles')).length,2);
  await db.exec("set role anon; set pilot.uid=''; set pilot.claims='{}'");
  assert.deepEqual(await rows('select * from payments'),[]);
  assert.deepEqual(await rows('select name from storage.objects'),[{name:'bone.glb'}]);
  assert.deepEqual(await rows('select id from topics'),[]);
  assert.deepEqual(await rows('select id from quizzes'),[]);
  await db.exec('reset role');
  const snapshot=await db.dumpDataDir();
  const restored=new PGlite({extensions,loadDataDir:snapshot});
  t.after(()=>restored.close());
  for(const table of ['profiles','payments','storage.objects','storage.buckets']){
    const sql='select * from '+table+' order by 1,2';
    assert.deepEqual((await restored.query(sql)).rows,await rows(sql));
  }
  await restored.exec(`set role authenticated; set pilot.uid='${student}'; set pilot.claims='{}'`);
  assert.deepEqual((await restored.query('select status from payments')).rows,[{status:'approved'}]);
  await assert.rejects(restored.query("update profiles set role='admin'"),e=>e.code==='42501');
});
