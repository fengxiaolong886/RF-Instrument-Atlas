import { renderAssemblyEvidence } from '../hardware/evidence.js';
import { watchSiteIntent, watchSiteLanguage } from '../site/embedded.js';
import { watchVerification } from '../verification/bridge.js';
import { mountHardwareInspection } from '../hardware/inspect.js';
import { panels as hardware } from '../hardware/layout.js';
import { protocol } from '../lab/rf-link.js';
import { utility, functions, keypad, helpPhoto, modules, links, manual } from '../../devices/smw200a.js';
import { createAssembly } from '../fsw/assembly.js';
import { mountSimulator } from './simulator.js';

const el=id=>document.getElementById(id);
let lang='zh-CN';
try{if(localStorage.getItem('rf-instrument-atlas.language')==='en')lang='en';}catch{}
const tr=(zh,en)=>lang==='en'?en:zh;
function button(label,handler){
  const node=document.createElement('button');node.type='button';node.textContent=label;node.onclick=handler;return node;
}
const labels=[...document.querySelectorAll('[data-en]')].map(node=>[node,node.textContent,node.dataset.en]);
const views=hardware.smw;
const selected={front:'outA',rear:'coder1'};
let view='front',assembly=null,mod='coderA';
const sim=mountSimulator({el,tr,button,show});
const operable=new Set(['screen','mains','refin','outA','outB','sensor','coder1','coder2','dout0','dout1','instA','instB',
  ...Array.from({length:6},(_,i)=>'user'+(i+1)), 'aiAI','aiAQ','aiBI','aiBQ']);

const inspection=mountHardwareInspection(el,button,tr,views,manual,selected,id=>sim.operate(id),id=>operable.has(id));
function firmwareReference(){
  const area=el('firmware-content');
  area.replaceChildren(...helpPhoto.map(part=>{
    const entry=document.createElement('article');
    const title=document.createElement('h3');title.textContent=part.label;
    const detail=document.createElement('p');detail.textContent=tr(part.zh,part.en);
    const source=document.createElement('a');source.href=manual+'#page='+part.page;source.target='_blank';source.rel='noopener';
    source.textContent=tr('原厂手册','Official manual');
    entry.append(title,detail,source);return entry;
  }));
}
function selectModule(id){
  mod=id;
  const item=modules.find(m=>m.id===id);
  el('module-title').textContent=tr(...item.name);el('module-detail').textContent=tr(...item.detail);
  renderAssemblyEvidence(el('module-evidence'),'smw',id,manual,tr);
  for(const control of el('module-list').children)control.setAttribute('aria-pressed',String(control.dataset.module===id));
  assembly?.select(id);
}
function renderModules(){
  el('module-list').replaceChildren(...modules.map(item=>{
    const entry=button(tr(...item.name),()=>selectModule(item.id));entry.dataset.module=item.id;return entry;
  }));
  selectModule(mod);
}

