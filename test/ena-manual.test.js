import { calibrationFlag } from '../src/ena-sweep.js';
import { traceLimit } from '../src/simulator-plot.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyzer } from '../src/simulator-state.js';

const set = (sim, item, value) => {sim.choose(item); sim.input(String(value)); sim.press('enter');};

test('Sweep Setup has Power > Power and logarithmic sampling', () => {
  const sim = createAnalyzer();
  sim.press('sweep-setup');
  sim.choose('Power');
  assert.equal(sim.menu,'Power');
  set(sim,'Power',-12);
  assert.equal(sim.channel.power,-12);
  sim.choose('Back');
  sim.choose('Sweep Type');
  sim.choose('Log Freq');
  const xs = sim.trace.samples.map(sample=>sample[0]);
  assert.ok(xs[1]-xs[0] < xs.at(-1)-xs.at(-2));
});

test('Trigger Scope active leaves other single channels armed', () => {
  const sim = createAnalyzer();
  sim.press('display'); sim.choose('Allocate Channels'); sim.choose('2 Channels');
  sim.press('trigger'); sim.choose('Trigger Source'); sim.choose('Manual');
  sim.choose('Trigger Scope'); sim.choose('Active Channel');
  sim.choose('Single');
  sim.press('channel-next'); sim.choose('Single'); sim.choose('Trigger');
  assert.equal(sim.channels[0].mode,'Single');
  assert.equal(sim.channels[1].mode,'Hold');
});

test('marker positions are independent and frequency is trace-scoped', () => {
  const sim=createAnalyzer();
  sim.press('display'); sim.choose('Number of Traces'); sim.choose('2');
  sim.press('marker');
  set(sim,'Marker 1',920e6);
  set(sim,'Marker 2',980e6);
  sim.choose('Marker 1');
  assert.equal(sim.trace.marker,920e6);
  sim.choose('Marker 2');
  assert.equal(sim.trace.marker,980e6);
  sim.press('trace-next');
  assert.equal(sim.trace.marker,null);
});

test('a changed sweep retains channel correction and identifies extrapolation', () => {
  const sim = createAnalyzer();
  sim.loadExample();
  sim.connectEcal('USB',1);sim.connectEcal('A',1);sim.connectEcal('B',2);
  sim.press('cal');
  for (const item of ['ECal','2-Port ECal','Port 1-2']) sim.choose(item);
  assert.equal(calibrationFlag(sim.channel,sim.trace),'Cor');
  sim.press('sweep-setup'); set(sim,'Points',201);
  assert.equal(calibrationFlag(sim.channel,sim.trace),'C?');
  sim.press('start'); sim.input('800000000'); sim.press('enter');
  assert.equal(calibrationFlag(sim.channel,sim.trace),'C!');
});

test('segment sweeps contain only the enabled rows and limits use formatted values', () => {
  const sim=createAnalyzer();
  sim.press('sweep-setup');
  assert.equal(sim.editTable('segments',[{on:true,start:900e6,stop:910e6,points:3,ifbw:10000,power:0,delay:0,time:0}]),true);
  sim.choose('Sweep Type');sim.choose('Segment');
  assert.deepEqual(sim.trace.samples.map(row=>row[0]),[900e6,905e6,910e6]);
  assert.equal(sim.editTable('limits',[{type:'MAX',x1:900e6,x2:910e6,y1:-90,y2:-90}]),true);
  sim.press('analysis');sim.choose('Limit Test');sim.choose('Limit Test');
  assert.equal(traceLimit(sim.trace).passed,false);
});
