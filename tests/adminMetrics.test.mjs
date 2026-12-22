import test from 'node:test';
import assert from 'node:assert/strict';
import {registrations,revenueByCurrency} from '../src/lib/adminMetrics.ts';

test('empty database has zero registrations and no income',()=>{
  assert.deepEqual(revenueByCurrency([]),{totals:{},chart:[]});
  const days=registrations([],'30days');
  assert.equal(days.length,30);
  assert.ok(days.every(d=>d["Yangi O'quvchilar"]===0 && d['Jami ro‘yxatdan o‘tganlar']===0));
});
test('revenue keeps currencies separate and excludes pending payments',()=>{
  const createdAt=new Date(2026,2,10);
  assert.deepEqual(revenueByCurrency([
    {createdAt,status:'pending',amount:9999},
    {createdAt,status:'approved',amount:2,currency:'USD'},
    {createdAt,status:'completed',amount:'30000',currency:'UZS'}
  ]),{totals:{USD:2,UZS:30000},chart:[{name:'2026-03',value:30000}]});
});
test('monthly and daily cumulative counts respect the selected period',()=>{
  const now=new Date(2026,1,4);
  const users=[{createdAt:new Date(2023,0,2)},{createdAt:now},{createdAt:'bad'},{createdAt:new Date(2026,3,1)}];
  for(const period of ['12months','30days']){
    const data=registrations(users,period,now);
    assert.equal(data.length,period==='12months'?12:30);
    assert.equal(data[0]['Jami ro‘yxatdan o‘tganlar'],1);
    assert.equal(data.at(-1)['Jami ro‘yxatdan o‘tganlar'],2);
    assert.equal(data.at(-1)["Yangi O'quvchilar"],1);
  }
});
