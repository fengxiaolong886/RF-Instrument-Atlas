import assert from 'node:assert/strict';
import test from 'node:test';
import { conversionModes, conversionUnits, convertParameter, renormalizeReflection } from '../src/ena-conversion.js';

const toDb = magnitude => 20 * Math.log10(magnitude);

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `Expected ${actual} near ${expected}`);
}

function check(sample, magnitude, phase) {
  assert.equal(sample[0], 1e9);
  near(sample[1], toDb(magnitude));
  near(sample[2], phase);
}

test('reflection conversion preserves reactive components and the stimulus', () => {
  const reflected = [[1e9, toDb(0.5), 90]];
  // For Γ = j/2 and Z0 = 50 Ω, Z = 30 + j40 Ω.
  const angle = Math.atan2(40, 30) * 180 / Math.PI;
  check(convertParameter(reflected, 'Z:Reflection')[0], 50, angle);
  check(convertParameter(reflected, 'Y:Reflection')[0], 1 / 50, -angle);
});

test('series and shunt formulas use both port impedances', () => {
  const transmitted = [[1e9, toDb(0.5), 0]];
  // Unequal system impedances exercise the geometric mean and the baseline subtraction.
  check(convertParameter(transmitted, 'Z:Transmission', 25, 100)[0], 75, 0);
  check(convertParameter(transmitted, 'Y:Transmission', 25, 100)[0], 1 / 75, 0);
  check(convertParameter(transmitted, 'Z:Trans-Shunt', 25, 100)[0], 1 / 0.03, 0);
  check(convertParameter(transmitted, 'Y:Trans-Shunt', 25, 100)[0], 0.03, 0);
});

test('inverse, conjugation and singular points retain their mathematical values', () => {
  const trace = [[1e9, toDb(0.5), 45]];
  check(convertParameter(trace, '1/S')[0], 2, -45);
  check(convertParameter(trace, 'Conjugation')[0], 0.5, -45);
  assert.equal(convertParameter([[1e9, 0, 0]], 'Z:Reflection')[0][1], Infinity);
  assert.equal(convertParameter([[1e9, 0, 0]], 'Y:Reflection')[0][1], -Infinity);
  assert.equal(convertParameter([[1e9, 0, 180]], 'Z:Reflection')[0][1], -Infinity);
  assert.equal(convertParameter([[1e9, 0, 180]], 'Y:Reflection')[0][1], Infinity);
  assert.equal(conversionModes.length, 8);
  assert.equal(conversionUnits['Z:Reflection'], 'Ω');
  assert.equal(conversionUnits['Y:Trans-Shunt'], 'S');
  assert.equal(conversionUnits['1/S'], '');
});

test('reflection renormalization handles a matched load and exact open or short', () => {
  const original = [[1e9, toDb(0.3), 20]];
  const at75 = renormalizeReflection(original, 50, 75);
  check(renormalizeReflection(at75, 75, 50)[0], 0.3, 20);
  check(renormalizeReflection([[1e9, -Infinity, 0]], 50, 75)[0], 0.2, 180);
  check(renormalizeReflection([[1e9, 0, 0]], 50, 75)[0], 1, 0);
  check(renormalizeReflection([[1e9, 0, 180]], 50, 75)[0], 1, 180);
  assert.throws(() => renormalizeReflection(original, 0), RangeError);
});
