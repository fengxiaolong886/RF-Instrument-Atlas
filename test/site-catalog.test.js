import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, devices, workshops } from '../devices/catalog.js';
import { routeFor, filterDevices, validateCatalog } from '../src/site/catalog.js';

test('all existing devices and the linked workshop have stable site routes',()=>{
  validateCatalog(devices,workshops);
  assert.deepEqual(routeFor('#device/fsw13',devices,workshops),{type:'device',id:'fsw13'});
  assert.deepEqual(routeFor('#lab/smw-fsw',devices,workshops),{type:'lab',id:'smw-fsw'});
  assert.deepEqual(routeFor('#device/unknown',devices,workshops),{type:'catalog',id:null});
});

test('site search supports bilingual terms, model aliases, category filters and empty results',()=>{
  assert.deepEqual(filterDevices(devices,'矢网').map(device=>device.id),['e5071c']);
  assert.deepEqual(filterDevices(devices,'fsw13 rohde').map(device=>device.id),['fsw13']);
  assert.deepEqual(filterDevices(devices,'','generator').map(device=>device.id),['smw200a']);
  assert.equal(filterDevices(devices,'keysight','generator').length,0);
  assert.deepEqual(filterDevices(devices,'vector network','all',categories).map(device=>device.id),['e5071c']);
});

test('adding a duplicate model or a workshop with unknown equipment fails at build time',()=>{
  assert.throws(()=>validateCatalog([...devices,devices[0]],workshops),/duplicate/i);
  assert.throws(()=>validateCatalog(devices,[{...workshops[0],members:{generator:'unknown'}}]),/unknown/i);
});

test('architecture and workspace deep links have stable routes without lowercasing component IDs',()=>{
  assert.deepEqual(routeFor('#architecture',devices,workshops),{type:'architecture',id:null});
  assert.deepEqual(routeFor('#architecture/fsw13/adc',devices,workshops),{type:'architecture',id:'fsw13',target:'adc'});
  assert.deepEqual(routeFor('#device/smw200a/part/coderA',devices,workshops),{type:'device',id:'smw200a',view:'part',target:'coderA'});
  assert.deepEqual(routeFor('#device/fsw13/sim/bw',devices,workshops),{type:'device',id:'fsw13',view:'sim',target:'bw'});
  assert.deepEqual(routeFor('#device/fsw13/sim/bw/extra',devices,workshops),{type:'catalog',id:null});
});
