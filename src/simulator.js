import { createAnalyzer } from './simulator-state.js';
import { displayAxis, formatSettings, processedSamples } from './ena-processing.js';
import { formatValues } from './ena-trace.js';
import { drawTrace, engineering, markerReadout, traceLimit } from './simulator-plot.js';
import { calibrationFlag } from './ena-sweep.js';
import { helpUrl } from './ena-help.js';
import { openSimulationTable } from './simulator-tables.js';
import { vnaCenter } from './verification/tasks.js';

const messages = {
  gateRange: ['当前门宽过小，请增大 Span 或选择更窄的门沿。', 'Gate span is too short. Increase Span or choose a narrower gate edge.'],
  timeGrid: ['时域变换需要至少三点的线性频率扫描。低通模式先选 Set Freq Low Pass。', 'Transform needs a linear frequency sweep with at least three points. For lowpass, use Set Freq Low Pass first.'],
  ecalUsb: ['请先接通 N4691B 的 USB', 'Connect the N4691B USB cable first'],
  ecalPorts: ['请将 ECal 的 A、B 接到所选的两个测试口', 'Connect ECal ports A and B to the selected analyzer ports'],
  ecalDuplicate: ['ECal 的 A、B 必须接到不同的测试口', 'ECal ports A and B require different test ports'],
  ecalDone: ['N4691B 模拟校准完成，可移开 ECal 并接入被测件', 'N4691B simulated calibration complete. Disconnect ECal and connect the DUT.'],
  ecalSelect: ['请点击仪器面板对应的 USB 或射频测试口', 'Select the matching USB or RF port on the analyzer panel'],
  invalid: ['数值超出范围或输入无效', 'Invalid or out-of-range value'],
  hold: ['通道处于 Hold，先选择 Single 或 Continuous', 'Channel is on Hold. Select Single or Continuous first.'],
  edgeMismatch: ['当前脉冲边沿与 Ext Trig Input 设置不一致。', 'Pulse edge does not match the Ext Trig Input setting.'],
  waiting: ['等待已选触发源', 'Waiting for the selected trigger source'],
  swept: ['模拟扫频已完成', 'Simulated sweep complete'],
  point: ['已采集一个点，等待下一次触发', 'Acquired one point. Waiting for the next trigger.'],
  standard: ['已采集虚拟校准件', 'Virtual calibration standard acquired'],
  needsCal: ['请完成端口选择及全部校准件采集', 'Select the ports and acquire all standards first'],
  corrected: ['已应用模拟机械校准', 'Simulated mechanical correction applied'],
  invalidSegments: ['请修正分段范围或点数', 'Check segment ranges and points'],
  macroLoaded: ['已载入带通实例练习宏', 'Band-pass example training macro loaded'],
  macroRunning: ['正在运行练习宏', 'Training macro running'],
  macroStopped: ['练习宏已停止', 'Training macro stopped'],
  macroEmpty: ['先在 Macro Setup 载入练习宏', 'Load a training macro under Macro Setup'],
  rfOnly: ['Touchstone 导出需要频率扫频', 'Touchstone export requires a frequency sweep'],
  preset: ['已恢复模拟出厂设置', 'Simulated factory preset restored'],
  saved: ['已保存到本次会话', 'Saved to this session'],
  recalled: ['已调回会话设置', 'Session state recalled'],
  empty: ['本次会话没有已保存设置', 'No saved state in this session'],
  unsupported: ['此按键的完整菜单暂未模拟，可在结构图谱查看用途', 'This key’s full menu is outside the simulator. See its role in the atlas.']
};

const text = (tag, content, name) => {
  const node = document.createElement(tag);
  node.textContent = content;
  if (name) node.className = name;
  return node;
};

