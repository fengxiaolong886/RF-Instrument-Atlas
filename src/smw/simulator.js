import { protocol, encodeRF } from '../lab/rf-link.js';
import { utility, functions, keypad, manual } from '../../devices/smw200a.js';
import { pathIds, destinations, createState, setParameter, toggleGroup, setTrigger, toggleBaseband,
  sendTrigger, output, connectorLED, parseIQ } from './signal.js';
import { drawPreview, frequency } from './preview.js';
import { renderPanel, panelInfo } from './panels.js';
import { initialSequence, compile, start, pulse as sequencePulse, tick } from './sequence.js';
import { labFrequency, labLevel } from '../verification/tasks.js';

const labels = {
  frequency:['频率','Frequency','Hz'], level:['RF 电平','RF Level','dBm'],
  amplitude:['端口电平','Connector Amplitude','dBm'],
  offset:['电平偏移','Level Offset','dB'],rate:['符号率 / 采样率','Symbol / Sample Rate','Hz'],
  snr:['信噪比','SNR','dB'],refFrequency:['外部参考频率','External Reference Frequency','Hz']
};
const descriptions = {
  off:['RF 关闭','RF Off'],cw:['连续波','CW'],iq:['I/Q 调制','I/Q Modulated'],
  waiting:['待触发','Waiting'],nodata:['无有效 I/Q','No valid IQ'],
  lte:['LTE 配置','LTE configured'],arb:['ARB 回放','ARB playback'],external:['外部 IQ','External IQ']
};
const refMissing = state => state.reference==='External' && !state.refConnected;
const blocked = state => refMissing(state) && state.muteOnUnlock;
const settingValue = (state,id,key) => key==='refFrequency' ? state.refFrequency :
  key==='amplitude' ? state.paths[id].level : key==='level' ? state.paths[id].level+state.paths[id].offset : state.paths[id][key];

