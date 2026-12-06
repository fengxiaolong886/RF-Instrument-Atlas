import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyzer, responseAt } from '../src/simulator-state.js';

test('sweep input uses key units and invalid input preserves the previous setting', () => {
  const sim = createAnalyzer();
  sim.press('center');
  for (const key of ['9', '4', '7', 'decimal', '5', 'm-u']) sim.press(key);
  assert.equal((sim.channel.start + sim.channel.stop) / 2, 947.5e6);
  sim.press('start');
  sim.press('2');
  sim.press('g-n');
  assert.equal(sim.message, 'invalid');
  assert.ok(sim.channel.start < sim.channel.stop);
});

test('a manual single sweep holds its captured trace', () => {
  const sim = createAnalyzer();
  sim.press('trigger');
  sim.choose('Trigger Source');
  sim.choose('Manual');
  sim.choose('Single');
  assert.equal(sim.sweeps, 0);
  sim.choose('Trigger');
  assert.equal(sim.sweeps, 1);
  assert.equal(sim.channel.mode, 'Hold');
  assert.ok(sim.trace.samples.length);
});

test('two-port correction needs both reflection sets and transmission', () => {
  const sim = createAnalyzer();
  sim.press('cal');
  for (const option of ['Calibrate', '2-Port Cal', 'Select Ports - 1-2','Port 1-2','Done']) sim.choose(option);
  assert.equal(sim.channel.corrected, false);
  sim.choose('Reflection');
  for (const port of [1,2]) for (const standard of ['Open','Short','Load']) sim.choose('Port ' + port + ' ' + standard);
  sim.choose('Back');
  sim.choose('Transmission');
  sim.choose('Port 1-2 Thru');
  sim.choose('Back');
  sim.choose('Done');
  assert.equal(sim.channel.corrected, true);
  assert.ok(responseAt(947.5e6, 'S21')[0] > responseAt(780e6, 'S21')[0]);
});
