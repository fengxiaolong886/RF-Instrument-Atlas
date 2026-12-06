import { MAX, MIN, createSweep, configureFrequency, tracePoints, peak, channelPower, autoTarget, receiverNoise } from './spectrum.js';
import { hz, drawPlot, traceIndex } from './plot.js';
import { menus } from './menus.js';
import { functionKeys, system, keypad, nrManual } from '../../devices/fsw13.js';
import { frontEnd, labFrequency, spectrumEvidence } from '../verification/tasks.js';

export function mountSimulator({ el, tr, button, show }) {
  let sweep = createSweep(), menu = 'home', editing = null, marker = null, delta = null;
  let markerMode = 'normal', run = 'Continuous', message = null, on = true, mains = true;
  let app = 'Spectrum', shot = 0, samples = 0, points = [], zoom = false;
  let linked = null;
  let verification=null, fixture=null;
  let alignment = '', nrPanel = 'nrResults', waiting = false;
  const past = [], future = [];
  const noSignalMessage = ['未检测到信号，已保留当前测量设置。','No signal detected. Current measurement settings kept.'];
  const canvas = el('plot'), value = el('value'), signal = el('signal');
  const frequencyFields = new Set(['center','span','start','stop']);
  const channelCenter = () => (sweep.start+sweep.stop)/2;
  const setting = field => field === 'center' ? channelCenter() : field === 'span' ? sweep.stop-sweep.start : sweep[field];
  const virtualDefaults = () => ({ ...createSweep(), signal: sweep.signal });
  const msg = (zh,en) => { message = [zh,en]; };
  const history = () => { past.push({...sweep}); future.length = 0; };
  const clearPoints = () => { points = []; samples = 0; marker = null; delta = null; };
  const external = () => sweep.trigger.startsWith('External');

  function acquire(pulse = false) {
    if (!on || run === 'Hold' || sweep.traceMode === 'View') return;
    const next = tracePoints({...sweep,linked}, shot++,fixture);
    if ((external() && !pulse) || (sweep.trigger === 'IF Power' && peak(next).y < sweep.triggerLevel)) {
      waiting = true;
      return;
    }
    waiting = false;
    const mode = sweep.traceMode;
    if (points.length && mode !== 'Clear Write') {
      points = next.map((point,i)=>{
        const previous = points[i].y;
        if (mode === 'Max Hold') return { ...point,y:Math.max(previous,point.y) };
        if (mode === 'Min Hold') return { ...point,y:Math.min(previous,point.y) };
        const power = (10**(previous/10)*samples+10**(point.y/10))/(samples+1);
        return { ...point,y:10*Math.log10(power) };
      });
    } else points = next;
    samples++;
    if (run === 'Single') run = 'Hold';
  }

  function open(target) {
    menu = target; message = null; closeEntry(); render();
  }
  function closeEntry() { editing = null; el('entry').hidden = true; }

  function edit(option) {
    if (!on) return;
    editing = option;
    value.value = '';
    value.placeholder = String(setting(option.field) ?? '');
    el('entry-name').textContent = option.zh ? tr(option.zh,option.label) : option.label;
    el('entry-unit').textContent = option.unit;
    el('entry').hidden = false;
    value.focus();
  }
  function commit(multiplier = 1) {
    if (!editing) return;
    const text = value.value.replace('−','-').trim();
    if (!text) { closeEntry(); render(); return; }
    const next = Number(text)*multiplier;
    const {field,min,max} = editing;
    try {
      if (next < min || next > max || !Number.isFinite(next)) throw new RangeError('setting');
      const previous = {...sweep};
      if (frequencyFields.has(field)) configureFrequency(sweep,field,next);
      else sweep[field] = next;
      past.push(previous); future.length = 0;
      if (frequencyFields.has(field) || ['rbw','vbw','sweepTime','attenuation','correction'].includes(field)) clearPoints();
      closeEntry(); message = null; acquire();
    } catch {
      msg('数值超出范围，原设置保留。','Value outside the allowed range; previous setting kept.');
    }
    render();
  }
  function change(field,arg) {
    history(); sweep[field] = arg;
    if (field === 'traceMode') samples = 0;
    if (field === 'trigger') waiting = false;
    if (field === 'detector') clearPoints();
    acquire(); render();
  }
  function tune(direction) {
    if (editing) {
      const initial = value.value.trim() ? Number(value.value) : setting(editing.field);
      const step = Math.max(.01, 10 ** Math.floor(Math.log10(Math.abs(initial || 1))) / 10);
      value.value = Number((initial + direction * step).toPrecision(10));
    } else if (points.length) {
      marker = Math.min(points.length-1, Math.max(0,(marker ?? Math.floor(points.length/2))+direction*4));
      render();
    }
  }
  function keypadPress(id) {
    if (/^[0-9.−]$/.test(id)) {
      if (!editing) {
        menu = 'freq';
        edit(menus.freq[0]); render();
      }
      value.value += id === '−' ? '-' : id;
    }
    if (id === 'back' && editing) value.value = value.value.slice(0,-1);
    if (id === 'esc') { if (editing) closeEntry(); else menu = 'home'; render(); }
    if (id === 'enter' || id === 'knob') commit();
    const units = { GHz:1e9, MHz:1e6, kHz:1e3, Hz:1 };
    if (id in units && editing){
      const timeUnits = { GHz:1, MHz:.001, kHz:.000001, Hz:.000000001 };
      commit(editing.unit === 'Hz' ? units[id] : editing.unit === 's' ? timeUnits[id] : 1);
    }
    if (['left','down','right','up'].includes(id)) tune(['left','down'].includes(id) ? -1 : 1);
  }
  const peakIndex = () => points.length ? points.indexOf(peak(points)) : null;

  function selectTraceFrequency(command) {
    if(command==='tutorial'&&verification)return;
    history();
    if (command === 'full') Object.assign(sweep,{start:MIN,stop:MAX});
    if (command === 'zero') configureFrequency(sweep,'span',0);
    if (command === 'auto' || command === 'tutorial') {
      if (command === 'tutorial') Object.assign(sweep,{signal:'two',trigger:'Free Run',traceMode:'Clear Write',measurement:'Spectrum'});
      const {center,span,reference}=autoTarget({...sweep,linked})??{
        center:fixture.tones[0][0],span:12e6,reference:20-fixture.pad
      };
      configureFrequency(sweep,'center',center);
      configureFrequency(sweep,'span',span);
      Object.assign(sweep,{rbw:100e3,vbw:100e3,reference});
      app = 'Spectrum'; menu = 'bw'; run = 'Continuous';
    }
    clearPoints(); acquire();
  }

  function action(id) {
    if (id === 'power') { on = mains && !on; waiting = false; if(on){run='Continuous'; acquire();} render(); return; }
    if (!on) return;
    message = null;
    if (id==='auto' && !autoTarget({...sweep,linked})&&!fixture?.connected) {
      message=noSignalMessage;render();return;
    }
    if (['full','zero','auto','tutorial'].includes(id)) selectTraceFrequency(id);
    if (id === 'autobw') {
      history();
      sweep.rbw=sweep.vbw=Math.min(3e6,Math.max(10,(sweep.stop-sweep.start)/100 || 100e3));
      clearPoints(); acquire();
    }
    if(id==='preamp'&&fixture){
      history();sweep.preamplifier=!sweep.preamplifier;
      clearPoints();acquire();
    }
    if (id === 'single' || id === 'cont') { run = id==='single'?'Single':'Continuous'; acquire(); }
    if (id === 'abort') { run = 'Hold'; waiting = false; }
    if (id === 'peak') { marker = peakIndex(); menu = 'marker'; }
    if (id === 'mark') marker = Math.floor(points.length/2) || null;
    if (id === 'markoff') { marker=null; delta=null; }
    if (id === 'delta' && marker!==null) delta = delta===null ? points[marker] : null;
    if (['counter','mnoise','normal'].includes(id)) { if(marker===null) marker=peakIndex(); markerMode=id; }
    if (id === 'nolim') change('limit',null);
    if (marker!==null && id === 'mcenter' && sweep.start!==sweep.stop) {
      history(); configureFrequency(sweep,'center',points[marker].x); clearPoints(); acquire();
    }
    if (marker!==null && id === 'mref') change('reference',points[marker].y);
    if (id === 'preset') {
      sweep = virtualDefaults(); app='Spectrum'; markerMode='normal'; menu='home';
      past.length=0; future.length=0; closeEntry(); clearPoints(); run='Continuous'; acquire();
    }
    if (id==='undo' || id==='redo'){
      const [from,to] = id==='undo' ? [past,future] : [future,past];
      if(from.length){to.push({...sweep});sweep=from.pop();clearPoints();acquire();}
    }
    if (id==='align'){
      alignment = sweep.signal === 'none' ? 'complete' : 'blocked';
      if(alignment==='complete') msg('自校准练习完成。','Self-alignment exercise complete.');
      else msg('请先断开虚拟 RF 输入，再开始自校准。','Disconnect virtual RF before self-alignment.');
    }
    if (id==='options') msg('实拍可见 B17 类数字基带接口及 IF WIDE OUTPUT。确切带宽和许可从实机 Versions + Options 核对。','The photos show digital baseband and IF WIDE OUTPUT. Verify bandwidth and licenses in Versions + Options on the instrument.');
    if (id==='spec' || id==='nr'){
      app=id==='spec'?'Spectrum':'5G NR'; menu=id==='spec'?'home':'nr';
    }
    if (id.startsWith('nr') && id!=='nr') nrPanel=id;
    if (id==='display'){ zoom=!zoom; el('softkeys').hidden=zoom; }
    if (id==='focus'){ if(zoom){zoom=false;el('softkeys').hidden=false;} canvas.focus(); }
    if (id==='keyboard') { if(editing)closeEntry();else{menu='freq';edit(menus.freq[0]);} }
    if (id==='export') exportTrace();
    render();
  }

  function exportTrace() {
    if(!points.length){msg('当前没有迹线。','No trace available.');return;}
    const data = (sweep.start===sweep.stop?'time_s':'frequency_hz')+',level_dbm\n'+points.map(p=>p.x+','+p.y.toFixed(5)).join('\n');
    const url = URL.createObjectURL(new Blob([data],{type:'text/csv'}));
    const link = document.createElement('a');
    link.href=url;link.download='FSW13-training.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function rendererAction(option) {
    if (option.field) edit(option);
    if (option.set) change(...option.set);
    if (option.menu) open(option.menu);
    if (option.command) action(option.command);
  }
  function powerResults() {
    if (points.length===0 || sweep.start===sweep.stop || sweep.measurement==='Spectrum') return '';
    const center=channelCenter();
    if(sweep.measurement==='Occupied Bandwidth'){
      const powers=points.map(p=>10**(p.y/10));
      const total=powers.reduce((a,b)=>a+b,0);
      let running=0, left=points[0].x, right=points.at(-1).x, found=false;
      for(let i=0;i<powers.length;i++){
        running+=powers[i];
        if(!found && running>=total*.005){left=points[i].x;found=true;}
        if(running>=total*.995){right=points[i].x;break;}
      }
      return 'OBW 99%   '+hz(right-left);
    }
    const step=points[1].x-points[0].x;
    const bw=sweep.channelBW, sep=sweep.spacing;
    if(center-sep-bw/2<sweep.start || center+sep+bw/2>sweep.stop) return tr('请增大跨度，覆盖两个邻道。','Increase span to cover both adjacent channels.');
    const getPower = frequency => channelPower(points,frequency,bw,step/sweep.rbw);
    const tx=getPower(center);
    return 'TX '+tx.toFixed(2)+' dBm   |   Lower '+(getPower(center-sep)-tx).toFixed(1)+' dBc   |   Upper '+(getPower(center+sep)-tx).toFixed(1)+' dBc';
  }
  const panels = {
    nrDesc:['配置下行、信道带宽和载波。','Configure downlink, channel bandwidth and carrier.'],
    nrRadio:['配置子载波间隔、帧结构与物理信道分配。','Configure subcarrier spacing, frame structure and physical channel allocation.'],
    nrCapture:['配置触发来源和采集时间。采集缓冲区观察整段信号时序。','Configure trigger source and capture time. Capture Buffer shows the acquired time segment.'],
    nrResults:['结果汇总、载波 EVM、星座图、符号资源分配、功率频谱对应不同诊断用途。','Result Summary, EVM vs Carrier, Constellation, Allocation vs Symbol and Power Spectrum serve different diagnostics.']
  };

  function render(refreshControls = true) {
    el('readout').textContent=on
      ? 'CF '+hz(channelCenter())+'  |  Span '+hz(sweep.stop-sweep.start)+'  |  RBW '+hz(sweep.rbw)+'  /  VBW '+hz(sweep.vbw)+'  |  Ref '+sweep.reference+' dBm  |  Att '+sweep.attenuation+' dB'
      : tr('待机','Standby');
    signal.value=sweep.signal;
    if (refreshControls) {
      const switches = [button('Spectrum',()=>action('spec')),button('5G NR',()=>action('nr'))];
      for(const entry of switches)entry.setAttribute('aria-pressed',String(entry.textContent===app));
      el('channels').replaceChildren(...switches);
      const soft=el('softkeys');
      soft.replaceChildren();
      const title=document.createElement('b');
      title.textContent=functionKeys.concat(system).find(k=>k.id===menu)?.label ?? ({align:'Alignment',ref:'Reference Frequency',sysconfig:'System Config',detector:'Detector',nr:'5G NR',home:'Overview'}[menu] ?? menu);
      soft.append(title);
      if(on){
        const options=menus[menu]??menus.home;
        const controls=fixture&&menu==='ampt'
          ? [...options,{label:'Preamplifier',zh:'前置放大器',command:'preamp'}]
          : options;
        for(const option of controls){
          let label=option.zh ? tr(option.zh,option.label) : option.label;
          if(option.command==='preamp')label+=' · '+(sweep.preamplifier?tr('开','On'):tr('关','Off'));
          if(option.field && setting(option.field)!==null){
            const v=setting(option.field);
            if(v!==undefined)label+=' · '+(option.unit==='Hz'?hz(v):v+' '+option.unit);
          }
          const control = button(label,()=>rendererAction(option));
          control.setAttribute('aria-label',option.label);
          if(option.command==='preamp')control.setAttribute('aria-pressed',String(Boolean(sweep.preamplifier)));
          if(option.set) control.setAttribute('aria-pressed',String(sweep[option.set[0]]===option.set[1]));
          soft.append(control);
        }
        if(menu!=='home')soft.append(button(tr('返回总览','Overview'),()=>open('home')));
      }
    }
    canvas.hidden = app==='5G NR';
    drawPlot(canvas,points,sweep,marker,on && app==='Spectrum');
    const lines=[];
    if(on && app==='5G NR'){
      lines.push(tr(...panels[nrPanel]));
      lines.push(tr('这里提供模块导览。EVM、星座图和 NR 解调需要相应选件及 I/Q 数据。','This view is a module guide. EVM, constellation and NR demodulation require the applicable option and I/Q data.'));
    }
    if(on && app==='Spectrum'){
      const result=powerResults();
      if(result) lines.push(result);
      if(sweep.limit!==null && points.length) lines.push('Limit '+(peak(points).y>sweep.limit?'FAIL':'PASS'));
      if(marker!==null && points[marker]){
        const p=points[marker];
        const coord=sweep.start===sweep.stop?(p.x*1000).toFixed(4)+' ms':hz(p.x);
        const level=markerMode==='mnoise' ? (p.y-10*Math.log10(sweep.rbw)).toFixed(2)+' dBm/Hz' : p.y.toFixed(2)+' dBm';
        lines.push((markerMode==='counter'?'Counter ':'M1 ')+coord+'  '+level);
        if(delta)lines.push('Δ '+(p.x-delta.x).toPrecision(4)+(sweep.start===sweep.stop?' s  ':' Hz  ')+(p.y-delta.y).toFixed(2)+' dB');
      }
    }
    const results=el('results');
    results.replaceChildren(...lines.map(line=>{const lineNode=document.createElement('div');lineNode.textContent=line;return lineNode;}));
    if(on && app==='5G NR'){
      const link=document.createElement('a');
      link.href=nrManual;link.target='_blank';link.rel='noopener';link.textContent=tr('原厂 5G NR 手册','Official 5G NR manual');
      results.append(link);
    }
    el('notice').textContent=!on ? (mains?tr('按前面板电源启动。','Press the front power key to start.'):tr('后部主开关已关断。','Rear mains switch is off.'))
      : fixture&&frontEnd(sweep,fixture).overload ? tr('输入过载（训练模型）','Input overload (training model)')
      : message ? tr(...message) : menu==='align' && alignment==='complete' ? tr('上次自校准练习已完成。','Last self-alignment exercise completed.') : waiting ? tr('等待触发 · ','Waiting for trigger · ')+sweep.trigger
      : (verification?.id==='link'&&linked?tr('已收到 RF 输入 · ','RF input present · '):'')+
        run+'  |  '+sweep.traceMode+'  |  '+sweep.detector;
  }
  function press(id) {
    if(!on && id!=='power') return;
    if(['power','preset','auto','peak','single','cont','display','focus','keyboard','undo','redo'].includes(id)) action(id);
    else if(id in menus) open(id);
    else keypadPress(id);
  }

  const bindKey = part => {
    const control=button(part.label,()=>press(part.id));
    control.title=tr(part.zh,part.en);
    control.dataset.key=part.id;
    return control;
  };
  el('hardkeys').append(...functionKeys.map(bindKey));
  el('system').append(...system.map(bindKey));
  const numberOrder = ['7','8','9','GHz','4','5','6','MHz','1','2','3','kHz','0','.','−','Hz'];
  el('numbers').append(...numberOrder.map(id=>bindKey(keypad.find(key=>key.id===id))));
  el('navigation').append(...keypad.slice(16).filter(k=>k.id!=='knob').map(bindKey));
  el('knob').onclick=()=>press('knob');
  el('knob').addEventListener('wheel',event=>{event.preventDefault();if(on)tune(event.deltaY<0?1:-1);},{passive:false});
  el('knob').onkeydown=event=>{if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();if(on)tune(event.key==='ArrowUp'?1:-1);}};
  el('entry').onsubmit=ev=>{ev.preventDefault();commit();};
  value.onkeydown=ev=>{if(ev.key==='Escape')press('esc');};
  canvas.tabIndex=0;
  canvas.onclick=ev=>{if(on && points.length){marker=traceIndex(canvas,ev.clientX,points.length);render();}};
  signal.onchange=()=>{change('signal',signal.value);};
  el('tutorial').onclick=()=>action('tutorial');
  el('pulse').onclick=()=>{sendPulse(external()?sweep.trigger:'External 1');};
  el('export').onclick=()=>action('export');

  function sendPulse(port) {
    if(!on)return;
    message=null;
    if(sweep.trigger===port){acquire(true);}
    else msg('触发脉冲已送出，当前触发源为 '+sweep.trigger+'。','Pulse sent; selected trigger source is '+sweep.trigger+'.');
    render();
  }
  setInterval(()=>{if(on && !el('sim').hidden && run==='Continuous' && !external()){acquire();if(!editing){drawPlot(canvas,points,sweep,marker,app==='Spectrum');if(sweep.measurement!=='Spectrum'||marker!==null)render(false);}}},600);
  acquire();

  return {
    render,
    setupVerification(attempt){
      verification=attempt;
      fixture=attempt.id==='spur'?{tones:attempt.tones,connected:false,pad:0}:null;
      sweep.signal=fixture?'verification':'smw';
      signal.replaceChildren(new Option(tr('验证场景输入','Verification input'),sweep.signal));
      signal.disabled=true;el('tutorial').hidden=true;
      clearPoints();acquire();
    },
    updateFixture({connected,pad}){
      if(!fixture)return;
      Object.assign(fixture,{connected,pad});
      clearPoints();acquire();render();
    },
    verificationSnapshot(){
      const data=on&&!waiting&&app==='Spectrum'?points:[];
      const bandCenter=channelCenter(),step=data.length>1?data[1].x-data[0].x:0;
      const covered=step>0&&sweep.start<=labFrequency-2.5e6&&sweep.stop>=labFrequency+2.5e6;
      const measuresChannel=sweep.measurement==='Channel Power ACLR'&&covered&&
        bandCenter-sweep.spacing-sweep.channelBW/2>=sweep.start&&bandCenter+sweep.spacing+sweep.channelBW/2<=sweep.stop;
      return spectrumEvidence(sweep,data,fixture?fixture.connected:Boolean(linked),verification,{
        rf:linked,bandCenter,covered,channelBW:sweep.channelBW,
        bandPower:measuresChannel?channelPower(data,bandCenter,sweep.channelBW,step/sweep.rbw):null,
        pad:fixture?.pad,overload:fixture?frontEnd(sweep,fixture).overload:false,
        receiverNoise:fixture?receiverNoise(sweep,fixture):null,
        vbw:sweep.vbw,detector:sweep.detector,sweepTime:sweep.sweepTime,trigger:sweep.trigger,
        marker:marker===null?null:data[marker]??null
      });
    },
    enableLink() {
      if(!Array.from(signal.options).some(option=>option.value==='smw'))signal.add(new Option('SMW200A RF A','smw'));
      if(sweep.signal!=='smw'){
        sweep.signal='smw';clearPoints();acquire();
      }
      show('sim');
    },
    acceptRF(value) {
      if(verification?.id==='link'&&JSON.stringify(linked)!==JSON.stringify(value))clearPoints();
      linked=value;
      if(value&&message===noSignalMessage)message=null;
      if(sweep.signal==='smw'){
        acquire();render(false);
      }
    },
    autoLink() { if(sweep.signal==='smw')action('auto'); },
    operate(id){
      if(id==='mains'){mains=!mains;if(!mains){on=false;waiting=false;}show('sim');return;}
      if(['trig1','trig2','trig3'].includes(id)){
        show('sim');sendPulse('External '+id.at(-1));return;
      }
      if(id==='rf'){show('sim');signal.focus();return;}
      if(id==='screen')show('sim');
      if(functionKeys.concat(system,keypad).some(part=>part.id===id)){show('sim');press(id);}
    }
  };
}



