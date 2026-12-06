import { renderAssemblyEvidence } from '../hardware/evidence.js';
import { watchSiteIntent, watchSiteLanguage } from '../site/embedded.js';
import { watchVerification } from '../verification/bridge.js';
import { mountHardwareInspection } from '../hardware/inspect.js';
import { panels as hardware } from '../hardware/layout.js';
import { protocol, readRF } from '../lab/rf-link.js';
import { functionKeys, keypad, system, modules, manual, nrManual } from '../../devices/fsw13.js';
import { createAssembly } from './assembly.js';
import { mountSimulator } from './simulator.js';

const el = id => document.getElementById(id);
let lang='zh-CN';
try { if(localStorage.getItem('rf-instrument-atlas.language')==='en')lang='en'; } catch {}
const tr=(zh,en)=>lang==='en'?en:zh;
const button=(label,handler)=>{
  const node=document.createElement('button');
  node.type='button';node.textContent=label;node.onclick=handler;return node;
};
const staticLabels=[...document.querySelectorAll('[data-en]')].map(node=>[node,node.textContent,node.dataset.en]);
const panels=hardware.fsw;
let view='front', assembly=null, activeModule='att';
const selection={front:'rf',rear:'drive'};
const simulator=mountSimulator({el,tr,button,show});

const inspection=mountHardwareInspection(el,button,tr,panels,manual,selection,
  id=>simulator.operate(id),id=>['screen','trig1','trig2','trig3','rf','mains'].includes(id));
