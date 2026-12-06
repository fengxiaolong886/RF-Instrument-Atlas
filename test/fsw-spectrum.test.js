import test from 'node:test';
import assert from 'node:assert/strict';
import { createSweep, configureFrequency, tracePoints, peak, channelPower } from '../src/fsw/spectrum.js';

test('center/span and start/stop describe the same valid FSW13 sweep', () => {
  const sweep = createSweep();
  configureFrequency(sweep, 'center', 1e9);
  configureFrequency(sweep, 'span', 20e6);
  assert.equal(sweep.start, 990e6);
  assert.equal(sweep.stop, 1.01e9);
  assert.throws(() => configureFrequency(sweep, 'stop', 14e9));
  assert.equal(sweep.stop, 1.01e9);
  configureFrequency(sweep, 'span', 0);
  assert.equal(sweep.start, sweep.stop);
});

test('RBW resolves adjacent CW tones and peak reports a frequency', () => {
  const sweep = { ...createSweep(), start: 996e6, stop: 1004e6, rbw: 100e3, signal: 'two' };
  const points = tracePoints(sweep);
  assert.ok(Math.abs(peak(points).x - 1e9) < 30e3);
  assert.ok(points[500].y < -65);
  sweep.rbw = 1e6;
  assert.ok(tracePoints(sweep)[500].y > points[500].y + 15);
});

test('zero span reports time and channel power integrates in linear units', () => {
  const sweep = { ...createSweep(), start: 1e9, stop: 1e9, signal: 'pulse' };
  const points = tracePoints(sweep);
  assert.equal(points.at(-1).x, sweep.sweepTime);
  assert.ok(peak(points).y - points[0].y > 30);
  assert.ok(Math.abs(channelPower([{ x: 1, y: -20 }, { x: 2, y: -20 }], 1.5, 2) - (-16.9897)) < .001);
});

