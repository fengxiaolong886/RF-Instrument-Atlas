import test from 'node:test';
import assert from 'node:assert/strict';
import { device } from '../devices/e5071c.js';
import { translate, partText } from '../src/i18n.js';

test('every device entry has English details and a localized reference', () => {
  for (const part of device.parts) {
    const english = partText(part, 'en');
    assert.ok(english.name && english.detail && english.ref, part.id);
    assert.doesNotMatch([english.name, english.detail, english.ref].join(' '), /\p{Script=Han}/u, part.id);
    assert.equal(partText(part, 'zh-CN').detail, part.detail);
    assert.doesNotMatch(translate(part.layer, 'en'), /\p{Script=Han}/u);
    if (part.group) assert.doesNotMatch(translate(part.group, 'en'), /\p{Script=Han}/u);
  }
});
