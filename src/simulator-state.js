import { frequencyLimits, sweepTypes, samplesFor, referenceAxis, calibrationSettings, calibrationFlag, coversFrequencyRange, portPairs, ports, emptySegment, validSegments } from './ena-sweep.js';
import { vnaNetworkResponse } from './verification/vna-network.js';
import { formatValues } from './ena-trace.js';
import { newExtensionPort } from './ena-port-extension.js';
import { minimumGateSpan } from './ena-gate.js';
import { conversionModes } from './ena-conversion.js';
import { correctedSamples, displayAxis, formatSettings, processedSamples } from './ena-processing.js';
import { saveTypes, writeSlot, readSlot } from './ena-storage.js';
const parameters = Array.from({length: 16}, (_, i) => 'S' + (1 + i % 4) + (1 + Math.floor(i / 4)));
const formats = ['Log Mag','Phase','Group Delay','Lin Mag','SWR','Real','Imaginary','Expand Phase','Positive Phase'];
const smithFormats = ['Lin / Phase','Log / Phase','Real / Imag','R + jX','G + jB'];
const reflectionStandards = selected => selected.flatMap(port=>['Open','Short','Load'].map(name=>'Port '+port+' '+name));
const pairsIn = selected => portPairs.filter(pair=>pair.every(port=>selected.includes(port)));
const transmissionStandards = selected => pairsIn(selected).map(pair=>'Port '+pair.join('-')+' Thru');
const stateSlots = Array.from({length:8},(_,i)=>'State0'+(i+1));
const units = {'g-n': 1e9, 'm-u': 1e6, 'k-m': 1e3, x1: 1, enter: 1};
const views = {
  meas: 'Meas', format: 'Format', 'sweep-setup': 'Sweep Setup', trigger: 'Trigger',
  cal: 'Cal', marker: 'Marker', 'marker-search': 'Marker Search', 'marker-fctn': 'Marker Fctn',
  scale: 'Scale', avg: 'Average', display: 'Display', preset: 'Preset', 'save-recall': 'Save/Recall',
  system: 'System', analysis: 'Analysis', help: 'Help'
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function verificationCorrection(channel,attempt){
  const set=channel.corrected&&channel.availableCal&&channel.calibrationSets.find(item=>
    [1,2].every(port=>item.ports.includes(port)));
  return set?.verificationCable?'recalibrated':set&&attempt.id==='vna'?'stale':'raw';
}

const networkDut=sim=>sim.verification?.sample??sim.dut;
const networkConnected=sim=>sim.verification?.id!=='cable'||sim.verificationCableConnected;

export function responseAt(frequency, parameter) {
  const detuning = (frequency - 947.5e6) / 32e6;
  const reflection = parameter[1] === parameter[2];
  const attenuation = Math.min(85, 10 * Math.log10(1 + Math.abs(detuning) ** 6));
  const ripple = Math.sin(frequency / 4e6) * 0.11;
  const amplitude = reflection ? -2 - 21 / (1 + detuning ** 4) + ripple
    : -1.4 - attenuation + ripple - (parameter === 'S21' || parameter === 'S12' ? 0 : 11);
  const phase = -3 * Math.atan(detuning) + (reflection ? 1.25 : 0);
  return [amplitude, ((phase * 180 / Math.PI + 540) % 360) - 180];
}

function channel() {
  return {
    start: frequencyLimits[0], stop: frequencyLimits[1], power: 0, points: 201, ifbw: 70000, averaging: false,
    coupled:true, portPower:[0,0,0,0], slope:0, slopeOn:false, sweepType:'Linear Freq',
    cw:947.5e6, powerStart:-30, powerStop:0, mode:'Continuous', generation:'Stepped', time:0, delay:0,
    segments:[{...emptySegment}], segmentPower:false, segmentIFBW:false, segmentView:'Freq Base',
    avgFactor:16, avgCount:0, systemZ:50, velocityFactor:.66,
    extensions:{enabled:false,ports:ports.map(()=>newExtensionPort())},
    fixture:{enabled:false,portZEnabled:false,portZ:[50,50,50,50]}, traceCount:1, pointIndex:0, traceLayout:'Overlay', divisions:10, graticule:true,
    corrected: false, correctedPorts: null, calibrationSettings:null, calibrationSets:[], availableCal: false, calKit:'85033E', traceIndex: 0,
    traces: Array.from({length:16},()=>({
      parameter:'S11', format:'Log Mag', marker:null, activeMarker:0, markers:Array(10).fill(null), bandwidth:false, bandwidthLevel:-3,
      refMarkerMode:false, samples:[], scale:null, refValue:null, refPosition:5, electricalDelay:0, phaseOffset:0,
      smoothing:false, aperturePercent:1.5,
      transform:{enabled:false,type:'Bandpass',window:'Normal',beta:null,start:null,stop:null}, gate:{enabled:false,type:'Bandpass',shape:'Normal',start:-1e-9,stop:1e-9}, conversion:{enabled:false,mode:'Z:Reflection'},
      memory:[], dataMath:'OFF', dataView:'Data',
      limitEnabled:false, limitVisible:false, limits:[], target:-3
    }))
  };
}

export function createAnalyzer() {
  const sim = {
    channels: Array.from({length: 4}, channel), channelIndex: 0, channelCount:1, source:'Internal', scope:'All Channel', sweeps:0,
    rfOut:true, externalEdge:'Negative Edge', triggerEvent:'On Sweep',pointChannelCursor:0, extensionPort:1, averageTrigger:false, saveType:'State Only', slots:{}, autoTriggerSource:true,
    invert:false, frequencies:true, updateDisplay:true, dut:'Band-pass filter', macroStatus:'', macroLoaded:false, ecalAssistant:null,
    powered: true, shownMenu: true, wide: false, channelMax:false, menu: 'Meas', parents: [], focusIndex: -1,
    entry: null, message: '', ecal: {USB:null,A:null,B:null}, calibration: new Set(), calibrationPorts: null, slot: null, event: null,
    get channel() { return this.channels[this.channelIndex]; },
    get trace() { return this.channel.traces[this.channel.traceIndex]; },
    get options() { return menuOptions(this); },
    get axis() {return referenceAxis(this.channel);},
    editTable(type, rows) {
      if (type==='segments' && !validSegments(rows)) {this.message='invalidSegments';return false;}
      if (type==='segments') this.channel.segments=rows;
      else if (rows.every(row=>[row.x1,row.x2,row.y1,row.y2].every(Number.isFinite) && row.x1<=row.x2)) this.trace.limits=rows;
      else {this.message='invalid';return false;}
      this.message='';
      refresh(this);
      return true;
    },
    setDut(dut) {this.dut=dut;refresh(this);},
    setupVerification(attempt={id:'vna'}) {
      this.loadExample();
      if(attempt.id==='vna')finishCal(this,[1,2],'');
      else this.dut='Cable under test';
      this.verification=attempt;
      this.verificationCableConnected=false;
      go(this,'Meas',false);
      capture(this);
    },
    loadExample() {
      Object.assign(this.channel,{start:847.5e6,stop:1047.5e6,ifbw:10000,power:-10,points:401,sweepType:'Linear Freq',mode:'Continuous',traceCount:1,traceIndex:0});
      this.dut=this.verification?.id==='cable'?'Cable under test':'Band-pass filter';
      this.source='Internal';this.rfOut=true;this.trace.parameter='S21';this.trace.format='Log Mag';
      this.channel.availableCal=false;this.channel.corrected=false;this.channel.correctedPorts=null;this.channel.calibrationSets=[];
      refresh(this);
    },
    exportSnP(count) {
      if(this.axis!=='Hz')return null;
      const grid=samplesFor(this.channel,1,true);
      const ordered=count===2?['S11','S21','S12','S22']:Array.from({length:count*count},(_,i)=>'S'+(1+Math.floor(i/count))+(1+i%count));
      const mode=this.verification?verificationCorrection(this.channel,this.verification):null;
      const subject=networkDut(this);
      if(mode&&(count!==2||!this.rfOut||!networkConnected(this)||grid.some(point=>!vnaNetworkResponse(subject,'S21',point.f,mode))))return null;
      const records=grid.flatMap(point=>{
        const values=ordered.map(parameter=>mode?vnaNetworkResponse(subject,parameter,point.f,mode):dutResponse(point.f,parameter,this.dut));
        if(count<=2)return [[point.x,...values.flat()].join(' ')];
        return Array.from({length:count},(_,row)=>[...(row===0?[point.x]:[]),...values.slice(row*count,(row+1)*count).flat()].join(' '));
      });
      return ['! E5071C training data: '+this.dut,'# Hz S DB R 50',...records].join('\n');
    },
    tick() {
      if (!this.powered || this.source!=='Internal') return false;
      const pending=triggerChannels(this);
      if (!pending.length) return false;
      for(const channel of pending) {
        capture(this,channel);
        if(channel.mode==='Single') channel.mode='Hold';
      }
      return true;
    },
    choose(name) {
      const option = this.options.find(item => item.label === name);
      if (!this.powered || !option) return;
      this.message = '';
      option.run();
    },
    connectEcal(end, port) {
      if (!['USB','A','B'].includes(end)) return;
      if (port !== null && !(Number.isInteger(port) && port >= 1 && port <= (end === 'USB' ? 2 : 4))) return;
      if (end !== 'USB' && port !== null && port === this.ecal[end === 'A' ? 'B' : 'A']) {
        this.message = 'ecalDuplicate';
        return;
      }
      this.ecal[end] = port;
      this.message = '';
    },
    input(value) { if (this.entry) this.entry.text = value; },
    press(key) { press(this, key); }
  };
  capture(sim);
  return sim;
}

function dutResponse(frequency, parameter, dut) {
  if (dut==='Band-pass filter') return responseAt(frequency,parameter);
  const reflective=parameter[1]===parameter[2];
  if (dut==='Thru') return reflective ? [-38,25] : (parameter==='S21'||parameter==='S12') ? [-0.12,-frequency/5e7] : [-95,0];
  if (dut==='Cable (Open)') return reflective ? [-.35,-360*frequency*2.4e-9] : [-110,0];
  if (dut==='Open') return reflective ? [-0.02,-frequency/1e8] : [-110,0];
  if (dut==='Short') return reflective ? [-0.03,180-frequency/1e8] : [-110,0];
  return reflective ? [-49,30] : [-110,0];
}

function capture(sim, target=sim.channel, lastPoint=null) {
  const {corrected,traces,traceCount,averaging,avgFactor}=target;
  if (lastPoint===null || lastPoint===0)target.avgCount=averaging ? Math.min(avgFactor,target.avgCount+1) : 0;
  for (const trace of traces.slice(0,traceCount)) {
    const points=samplesFor(target,Number(trace.parameter[2]),sim.rfOut);
    trace.axis=referenceAxis(target);
    trace.rfFrequency=trace.axis==='dBm'?target.cw:target.start;
    trace.sampleParameter=trace.parameter;
    const mode=sim.verification?verificationCorrection(target,sim.verification):null;
    const subject=networkDut(sim);
    const connected=networkConnected(sim);
    const applies=corrected&&target.availableCal&&target.calibrationSets.some(set=>Array.from(trace.parameter.slice(1)).every(port=>set.ports.includes(Number(port))));
    const sample=({x,f,power,ifbw},i)=>{
      const response=mode?vnaNetworkResponse(subject,trace.parameter,f,mode):dutResponse(f,trace.parameter,sim.dut);
      if(!response||!connected)return [x,NaN,NaN];
      const [db,phase]=response;
      const noise=Math.sin(i*2.399+target.avgCount*.51)*Math.sqrt(ifbw/10000)*.14/Math.sqrt(Math.max(1,target.avgCount));
      const error=mode||applies ? 0 : Math.sin(i*.076)*.32;
      const floor=Math.min(-14,-104-power)+noise;
      const result=sim.rfOut ? Math.max(db+noise+error,floor) : -110+noise;
      return [x,result,phase];
    };
    if(lastPoint===null)trace.samples=points.map(sample);
    else {
      if(lastPoint===0)trace.samples=[];
      trace.samples.push(sample(points[lastPoint],lastPoint));
    }
    if(sim.verification){
      trace.verificationRead={dut:sim.dut,parameter:trace.parameter,start:points[0]?.f,stop:points.at(-1)?.f,
        ifbw:target.ifbw,power:target.coupled?target.power:target.portPower[Number(trace.parameter[2])-1],points:points.length,
        fresh:mode==='recalibrated',connected:connected&&sim.rfOut&&trace.axis==='Hz',corrected:mode!=='raw'&&calibrationFlag(target,trace)==='Cor',
        coverage:coversFrequencyRange(target,900e6,1e9),ecalRemoved:sim.ecal.A===null&&sim.ecal.B===null};
    }
  }
}

function refresh(sim) {
  if (sim.channel.mode==='Continuous' && sim.source==='Internal') capture(sim);
}

function triggerChannels(sim) {
  const visible=sim.scope==='Active Channel' ? [sim.channel] : sim.channels.slice(0,sim.channelCount);
  return visible.filter(channel=>channel.mode!=='Hold');
}

function setMarker(trace,value) {
  trace.marker=value;
  trace.markers[trace.activeMarker]=value;
}

function finishCal(sim, selected, message) {
  const c=sim.channel;
  c.corrected=c.availableCal=true;
  c.correctedPorts=selected;
  c.calibrationSettings=calibrationSettings(c);
  c.calibrationSets=c.calibrationSets.filter(set=>!set.ports.some(port=>selected.includes(port)));
  const set={ports:selected,settings:c.calibrationSettings};
  if(sim.verification&&message==='ecalDone')set.verificationCable=true;
  c.calibrationSets.push(set);
  refresh(sim);
  go(sim,'Cal',false);
  sim.message=message;
}

function go(sim, menu, child = true) {
  sim.parents = child ? [...sim.parents, sim.menu] : [];
  sim.menu = menu;
  sim.focusIndex = -1;
  sim.entry = null;
  sim.shownMenu = true;
}

function back(sim) {
  if (sim.parents.length) {
    sim.menu = sim.parents.pop();
    sim.focusIndex = -1;
  }
}

function tune(sim, name) {
  const {start, stop} = sim.channel;
  const {channel:c,trace}=sim;
  const axis=displayAxis(trace);
  const values = {Start:c.sweepType==='Power Sweep'?c.powerStart:start, Stop:c.sweepType==='Power Sweep'?c.powerStop:stop,
    Center:c.sweepType==='Power Sweep'?(c.powerStart+c.powerStop)/2:(start+stop)/2, Span:c.sweepType==='Power Sweep'?c.powerStop-c.powerStart:stop-start, Points:c.points, Power:c.power, 'IF Bandwidth':c.ifbw, 'Marker Frequency':trace.marker,
    'Bandwidth Value':trace.bandwidthLevel, 'Scale/Div':trace.scale??10,'Sweep Time':c.time,'Sweep Delay':c.delay,
    'CW Freq':c.cw,Slope:c.slope,'Avg Factor':c.avgFactor,'Smo Aperture':trace.aperturePercent,
    Divisions:c.divisions,'Reference Value':trace.refValue??0,'Reference Position':trace.refPosition,
    'Electrical Delay':trace.electricalDelay,'Phase Offset':trace.phaseOffset,'Target Value':trace.target};
  for(const port of ports)values['Port '+port+' Power']=c.portPower[port-1];
  const scaling = name==='Marker Frequency' ? axis
    : ['Start','Stop','Center','Span'].includes(name) && c.sweepType==='Power Sweep' ? 'dBm'
    : ['Start','Stop','Center','Span','CW Freq','IF Bandwidth'].includes(name) ? 'Hz'
    : name.includes('Power') ? 'dBm' : ['Sweep Time','Sweep Delay','Electrical Delay'].includes(name) ? 's'
    : name==='Bandwidth Value' ? 'dB' : name==='Phase Offset' ? '°' : name==='Smo Aperture' ? '%' : '';
  const extension = c.extensions.ports[sim.extensionPort-1];
  const period=(c.points-1)/(c.stop-c.start);
  const transformStart=trace.transform.start??-period/2, transformStop=trace.transform.stop??period/2;
  const extFields={'Coax. Extension':'coax',Waveguide:'waveguide','Cutoff Frequency':'cutoff','Loss 1':'loss1','Loss 2':'loss2',Freq1:'freq1',Freq2:'freq2','Loss at DC':'dcLoss'};
  for(const [label,key] of Object.entries(extFields))values[label]=extension[key];
  for(const port of ports)values['Port '+port+' Z0']=c.fixture.portZ[port-1];
  Object.assign(values,{'Set Z0':c.systemZ,'Velocity Factor':c.velocityFactor,
    'Gate Start':trace.gate.start,'Gate Stop':trace.gate.stop,'Gate Center':(trace.gate.start+trace.gate.stop)/2,'Gate Span':trace.gate.stop-trace.gate.start,
    'Time Start':transformStart,'Time Stop':transformStop,'Time Center':(transformStart+transformStop)/2,'Time Span':transformStop-transformStart,
    'Kaiser Beta':trace.transform.beta??(trace.transform.window==='Minimum'?0:trace.transform.window==='Normal'?6:13)});
  const extraUnits={'Coax. Extension':'s',Waveguide:'s','Time Start':'s','Time Stop':'s','Time Center':'s','Time Span':'s','Gate Start':'s','Gate Stop':'s','Gate Center':'s','Gate Span':'s',
    'Cutoff Frequency':'Hz',Freq1:'Hz',Freq2:'Hz','Loss 1':'dB','Loss 2':'dB','Loss at DC':'dB','Set Z0':'Ω'};
  const value = values[name];
  const finalUnit=extraUnits[name]??(name.endsWith('Z0')?'Ω':scaling);
  sim.entry = {name, scaling:finalUnit, value, text: String(value ?? ''), replace: true};
}

function apply(sim, factor) {
  const {entry, channel:c, trace} = sim;
  if (!entry) return;
  const value = Number(entry.text) * factor;
  const center = (c.start+c.stop)/2, span=c.stop-c.start;
  let {start,stop}=c;
  const axis=displayAxis(trace);
  const samples=displaySamples(trace,c);
  const limits={Points:[2,1601],Power:[-85,10],'IF Bandwidth':[10,1.5e6],
    'Marker Frequency':[samples[0]?.[0]??c.start,samples.at(-1)?.[0]??c.stop], 'Bandwidth Value':[-80,-0.01],
    'Scale/Div':[1e-15,1e8], 'CW Freq':frequencyLimits, 'Sweep Time':[0,1000], 'Sweep Delay':[0,1000],
    Slope:[-100,100], 'Avg Factor':[1,999], 'Smo Aperture':[0.05,25], Divisions:[4,20],
    'Reference Position':[0,c.divisions], 'Electrical Delay':[-1000,1000], 'Phase Offset':[-3600,3600],
    'Coax. Extension':[-1,1],Waveguide:[-1,1],'Cutoff Frequency':[0,20e9],Freq1:frequencyLimits,Freq2:frequencyLimits,
    'Loss 1':[0,100],'Loss 2':[0,100],'Loss at DC':[0,100],'Set Z0':[1,1000],'Velocity Factor':[0.01,1],'Kaiser Beta':[0,13]};
  const name=entry.name;
  const isPowerRange=c.sweepType==='Power Sweep'&&['Start','Stop','Center','Span'].includes(name);
  let {powerStart,powerStop}=c;
  if(isPowerRange) {
    if(name==='Start')powerStart=value;
    if(name==='Stop')powerStop=value;
    if(name==='Center') {
      const half=Math.min((powerStop-powerStart)/2,value+85,10-value);
      powerStart=value-half; powerStop=value+half;
    }
    if(name==='Span') {
      const mid=(powerStart+powerStop)/2;
      powerStart=mid-value/2; powerStop=mid+value/2;
    }
  }
  const portPower=name.match(/^Port ([1-4]) Power$/);
  const portZ=name.match(/^Port ([1-4]) Z0$/);
  if (!isPowerRange && name==='Start') start=value;
  if (!isPowerRange && name==='Stop') stop=value;
  if (!isPowerRange && name==='Center' && value>=frequencyLimits[0] && value<=frequencyLimits[1]) {
    const half=Math.min(span/2,value-frequencyLimits[0],frequencyLimits[1]-value);
    start=value-half;stop=value+half;
  }
  if (!isPowerRange && name==='Span') {start=center-value/2;stop=center+value/2;}
  const limit=limits[name]??(portZ?[1,1000]:portPower||isPowerRange ? (name==='Span'?[0,95]:[-85,10]) : name==='Center'?frequencyLimits:null);
  const integer=['Points','Avg Factor','Divisions'].includes(name);
  if (!entry.text.trim() || !Number.isFinite(value) || (limit&&(value<limit[0]||value>limit[1]))
    || start<frequencyLimits[0] || stop>frequencyLimits[1] || start>stop || (integer&&!Number.isInteger(value))
    || (isPowerRange&&(powerStart<-85||powerStop>10||powerStart>=powerStop))) {
    sim.message='invalid';return;
  }
  if(name.startsWith('Time ')||name.startsWith('Gate ')) {
    const transform=name.startsWith('Gate ')?trace.gate:trace.transform;
    const field=name.split(' ')[1];
    const period=(c.points-1)/(c.stop-c.start);
    let first=transform.start??-period/2,last=transform.stop??period/2;
    const center=(first+last)/2,span=last-first;
    if(field==='Start')first=value;
    if(field==='Stop')last=value;
    if(field==='Center'){first=value-span/2;last=value+span/2;}
    if(field==='Span'){first=center-value/2;last=center+value/2;}
    if(!Number.isFinite(period)||first>=last||first < -period||last>period){sim.message='invalid';return;}
    if(name.startsWith('Gate ')&&transform.enabled&&last-first<minimumGateSpan(transform.shape,c.stop-c.start)){sim.message='gateRange';return;}
    transform.start=first;transform.stop=last;
  }
  c.start=start;c.stop=stop;
  if(c.start===c.stop)for(const item of c.traces){item.transform.enabled=false;item.gate.enabled=false;}
  if (isPowerRange){c.powerStart=powerStart;c.powerStop=powerStop;}
  if (portPower)c.portPower[Number(portPower[1])-1]=value;
  if (portZ)c.fixture.portZ[Number(portZ[1])-1]=value;
  const extensionFields={'Coax. Extension':'coax',Waveguide:'waveguide','Cutoff Frequency':'cutoff',
    'Loss 1':'loss1','Loss 2':'loss2',Freq1:'freq1',Freq2:'freq2','Loss at DC':'dcLoss'};
  if(extensionFields[name])c.extensions.ports[sim.extensionPort-1][extensionFields[name]]=value;
  if(name==='Kaiser Beta')trace.transform.beta=value;
  const channelFields={Points:'points',Power:'power','IF Bandwidth':'ifbw','CW Freq':'cw','Sweep Time':'time',
    'Sweep Delay':'delay',Slope:'slope','Avg Factor':'avgFactor',Divisions:'divisions','Set Z0':'systemZ','Velocity Factor':'velocityFactor'};
  const traceFields={'Bandwidth Value':'bandwidthLevel','Scale/Div':'scale','Smo Aperture':'aperturePercent','Reference Value':'refValue',
    'Reference Position':'refPosition','Electrical Delay':'electricalDelay','Phase Offset':'phaseOffset','Target Value':'target'};
  if (channelFields[name])c[channelFields[name]]=value;
  if (traceFields[name])trace[traceFields[name]]=value;
  if (name==='Marker Frequency')setMarker(trace,value);
  if (axis==='Hz' && (name==='Start'||name==='Stop'||name==='Span'||name==='Center') && start!==stop) {
    trace.markers=trace.markers.map(marker=>marker===null?null:clamp(marker,start,stop));
    trace.marker=trace.markers[trace.activeMarker];
  }
  sim.entry = null;
  refresh(sim);
}

function trigger(sim, source) {
  const channels=triggerChannels(sim);
  if (source!==sim.source||!channels.length) {
    sim.message=!channels.length?'hold':'waiting';
    return;
  }
  if(sim.triggerEvent==='On Point'&&source!=='Internal') {
    const channel=channels.find(item=>sim.channels.indexOf(item)>=sim.pointChannelCursor)??channels[0];
    const count=samplesFor(channel,1,true).length;
    channel.pointIndex=Math.min(channel.pointIndex,count-1);
    capture(sim,channel,channel.pointIndex++);
    if(channel.pointIndex===count) {
      channel.pointIndex=0;sim.sweeps+=1;
      sim.pointChannelCursor=(sim.channels.indexOf(channel)+1)%sim.channelCount;
      if(channel.mode==='Single')channel.mode='Hold';
      sim.message='swept';
    } else sim.message='point';
    return;
  }
  for(const channel of channels) {
    if(sim.averageTrigger&&channel.averaging)channel.avgCount=0;
    capture(sim,channel);
    if(sim.averageTrigger&&channel.averaging)while(channel.avgCount<channel.avgFactor)capture(sim,channel);
    if(channel.mode==='Single')channel.mode='Hold';
  }
  sim.sweeps+=1;
  sim.message='swept';
}

function findMarker(sim, kind) {
  const trace=sim.trace;
  const samples=displaySamples(trace,sim.channel);
  if(!samples.length)return;
  const values=formatValues(samples,trace.format,formatSettings(trace));
  const compare=kind==='Max' ? (a,b)=>a>b : kind==='Min' ? (a,b)=>a<b : (a,b)=>Math.abs(a-trace.target)<Math.abs(b-trace.target);
  let best=0;
  for(let index=1;index<values.length;index++)if(compare(values[index],values[best]))best=index;
  setMarker(trace,samples[best][0]);
}

export function displaySamples(trace,channel) {
  return processedSamples(trace,channel);
}

function selectMarker(sim,index) {
  const trace=sim.trace, samples=displaySamples(trace,sim.channel);
  trace.activeMarker=index;
  setMarker(trace,trace.markers[index]??(samples.length?(samples[0][0]+samples.at(-1)[0])/2:(sim.channel.start+sim.channel.stop)/2));
  tune(sim,'Marker Frequency');
}

function menuOptions(sim) {
  const {channel:c, trace} = sim;
  const edit = name => [name, () => tune(sim,name)];
  const open = name => [name, () => go(sim,name)];
  const standard = name => [name, () => {
    if (sim.calibrationPorts?.channel !== sim.channelIndex) {sim.message='needsCal';return;}
    sim.calibration.add(name); sim.message='standard';
  }, sim.calibration.has(name)];
  const toggle=(name,object,key,after=()=>{})=>[name,()=>{object[key]=!object[key];after();},object[key]];
  const select=(labels,object,key,after=()=>{})=>labels.map(value=>[value,()=>{object[key]=value;after();},object[key]===value]);
  const beginMechanical=selected=>{
    sim.calibration.clear();
    sim.calibrationPorts={channel:sim.channelIndex,selected,signature:JSON.stringify(calibrationSettings(c))};
    back(sim); 
  };
  const clearMarkers=()=>{ trace.markers.fill(null);trace.marker=null;trace.bandwidth=false;sim.entry=null; };
  let rows = [];
  switch (sim.menu) {
    case 'Meas':
      rows = [...parameters.slice(0,4).map(parameter => [parameter, () => {trace.parameter = parameter; refresh(sim);}, trace.parameter === parameter]), open('More S-Parameters')];
      break;
    case 'More S-Parameters':
      rows = parameters.slice(4).map(parameter => [parameter, () => {trace.parameter = parameter; refresh(sim);}, trace.parameter === parameter]);
      break;
    case 'Format':
      rows = [...select(formats,trace,'format',()=>{trace.scale=null;trace.refValue=null;}),open('Smith'),open('Polar')];
      break;
    case 'Smith':
    case 'Polar':
      rows = (sim.menu==='Smith'?smithFormats:smithFormats.slice(0,3)).map(format=>{
        const full=sim.menu+' - '+format;
        return [format,()=>{trace.format=full;trace.scale=null;trace.refValue=null;},trace.format===full];
      });
      break;
    case 'Stimulus':
      rows = ['Start','Stop','Center','Span'].map(edit); break;
    case 'Sweep Setup':
      rows=[open('Power'),edit('Sweep Time'),edit('Sweep Delay'),open('Sweep Mode'),edit('Points'),open('Sweep Type'),
        ['Edit Segment Table',()=>{sim.event='segments';}], open('Segment Display')];
      break;
    case 'Power':
      rows=[edit('Power'),toggle('Port Couple',c,'coupled',()=>refresh(sim)),open('Port Power'),edit('Slope'),
        toggle('Slope ON/OFF',c,'slopeOn',()=>refresh(sim)),edit('CW Freq'),toggle('RF Out',sim,'rfOut',()=>refresh(sim))];
      break;
    case 'Port Power':
      rows=ports.map(port=>edit('Port '+port+' Power'));
      break;
    case 'Sweep Type': rows=select(sweepTypes,c,'sweepType',()=>{trace.markers.fill(null);trace.marker=null;if(c.sweepType!=='Linear Freq')for(const item of c.traces){item.transform.enabled=false;item.gate.enabled=false;}refresh(sim);}); break;
    case 'Sweep Mode': rows=select(['Stepped','Swept'],c,'generation'); break;
    case 'Segment Display': rows=select(['Freq Base','Order Base'],c,'segmentView'); break;
    case 'Average':
      rows=[['Averaging Restart',()=>{c.avgCount=0;refresh(sim);}],edit('Avg Factor'),toggle('Averaging',c,'averaging',()=>refresh(sim)),
        toggle('Ave Trigger',sim,'averageTrigger'),edit('Smo Aperture'),toggle('Smoothing',trace,'smoothing'),edit('IF Bandwidth')];
      break;
    case 'Scale':
      rows=[['Auto Scale',()=>{trace.scale=null;trace.refValue=null;}],
        ['Auto Scale All',()=>{for(const item of c.traces){item.scale=null;item.refValue=null;}}],
        edit('Divisions'),edit('Scale/Div'),edit('Reference Position'),edit('Reference Value'),
        ['Marker -> Reference',()=>{const data=displaySamples(trace,sim.channel);const values=formatValues(data,trace.format,formatSettings(trace));
          const i=data.findIndex(row=>row[0]>=trace.marker);if(trace.marker!==null&&i>=0)trace.refValue=values[i];}],
        open('Electrical Delay'),edit('Phase Offset')];
      break;
    case 'Electrical Delay': rows=[edit('Electrical Delay')]; break;
    case 'Trigger':
      rows=[open('Trigger Source'),open('Trigger Scope'),open('Trigger Event'),['Restart',()=>{for(const channel of triggerChannels(sim)){channel.avgCount=0;channel.pointIndex=0;}refresh(sim);}],
        ['Trigger',()=>trigger(sim,'Manual')],
        ...select(['Hold','Single','Continuous'],c,'mode',()=>{if(sim.source==='Internal'&&c.mode!=='Hold')trigger(sim,'Internal');}),
        ['Hold All Channels',()=>{for(const channel of sim.channels)channel.mode='Hold';}],
        ['Continuous Disp Channels',()=>{for(const channel of sim.channels.slice(0,sim.channelCount))channel.mode='Continuous';refresh(sim);}]];
      if(sim.source==='External')rows.push(open('Ext Trig Input'));
      break;
    case 'Trigger Event': rows=select(['On Sweep','On Point'],sim,'triggerEvent',()=>{for(const channel of sim.channels)channel.pointIndex=0;back(sim);});break;
    case 'Trigger Scope': rows=select(['All Channel','Active Channel'],sim,'scope',()=>back(sim)); break;
    case 'Ext Trig Input': rows=select(['Negative Edge','Positive Edge'],sim,'externalEdge',()=>back(sim)); break;
    case 'Trigger Source': rows=select(['Internal','External','Manual','Bus'],sim,'source',()=>{back(sim);refresh(sim);}); break;
    case 'Cal':
      rows=[open('Calibrate'),open('ECal'),open('Cal Kit'),open('Port Extensions'),edit('Velocity Factor'),edit('Set Z0'),toggle('Correction',c,'corrected',()=>refresh(sim))];
      break;
    case 'Port Extensions':
      rows=[toggle('Extensions',c.extensions,'enabled'),...ports.map(port=>['Extension Port '+port,()=>{
        sim.extensionPort=port;go(sim,'Extension Port '+port);
      }]),open('Loss')];break;
    case 'Extension Port 1':case 'Extension Port 2':case 'Extension Port 3':case 'Extension Port 4':
      rows=[edit('Coax. Extension'),edit('Waveguide'),edit('Cutoff Frequency'),open('Loss')];break;
    case 'Loss': {
      const port=c.extensions.ports[sim.extensionPort-1];
      rows=[open('Select Port'),toggle('Include Loss 1',port,'include1'),edit('Loss 1'),edit('Freq1'),
        toggle('Include Loss 2',port,'include2'),edit('Loss 2'),edit('Freq2'),edit('Loss at DC')];
      break;
    }
    case 'Select Port':
      rows=ports.map(port=>['Port '+port,()=>{sim.extensionPort=port;back(sim);},sim.extensionPort===port]);break;
    case 'Cal Kit':
      rows=select(['85033E','85052D','85052B','85032F','User'],c,'calKit',()=>back(sim));break;
    case 'ECal':
      rows=[open('1-Port ECal'),open('2-Port ECal')];break;
    case '1-Port ECal':
    case '2-Port ECal':
      rows=(sim.menu==='1-Port ECal'?ports.map(port=>[port]):portPairs).map(selected=>['Port '+selected.join('-'),()=>{
        const {USB,A,B}=sim.ecal;
        if(!USB){sim.message='ecalUsb';return;}
        if(!selected.every(port=>port===A||port===B)){sim.message='ecalPorts';return;}
        finishCal(sim,selected,'ecalDone');
      }]);break;
    case 'Calibrate':
      rows=[1,2,3,4].map(count=>open(count+'-Port Cal'));break;
    case '1-Port Cal':
    case '2-Port Cal':
    case '3-Port Cal':
    case '4-Port Cal': {
      const count=Number(sim.menu[0]);
      const groups=count===1?ports.map(port=>[port]):count===2?portPairs:count===3?ports.map(excluded=>ports.filter(port=>port!==excluded)):[ports];
      const selected=sim.calibrationPorts?.selected??[];
      const current=selected.length===count?selected:groups[0];
      const choosePorts=count===1?'Select Port':'Select Ports - '+current.join('-');
      rows=[[choosePorts,()=>go(sim,'Select Ports '+count)], ...(count===1?reflectionStandards(selected).map(name=>{
        const item=standard(name);item[0]=name.split(' ').at(-1);return item;
      }):[open('Reflection')]),...(count>1?[open('Transmission'),open('Isolation')]:[]),['Done',()=>{
          const expected=[...reflectionStandards(selected),...transmissionStandards(selected)];
          if(selected.length!==count||sim.calibrationPorts?.channel!==sim.channelIndex
            ||sim.calibrationPorts.signature!==JSON.stringify(calibrationSettings(c))||!expected.every(name=>sim.calibration.has(name))){
            sim.message='needsCal';return;
          }
          finishCal(sim,selected,'corrected');
        }]];
      break;
    }
    case 'Select Ports 1': case 'Select Ports 2': case 'Select Ports 3': case 'Select Ports 4': {
      const count=Number(sim.menu.at(-1));
      const groups=count===1?ports.map(port=>[port]):count===2?portPairs:count===3?ports.map(excluded=>ports.filter(port=>port!==excluded)):[ports];
      rows=groups.map(group=>['Port '+group.join('-'),()=>beginMechanical(group)]);
      break;
    }
    case 'Reflection': rows=reflectionStandards(sim.calibrationPorts?.selected??[]).map(standard);break;
    case 'Transmission': rows=transmissionStandards(sim.calibrationPorts?.selected??[]).map(standard);break;
    case 'Isolation': rows=pairsIn(sim.calibrationPorts?.selected??[]).map(pair=>standard('Port '+pair.join('-')+' Isolation'));break;
    case 'Marker':
    case 'More Markers': {
      const normal=(sim.menu==='Marker'?[0,1,2,3]:[4,5,6,7,8]).map(index=>['Marker '+(index+1),()=>selectMarker(sim,index),trace.markers[index]!==null]);
      rows=[...normal,...(sim.menu==='Marker'?[open('More Markers'),['Ref Marker',()=>selectMarker(sim,9),trace.markers[9]!==null],
        toggle('Ref Marker Mode',trace,'refMarkerMode'),open('Clear Marker Menu')]:[])];
      break;
    }
    case 'Clear Marker Menu':
      rows=[['All OFF',clearMarkers],...trace.markers.map((_,index)=>[index===9?'Ref Marker':'Marker '+(index+1),()=>{
        trace.markers[index]=null;if(trace.activeMarker===index)trace.marker=null;
      }])];
      break;
    case 'Marker Search':
      rows=[...['Max','Min'].map(kind=>[kind,()=>findMarker(sim,kind)]),open('Target'),edit('Bandwidth Value'),
        ['Bandwidth',()=>{trace.bandwidth=!trace.bandwidth;if(trace.bandwidth)findMarker(sim,'Max');},trace.bandwidth]];
      break;
    case 'Target': rows=[edit('Target Value'),['Search Target',()=>findMarker(sim,'Target')]];break;
    case 'Marker Fctn':
      rows=[...['Start','Stop','Center'].map(name=>['Marker -> '+name,()=>{
        if(trace.marker===null||displayAxis(trace)!=='Hz')return;
        tune(sim,name);sim.input(String(trace.marker));apply(sim,1);
      }]),['Marker -> Ref Marker',()=>{if(trace.marker!==null)trace.markers[9]=trace.marker;}],
        ['Marker -> Reference',()=>{
          const samples=displaySamples(trace,c), index=samples.findIndex(row=>row[0]>=trace.marker);
          if(trace.marker!==null && index>=0)trace.refValue=formatValues(samples,trace.format,formatSettings(trace))[index];
        }]];
      break;
    case 'Display':
      rows=[open('Allocate Channels'),open('Number of Traces'),open('Allocate Traces'),open('Display/Data'),
        ['Data -> Mem',()=>{trace.memory=structuredClone(correctedSamples(trace,c));}],open('Data Math'),
        toggle('Graticule Label',c,'graticule'),toggle('Invert Color',sim,'invert'),toggle('Frequency',sim,'frequencies'),
        toggle('Update',sim,'updateDisplay')];break;
    case 'Allocate Channels':
      rows=[1,2,4].map(count=>[count+(count===1?' Channel':' Channels'),()=>{
        sim.channelCount=count;sim.channelIndex=Math.min(sim.channelIndex,count-1);refresh(sim);
      },sim.channelCount===count]);break;
    case 'Number of Traces':
      rows=[1,2,3,4,6,9,12,16].map(count=>[String(count),()=>{
        c.traceCount=count;c.traceIndex=Math.min(c.traceIndex,count-1);refresh(sim);
      },c.traceCount===count]);break;
    case 'Allocate Traces': rows=select(['Overlay','Split Display'],c,'traceLayout');break;
    case 'Display/Data': rows=select(['Data','Mem','Data & Mem','OFF'],trace,'dataView');break;
    case 'Data Math': rows=select(['OFF','Data / Mem','Data * Mem','Data - Mem','Data + Mem'],trace,'dataMath');break;
    case 'Preset': rows = [['OK', () => {
      const {slots,ecal} = sim;
      const fields=Object.getOwnPropertyDescriptors(createAnalyzer());
      const initial=Object.fromEntries(Object.entries(fields).filter(([,field])=>'value' in field && typeof field.value!=='function').map(([key,field])=>[key,field.value]));
      Object.assign(sim,initial,{slots,ecal});
      sim.message='preset';
    }], ['Cancel', () => go(sim,'Meas',false)]]; break;
    case 'Save/Recall':
      rows=[open('Save State'),open('Recall State'),open('Save Type'),['Save Trace Data',()=>{sim.event='csv';}],
        open('Save SnP'),toggle('Auto Trig Source',sim,'autoTriggerSource')];break;
    case 'Save Type': rows=select(saveTypes,sim,'saveType',()=>back(sim));break;
    case 'Save State':
      rows=stateSlots.map(slot=>[slot,()=>{writeSlot(sim,slot);sim.message='saved';},Boolean(sim.slots[slot])]);break;
    case 'Recall State':
      rows=stateSlots.map(slot=>[slot,()=>{sim.message=readSlot(sim,slot)?'recalled':'empty';if(!sim.trace.samples.length)refresh(sim);},Boolean(sim.slots[slot])]);break;
    case 'Save SnP':
      rows=ports.map(count=>['Save S'+count+'P',()=>{sim.event='snp:'+count;}]);break;
    case 'System':
      rows=[['Dump Screen Image',()=>{sim.event='capture';}],open('Misc Setup')];break;
    case 'Misc Setup': rows=[open('Beeper')];break;
    case 'Beeper':
      rows=[toggle('Beep Complete',sim,'beepComplete'),toggle('Beep Warning',sim,'beepWarning'),
        ['Test Beep Complete',()=>{sim.event='beep';}]];break;
    case 'Analysis': rows=[open('Fixture Simulator'),open('Gating'),open('Transform'),open('Conversion'),open('Limit Test')];break;
    case 'Fixture Simulator':
      rows=[toggle('Fixture Simulator',c.fixture,'enabled'),open('Port ZConversion')];break;
    case 'Port ZConversion':
      rows=[toggle('Port Z Conversion',c.fixture,'portZEnabled'),...ports.map(port=>edit('Port '+port+' Z0'))];break;
    case 'Conversion':
      rows=[toggle('Conversion',trace.conversion,'enabled'),open('Function')];break;
    case 'Function':
      rows=select(conversionModes,trace.conversion,'mode',()=>{trace.refValue=null;trace.scale=null;back(sim);});break;
    case 'Gating':
      rows=[['Gating',()=>{
        if(!trace.gate.enabled&&(c.sweepType!=='Linear Freq'||c.start===c.stop||c.points<3)){sim.message='timeGrid';return;}
        if(!trace.gate.enabled&&trace.gate.stop-trace.gate.start<minimumGateSpan(trace.gate.shape,c.stop-c.start)){sim.message='gateRange';return;}
        trace.gate.enabled=!trace.gate.enabled;
      },trace.gate.enabled],...['Start','Stop','Center','Span'].map(name=>[name,()=>tune(sim,'Gate '+name)]),
      ['Type',()=>{trace.gate.type=trace.gate.type==='Bandpass'?'Notch':'Bandpass';},trace.gate.type==='Notch'],
      open('Shape')];break;
    case 'Shape': rows=['Maximum','Wide','Normal','Minimum'].map(shape=>[shape,()=>{
      if(trace.gate.enabled&&trace.gate.stop-trace.gate.start<minimumGateSpan(shape,c.stop-c.start)){sim.message='gateRange';return;}
      trace.gate.shape=shape;
    },trace.gate.shape===shape]);break;
    case 'Transform': {
      const transform=trace.transform;
      rows=[['Transform',()=>{
        if(!transform.enabled&&(c.sweepType!=='Linear Freq'||c.start>=c.stop||c.points<3)){sim.message='timeGrid';return;}
        transform.enabled=!transform.enabled;
        if(transform.enabled&&!processedSamples(trace,c).length){transform.enabled=false;sim.message='timeGrid';return;}
        clearMarkers();trace.refValue=null;trace.scale=null;
      },transform.enabled],
      ...['Start','Stop','Center','Span'].map(name=>[name,()=>tune(sim,'Time '+name)]),open('Type'),open('Window'),
      ['Set Freq Low Pass',()=>{
        const next=Math.max(frequencyLimits[0],c.stop/c.points);
        c.start=next;c.stop=next*c.points;
        trace.transform.start=trace.transform.stop=null;
        refresh(sim);
      }]];
      break;
    }
    case 'Type':
      rows=select(['Bandpass','Lowpass Step','Lowpass Imp.'],trace.transform,'type',()=>{
        trace.transform.start=trace.transform.stop=null;clearMarkers();
      });break;
    case 'Window':
      rows=[...select(['Maximum','Normal','Minimum'],trace.transform,'window',()=>{trace.transform.beta=null;}),edit('Kaiser Beta')];break;
    case 'Limit Test':
      rows=[toggle('Limit Test',trace,'limitEnabled'),toggle('Limit Line',trace,'limitVisible'),
        ['Edit Limit Line',()=>{sim.event='limits';}]];break;
    case 'Macro Setup': rows=[open('Load Project')];break;
    case 'Load Project':
      rows=[['ECalAssistant.vba',()=>{sim.macroLoaded='ecal';back(sim);}],
        ['Band-pass example (training)',()=>{sim.macroLoaded='bandpass';sim.message='macroLoaded';back(sim);}]];break;
    case 'ECal Assistant':
      rows=[open('Next')];break;
    case 'Next':
      rows=[...(ports.map(port=>ports.filter(candidate=>candidate!==port)).toReversed()),ports].map(group=>[
        group.length+'-Port '+group.join('-'),()=>{
          sim.ecalAssistant={ports:group,pairs:pairsIn(group),index:0,channel:sim.channelIndex,measured:false,
            signature:JSON.stringify(calibrationSettings(c))};
          go(sim,'ECal Assistant Measure',false);
        }]);
      rows.push(['Cancel',()=>go(sim,'Macro Setup',false)]);
      break;
    case 'ECal Assistant Measure': {
      const state=sim.ecalAssistant;
      if(!state)break;
      const expected=state.pairs[state.index];
      rows=[['Channel '+(state.channel+1),()=>go(sim,'ECal Assistant Channel')]];
      if(!expected)rows.push(['Done',()=>{
        sim.channelIndex=state.channel;
        if(state.signature!==JSON.stringify(calibrationSettings(sim.channel))){sim.message='needsCal';return;}
        finishCal(sim,state.ports,'ecalDone');sim.ecalAssistant=null;
      }]);
      else {
        rows.push(['Measure Port '+expected.join('-'),()=>{
          const {A,B,USB}=sim.ecal;
          if(!USB){sim.message='ecalUsb';return;}
          if(state.channel!==sim.channelIndex || !expected.every(port=>port===A||port===B)){sim.message='ecalPorts';return;}
          state.measured=true;sim.message='standard';
        },state.measured]);
        if(state.measured)rows.push(['Next',()=>{state.index++;state.measured=false;}]);
      }
      rows.push(['Cancel',()=>{sim.ecalAssistant=null;go(sim,'Macro Setup',false);}]);
      break;
    }
    case 'ECal Assistant Channel':
      rows=sim.channels.slice(0,sim.channelCount).map((channel,index)=>['Channel '+(index+1),()=>{
        sim.channelIndex=index;
        sim.ecalAssistant.channel=index;sim.ecalAssistant.signature=JSON.stringify(calibrationSettings(channel));
        sim.ecalAssistant.index=0;sim.ecalAssistant.measured=false;back(sim);
      }]);break;
    case 'Help': rows = [['Quick Start', () => {sim.event='help';}]]; break;
  }
  if (sim.parents.length) rows.push(['Back', () => back(sim)]);
  return rows.map(([label, run, checked = false]) => ({label, run, checked}));
}

function press(sim, key) {
  sim.message = '';
  if (key === 'standby') {sim.powered = !sim.powered; return;}
  if (!sim.powered) return;
  if (key==='macro-setup') {go(sim,'Macro Setup',false);return;}
  if (key==='macro-run') {
    if (sim.macroLoaded==='ecal')go(sim,'ECal Assistant',false);
    else if (sim.macroLoaded==='bandpass') {sim.macroStatus='running';sim.event='macro';sim.message='macroRunning';}
    else sim.message='macroEmpty';
    return;
  }
  if (key==='macro-break') {sim.macroStatus='';if(sim.ecalAssistant||sim.menu==='ECal Assistant'){sim.ecalAssistant=null;go(sim,'Macro Setup',false);}sim.message='macroStopped';return;}
  if (views[key]) {go(sim,views[key],false); return;}
  if (['start','stop','center','span'].includes(key)) {
    go(sim,'Stimulus',false);
    tune(sim,key[0].toUpperCase() + key.slice(1));
    return;
  }
  const {channel:c, entry} = sim;
  if (key === 'entry-off') {if (entry) sim.entry=null; else sim.shownMenu = !sim.shownMenu; return;}
  if (key === 'channel-next' || key === 'channel-prev') {
    sim.channelIndex = clamp(sim.channelIndex + (key.endsWith('next') ? 1 : -1),0,sim.channelCount-1);
    sim.entry=null; refresh(sim); return;
  }
  if (key === 'trace-next' || key === 'trace-prev') {
    c.traceIndex = clamp(c.traceIndex + (key.endsWith('next') ? 1 : -1),0,c.traceCount-1);
    sim.entry=null; refresh(sim); return;
  }
  if (key==='channel-max') {sim.channelMax=!sim.channelMax;return;}
  if (key==='trace-max') {sim.wide=!sim.wide;return;}
  if (key === 'focus') {sim.focusIndex = sim.focusIndex < 0 ? 0 : -1; return;}
  if (key === 'external-pulse' || key === 'external-positive') {
    const edge=key==='external-positive'?'Positive Edge':'Negative Edge';
    if(sim.source==='External'&&edge!==sim.externalEdge){sim.message='edgeMismatch';return;}
    trigger(sim,'External');
    return;
  }
  if (key === 'bus-pulse') {trigger(sim,'Bus');return;}
  if (entry && sim.focusIndex < 0) {
    if (key in units || key === 'knob') {
      const smallTime=entry.scaling==='s'&&units[key]>1;
      apply(sim,smallTime?1/units[key]:units[key]??1);return;
    }
    if (/^\d$/.test(key) || key === 'decimal') {
      const char = key === 'decimal' ? '.' : key;
      entry.text = (entry.replace ? '' : entry.text) + char;
      entry.replace = false;
      return;
    }
    if (key === 'sign') {
      entry.text = entry.replace || !entry.text ? '-' : entry.text.slice(0,-1);
      entry.replace = false;
      return;
    }
    if (key === 'nav-up' || key === 'nav-down') {
      const step = entry.scaling === 'Hz' ? 1e6 : 1;
      entry.text = String((Number(entry.text) || 0) + (key === 'nav-up' ? step : -step));
      entry.replace = false;
      return;
    }
  }
  if (key === 'enter' || key === 'knob' || key === 'nav-right') {
    const option = sim.options[Math.max(0, sim.focusIndex)];
    if (option) sim.choose(option.label);
  } else if (key === 'nav-up' || key === 'nav-down') {
    sim.focusIndex = clamp(sim.focusIndex + (key === 'nav-up' ? -1 : 1), 0, sim.options.length - 1);
  } else if (key === 'nav-left') back(sim);
  else sim.message = 'unsupported';
}





