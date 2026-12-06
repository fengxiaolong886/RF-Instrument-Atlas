import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnalyzer,displaySamples} from '../src/simulator-state.js';
import {displayAxis} from '../src/ena-processing.js';

function enter(sim,label,value) {sim.choose(label);sim.input(String(value));sim.press('enter');}

test('front-panel port extension adjusts S11 phase without changing the captured data',()=>{
  const sim=createAnalyzer();
  sim.setDut('Cable (Open)');
  const raw=structuredClone(sim.trace.samples);
  sim.press('cal');sim.choose('Port Extensions');sim.choose('Extension Port 1');
  enter(sim,'Coax. Extension',1.2e-9);
  sim.choose('Back');sim.choose('Extensions');
  assert.ok(Math.abs(displaySamples(sim.trace,sim.channel)[10][2]-raw[10][2]-720*raw[10][0]*1.2e-9)<1e-9);
  assert.deepEqual(sim.trace.samples,raw);
});

test('lowpass transform selects a harmonic sweep and exposes a signed seconds axis',()=>{
  const sim=createAnalyzer();
  sim.press('analysis');sim.choose('Transform');sim.choose('Type');sim.choose('Lowpass Imp.');sim.choose('Back');
  sim.choose('Transform');
  assert.equal(sim.message,'timeGrid');
  sim.choose('Set Freq Low Pass');sim.choose('Transform');
  const time=displaySamples(sim.trace,sim.channel);
  assert.equal(displayAxis(sim.trace),'s');
  assert.ok(time[0][0]<0 && time.at(-1)[0]>0);
});

test('gating changes the complex response while preserving the frequency sampling',()=>{
  const sim=createAnalyzer();
  sim.setDut('Cable (Open)');
  const before=displaySamples(sim.trace,sim.channel);
  sim.press('analysis');sim.choose('Gating');sim.choose('Gating');
  const after=displaySamples(sim.trace,sim.channel);
  assert.deepEqual(before.map(row=>row[0]),after.map(row=>row[0]));
  assert.notEqual(before[50][1],after[50][1]);
});

