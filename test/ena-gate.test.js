import test from 'node:test';
import assert from 'node:assert/strict';
import { gateSpectrum } from '../src/ena-gate.js';

const tau = 2 * Math.PI;
const first = 12e6;
const spacing = 1e6;
const early = 125e-9;
const late = 312.5e-9;
const db = 20 * Math.log10(0.5);
const data = Array.from({length:64}, (_, index) => {
  const frequency = first + index * spacing;
  const a = -tau * frequency * early;
  const b = -tau * frequency * late;
  const real = (Math.cos(a) + Math.cos(b)) / 2;
  const imaginary = (Math.sin(a) + Math.sin(b)) / 2;
  const amplitude = Math.hypot(real, imaginary);
  return [frequency, 20 * Math.log10(amplitude), Math.atan2(imaginary, real) * 180 / Math.PI];
});

test('a bandpass keeps the selected reflection and a notch removes it', () => {
  const settings = {enabled:true,start:70e-9,stop:180e-9,shape:'Normal'};
  for (const [type,delay] of [['Bandpass',early],['Notch',late]]) {
    const rows = gateSpectrum(data,{...settings,type});
    assert.notStrictEqual(rows,data);
    rows.forEach(([frequency,dbValue,phase],index) => {
      assert.equal(frequency,data[index][0]);
      assert.ok(Math.abs(dbValue-db) < 1e-10);
      assert.ok(Math.abs(Math.cos(phase * Math.PI / 180 + tau * frequency * delay) - 1) < 1e-12);
    });
  }
});

test('the published shape widths produce different responses near the edges', () => {
  const options = {enabled:true,start:110e-9,stop:290e-9};
  const outputs = ['Minimum','Normal','Wide','Maximum'].map(shape => gateSpectrum(data,{...options,shape})[0][1]);
  assert.equal(new Set(outputs).size,4);
});

test('an inactive gate and invalid data leave the original spectrum untouched', () => {
  assert.strictEqual(gateSpectrum(data,{enabled:false}),data);
  assert.strictEqual(gateSpectrum(data,{enabled:true,start:1,stop:0}),data);
  const irregular = [...data.slice(0,2),[first+spacing*2.5,0,0]];
  assert.strictEqual(gateSpectrum(irregular,{enabled:true,start:0,stop:2e-7}),irregular);
});

test('zero-padding still returns original VNA bins and preserves a full-period bandpass', () => {
  const samples = data.slice(0,37);
  const rows = gateSpectrum(samples,{enabled:true,start:-1/spacing,stop:1/spacing});
  rows.forEach(([frequency,dbValue],index) => {
    assert.equal(frequency,samples[index][0]);
    if (samples[index][1] > -280) assert.ok(Math.abs(dbValue-samples[index][1]) < 1e-10);
  });
});