function moduleSelect(id){
  activeModule=id;
  const part=modules.find(row=>row.id===id);
  el('module-title').textContent=tr(...part.name);
  el('module-detail').textContent=tr(...part.detail);
  renderAssemblyEvidence(el('module-evidence'),'fsw',id,manual,tr);
  el('module-flow').textContent=tr('主信号链  RF 输入 → 衰减 → 混频 → IF → ADC → 数字处理','Signal flow  RF input → attenuation → mixer → IF → ADC → digital processing');
  assembly?.select(id);
  for(const control of el('module-list').children)control.setAttribute('aria-pressed',String(control.dataset.module===id));
}
function moduleList(){
  el('module-list').className='list';
  el('module-list').replaceChildren(...modules.map(part=>{
    const control=button(tr(...part.name),()=>moduleSelect(part.id));control.dataset.module=part.id;return control;
  }));
  moduleSelect(activeModule);
}
const guides=[
  ['频率、跨度和带宽','Frequency, span and bandwidth','双音练习 → BW → Res BW。比较 1 MHz 与 100 kHz 设定下的峰形，再用 PEAK SEARCH 读取主峰。','Load the two-tone exercise, then BW → Res BW. Compare 1 MHz and 100 kHz, then use PEAK SEARCH.',141,'tutorial'],
  ['零跨度和触发','Zero span and trigger','选脉冲 CW，中心 1 GHz，SPAN → Zero Span。TRIG 选择 External 1，按 RUN SINGLE 后发送外触发。','Select pulsed CW, center on 1 GHz, then SPAN → Zero Span. Select External 1, press RUN SINGLE, then send a pulse.',512,'trig'],
  ['功率与邻道泄漏','Channel power and ACLR','选 5 MHz 演示信道，AUTO SET 后按 MEAS → Channel Power ACLR。用 MEAS CONFIG 修改带宽与间隔。','Select the 5 MHz demo channel and press AUTO SET. Use MEAS → Channel Power ACLR, then adjust bandwidth and spacing.',197,'meas'],
  ['迹线、检测器与标记','Trace, detectors and markers','TRACE 选择保持或平均，也可进入 Detector。MKR 读取电平，MKR → 可用标记重新定位中心频率。','Use TRACE for hold or average and Detector to change sampling. Read levels with MKR and recenter with MKR →.',613,'trace'],
  ['系统自校准','Self-alignment','断开虚拟 RF 输入，再按 SETUP → Alignment → Start Self Alignment。实机还需等待预热。','Disconnect virtual RF, then use SETUP → Alignment → Start Self Alignment. Real hardware also requires warm-up.',41,'setup'],
  ['5G NR 应用导览','5G NR application guide','在 MODE 打开 5G NR。查看信号描述、无线帧、采集及结果窗；具体许可和版本需在实机核对。','Open 5G NR from MODE to explore signal, frame, capture and result windows. Verify licensing and versions on the instrument.',null,'mode']
];
function renderGuide(){
  el('guide-list').replaceChildren(...guides.map(([zh,en,copy,english,page,command])=>{
    const row=document.createElement('article');row.className='guide-row';
    const op=button(tr(zh,en),()=>{
      show('sim');
      if(command==='tutorial')el('tutorial').click();
      else simulator.operate(command);
    });
    const para=document.createElement('p');
    para.append(tr(copy,english),' ');
    const link=document.createElement('a');link.href=page?manual+'#page='+page:nrManual;link.target='_blank';link.rel='noopener';link.textContent=tr('原厂手册','Manual');
    para.append(link);row.append(op,para);return row;
  }));
}
function show(target){
  view=target;
  el('inspection').hidden=!(view in panels);
  for(const id of ['model','sim','guide'])el(id).hidden=view!==id;
  for(const tab of el('tabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.view===view));
  if(view in panels)inspection.update(view);
  if(view==='model'){
    if(!assembly && !el('three').dataset.failed){
      try {assembly=createAssembly(el('three'),moduleSelect);}
      catch {el('three').dataset.failed='1';}
    }
    if(!assembly)el('three').textContent=tr('WebGL 不可用，可在右侧阅读模块说明。','WebGL unavailable. Module descriptions remain available.');
    moduleList();
  }
  if(view==='sim')simulator.render();
  if(view==='guide')renderGuide();
}
for(const tab of el('tabs').children)tab.onclick=()=>show(tab.dataset.view);
for(const control of document.querySelectorAll('[data-blow]')){
  control.onclick=()=>{el('explode').value=control.dataset.blow;assembly?.expand(Number(el('explode').value));};
}
el('explode').oninput=()=>assembly?.expand(Number(el('explode').value));
function language(next){
  lang=next;document.documentElement.lang=lang;
  for(const [node,zh,en] of staticLabels)node.textContent=tr(zh,en);
  for(const node of document.querySelectorAll('[data-lang]'))node.setAttribute('aria-pressed',String(node.dataset.lang===lang));
  for(const part of [...functionKeys,...system,...keypad]){
    const key=[...document.querySelectorAll('[data-key]')].find(node=>node.dataset.key===part.id);
    if(key)key.title=tr(part.zh,part.en);
  }
  try {localStorage.setItem('rf-instrument-atlas.language',lang);} catch {}
  show(view);
}
for(const node of document.querySelectorAll('[data-lang]'))node.onclick=()=>language(node.dataset.lang);
language(lang);

if(window.parent!==window){
  window.addEventListener('message',event=>{
    if(event.source!==window.parent||event.data?.protocol!==protocol)return;
    const {type,signal}=event.data;
    if(type==='init'){document.body.classList.add('lab-child');simulator.enableLink();}
    if(type==='rf')simulator.acceptRF(readRF(signal));
    if(type==='tune'){simulator.enableLink();simulator.autoLink();}
    if(type==='language'&&['zh-CN','en'].includes(event.data.language))language(event.data.language);
  });
}



watchSiteLanguage(language);
watchVerification({
  setup(attempt){simulator.setupVerification(attempt);show('sim');},
  update:simulator.updateFixture,
  snapshot:simulator.verificationSnapshot
});
watchSiteIntent((view,id)=>{
  if(view==='part'&&modules.some(part=>part.id===id)){
    show('model');
    moduleSelect(id);
  }
  if(view==='sim'){
    if(id==='tutorial'){
      show('sim');
      el('tutorial').click();
    }else if(['ampt','freq','bw','trace','trig'].includes(id))simulator.operate(id);
  }
});
