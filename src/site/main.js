import { filterDevices, routeFor, hostLanguageProtocol } from './catalog.js';
import { architectureReturn, renderArchitecture } from './architecture.js';
import { mountVerification } from './verification.js';

const el=id=>document.getElementById(id);
const {devices,workshops,categories,pages,workshopShells,covers}=JSON.parse(el('atlas-payload').textContent);
const verification=mountVerification(el('verification'),pages,devices);
const labels=[...document.querySelectorAll('[data-en]')].map(node=>[node,node.textContent,node.dataset.en]);
const frameById=new Map();
const readyFrames=new WeakSet();
const printRoute=entry=>entry.members?'#lab/'+entry.id:'#device/'+entry.id;
const languageKey='rf-instrument-atlas.language';
let language='zh-CN',category='all';
let currentRoute;
try{if(localStorage.getItem(languageKey)==='en')language='en';}catch{}
const tr=(zh,en)=>language==='en'?en:zh;
const languageButtons=[...document.querySelectorAll('button[data-lang]')];

function node(tag,className,text){
  const element=document.createElement(tag);
  if(className)element.className=className;
  if(text!==undefined)element.textContent=text;
  return element;
}
function control(name,current,callback){
  const button=node('button','',name);button.type='button';
  button.setAttribute('aria-pressed',String(current));button.onclick=callback;return button;
}
function heading(entry){return entry.model??tr(...entry.title);}
function apparatusCard(device){
  const card=node('a','device');card.href=printRoute(device);card.dataset.device=device.id;
  const cover=node('img','cover');cover.src=covers[device.id];cover.style.objectPosition=device.coverPosition;
  cover.alt='';cover.width=640;cover.height=360;cover.decoding='async';
  const info=node('div','device-info'),spec=node('div','spec');
  spec.append(node('span','',device.brand),node('span','',device.range));
  info.append(node('div','category',tr(...categories[device.category])),node('h2','model',device.model),spec,
    node('p','description',tr(...device.description)),node('span','open',tr('打开设备 →','Open equipment →')));
  card.append(cover,info);return card;
}
function refill(){
  const shown=filterDevices(devices,el('search').value,category,categories);
  el('result').textContent=tr(shown.length+' 台设备',shown.length+' '+(shown.length===1?'instrument':'instruments'));
  el('devices').replaceChildren(...shown.map(apparatusCard));
  if(!shown.length)el('devices').append(node('p','empty',tr('没有符合条件的设备。','No matching instruments.')));
}
function renderCatalog(){
  const groups=[['all',['全部','All']],...Object.entries(categories)];
  el('categories').replaceChildren(...groups.map(([id,name])=>control(tr(...name),category===id,()=>{
    category=id;
    for(const [index,button] of Array.from(el('categories').children).entries()){
      button.setAttribute('aria-pressed',String(groups[index][0]===id));
    }
    refill();
  })));
  el('search').placeholder=tr('搜索型号、品牌或设备类型','Search model, brand or instrument type');
  el('search').setAttribute('aria-label',tr('搜索设备','Search equipment'));
  refill();
  el('workshop-list').replaceChildren(...workshops.map(lab=>{
    const card=node('a','workshop');card.href=printRoute(lab);card.dataset.workshop=lab.id;
    card.append(node('h3','',tr(...lab.title)+' →'),node('p','',tr(...lab.description)),node('p','signal-path',lab.path));
    return card;
  }));
}
function hostMessage(frame){
  frame.contentWindow?.postMessage({protocol:hostLanguageProtocol,type:'language',language},'*');
}
function openTarget(frame,route){
  if(!route?.view||route.id!==frame.dataset.frame||!readyFrames.has(frame))return;
  frame.contentWindow?.postMessage({protocol:hostLanguageProtocol,type:'inspect',view:route.view,target:route.target},'*');
}
function mount(entry){
  if(frameById.has(entry.id))return frameById.get(entry.id);
  const frame=node('iframe');frame.dataset.frame=entry.id;frame.title=heading(entry);
  frame.setAttribute('sandbox','allow-scripts allow-forms allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox');
  const sources=entry.members&&Object.fromEntries(Object.entries(entry.members).map(([name,id])=>[name,pages[id]]));
  frame.srcdoc=entry.members
    ? workshopShells[entry.id].replace('/* DEVICES */',()=>JSON.stringify(sources).replace(/</g,'\\u003c'))
    : pages[entry.id];
  frame.addEventListener('load',()=>{
    readyFrames.add(frame);
    hostMessage(frame);
    openTarget(frame,currentRoute);
  });
  frameById.set(entry.id,frame);
  el('pages').append(frame);return frame;
}
function navigation(entry){
  const select=el('switch');
  const catalogOption=new Option(tr('设备目录','Equipment directory'),'#catalog');
  const groups=[['设备','Equipment',devices],['联动练习','Workshops',workshops]];
  select.replaceChildren(catalogOption,...groups.map(([zh,en,entries])=>{
    const group=document.createElement('optgroup');group.label=tr(zh,en);
    group.append(...entries.map(item=>new Option(heading(item),printRoute(item))));
    return group;
  }));
  select.value=printRoute(entry);
  select.setAttribute('aria-label',tr('切换设备或练习','Switch equipment or workshop'));
}
function renderRoute({move=false}={}){
  const route=routeFor(location.hash,devices,workshops);
  const previous=currentRoute;
  currentRoute=route;
  const inCatalog=route.type==='catalog';
  const inArchitecture=route.type==='architecture';
  const inVerification=route.type==='verification';
  const workshopNav=route.type==='lab'||location.hash==='#catalog/workshops';
  for(const [link,current] of [[el('catalog-nav'),!workshopNav&&!inArchitecture&&!inVerification],
    [el('architecture-nav'),inArchitecture],[el('verification-nav'),inVerification],[el('workshop-nav'),workshopNav]]){
    if(current)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  const inWorkspace=!inCatalog&&!inArchitecture&&!inVerification;
  el('catalog').hidden=!inCatalog;el('workshops').hidden=!inCatalog;
  el('architecture').hidden=!inArchitecture;el('workspace').hidden=!inWorkspace;
  el('verification').hidden=!inVerification;
  for(const [id,frame] of frameById)frame.hidden=!inWorkspace||id!==route.id;
  if(inCatalog){
    document.title=tr('射频仪器图谱','RF Instrument Atlas');
    if(move){
      if(workshopNav)el('workshops').scrollIntoView({block:'start'});
      else window.scrollTo(0,0);
    }
    return;
  }
  if(inArchitecture){
    const focus=renderArchitecture(el('architecture-content'),route,devices,tr);
    document.title=tr('系统架构 · 射频仪器图谱','System architecture · RF Instrument Atlas');
    if(move&&previous?.type!=='architecture')window.scrollTo(0,0);
    if(move)(focus??el('architecture-title')).focus({preventScroll:true});
    return;
  }
  if(inVerification){
    verification.render(route.id,language);
    document.title=tr('验证场景 · 射频仪器图谱','Verification tasks · RF Instrument Atlas');
    if(move){
      window.scrollTo(0,0);el('verification-title').focus({preventScroll:true});
    }
    return;
  }
  const entry=(route.type==='device'?devices:workshops).find(item=>item.id===route.id);
  const frame=mount(entry);
  frame.hidden=false;frame.title=heading(entry);
  if(move)openTarget(frame,route);
  const returnTo=architectureReturn(route);
  const back=el('back');
  back.href=returnTo??'#catalog';
  back.textContent=returnTo?tr('← 系统架构','← System architecture'):tr('← 设备目录','← Equipment');
  el('active-title').textContent=heading(entry);
  document.title=heading(entry)+' · '+tr('射频仪器图谱','RF Instrument Atlas');
  navigation(entry);
  if(move){
    window.scrollTo(0,0);el('active-title').focus({preventScroll:true});
  }
}
function changeLanguage(next){
  language=next;document.documentElement.lang=next;
  try{localStorage.setItem(languageKey,next);}catch{}
  for(const [item,zh,en] of labels)item.textContent=tr(zh,en);
  for(const button of languageButtons)button.setAttribute('aria-pressed',String(button.dataset.lang===next));
  renderCatalog();renderRoute();
  for(const frame of frameById.values())hostMessage(frame);
}
el('search').oninput=refill;
el('switch').onchange=event=>{location.hash=event.target.value;};
window.addEventListener('hashchange',()=>renderRoute({move:true}));
for(const button of languageButtons)button.onclick=()=>changeLanguage(button.dataset.lang);
changeLanguage(language);
if(location.hash==='#catalog/workshops')requestAnimationFrame(()=>el('workshops').scrollIntoView({block:'start'}));

