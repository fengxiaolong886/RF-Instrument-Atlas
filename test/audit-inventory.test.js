import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { device as ena } from '../devices/e5071c.js';
import { helpPhoto, modules as smwModules } from '../devices/smw200a.js';
import { modules as fswModules } from '../devices/fsw13.js';
import { panels } from '../src/hardware/layout.js';

const partIds = device => Object.values(panels[device]).flatMap(spec=>spec.parts.map(part=>part.id));
const inventories = {
  e5071c: ena.parts.map(part=>part.id),
  fsw13: [...partIds('fsw'),...fswModules.map(part=>part.id)],
  smw200a: [...partIds('smw'),...helpPhoto.map(part=>part.id),...smwModules.map(part=>part.id)]
};
for(const [device,ids] of Object.entries(inventories)){
  test(device+' audit lists every current hardware, accessory and assembly identifier',()=>{
    const audit=readFileSync(new URL('../docs/audit-'+device+'.md',import.meta.url),'utf8');
    const documented=new Set([...audit.matchAll(/`([^`\r\n]+)`/g)].map(match=>match[1]));
    const missing=[...new Set(ids)].filter(id=>!documented.has(id));
    assert.deepEqual(missing,[],'Missing '+device+' audit entries');
  });
}

test('audit lists every FSW13 menu and softkey',async()=>{
  const {menus}=await import('../src/fsw/menus.js');
  const audit=readFileSync(new URL('../docs/audit-fsw13.md',import.meta.url),'utf8');
  const missing=[];
  for(const [id,options] of Object.entries(menus)){
    const line=audit.split(/\r?\n/).find(row=>row.startsWith('| `'+id+'` |')&&options.every(option=>row.includes(option.label)));
    if(!line)missing.push(id);
  }
  assert.deepEqual(missing,[]);
});

test('audit lists every E5071C and SMW200A software menu and dialog',async()=>{
  const enaSource=readFileSync(new URL('../src/simulator-state.js',import.meta.url),'utf8');
  const enaMenus=[...enaSource.matchAll(/case '([^']+)'/g)].map(match=>match[1]);
  const {panelInfo}=await import('../src/smw/panels.js');
  for(const [file,menus] of [['audit-e5071c.md',enaMenus],['audit-smw200a.md',Object.keys(panelInfo)]]){
    const audit=readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
    assert.deepEqual(menus.filter(menu=>!audit.includes('| `'+menu+'` |')),[],file);
  }
});