export function mountSimulator({el,tr,button,show}){
  let state=createState(true), active='A', panel=null, tabs=[], entry=null, helpTarget='help';
  let mains=true,on=true,remote=false,wide=false,status=null,overwrite=false,shortcut='map';
  let diagramFocus=0;
  const editPath={frequency:'A',level:'A'};
  let files={};
  const runs={}, drafts={};
  let linkEnabled=false, lastLink;
  const canvas=el('output-chart'), value=el('value'), target=el('output-select');
  const slotKey='rf-atlas.smw.slots';
  let slots={};
  try{slots=JSON.parse(localStorage.getItem(slotKey)??'{}')??{};}catch{}
  for(const item of destinations)target.add(new Option(item,item));
  target.onchange=render;

  const msg=(zh,en)=>{status=[zh,en];};
  function ready(){
    if(!on)return false;
    if(!remote)return true;
    msg('当前为远程控制练习，按 LOCAL 返回本地操作。','Remote practice state. Press LOCAL to resume local operation.');
    render();return false;
  }
  function open(next,id=active){
    if(!ready())return;
    if(next==='help'&&panel!=='help')helpTarget=panel??'help';
    active=id;panel=next;cancelEntry();
    if(!tabs.includes(next))tabs.push(next);
    render();
  }
  function selectPath(id){active=id;render();}
  function diagram(){panel=null;cancelEntry();render();}
  function cancelEntry(){entry=null;el('entry').hidden=true;}
  function edit(key,id=active,cycle=false){
    if(!ready())return;
    if(cycle && key in editPath){
      id=entry?.key===key?(entry.id==='A'?'B':'A'):editPath[key];
      editPath[key]=id;
    } else if(key in editPath)editPath[key]=id;
    active=id;
    entry={key,id};
    const [zh,en,unit]=labels[key];
    el('entry-name').textContent=(key==='refFrequency'?'':id+' · ')+tr(zh,en);
    el('entry-unit').textContent=unit;
    const n=settingValue(state,id,key);
    value.value=''; value.placeholder=key==='frequency'||key==='rate'||key==='refFrequency'?frequency(n):n.toFixed(2);
    el('entry').hidden=false;
    render();value.focus();
  }
  function commit(multiplier=1){
    if(!entry)return;
    const raw=value.value.trim().replace('−','-');
    if(!raw){cancelEntry();render();return;}
    const {key,id}=entry;
    const match=raw.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*([gmk])?$/i);
    const unit=labels[key][2];
    if(!match || (unit!=='Hz' && match[2])){
      msg('请输入有效数值。','Enter a valid number.');render();return;
    }
    const suffix={g:1e9,m:1e6,k:1e3};
    let number=Number(match[1])*(match[2]?suffix[match[2].toLowerCase()]:multiplier);
    if(key==='level')number-=state.paths[id].offset;
    try{
      setParameter(state,id,key==='amplitude'?'level':key,number);
      if(['frequency','amplitude','level'].includes(key))delete runs[id];
      cancelEntry();status=null;render();
    }catch{
      msg('数值超出训练范围，原设置保留。','The value is outside the training range. Previous setting kept.');render();
    }
  }
  function change(id,key,v){
    if(!ready())return;
    const path=state.paths[id];
    if(key==='trigger'||key==='triggerMode'){
      const source=key==='trigger'?v:path.trigger;
      const mode=key==='triggerMode'?v:path.triggerMode;
      setTrigger(state,id,source,mode);
    }else path[key]=v;
    status=null;render();
  }
  function patch(callback){
    if(!ready())return;
    callback(state);status=null;render();
  }
  function toggle(kind,id=active){
    if(!ready())return;
    const p=state.paths[id];
    if(kind==='base')toggleBaseband(state,id);
    if(kind==='rf')p.rf=!p.rf;
    if(kind==='mod')p.mod=!p.mod;
    if(kind==='noise')p.noise=!p.noise;
    if(kind==='input')p.input=!p.input;
    if(kind==='analog')p.analog=!p.analog;
    if(kind==='iq1'||kind==='iq2'){
      const dest='I/Q OUT '+kind.at(-1);
      state.enabledIO[dest]=!state.enabledIO[dest];
    }
    active=id;status=null;render();
  }
  function pulse(pin){
    if(!on)return;
    const hit=sendTrigger(state,pin);
    if(hit.length)msg(pin+' 已触发基带 '+hit.join(' / '),pin+' triggered baseband '+hit.join(' / '));
    else msg(pin+' 已送出脉冲，当前无匹配的待触发基带。',pin+' pulse sent; no matching baseband is armed.');
    render();
  }
  function loadExample(kind){
    if(!ready())return;
    const previous=state;
    state=createState(kind==='photo');
    state.refConnected=previous.refConnected; state.muteOnUnlock=previous.muteOnUnlock;
    state.reference=previous.reference; state.refFrequency=previous.refFrequency;
    files={};for(const id of pathIds){delete runs[id];delete drafts[id];}
    active='A';panel=null;tabs=[];cancelEntry();
    if(kind==='cw'){state.paths.A.frequency=1.955e9;state.paths.A.level=20;}
    if(kind==='trigger'||kind==='digital'){
      Object.assign(state.paths.A,{frequency:1.955e9,level:-30,rf:true,mod:true,rate:3.84e6});
      if(kind==='trigger')setTrigger(state,'A','Global 1','Armed Auto');
      toggleBaseband(state,'A');
    }
    status=null;target.value='RF A';render();
  }
  function saveSlot(name){
    if(!ready())return;
    slots[name]=structuredClone(state);
    try{localStorage.setItem(slotKey,JSON.stringify(slots));}catch{}
    msg(name+' 设置已保存。',name+' settings saved.');render();
  }
  function recallSlot(name){
    if(!ready()||!slots[name])return;
    state=structuredClone(slots[name]);files={};cancelEntry();for(const id of pathIds){delete runs[id];delete drafts[id];}
    msg(name+' 设置已调出。',name+' settings recalled.');render();
  }
  function loadIQ(event,id){
    if(!ready())return;
    const file=event.target.files[0];
    if(!file)return;
    if(file.size>4e6){msg('CSV 文件过大。','CSV is too large.');render();return;}
    file.text().then(text=>{
      files[id]=parseIQ(text);
      msg(id+' 路已载入 '+files[id].length+' 组 I/Q。','Loaded '+files[id].length+' IQ pairs into path '+id+'.');
      render();
    }).catch(()=>{msg('CSV 需要两列 I,Q，各值范围 ±1。','CSV must have I,Q columns with values in ±1.');render();});
  }
  function exportImage(){
    canvas.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob), a=document.createElement('a');
      a.href=url;a.download='SMW200A-'+target.value.replace(/[^a-z\d]+/gi,'-')+'.png';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    },'image/png');
  }
  function tune(step){
    if(entry){
      const current=value.value.trim() ? Number(value.value) : settingValue(state,entry.id,entry.key);
      const width=labels[entry.key][2]==='Hz'?1000:.1;
      if(Number.isFinite(current))value.value=Number((current+width*step).toPrecision(11));
    }else{
      const nodes=[...el('diagram').querySelectorAll('button[data-block]')];
      if(!nodes.length)return;
      diagramFocus=(diagramFocus+step+nodes.length)%nodes.length;nodes[diagramFocus].focus();
    }
  }
  function inputDigit(id){
    if(!entry)edit('frequency');
    if(!entry)return;
    if(id==='±'||id==='+/−'){value.value=value.value.startsWith('-')?value.value.slice(1):'-'+value.value;return;}
    const start=value.selectionStart??value.value.length,end=value.selectionEnd??start;
    const removeTo=overwrite && end===start?start+1:end;
    value.setRangeText(id,start,removeTo,'end');
  }
  function press(id){
    if(id==='power'){
      on=mains&&!on;if(!on){cancelEntry();for(const path of pathIds)delete runs[path];}render();return;
    }
    if(id==='local'){remote=false;msg('本地操作已启用。','Local control restored.');render();return;}
    if(!ready())return;
    if(id==='preset'){loadExample('preset');return;}
    if(id==='freq'||id==='level'){edit(id==='freq'?'frequency':'level',active,true);return;}
    if(id==='rf'||id==='mod'){toggleGroup(state,id);render();return;}
    if(id==='next'){
      if(tabs.length)open(tabs[(tabs.indexOf(panel)+1)%tabs.length]);
      else selectPath(active==='A'?'B':'A');
      return;
    }
    if(id==='resize'){wide=!wide;render();return;}
    if(id==='diagram'){diagram();return;}
    if(id==='user'){open(shortcut);return;}
    if(id==='toggle'){
      const focus=document.activeElement;
      if(focus?.dataset.toggle)toggle(focus.dataset.toggle,focus.dataset.channel);
      else if(focus?.dataset.block)toggle(focus.dataset.block,focus.dataset.channel);
      else if(panel==='base')toggle('base');
      else if(panel==='modulator')toggle('mod');
      else if(panel==='noise')toggle('noise');
      else toggle('rf');
      return;
    }
    if(id==='esc'){if(entry){cancelEntry();render();}else diagram();return;}
    if(id==='knob'||id==='enter'){
      if(entry)commit();else document.activeElement?.dataset.block&&document.activeElement.click();
      return;
    }
    if(id==='insert'){overwrite=!overwrite;msg(overwrite?'覆盖输入':'插入输入',overwrite?'Overwrite entry':'Insert entry');render();return;}
    if(id==='back'&&entry){
      const start=value.selectionStart??value.value.length,end=value.selectionEnd??start;
      value.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');return;
    }
    if(['left','right'].includes(id)&&entry){
      const next=Math.max(0,Math.min(value.value.length,(value.selectionStart??0)+(id==='right'?1:-1)));value.setSelectionRange(next,next);return;
    }
    if(['left','right','up','down'].includes(id)){tune(['left','up'].includes(id)?(entry?1:-1):(entry?-1:1));return;}
    if(/^[0-9.]$/.test(id)||id==='+/−'){inputDigit(id);return;}
    const units={'G/n':1e9,'M/μ':1e6,'k/m':1e3,x1:1};
    if(id in units){if(entry)commit(labels[entry.key][2]==='Hz'?units[id]:1);return;}
    if(id in panelInfo)open(id);
  }

  function block(title,id,menu,enabled,copy,kind){
    const node=document.createElement('div');node.className='signal-block';
    const key=button(title,()=>open(menu,id));key.dataset.block=kind??menu;key.dataset.channel=id;
    node.append(key);
    if(enabled!==null){
      const gate=button(enabled?'On':'Off',()=>toggle(kind??menu,id));
      gate.dataset.toggle=kind??menu;gate.dataset.channel=id;
      gate.setAttribute('aria-label',title+' On/Off');gate.setAttribute('aria-pressed',String(enabled));node.append(gate);
    }
    if(copy){const line=document.createElement('small');line.textContent=copy;node.append(line);}
    return node;
  }
  function drawDiagram(){
    const rows=pathIds.map(id=>{
      const p=state.paths[id], route=state.routing['RF '+id];
      const row=document.createElement('div');row.className='signal-lane';
      row.append(
        block('Baseband '+id,id,'base',p.baseband,p.source,'base'),
        block('AWGN '+id,id,'noise',p.noise,'SNR '+p.snr+' dB','noise'),
        block('Stream '+id,id,'map',null,route?'RF '+id+' ← '+route:'RF '+id+' ← —','map'),
        block('I/Q Mod '+id,id,'modulator',p.mod,p.iqSource,'mod'),
        block('RF '+id,id,'rfmenu',p.rf,tr(...descriptions[output(state,id).type]),'rf')
      );
      return row;
    });
    const tail=document.createElement('div');tail.className='diagram-tail';
    tail.append(button('TMC · '+active,()=>open('trigger')),button('BB Input '+active,()=>open('input')),
      button('I/Q Analog 1',()=>open('iouts','A')),button('I/Q Analog 2',()=>open('iouts','B')),
      button('DIG I/Q',()=>open('iouts')));
    el('diagram').replaceChildren(...rows,tail);
  }
  function drawStatus(){
    el('path-status').replaceChildren(...pathIds.map(id=>{
      const p=state.paths[id],line=document.createElement('div');line.className='path-row';
      const name=button(id,()=>selectPath(id));name.dataset.path=id;name.setAttribute('aria-pressed',String(active===id));
      const freq=button(frequency(p.frequency),()=>edit('frequency',id));freq.dataset.field=id+' frequency';freq.setAttribute('aria-label',id+' Frequency');
      const lvl=button((p.level+p.offset).toFixed(2)+' dBm',()=>edit('level',id));lvl.dataset.field=id+' level';lvl.setAttribute('aria-label',id+' Level');
      const rf=button('RF '+(p.rf&&!blocked(state)?'On':'Off'),()=>toggle('rf',id));rf.setAttribute('aria-label',id+' RF On/Off');
      const mod=button('Mod '+(p.mod?'On':'Off'),()=>toggle('mod',id));mod.setAttribute('aria-label',id+' Mod On/Off');
      line.append(name,freq,lvl,rf,mod);
      return line;
    }));
  }
  function drawTools(){
    el('screen-tools').replaceChildren(
      button('System Config',()=>open('setup')),button('Global Connectors',()=>open('connectors')),
      button(tr('信号预览','Signal Preview'),()=>el('output-chart').scrollIntoView({block:'nearest'})),
      ...tabs.filter(id=>id!=='setup'&&id!=='connectors').slice(-3).map(id=>button(panelInfo[id][1],()=>open(id)))
    );
  }
  function render(){
    el('generator').classList.toggle('standby',!on);
    el('path-status').hidden=!on;
    el('console').classList.toggle('full',wide);
    if(on){drawStatus();drawDiagram();drawTools();}
    el('diagram').hidden=Boolean(panel);
    el('operations').hidden=!on||!panel;
    if(on&&panel){
      const [zh,en]=panelInfo[panel];
      el('panel-name').textContent=tr(zh,en);
      renderPanel(panel,el('panel'),{
        el,tr,button,state,active,open,edit,patch,change,toggle,saveSlot,recallSlot,slots,loadIQ,files,exportImage,
        hasRef:!refMissing(state),local:!remote,shortcut, helpTarget,
        sequenceConfig:drafts[active]??=structuredClone(state.paths[active].sequence??initialSequence()), run:runs[active], sequenceText, applySequence, actSequence,
        setShortcut(next){shortcut=next;render();}, setRemote(){remote=true;diagram();},
        pulse, example:loadExample, manual, displayKey:labels
      });
    }
    renderPreview();
    el('notice').textContent=!on ? (mains?tr('仪器待机','Standby'):tr('后部主电源已关闭','Rear mains switch is off'))
      : status ? tr(...status) : refMissing(state) ? tr('外部参考未连接。','External reference missing.')
      : 'A '+tr(...descriptions[output(state,'A').type])+'   |   B '+tr(...descriptions[output(state,'B').type])+
        '   |   REF '+state.reference+(remote?'   |   REMOTE':'');
  }
  function renderPreview(){
    publishRF();
    const destination=target.value||'RF A';
    el('out-title').textContent=destination;
    el('out-status').textContent=drawPreview(canvas,state,destination,files,tr,on&&(!destination.startsWith('RF ')||!blocked(state)));
  }
  function publishRF(force=false){
    if(!linkEnabled)return;
    const signal=on&&!blocked(state)?encodeRF(state):null;
    const updated=JSON.stringify(signal);
    if(!force&&updated===lastLink)return;
    lastLink=updated;
    parent.postMessage({protocol,type:'rf',signal},'*');
  }
  function applySequence(config){
    if(!ready())return false;
    try{
      if(!Number.isFinite(config.dwell)||config.dwell<100||config.dwell>10000)throw new RangeError('dwell');
      const path=state.paths[active],points=compile(config,path);
      path.sequence=structuredClone(config);
      runs[active]=start(path,config,points,performance.now());
      msg('模式已启用，RF 开关保持原状态。','Mode enabled. RF output switch remains in its current state.');
      render();return true;
    }catch{
      msg('扫描或列表超出训练范围，请核对步进、驻留时间和各行数值。','Invalid sweep/list. Check steps, dwell, and RF values.');
      el('notice').textContent=tr(...status);
      return false;
    }
  }
  function actSequence(action,id=active,external=false){
    if(!ready())return;
    const run=runs[id], path=state.paths[id];
    if(action==='stop'){delete runs[id];msg('扫描或列表结束。','Sweep or list stopped.');}
    if(action==='trigger'){
      const fired=sequencePulse(path,run,performance.now(),external);
      if(fired)msg(id+' 路已触发。','Triggered RF path '+id+'.');
      else msg('当前模式不接收该触发。','Current mode does not accept this trigger.');
    }
    render();
  }
  setInterval(()=>{
    if(!on)return;
    const now=performance.now();
    let changed=false;
    for(const id of pathIds){
      const wasRunning=runs[id]?.running;
      changed=tick(state.paths[id],runs[id],now)||wasRunning!==runs[id]?.running||changed;
    }
    if(changed){
      publishRF();
      if(el('sim').hidden)return;
      drawStatus();renderPreview();
      const line=el('sequence-state');
      if(line)line.textContent=sequenceText(runs[active]);
    }
  },80);
  function sequenceText(run){
    if(!run)return tr('未启用','Inactive');
    return run.kind+' · '+run.mode+' · '+(run.index+1)+' / '+run.points.length;
  }
  let pointerFocus=null;
  const bind = part=>{
    const key=button(part.label,()=>{
      if(part.id==='toggle'&&pointerFocus?.dataset.block){
        toggle(pointerFocus.dataset.block,pointerFocus.dataset.channel);
      }else press(part.id);
    });
    key.title=tr(part.zh,part.en);key.dataset.key=part.id;
    key.onpointerdown=()=>{
      pointerFocus=document.activeElement;
      if(entry && part.kind==='key' && part.id!=='power')value.focus();
    };
    key.onmousedown=event=>{if(entry || part.id==='toggle')event.preventDefault();};
    return key;
  };
  el('utility').append(...utility.map(bind));
  el('smw-hardkeys').append(...functions.map(bind));
  el('numbers').append(...keypad.slice(0,16).map(bind));
  el('navigation').append(...keypad.slice(16).filter(k=>k.id!=='knob').map(bind));
  el('knob').onclick=()=>press('knob');
  el('knob').addEventListener('wheel',event=>{event.preventDefault();if(ready())tune(event.deltaY<0?1:-1);},{passive:false});
  el('knob').onkeydown=event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();if(ready())tune(event.key==='ArrowUp'?1:-1);}};
  el('entry').onsubmit=event=>{event.preventDefault();commit();};
  value.onkeydown=event=>{if(event.key==='Escape')press('esc');};
  el('close-panel').onclick=diagram;
  el('photo-state').onclick=()=>loadExample('photo');
  el('trigger1').onclick=()=>pulse('USER 3');
  el('trigger2').onclick=()=>pulse('USER 4');
  render();
  return {
    render,
    setupVerification(attempt){
      state=createState();
      Object.assign(state.paths.A,{frequency:labFrequency,level:labLevel});
      if(attempt.fault==='wrong-path')Object.assign(state.paths.B,{frequency:labFrequency,level:labLevel,rf:true});
      if(attempt.fault==='trigger'){
        Object.assign(state.paths.A,{rf:true,mod:true});
        setTrigger(state,'A','Global 1','Armed Auto');
        toggleBaseband(state,'A');
      }
      linkEnabled=true;target.value='RF A';show('sim');publishRF(true);
    },
    enableLink(){linkEnabled=true;show('sim');publishRF(true);},
    labExample(){
      show('sim');loadExample('cw');
      if(on&&!remote){state.paths.A.level=-30;state.paths.A.rf=true;render();publishRF(true);}
    },
    operate(id){
      show('sim');
      if(id==='mains'){mains=!mains;if(!mains){on=false;cancelEntry();for(const path of pathIds)delete runs[path];}render();return;}
      if(id==='screen')return;
      if(id==='instA'||id==='instB'){const path=id.at(-1);open('sequence',path);actSequence('trigger',path,true);return;}
      if(id==='refin'){open('reference');return;}
      if(id==='outA'||id==='outB'){target.value='RF '+id.at(-1);open('rfmenu',id.at(-1));return;}
      if(/^user[1-6]$/.test(id)){
        if(id==='user3'||id==='user4')pulse('USER '+id.at(-1));
        else open('connectors');
        return;
      }
      if(id==='sensor'){open('sensor');return;}
      if(/^ai[AB]/.test(id)){open('modulator',id[2]);return;}
      if(id==='dout0'||id==='dout1'){open('iouts',id==='dout0'?'A':'B');return;}
      if(id==='coder1'||id==='coder2'){open('input',id==='coder1'?'A':'B');return;}
      press(id);
    },
    example:loadExample,
    open
  };
}



