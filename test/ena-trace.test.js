import test from 'node:test';
import assert from 'node:assert/strict';
import { adjustedPhases, formatValues, limitResult, complexTraceMath } from '../src/ena-trace.js';

test('phase formats, delay compensation, and group delay follow degrees and seconds', () => {
  const samples = [[1e9, -6, -160], [1.1e9, -6, 164], [1.2e9, -6, 128]];
  assert.deepEqual(formatValues(samples, 'Expand Phase'), [-160, -196, -232]);
  assert.deepEqual(formatValues(samples, 'Positive Phase'), [200, 164, 128]);
  for (const value of formatValues(samples, 'Group Delay')) assert.ok(Math.abs(value - 1e-9) < 1e-20);
  for (const value of formatValues(samples, 'Group Delay', {electricalDelay:1e-9})) assert.ok(Math.abs(value) < 1e-20);
  assert.deepEqual(adjustedPhases([[0,0,170]], { phaseOffset:20 }), [-170]);
  assert.equal(formatValues([[0,-20,0]], 'Lin Mag')[0], 0.1);
});

test('smoothing uses the configured fraction of the stimulus span', () => {
  const samples = [[0,0,0],[1,0,0],[2,9,0],[3,0,0],[4,0,0]];
  assert.deepEqual(formatValues(samples,'Log Mag',{smoothing:true,aperturePercent:50}),[0,3,3,3,0]);
});

test('limit segments interpolate, point limits hit the closest point, and overlap counts once', () => {
  const samples = [[10,0,0],[20,0,0],[30,0,0]], values = [0,4,0];
  const limit = {type:'MAX',x1:10,x2:30,y1:0,y2:4};
  assert.deepEqual(limitResult(samples, values, [limit,{type:'MAX',x1:19,x2:19,y1:3,y2:3}]),{passed:false,failedPoints:[1]});
  assert.deepEqual(limitResult(samples, values, [{type:'MIN',x1:20,x2:20,y1:4,y2:4}]),{passed:true,failedPoints:[]});
  assert.equal(limitResult(samples,values,[{...limit,x1:40,x2:90}]),null);
});

test('trace math uses complex data and requires matching stimulus arrays', () => {
  const samples = [[1, 0, 90], [2,0,0]];
  const memory = [[1, 0, 0], [2,0,0]];
  assert.deepEqual(complexTraceMath(samples,memory,'Data / Memory'),samples);
  const sum = complexTraceMath(samples,memory,'+');
  assert.ok(Math.abs(sum[0][1]-3.01029995664)<1e-9);
  assert.ok(Math.abs(sum[0][2]-45)<1e-9);
  assert.strictEqual(complexTraceMath(samples,[[3,0,0],[4,0,0]],'+'),samples);
});

test('one undefined complex point does not corrupt subsequent phase samples', () => {
  const data = [[1,0,45],[2,0,90],[3,0,135]];
  const memory = [[1,0,0],[2,-Infinity,0],[3,0,0]];
  const division = complexTraceMath(data,memory,'/');
  assert.deepEqual(formatValues(division,'Phase'), [45,NaN,135]);
});
