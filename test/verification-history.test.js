import test from 'node:test';
import assert from 'node:assert/strict';
import { devices, workshops } from '../devices/catalog.js';
import { routeFor } from '../src/site/catalog.js';
import { attemptFor, grade } from '../src/verification/tasks.js';
import { createReport, readHistory, saveReport } from '../src/verification/history.js';

const attempt=attemptFor('vna',0);
const answer={decision:'insufficient',diagnosis:'cable'};
const evidence=[{ena:{dut:'Thru',value:-1,ripple:2}}];
const make=(id='run')=>createReport(attempt,evidence,answer,grade(attempt,evidence,answer),id,'2026-11-25T10:00:00.000Z');

test('verification history has its own site route',()=>{
  assert.deepEqual(routeFor('#verification/history',devices,workshops),{type:'verification',id:'history'});
});

test('submission reports preserve a snapshot, round-trip through local storage, and deduplicate',()=>{
  let value;
  const storage={getItem:()=>value,setItem:(_,data)=>{value=data;}};
  const report=make();
  evidence[0].ena.value=-2;
  assert.equal(report.records[0].ena.value,-1);
  assert.equal(report.version,1);
  assert.equal(saveReport(storage,[],report).persisted,true);
  assert.deepEqual(readHistory(storage),[report]);
  assert.equal(saveReport(storage,[],report).reports.length,1);
  assert.equal(saveReport(storage,[],make('second')).reports.length,2);
});

test('blocked or corrupt browser storage permits an in-memory report',()=>{
  assert.deepEqual(readHistory({getItem:()=>'broken'}),[]);
  const storage={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  assert.deepEqual(saveReport(storage,[],make()),{reports:[make()],persisted:false});
});

test('history keeps the 30 most recent submissions',()=>{
  let reports=[];
  for(let index=0;index<33;index++){
    const report=make(String(index));
    report.submittedAt=new Date(Date.UTC(2026,10,25,0,index)).toISOString();
    reports=saveReport(null,reports,report).reports;
  }
  assert.equal(reports.length,30);
  assert.equal(reports[0].id,'32');
  assert.equal(reports.at(-1).id,'3');
});
