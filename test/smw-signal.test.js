import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, setParameter, toggleGroup, setTrigger, toggleBaseband, sendTrigger, output, makeIQ } from '../src/smw/signal.js';

test('site example and preset keep both RF outputs disabled', () => {
  const saved = createState(true);
  const preset = createState();
  assert.equal(saved.paths.A.frequency,837.5e6);
  assert.equal(saved.paths.B.frequency,444e6);
  assert.equal(preset.paths.A.frequency,1e9);
  assert.equal(output(saved,'A').type,'off');
  assert.equal(output(preset,'B').type,'off');
  setParameter(saved,'A','frequency',6e9);
  assert.throws(()=>setParameter(saved,'A','frequency',7e9));
  assert.equal(saved.paths.A.frequency,6e9);
  assert.equal(saved.paths.B.frequency,444e6);
});

test('global RF switch restores the previously enabled path mask', () => {
  const s = createState();
  s.paths.B.rf = true;
  toggleGroup(s,'rf');
  assert.equal(s.paths.B.rf,false);
  toggleGroup(s,'rf');
  assert.deepEqual([s.paths.A.rf,s.paths.B.rf],[false,true]);
});

test('external armed baseband waits for its assigned connector pulse', () => {
  const s = createState();
  s.paths.A.rf = s.paths.A.mod = true;
  setTrigger(s,'A','Global 1','Armed Auto');
  toggleBaseband(s,'A');
  assert.equal(output(s,'A').type,'waiting');
  assert.deepEqual(sendTrigger(s,'USER 4'),[]);
  assert.deepEqual(sendTrigger(s,'USER 3'),['A']);
  assert.equal(output(s,'A').type,'iq');
  setTrigger(s,'A','Global 1','Armed Auto');
  assert.deepEqual(sendTrigger(s,'USER 4'),[]);
  assert.equal(output(s,'A').type,'waiting');
});

test('QPSK and 16QAM contain deterministic normalized constellations', () => {
  for (const [kind,expected] of [['QPSK',4],['16QAM',16]]) {
    const points = makeIQ({format:kind,snr:30,noise:false},128);
    assert.equal(new Set(points.map(point=>point.join(','))).size,expected);
    assert.deepEqual(points,makeIQ({format:kind,snr:30,noise:false},128));
  }
});