export function mountSimulator({root, language, onExit, onHelp, onWiring}) {
  const sim = createAnalyzer();
  const status = root.querySelector('#sim-status');
  const plot = root.querySelector('#sim-plot');
  const menu = root.querySelector('#sim-menu');
  const menuTitle = root.querySelector('#sim-menu-title');
  const options = root.querySelector('#sim-options');
  const entry = root.querySelector('#sim-entry');
  const entryText = entry.querySelector('input');
  const marker = root.querySelector('#sim-marker');
  const readout = root.querySelector('#sim-readout');
  const notice = root.querySelector('#sim-message');
  const quick = root.querySelector('#sim-keys');
  const ecalDetails = root.querySelector('#sim-ecal');
  const connections = root.querySelector('#sim-ecal-connections');
  const doc = root.querySelector('#sim-reference');
  const dut = root.querySelector('#sim-dut');
  const example = root.querySelector('#sim-example');
  let lastSweep = performance.now();
  let pendingMacro;
  dut.onchange=()=>{sim.setDut(dut.value);render();};
  example.onclick=()=>{sim.loadExample();render();};
  const selectors = new Map();
  let activeEnd = null;
  for (const end of ['USB','A','B']) {
    const row = document.createElement('label');
    const title = text('span', end === 'USB' ? 'ECal USB' : 'ECal Port ' + end);
    const select = document.createElement('select');
    select.id = 'wire-' + end;
    select.append(new Option('—',''));
    for (let n = 1; n <= (end === 'USB' ? 2 : 4); n++) select.append(new Option((end === 'USB' ? 'USB ' : 'Port ') + n, String(n)));
    select.onchange = () => {
      activeEnd = null;
      sim.connectEcal(end, select.value ? Number(select.value) : null);
      changed();
    };
    row.append(title,select);
    selectors.set(end,select);
    connections.append(row);
  }
  const label = (zh,en) => language() === 'en' ? en : zh;

  function measurement() {
    const c=sim.channel, trace=sim.trace, limit=traceLimit(trace,c);
    const id=trace.sampleParameter&&trace.sampleParameter!==trace.parameter ? trace.parameter+' ('+trace.sampleParameter+' captured)' : trace.parameter;
    status.textContent=sim.powered?'Ch '+(sim.channelIndex+1)+' Tr '+(c.traceIndex+1)+' '+id+' / '+trace.format+(trace.conversion.enabled?' / '+trace.conversion.mode:'')+(trace.transform.enabled?' / '+trace.transform.type:'')+(trace.gate.enabled?' / Gate '+trace.gate.type:''):'Standby';
    const configuredPoints=c.sweepType==='Segment'?c.segments.filter(segment=>segment.on).reduce((count,row)=>count+row.points,0):c.points;
    readout.textContent=sim.powered?configuredPoints+' pts · '+(sim.rfOut?(c.coupled?c.power:c.portPower[Number(trace.parameter[2])-1])+' dBm':'RF OFF')
      +(sim.triggerEvent==='On Point'&&sim.source!=='Internal'?' ['+trace.samples.length+' acquired]':'')+' · IF '+engineering(c.ifbw)+' · '+c.sweepType+' · '+sim.source+'/'+c.mode+' · '+calibrationFlag(c,trace)
      +(c.averaging?' · Avg '+c.avgCount+'/'+c.avgFactor:'')+(limit?' · '+(limit.passed?'PASS':'FAIL'): ''):'';
    marker.textContent=sim.powered?markerReadout(trace,c):'';
    if (sim.updateDisplay || !sim.powered)drawTrace(plot,sim);
  }
  function render() {
    measurement();
    root.classList.toggle('standby',!sim.powered);
    menu.hidden = !sim.powered || !sim.shownMenu;
    entry.hidden = !sim.powered || !sim.entry;
    notice.textContent = sim.powered && messages[sim.message] ? label(...messages[sim.message]) : '';
    const titleChanged=menuTitle.textContent!==sim.menu;
    const focused=document.activeElement?.dataset.softkey;
    options.replaceChildren();
    menuTitle.textContent=sim.menu;
    if(titleChanged)menu.scrollTop=0;
    doc.href=helpUrl(sim.menu,sim.parents);
    dut.value=sim.dut;
    if(sim.verification?.id==='cable')dut.options[0].text=label('待验收线缆','Cable under test');
    if (sim.powered && sim.shownMenu) {
      sim.options.forEach((option,index)=>{
        const button = text('button', option.label);
        button.type='button';
        button.dataset.softkey = option.label;
        button.classList.toggle('checked',option.checked);
        button.classList.toggle('highlighted',index === sim.focusIndex);
        button.onclick=()=> {sim.choose(option.label); changed();};
        options.append(button);
        if(!titleChanged&&focused===option.label)button.focus({preventScroll:true});
        if(index===sim.focusIndex)button.scrollIntoView({block:'nearest'});
      });
    }
    if (sim.entry) {
      entry.querySelector('label').textContent = sim.entry.name;
      entry.querySelector('span').textContent = sim.entry.scaling;
      entryText.value = sim.entry.text;
    }
    for (const [end,select] of selectors) {
      select.options[0].text = label('未连接','Disconnected');
      select.value = sim.ecal[end] ?? '';
    }
    onWiring(sim.ecal);
  }

  function download(url, name) {
    const link = document.createElement('a');
    link.href=url;
    link.download=name;
    link.click();
  }

  function changed() {
    const event = sim.event;
    sim.event = null;
    render();
    if (event === 'help') onHelp();
    if (event === 'segments' || event === 'limits') openSimulationTable({sim,type:event,language:language(),closed:render});
    if (event === 'macro') {
      clearTimeout(pendingMacro);
      pendingMacro=setTimeout(()=>{
        if(sim.macroStatus!=='running')return;
        sim.macroStatus='';sim.loadExample();sim.message='';
        render();
      },650);
    }
    if (event === 'beep') {
      const ctx=new AudioContext(), tone=ctx.createOscillator(), gain=ctx.createGain();
      gain.gain.value=.06;tone.frequency.value=820;tone.connect(gain).connect(ctx.destination);
      tone.onended=()=>ctx.close();tone.start();tone.stop(ctx.currentTime+.17);
    }
    if (event?.startsWith('snp:')) {
      const count=Number(event.at(-1)), data=sim.exportSnP(count);
      if(data)downloadText(data,'E5071C-simulated.s'+count+'p','text/plain');
      else {sim.message='rfOnly';render();}
    }
    if (event === 'capture') download(plot.toDataURL(),'E5071C-simulated-plot.png');
    if (event === 'csv') {
      const axis={Hz:'frequency_hz',s:'time_s',dBm:'power_dbm'}[displayAxis(sim.trace)]??'stimulus';
      const data=processedSamples(sim.trace,sim.channel);
      const values=formatValues(data,sim.trace.format,formatSettings(sim.trace));
      const csv=[axis+',log_magnitude_db,phase_deg,formatted_'+sim.trace.format.replaceAll(' ','_'),
        ...data.map((row,index)=>[...row,values[index]].join(','))].join('\n');
      downloadText(csv,'E5071C-simulated-trace.csv','text/csv');
    }
  }

  function downloadText(text,name,type) {
    const url=URL.createObjectURL(new Blob([text],{type}));
    download(url,name);
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  setInterval(()=>{
    if(root.hidden||!sim.powered||sim.source!=='Internal'||document.querySelector('dialog[open]'))return;
    const now=performance.now(), c=sim.channel;
    const delay=Math.max(280,1000*(c.time+c.delay));
    if(now-lastSweep<delay)return;
    lastSweep=now;
    if(sim.tick())measurement();
  },100);

  function press(key) {
    sim.press(key);
    changed();
  }

  for (const [id,name] of [
    ['meas','Meas'],['format','Format'],['center','Center'],['span','Span'],['sweep-setup','Sweep Setup'],
    ['cal','Cal'],['marker','Marker'],['marker-search','Marker Search'],['trigger','Trigger'],
    ['analysis','Analysis'],['preset','Preset'],['macro-setup','Macro Setup'],['macro-run','Macro Run'],['standby','Standby']
  ]) {
    const key = text('button',name);
    key.type='button';
    key.dataset.simKey=id;
    key.onclick=()=>press(id);
    quick.append(key);
  }

  entryText.oninput = () => { if (sim.entry) {sim.input(entryText.value); sim.entry.replace = false;} };
  entryText.onkeydown = event => {
    if (event.key === 'Escape') press('entry-off');
    if (event.key === 'Enter') {event.preventDefault();press('enter');}
  };
  entry.querySelector('button').onclick=()=>press('enter');
  root.querySelector('#sim-close').onclick=onExit;
  root.querySelector('#sim-external').onclick=()=>press('external-pulse');
  root.querySelector('#sim-external-positive').onclick=()=>press('external-positive');
  root.querySelector('#sim-bus').onclick=()=>press('bus-pulse');

  function pressFromKeyboard(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName) || document.querySelector('.sim-table-dialog[open]')) return;
    if (event.target.tagName === 'BUTTON' && event.key === 'Enter') return;
    const code = {
      enter:'enter',escape:'entry-off',arrowleft:'nav-left',arrowright:'nav-right',arrowup:'nav-up',
      arrowdown:'nav-down',g:'g-n',m:'m-u',k:'k-m','.':'decimal','-':'sign',backspace:'sign'
    }[event.key.toLowerCase()] ?? (/^[0-9]$/.test(event.key) ? event.key : null);
    if (code) {event.preventDefault();press(code);}
  }
  function pickConnector(id) {
    const ends = {'ecal-usb':'USB','ecal-a':'A','ecal-b':'B'};
    if (id === 'ecal' || ends[id]) {
      ecalDetails.open = true;
      if (ends[id]) {
        activeEnd=ends[id];
        sim.message='ecalSelect';
        render();
      }
      return true;
    }
    if (!activeEnd) return false;
    const match = id.match(/^front-(usb|rf)-(\d)$/);
    if (!match || ((activeEnd === 'USB') !== (match[1] === 'usb'))) return false;
    sim.connectEcal(activeEnd, Number(match[2]));
    activeEnd=null;
    changed();
    return true;
  }
  return {
    press, render, pressFromKeyboard, pickConnector,
    setupVerification(attempt){
      sim.setupVerification(attempt);
      example.hidden=true;
      if(attempt.id==='cable')dut.replaceChildren(new Option(label('待验收线缆','Cable under test'),'Cable under test'));
      else for(const option of [...dut.options])if(!['Thru','Band-pass filter'].includes(option.value))option.remove();
      render();
    },
    updateVerification({connected}){
      if(sim.verification?.id!=='cable')return;
      sim.verificationCableConnected=Boolean(connected);
      sim.setDut('Cable under test');
      render();
    },
    verificationSnapshot(){
      const {trace}=sim;
      const read=trace.verificationRead;
      if(!read||!sim.powered||!trace.samples.length)return null;
      const captured=trace.samples.filter(point=>point[0]>=900e6&&point[0]<=1e9&&Number.isFinite(point[1]));
      const closest=captured.reduce((best,point)=>!best||Math.abs(point[0]-vnaCenter)<Math.abs(best[0]-vnaCenter)?point:best,null);
      const levels=captured.map(point=>point[1]);
      const bounds=[900e6,...captured.map(point=>point[0]),1e9];
      const dense=bounds.every((frequency,index)=>index===0||frequency-bounds[index-1]<=2e6+1);
      const {extensions,fixture,systemZ}=sim.channel;
      const format=trace.transform.enabled||trace.gate.enabled||trace.conversion.enabled||trace.dataView!=='Data'||
        trace.dataMath!=='OFF'||trace.smoothing||extensions.enabled||(fixture.enabled&&fixture.portZEnabled)||systemZ!==50
        ?'Processed':trace.format;
      const complete=trace.samples[0][0]<=read.start+1&&trace.samples.at(-1)[0]>=read.stop-1;
      return {...read,format,connected:read.connected&&complete,marker:trace.marker,
        value:closest&&Math.abs(closest[0]-vnaCenter)<=1e6?closest[1]:null,
        ripple:levels.length?Math.max(...levels)-Math.min(...levels):null,
        min:levels.length?Math.min(...levels):null,max:levels.length?Math.max(...levels):null,dense};
    }
  };
}




