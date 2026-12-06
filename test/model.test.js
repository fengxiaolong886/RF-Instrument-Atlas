import test from 'node:test';
import assert from 'node:assert/strict';
import { device } from '../devices/e5071c.js';
import { positionAt, scopedParts } from '../src/model.js';

test('every part has a unique ID, a valid parent and a source', () => {
  const ids = new Set(device.parts.map(part => part.id));
  assert.equal(ids.size, device.parts.length);
  for (const part of device.parts) {
    assert.ok(!part.parent || ids.has(part.parent));
    assert.ok(device.sources[part.source]);
    assert.equal(part.home.length, 3);
    assert.equal(part.offset.length, 3);
  }
});

test('nested parts follow the parent, separate locally, and return home', () => {
  const parent = { id: 'parent', home: [1, 2, 3], offset: [0, 4, 0] };
  const child = { id: 'child', parent: 'parent', home: [2, 3, 4], offset: [3, 0, 0] };
  const byId = new Map([parent, child].map(part => [part.id, part]));
  assert.deepEqual(positionAt(child, byId, 0), child.home);
  assert.deepEqual(positionAt(child, byId, 0.5), [2, 7, 4]);
  assert.deepEqual(positionAt(child, byId, 1), [5, 7, 4]);
  assert.deepEqual(scopedParts([parent, child], 'parent'), new Set(['parent', 'child']));
});
