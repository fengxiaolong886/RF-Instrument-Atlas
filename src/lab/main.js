import { watchSiteLanguage } from '../site/embedded.js';
import { protocol, readRF } from './rf-link.js';

const buttons=[...document.querySelectorAll('[data-lang]')];
const text=[...document.querySelectorAll('[data-en]')].map(node=>[node,node.textContent,node.dataset.en]);
const el=id=>document.getElementById(id);
const generator=el('generator'), analyzer=el('analyzer');
const pages=JSON.parse(el('device-payload').textContent);
const loaded=new Set();
for(const id of ['cw','tune'])el(id).disabled=true;
let language='zh-CN', connected=true, current=null, pendingTune=false;
const tr=(zh,en)=>language==='en'?en:zh;
const send=(frame,type,fields={})=>frame.contentWindow.postMessage({protocol,type,...fields},'*');
const forward=()=>send(analyzer,'rf',{signal:connected?current:null});

function status(){
  const detail=current
    ? Number((current.frequency/1e6).toPrecision(9))+' MHz · '+current.level.toFixed(1)+' dBm · '+(current.kind==='cw'?'CW':'I/Q')
    : tr('暂无可分析的 RF 信号','No analyzable RF signal');
  el('status').textContent=connected?tr('已连接 · ','Connected · ')+detail:tr('虚拟电缆已断开','Virtual cable disconnected');
  el('connect').textContent=connected?tr('断开电缆','Disconnect cable'):tr('连接电缆','Connect cable');
  el('connect').setAttribute('aria-pressed',String(connected));
}

window.addEventListener('message',event=>{
  if(event.source!==generator.contentWindow || event.data?.protocol!==protocol || event.data.type!=='rf')return;
  current=readRF(event.data.signal);
  status();forward();
  if(current&&connected&&pendingTune){
    pendingTune=false;send(analyzer,'tune');
  }
});
for(const [name,frame] of [['generator',generator],['analyzer',analyzer]]){
  frame.addEventListener('load',()=>{
    send(frame,'init');send(frame,'language',{language});
    loaded.add(frame);
    if(loaded.size===2)for(const id of ['cw','tune'])el(id).disabled=false;
    if(frame===analyzer){forward();if(current&&connected&&pendingTune){pendingTune=false;send(analyzer,'tune');}}
  });
  frame.srcdoc=pages[name];
}
el('connect').onclick=()=>{connected=!connected;pendingTune=false;status();forward();};
el('cw').onclick=()=>{connected=true;pendingTune=true;status();send(generator,'cw');};
el('tune').onclick=()=>{forward();send(analyzer,'tune');};
function changeLanguage(next){
  language=next;
  document.documentElement.lang=language;
  for(const [item,zh,en] of text)item.textContent=tr(zh,en);
  for(const toggle of buttons)toggle.setAttribute('aria-pressed',String(toggle.dataset.lang===language));
  for(const frame of [generator,analyzer])send(frame,'language',{language});
  status();
}
for(const node of buttons)node.onclick=()=>changeLanguage(node.dataset.lang);
watchSiteLanguage(changeLanguage);
buttons[0].setAttribute('aria-pressed','true');buttons[1].setAttribute('aria-pressed','false');status();


