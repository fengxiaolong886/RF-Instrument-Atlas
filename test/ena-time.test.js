import test from 'node:test';
import assert from 'node:assert/strict';
import { timeTrace } from '../src/ena-time.js';

const spacing = 1e6;
const spectrum = (count, delay = 0, start = spacing, db = 0) =>
  Array.from({length:count}, (_,index) => {
    const f = start + spacing * index;
    return [f,db,(-360 * f * delay) % 360];
  });
const peak = rows => rows.reduce((best,row) => row[1] > best[1] ? row : best);

test('inverse bandpass transform locates a known physical delay', () => {
  const delay = 125e-9;
  const result = timeTrace(spectrum(64,delay,10e6,-6),{window:'Minimum'});
  assert.ok(Math.abs(peak(result)[0] - delay) < 1e-15);
  assert.ok(Math.abs(peak(result)[1] + 6) < 1e-10);
  assert.ok(Math.abs(peak(result)[2]) < 1e-8);
});

test('lowpass rejects nonharmonic data and gives a real zero-delay impulse', () => {
  assert.deepEqual(timeTrace(spectrum(8,0,1.3e6),{type:'Lowpass Imp.'}),[]);
  const rows = timeTrace(spectrum(32),{type:'Lowpass Impulse',window:'Minimum'});
  assert.ok(Math.abs(peak(rows)[0]) < 1e-15);
  assert.ok(Math.abs(peak(rows)[1]) < 1e-10);
  assert.equal(peak(rows)[2],0);
});

test('lowpass step integrates a positive impulse and retains its DC level', () => {
  const rows = timeTrace(spectrum(128,0,spacing,-6),{
    type:'Lowpass Step',window:'Normal',start:-200e-9,stop:200e-9
  });
  assert.equal(rows[0][0],-200e-9);
  assert.equal(rows.at(-1)[0],200e-9);
  assert.ok(rows[0][1] < -30);
  assert.ok(Math.abs(rows.at(-1)[1]+6) < 0.15);
});

test('invalid sweep and display settings do not fabricate a time trace', () => {
  const irregular = [[1e6,0,0],[2e6,0,0],[3.1e6,0,0]];
  assert.deepEqual(timeTrace(irregular),[]);
  assert.deepEqual(timeTrace([[1e6,0,0]]),[]);
  assert.deepEqual(timeTrace(spectrum(16),{start:1,stop:0}),[]);
  assert.ok(timeTrace(spectrum(1601)).length <= 1024);
});

test('an explicit Kaiser beta overrides the named window and enforces the documented range', () => {
  const samples = spectrum(64);
  assert.deepEqual(timeTrace(samples,{window:'Maximum',beta:0}),timeTrace(samples,{window:'Minimum'}));
  assert.deepEqual(timeTrace(samples,{beta:14}),[]);
  assert.deepEqual(timeTrace(samples,{beta:-1}),[]);
});
