import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyzer } from '../src/simulator-state.js';

test('preset resets the model while preserving physical ECal wiring and stored states',()=>{
  const s=createAnalyzer();
  s.loadExample();s.connectEcal('USB',1);s.slots.State01={source:'Internal'};
  s.press('preset');s.choose('OK');
  assert.equal(s.channel.points,201);
  assert.equal(s.channel.ifbw,70000);
  assert.equal(s.ecal.USB,1);
  assert.ok(s.slots.State01);
});

test('three-port ECal Assistant requires three separate pair captures',()=>{
  const s=createAnalyzer();
  s.connectEcal('USB',1);
  s.press('macro-setup');s.choose('Load Project');s.choose('ECalAssistant.vba');
  s.press('macro-run');s.choose('Next');s.choose('3-Port 1-2-3');
  assert.equal(s.channel.corrected,false);
  for(const [a,b] of [[1,2],[1,3],[2,3]]) {
    s.connectEcal('A',null);s.connectEcal('B',null);s.connectEcal('A',a);s.connectEcal('B',b);
    s.choose('Measure Port '+a+'-'+b);s.choose('Next');
  }
  s.choose('Done');
  assert.deepEqual(s.channel.correctedPorts,[1,2,3]);
});

test('point trigger requires one event per point and holds after completing a single sweep',()=>{
  const s=createAnalyzer();
  s.press('sweep-setup');s.choose('Points');s.input('2');s.press('enter');
  s.press('trigger');s.choose('Trigger Source');s.choose('Manual');s.choose('Trigger Event');s.choose('On Point');
  s.choose('Single');s.choose('Trigger');
  assert.equal(s.trace.samples.length,1);assert.equal(s.channel.mode,'Single');
  s.choose('Trigger');
  assert.equal(s.trace.samples.length,2);assert.equal(s.channel.mode,'Hold');
});

test('external trigger accepts only the configured edge',()=>{
  const s=createAnalyzer();
  s.press('trigger');s.choose('Trigger Source');s.choose('External');
  s.choose('Ext Trig Input');s.choose('Positive Edge');
  s.choose('Single');
  s.press('external-pulse');
  assert.equal(s.channel.mode,'Single');
  assert.equal(s.message,'edgeMismatch');
  s.press('external-positive');
  assert.equal(s.channel.mode,'Hold');
  assert.equal(s.message,'swept');
});
