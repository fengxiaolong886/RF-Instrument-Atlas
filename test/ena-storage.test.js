import assert from 'node:assert/strict';
import test from 'node:test';
import { readSlot, saveTypes, writeSlot } from '../src/ena-storage.js';

function instrument() {
  return {
    slots: {}, saveType: 'State Only', autoTriggerSource: true,
    source: 'External', scope: 'All', channelCount: 1, channelIndex: 0,
    channels: [{
      power: -8, corrected: true, availableCal: true, correctedPorts: [1, 2], calibrationSettings: { points: 201 },
      traces: [{ parameter: 'S21', samples: [[1e9, -3, 90]], memory: [[1e9, -5, 60]] }]
    }]
  };
}

test('save types independently include calibration data and measured traces', () => {
  const expected = [[false, false], [true, false], [false, true], [true, true]];
  for (const [index, saveType] of saveTypes.entries()) {
    const sim = instrument();
    sim.saveType = saveType;
    assert.equal(writeSlot(sim, 'State01'), true);
    assert.equal(sim.source, 'External');
    sim.channels[0].power = -2;
    sim.channels[0].traces[0].samples[0][1] = -99;
    assert.equal(readSlot(sim, 'State01'), true);

    const [includeCal, includeTrace] = expected[index];
    const channel = sim.channels[0];
    const trace = channel.traces[0];
    assert.equal(channel.power, -8);
    assert.equal(channel.corrected, includeCal);
    assert.equal(channel.availableCal, includeCal);
    assert.deepEqual(channel.correctedPorts, includeCal ? [1, 2] : null);
    assert.deepEqual(channel.calibrationSettings, includeCal ? { points: 201 } : null);
    assert.deepEqual(trace.samples, includeTrace ? [[1e9, -3, 90]] : []);
    assert.deepEqual(trace.memory, includeTrace ? [[1e9, -5, 60]] : null);
    assert.equal(sim.source, includeTrace ? 'Manual' : 'External');
  }
});

test('valid slots are independent and unsafe or empty labels are rejected', () => {
  const sim = instrument();
  assert.equal(readSlot(sim, 'State01'), false);
  assert.equal(writeSlot(sim, '__proto__'), false);
  assert.equal(writeSlot(sim, 'State09'), false);
  assert.equal(writeSlot(sim, 'State01'), true);
  sim.channels[0].power = -13;
  sim.autoTriggerSource = false;
  sim.saveType = 'All';
  assert.equal(writeSlot(sim, 'State08'), true);

  assert.equal(readSlot(sim, 'State08'), true);
  assert.equal(sim.source, 'External');
  assert.equal(sim.channels[0].power, -13);
  sim.channels[0].traces[0].memory[0][1] = 0;
  assert.equal(readSlot(sim, 'State08'), true);
  assert.equal(sim.channels[0].traces[0].memory[0][1], -5);
  assert.equal(readSlot(sim, 'State01'), true);
  assert.equal(sim.channels[0].power, -8);
});
