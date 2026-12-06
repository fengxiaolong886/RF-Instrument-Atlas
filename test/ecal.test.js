import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyzer } from '../src/simulator-state.js';

test('ECal needs USB and two different RF ports, and corrects only the connected pair', () => {
  const sim = createAnalyzer();
  sim.press('cal');
  sim.choose('ECal');
  sim.choose('2-Port ECal');
  sim.choose('Port 1-2');
  assert.equal(sim.channel.corrected, false);
  sim.connectEcal('USB',1);
  sim.connectEcal('A',1);
  sim.connectEcal('B',1);
  assert.equal(sim.ecal.B,null);
  sim.connectEcal('B',2);
  sim.choose('Port 1-3');
  assert.equal(sim.channel.corrected,false);
  sim.choose('Port 1-2');
  assert.equal(sim.channel.corrected,true);
  assert.deepEqual(sim.channel.correctedPorts,[1,2]);
  assert.equal(sim.message,'ecalDone');
});
