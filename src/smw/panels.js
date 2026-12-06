import { connectorLED, destinations } from './signal.js';
import { frequency } from './preview.js';

export const panelInfo = {
  base:['基带发生器','Baseband',81],trigger:['触发与时钟','Trigger In / TMC',59],marker:['标记信号','Marker',63],
  noise:['加性高斯白噪声','AWGN',432],map:['I/Q 流映射','I/Q Stream Mapper',67],modulator:['I/Q 调制','I/Q Modulator',474],
  rfmenu:['射频设置','RF Frequency / Level',491],sequence:['扫描与列表','RF Sweep / List',521],input:['基带输入','BB Input',119],iouts:['模拟与数字 I/Q 输出','I/Q Outputs',64],
  setup:['系统配置','System Config',756],connectors:['全局连接器','Global Connectors',772],reference:['参考频率','Reference Frequency',503],
  save:['保存与调出','Save / Recall',732],hcopy:['信号图存图','Hardcopy',756],info:['仪器状态','Instrument Status',42],
  help:['原厂帮助','Context Help',89],sensor:['NRP 功率探头','Power Sensor',610]
};

export function renderPanel(id,node,ui){
  const {tr,button,state,active,open,edit,patch,change,toggle}=ui;
  const p=state.paths[active];
  node.replaceChildren();
  function para(zh,en){
    const line=document.createElement('p');line.textContent=tr(zh,en);node.append(line);return line;
  }
  function row(zh,en,control){
    const label=document.createElement('label');label.className='setting';
    const text=document.createElement('span');text.textContent=tr(zh,en);
    control.setAttribute('aria-label',en);
    label.append(text,control);node.append(label);return control;
  }
  function select(values,selected,fn){
    const control=document.createElement('select');
    for(const value of values){
      const [key,title]=Array.isArray(value)?value:[value,value];
      control.add(new Option(title,key,key===selected,key===selected));
    }
    control.onchange=()=>fn(control.value);
    return control;
  }
  function check(on,fn){
    const control=document.createElement('input');control.type='checkbox';control.checked=Boolean(on);
    control.onchange=()=>fn(control.checked);return control;
  }
  function entry(field){
    const [zh,en,unit]=ui.displayKey[field];
    const v=field==='frequency'||field==='rate'?p[field]:field==='refFrequency'?state.refFrequency:
      field==='amplitude'?p.level:field==='level'?p.level+p.offset:p[field];
    row(zh,en,button(unit==='Hz'?frequency(v):v.toFixed(2)+' '+unit,()=>edit(field)));
  }
  function nav(entries){
    const menu=document.createElement('nav');
    menu.append(...entries.map(([title,callback])=>button(title,callback)));node.append(menu);
  }
  function manualLink(page){
    const link=document.createElement('a');link.textContent=tr('查阅原厂手册','Open the official manual');link.href=ui.manual+'#page='+page;link.target='_blank';link.rel='noopener';
    node.append(link);
  }
  function components(tab,prompts){
    para(...prompts);
    nav(tab.map(key=>[panelInfo[key][1],()=>open(key)]));
  }

  if(id==='base'){
    row('基带发生器','Baseband Source',select(['Custom Digital Mod','ARB','EUTRA/LTE'],p.source,v=>change(active,'source',v)));
    row('基带状态','Baseband State',check(p.baseband,()=>toggle('base')));
    nav([['Trigger In',()=>open('trigger')],['Marker',()=>open('marker')]]);
    if(p.source==='Custom Digital Mod'){
      row('调制格式','Modulation Format',select(['QPSK','16QAM','64QAM'],p.format,v=>change(active,'format',v)));
      entry('rate');
      para('设置符号率和星座。预览生成确定性的教学符号，实际脉冲成形由实机执行。','Set symbol rate and constellation. Preview uses deterministic training symbols; hardware performs real pulse shaping.');
    }
    if(p.source==='ARB'){
      entry('rate');
      const file=document.createElement('input');file.type='file';file.accept='.csv,text/csv';
      file.onchange=e=>ui.loadIQ(e,active);row('载入本地 I/Q CSV','Load local I/Q CSV',file);
      para('两列 I,Q，数值范围 −1 至 +1。'+(ui.files[active]?.length??0)+' 组样点已加载。',
        'Two columns I,Q, each value −1 to +1. '+(ui.files[active]?.length??0)+' pairs loaded.');
    }
    if(p.source==='EUTRA/LTE'){
      row('LTE 测试模型','LTE Test Model',select(['E-TM1_1__5MHz','E-TM1_1__10MHz','E-TM1_1__20MHz'],p.lteModel,v=>change(active,'lteModel',v)));
      para('可练习选用 E-TM 模型和启用基带。标准 LTE 波形需要实机 EUTRA/LTE 选件。','Practice choosing an E-TM and enabling baseband. Standards-compliant waveforms require the instrument LTE option.');
    }
  }
  if(id==='trigger'){
    nav([['Global Connectors',()=>open('connectors')],['Baseband '+active,()=>open('base')]]);
    row('触发源','Trigger Source',select([['Internal','Internal'],['Global 1','External Global Trigger 1'],['Global 2','External Global Trigger 2']],p.trigger,
      v=>{change(active,'trigger',v);change(active,'triggerMode',v==='Internal'?'Auto':'Armed Auto');}));
    row('触发模式','Trigger Mode',select(p.trigger==='Internal'?['Auto']:['Armed Auto'],p.triggerMode,v=>change(active,'triggerMode',v)));
    if(p.trigger!=='Internal')row('重新武装','Arm',button(tr('等待下一次外触发','Arm for the next external trigger'),()=>change(active,'triggerMode','Armed Auto')));
    row('基带发生','Baseband State',check(p.baseband,()=>toggle('base')));
    para(p.armed?'当前等待外部触发。':p.running?'基带正在发生。':'基带尚未启用。',
      p.armed?'Waiting for an external trigger.':p.running?'Baseband generation active.':'Baseband generation disabled.');
  }
  if(id==='noise'){
    row('加噪状态','Noise State',check(p.noise,()=>toggle('noise')));entry('snr');
    para('实机 AWGN 功能需要 K62。训练台在自定义数字调制中演示星座点随 SNR 的变化。','The hardware AWGN function requires K62. The trainer illustrates the effect of SNR on a custom modulation constellation.');
  }
  if(id==='rfmenu'){
    row('RF 输出','RF Output',check(p.rf,()=>toggle('rf')));
    entry('frequency');entry('level');entry('amplitude');entry('offset');
    nav([['Sweep / List',()=>open('sequence')]]);
    para('状态栏 Level 包含电平偏移。Connector Amplitude 是训练台显示的端口电平。','Status-bar Level includes the offset. Connector Amplitude is the simulated level at the connector.');
  }
  if(id==='sequence'){
    const config=ui.sequenceConfig;
    function numeric(zh,en,key,scale=1){
      const input=document.createElement('input');input.type='number';input.step='any';input.value=config[key]/scale;
      input.oninput=()=>{config[key]=input.valueAsNumber*scale;};
      return row(zh,en,input);
    }
    const content=document.createElement('div');content.className='sequence-fields';
    const kind=row('类型','Sequence Type',select(['Frequency Sweep','Level Sweep','List'],config.kind,kind=>{
      config.kind=kind;modeInputs();
    }));
    function modeInputs(){
      for(const child of [...content.children])child.remove();
      const collect=(zh,en,key,scale)=>{
        const label=numeric(zh,en,key,scale);content.append(label.parentElement);
      };
      if(config.kind==='Frequency Sweep'){
        collect('起始频率 MHz','Start MHz','start',1e6);
        collect('终止频率 MHz','Stop MHz','stop',1e6);
        collect('频率步进 MHz','Step MHz','step',1e6);
      }else if(config.kind==='Level Sweep'){
        collect('起始电平 dBm','Start dBm','levelStart');
        collect('终止电平 dBm','Stop dBm','levelStop');
        collect('电平步进 dB','Step dB','levelStep');
      }else{
        const rows=document.createElement('textarea');rows.rows=4;rows.value=config.rows;
        rows.oninput=()=>{config.rows=rows.value;};
        content.append(row('频率 Hz、电平 dBm','List rows (Hz,dBm)',rows).parentElement);
      }
    }
    kind.setAttribute('aria-label','Sequence Type');
    node.append(content);modeInputs();
    numeric('驻留时间 ms','Dwell ms','dwell');
    row('触发模式','Sequence Trigger Mode',select(['Auto','Single','Extern Single','Step','Extern Step'],config.mode,v=>{config.mode=v;}));
    nav([
      [tr('启用','Enable'),()=>ui.applySequence(config)],[tr('停止','Stop'),()=>ui.actSequence('stop')],
      [tr('手动触发','Manual Trigger'),()=>ui.actSequence('trigger')],
      ['INST TRIG '+active,()=>ui.actSequence('trigger',active,true)]
    ]);
    para('外扫频和列表使用后部 INST TRIG；基带触发走 USER 连接器。','External sweep/list triggering uses rear INST TRIG; baseband triggering uses USER connectors.');
    const current=para(ui.sequenceText(ui.run),ui.sequenceText(ui.run));current.id='sequence-state';
  }
  if(id==='modulator'){
    row('调制状态','Modulation State',check(p.mod,()=>toggle('mod')));
    row('I/Q 来源','I/Q Source',select(['Internal','External I/Q'],p.iqSource,v=>change(active,'iqSource',v)));
    if(p.iqSource==='External I/Q')row('前部模拟 I/Q 接入示意','Front Analog IQ Connected',check(p.analog,()=>toggle('analog')));
    para('关闭调制且开启 RF 时，输出该路连续波。选择内部 I/Q 时，波形来自映射到当前 RF 端口的基带流。','With modulation off and RF on, the path produces a carrier. Internal IQ follows the baseband stream mapped to this RF output.');
  }
  if(id==='input'){
    row('外部数字 I/Q 接入示意','CODER Input Connected',check(p.input,()=>toggle('input')));
    para('外部数字 I/Q 通过后部 CODER 进入对应基带流。练习台显示连接与路由状态。','External digital IQ enters the stream through the rear CODER. The trainer shows connection and routing state.');
    nav([['I/Q Stream Mapper',()=>open('map')]]);
  }
  if(id==='map'||id==='iouts'){
    const table=document.createElement('table');table.className='mapping';
    const head=table.insertRow();
    for(const title of [tr('输出端','Output'),tr('所选流','Stream'),tr('输出状态','Enabled')]){
      const th=document.createElement('th');th.textContent=title;head.append(th);
    }
    for(const dest of id==='map'?destinations:destinations.slice(2)){
      const rf=dest.startsWith('RF '), path=dest.at(-1), row=table.insertRow();
      row.insertCell().textContent=dest;
      const route=select([['','—'],'A','B'],state.routing[dest],v=>patch(s=>{s.routing[dest]=v;}));
      route.setAttribute('aria-label',dest+' Stream');row.insertCell().append(route);
      const enabled=check(rf?state.paths[path].rf:state.enabledIO[dest],v=>rf?toggle('rf',path):patch(s=>{s.enabledIO[dest]=v;}));
      enabled.setAttribute('aria-label',dest+' Enabled');row.insertCell().append(enabled);
    }
    node.append(table);
    para('映射和输出使能分开。训练台每个输出选择一路流。','Mapping and output enable are independent. Each training output selects one stream.');
  }
  if(id==='marker'||id==='connectors'){
    if(id==='marker')para('Marker 是和基带波形同步的辅助输出。USER 1 / 2 默认输出 A 路 Marker 1 / 2。','Markers are synchronized baseband outputs. USER 1 / 2 default to A Marker 1 / 2.');
    const signals=['None','Global 1','Global 2','Marker A 1','Marker A 2','Marker B 1','Marker B 2','Signal Valid A','Signal Valid B'];
    for(const [i,signal] of state.users.entries()){
      const mode=connectorLED(signal);
      const control=select(signals,signal,v=>patch(s=>{s.users[i]=v;}));
      control.className='led-'+mode;
      row('USER '+(i+1)+' · '+tr(...({input:['输入','Input'],output:['输出','Output'],off:['未分配','Off']}[mode])),
        'USER '+(i+1)+' Route',control);
    }
  }
  if(id==='reference'){
    row('参考时钟源','Reference Source',select(['Internal','External'],state.reference,v=>patch(s=>{s.reference=v;})));
    entry('refFrequency');
    row('外部参考已接入','External Reference Connected',check(state.refConnected,v=>patch(s=>{s.refConnected=v;})));
    row('参考丢失时停止 RF','Deactivate RF if Reference Missing',check(state.muteOnUnlock,v=>patch(s=>{s.muteOnUnlock=v;})));
    para(ui.hasRef?'当前参考有效。':'未检测到外部参考。','Reference '+(ui.hasRef?'available.':'missing.'));
  }
  if(id==='setup'){
    components(['reference','connectors','map','sensor'],['选择参考、连接器、信号流映射与功率探头设置。','Configure reference, connectors, IQ routing, and power sensors.']);
    row('USER 键分配','USER Key Assignment',select([['map','I/Q Stream Mapper'],['connectors','Global Connectors'],['reference','Reference Frequency'],['save','Save / Recall']],ui.shortcut,ui.setShortcut));
    node.append(button(tr('进入远程状态练习','Enter remote state exercise'),ui.setRemote));
  }
  if(id==='save'){
    for(const name of ['Slot 1','Slot 2','Slot 3']){
      nav([[name+' · '+tr('保存','Save'),()=>ui.saveSlot(name)],...(ui.slots[name]?[[name+' · '+tr('调出','Recall'),()=>ui.recallSlot(name)]]:[])]);
    }
    para('设置保存在当前浏览器。ARB 样点需要重新加载。','Settings are stored in this browser. Reload ARB samples after recall.');
  }
  if(id==='hcopy')node.append(button(tr('保存虚拟输出图 PNG','Download virtual output PNG'),ui.exportImage));
  if(id==='info'){
    para('当前路径 '+active+' · '+(ui.local?'本地':'远程')+' · 参考 '+state.reference,
      'Active path '+active+' · '+(ui.local?'Local':'Remote')+' · Reference '+state.reference);
    para('照片帮助 FW 5.30.047.xx。链接手册版次 43 适用于 FW 5.50.042.75 及以后。','Photo help FW 5.30.047.xx. Linked manual rev. 43 covers FW 5.50.042.75 and later.');
  }
  if(id==='help'){
    const info=panelInfo[ui.helpTarget];
    para('当前窗口帮助 · '+tr(info[0],info[1]),'Help for the current window · '+info[1]);
    manualLink(info[2]);return;
  }
  if(id==='sensor')para('NRP 功率探头的实际读数和闭环校正需要实机及探头。','NRP measurements and closed-loop correction require the connected hardware.');
  manualLink(panelInfo[id][2]);
}


