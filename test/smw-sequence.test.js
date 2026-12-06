import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, start, pulse, tick } from '../src/smw/sequence.js';

test('external single applies one complete cycle, and external step advances once', () => {
  const path={frequency:1e9,level:-40};
  const config={kind:'List',mode:'Extern Single',dwell:250,rows:'935e6,-40\n945e6,-45\n955e6,-50'};
  const steps=compile(config,path);
  const run=start(path,config,steps,1000);
  assert.equal(path.frequency,935e6);
  assert.equal(tick(path,run,1800),false);
  assert.equal(pulse(path,run,1800,true),true);
  assert.equal(tick(path,run,2050),true);
  assert.equal(path.level,-45);
  assert.equal(tick(path,run,2300),true);
  assert.equal(path.frequency,955e6);
  assert.equal(tick(path,run,2550),false);
  assert.equal(run.running,false);
  const step=start(path,{...config,mode:'Extern Step'},steps,3000);
  assert.equal(pulse(path,step,3100,false),false);
  assert.equal(pulse(path,step,3100,true),true);
  assert.equal(path.frequency,945e6);
});

test('frequency sweep includes the end point and invalid list entries are rejected', () => {
  const path={frequency:1e9,level:-40};
  const pairs=compile({kind:'Frequency Sweep',start:1e9,stop:1.001e9,step:600e3},path);
  assert.deepEqual(pairs,[[1e9,-40],[1.0006e9,-40],[1.001e9,-40]]);
  assert.throws(()=>compile({kind:'List',rows:'7e9,-30'},path));
  assert.throws(()=>compile({kind:'Frequency Sweep',start:1e9,stop:1.001e9,step:1},path));
});
