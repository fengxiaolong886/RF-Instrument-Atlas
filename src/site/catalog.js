import { tasks } from '../verification/tasks.js';

export function validateCatalog(devices,workshops){
  const ids=new Set(),outputs=new Set();
  for(const item of [...devices,...workshops]){
    if(!/^[a-z0-9-]+$/.test(item.id))throw new Error('Invalid catalog ID: '+item.id);
    if(ids.has(item.id))throw new Error('Duplicate catalog ID: '+item.id);
    if(outputs.has(item.page.output))throw new Error('Duplicate output: '+item.page.output);
    ids.add(item.id);outputs.add(item.page.output);
  }
  const equipment=new Set(devices.map(device=>device.id));
  for(const workshop of workshops){
    for(const id of Object.values(workshop.members)){
      if(!equipment.has(id))throw new Error('Unknown workshop equipment: '+id);
    }
  }
}
export function routeFor(hash,devices,workshops){
  const [kind,slug,...rest]=hash.replace(/^#\/?/,'').split('/');
  const type=kind.toLowerCase(),id=slug?.toLowerCase();
  const known=devices.some(device=>device.id===id);
  if(type==='verification'&&!rest.length){
    if(!id)return {type,id:null};
    if(id==='history'||Object.hasOwn(tasks,id))return {type,id};
  }
  if(type==='architecture'){
    if(!id&&!rest.length)return {type,id:null};
    if(known&&!rest.length)return {type,id};
    if(known&&rest.length===1&&/^[a-z0-9-]+$/.test(rest[0]))return {type,id,target:rest[0]};
  }
  if(type==='device'&&known){
    if(!rest.length)return {type,id};
    const [view,target]=rest;
    if(rest.length===2&&['part','sim'].includes(view)&&/^[a-zA-Z0-9-]+$/.test(target))return {type,id,view,target};
  }
  if(!rest.length&&type==='lab'&&workshops.some(workshop=>workshop.id===id))return {type,id};
  return {type:'catalog',id:null};
}
export function filterDevices(devices,query,category='all',categories={}){
  const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return devices.filter(device=>{
    if(category!=='all'&&category!==device.category)return false;
    const searchable=[device.model,device.brand,...device.description,...device.aliases,...(categories[device.category]??[])].join(' ').toLowerCase();
    return words.every(word=>searchable.includes(word));
  });
}
export const hostLanguageProtocol='rf-atlas.site.v1';


