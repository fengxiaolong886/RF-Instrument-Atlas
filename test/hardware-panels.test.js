import test from 'node:test';
import assert from 'node:assert/strict';
import { panels, faceProjector, panelPartType } from '../src/hardware/layout.js';

test('perspective rectification places the four source corners on the model envelope',()=>{
  for (const device of Object.values(panels)) for (const spec of Object.values(device)) {
    const place=faceProjector(spec.quad,spec.width,spec.height);
    const corners=[[-spec.width/2,spec.height/2],[spec.width/2,spec.height/2],[spec.width/2,-spec.height/2],[-spec.width/2,-spec.height/2]];
    for(const [index,point] of spec.quad.entries()){
      const actual=place(...point);
      assert.ok(Math.hypot(actual[0]-corners[index][0],actual[1]-corners[index][1])<1e-8);
    }
  }
});
test('all visible controls have unique selectable geometry and connector-specific types',()=>{
  for(const device of Object.values(panels)) for(const spec of Object.values(device)){
    assert.equal(new Set(spec.parts.map(part=>part.id)).size,spec.parts.length);
    assert.ok(spec.parts.every(part=>panelPartType(part,spec)));
  }
  assert.equal(panelPartType(panels.smw.front.parts.find(part=>part.id==='outA'),panels.smw.front),'typeN');
  assert.equal(panelPartType(panels.fsw.rear.parts.find(part=>part.id==='lan'),panels.fsw.rear),'ethernet');
});
