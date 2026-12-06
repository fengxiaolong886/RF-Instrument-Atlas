import test from 'node:test';
import assert from 'node:assert/strict';
import { device } from '../devices/e5071c.js';
import { positionAt } from '../src/model.js';

test('panel controls keep their attachment and have individual documentation', () => {
  const byId = new Map(device.parts.map(part => [part.id, part]));
  const front = device.parts.filter(part => part.parent === 'front' && part.panel);
  const rear = device.parts.filter(part => part.parent === 'rear' && part.panel);
  assert.equal(front.filter(part => part.kind === 'key').length, 52);
  assert.equal(front.filter(part => part.kind === 'rf').length, 4);
  assert.equal(rear.filter(part => part.id.startsWith('rear-bias-')).length, 4);
  for (const part of [...front, ...rear]) {
    assert.ok(part.detail.length > 8);
    assert.ok(device.sources[part.source]);
    const parent = byId.get(part.parent);
    for (const axis of [0, 1, 2]) {
      const delta = positionAt(part, byId, 1)[axis] - positionAt(parent, byId, 1)[axis];
      assert.ok(Math.abs(delta - (part.home[axis] - parent.home[axis])) < 1e-10);
    }
  }
});