const guides=[
  ['生成连续波','Continuous wave','按原厂示例载入 A 路 1.955 GHz、20 dBm，RF 保持关闭。再从 RF A 方块打开输出。','Load the manual exercise at 1.955 GHz and 20 dBm with RF off. Enable the RF A block. ',55,'cw'],
  ['自定义数字调制','Custom digital modulation','载入 QPSK 符号练习。点 Baseband A 调格式，点 AWGN A 调 SNR，在虚拟输出看星座变化。','Load a QPSK exercise. Change format in Baseband A or SNR in AWGN A and inspect the constellation.',57,'digital'],
  ['USER 3 外触发','External trigger on USER 3','练习将 A 基带置为 Armed Auto、External Global Trigger 1。给 USER 3 送脉冲观察 RF A 从等待到有效。','Arm baseband A on External Global Trigger 1. Pulse USER 3 to observe RF A change from waiting to active.',58,'trigger'],
  ['I/Q 流映射与输出','Stream mapping and outputs','给 RF、模拟或数字 I/Q 输出映射基带流，再单独开启输出。底部可切换虚拟观察点。','Map a baseband stream to RF, analog or digital IQ, then enable that output separately. Select the virtual observation point below.',64,'map'],
  ['ARB 回放','ARB playback','打开 Baseband，将源改成 ARB。上传两列 I,Q 的 CSV，开启基带和相应调制。','Open Baseband, select ARB, load a two-column I,Q CSV and enable baseband and modulation.',308,'base'],
  ['LTE 测试模型','LTE test model','打开 Baseband，选择 EUTRA/LTE 和 E-TM1.1，再打开基带。图形提供状态反馈。','Select EUTRA/LTE and an E-TM1.1 model in Baseband, then enable it. The preview reports that configuration.',73,'base'],
  ['RF 扫描与列表','RF sweep and list','在 Sweep / List 编辑频率或电平步进，也可输入频率、电平配对列表。Extern Step 用后部 INST TRIG 逐点触发。','Configure frequency or level stepping, or supply a list of frequency/level pairs. Use rear INST TRIG in Extern Step.',521,'sequence'],
  ['参考与同步','Reference and synchronization','在 SETUP 进入 Reference Frequency，可练习切换外部参考以及参考丢失时的 RF 静音。','In SETUP, open Reference Frequency to practice external reference and RF muting on reference loss.',503,'reference'],
  ['复查实拍设置','Restore photographed settings','装载照片里 A/B 的频率、电平与基带模式，RF 和调制均保持关闭。','Restore photographed A/B frequency, level and baseband selections with RF and modulation off.',42,'photo'],
  ['保存和调出','Save and recall','完成设置后按 SAVE/RCL 保存一个槽，再修改设置并从该槽调出。','Press SAVE/RCL to save a slot, change settings, then recall it.',732,'save']
];
function guide(){
  el('guide-list').replaceChildren(...guides.map(([zh,en,copy,english,page,action])=>{
    const row=document.createElement('article');row.className='guide-row';
    const launch=button(tr(zh,en),()=>{
      show('sim');
      if(['cw','digital','trigger','photo'].includes(action))sim.example(action);
      else sim.open(action);
    });
    const text=document.createElement('p');
    const source=document.createElement('a');source.href=manual+'#page='+page;source.target='_blank';source.rel='noopener';
    source.textContent=tr('原厂手册','Manual');
    text.append(tr(copy,english),' ',source);row.append(launch,text);return row;
  }));
}

function show(target){
  view=target;el('inspection').hidden=!(view in views);
  for(const id of ['model','sim','guide','firmware'])el(id).hidden=view!==id;
  for(const tab of el('tabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.view===view));
  if(view in views)inspection.update(view);
  if(view==='firmware')firmwareReference();
  if(view==='model'){
    if(!assembly&&!el('three').dataset.failed){
      try{assembly=createAssembly(el('three'),selectModule,{parts:modules,connections:links,variant:'smw'});}
      catch{el('three').dataset.failed='1';}
    }
    if(!assembly)el('three').textContent=tr('浏览器未提供 WebGL。右侧模块说明仍可浏览。','WebGL is unavailable. Module descriptions remain accessible.');
    renderModules();
  }
  if(view==='sim')sim.render();
  if(view==='guide')guide();
}
for(const b of el('tabs').children)b.onclick=()=>show(b.dataset.view);
for(const b of document.querySelectorAll('[data-blow]'))b.onclick=()=>{
  el('explode').value=b.dataset.blow;assembly?.expand(Number(b.dataset.blow));
};
el('explode').oninput=()=>assembly?.expand(Number(el('explode').value));
function translate(next){
  lang=next;document.documentElement.lang=lang;
  for(const [node,zh,en] of labels)node.textContent=tr(zh,en);
  for(const node of document.querySelectorAll('[data-lang]'))node.setAttribute('aria-pressed',String(node.dataset.lang===lang));
  const keys=new Map([...utility,...functions,...keypad].map(part=>[part.id,part]));
  for(const node of document.querySelectorAll('[data-key]')){
    const part=keys.get(node.dataset.key);node.title=tr(part.zh,part.en);
  }
  try{localStorage.setItem('rf-instrument-atlas.language',lang);}catch{}
  show(view);
}
for(const b of document.querySelectorAll('[data-lang]'))b.onclick=()=>translate(b.dataset.lang);
translate(lang);



if(window.parent!==window){
  window.addEventListener('message',event=>{
    if(event.source!==window.parent||event.data?.protocol!==protocol)return;
    if(event.data.type==='init'){document.body.classList.add('lab-child');sim.enableLink();}
    if(event.data.type==='cw')sim.labExample();
    if(event.data.type==='language'&&['zh-CN','en'].includes(event.data.language))translate(event.data.language);
  });
}


watchSiteLanguage(translate);
watchVerification({setup:sim.setupVerification,snapshot:()=>null});
watchSiteIntent((view,id)=>{
  if(view==='part'&&modules.some(part=>part.id===id)){
    show('model');
    selectModule(id);
  }
  if(view==='sim'&&['base','map','modulator','rfmenu','iouts','reference'].includes(id)){
    show('sim');
    sim.open(id,'A');
  }
});
