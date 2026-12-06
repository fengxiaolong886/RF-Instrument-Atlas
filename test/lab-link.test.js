import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/smw/signal.js';
import { createSweep, peak, tracePoints, autoTarget } from '../src/fsw/spectrum.js';
import { encodeRF, readRF } from '../src/lab/rf-link.js';
import { sampleWindow } from '../src/smw/preview.js';

test('disconnected and noise sources do not have an auto-set signal target',()=>{
  for(const signal of ['none','noise','smw'])assert.equal(autoTarget({...createSweep(),signal}),null);
});

test('linked RF tracks carrier and power and broadens as the symbol rate increases',()=>{
  const state=createState();
  const path=state.paths.A;
  Object.assign(path,{rf:true,frequency:2e9,level:-32});
  const sweep={...createSweep(),start:1.995e9,stop:2.005e9,rbw:100e3,vbw:100e3,signal:'smw'};
  sweep.linked=readRF(encodeRF(state));
  assert.equal(autoTarget(sweep).center,path.frequency);
  assert.ok(Math.abs(peak(tracePoints(sweep)).y-path.level)<.01);
  Object.assign(path,{mod:true,running:true,baseband:true,rate:2e6});
  sweep.linked=readRF(encodeRF(state));
  assert.equal(sweep.linked.kind,'iq');
  const wide=tracePoints(sweep)[510].y;
  path.rate=200e3;sweep.linked=readRF(encodeRF(state));
  assert.ok(wide>tracePoints(sweep)[510].y+18);
  path.rf=false;
  assert.equal(readRF(encodeRF(state)),null);
});

test('linked receiver rejects unsupported or out-of-range data',()=>{
  assert.equal(readRF({kind:'iq',frequency:6.1e9,level:-30,rate:5e6}),null);
  assert.equal(readRF({kind:'cw',frequency:1e9,level:Infinity}),null);
  assert.equal(readRF({kind:'lte',frequency:1e9,level:0}),null);
});

test('time-domain IQ display changes its interval with the sample rate',()=>{
  assert.equal(sampleWindow(100,1e6),99e-6);
  assert.equal(sampleWindow(100,2e6),49.5e-6);
});