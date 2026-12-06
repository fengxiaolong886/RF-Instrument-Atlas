import { extendPorts } from './ena-port-extension.js';
import { convertParameter, renormalizeReflection } from './ena-conversion.js';
import { complexTraceMath } from './ena-trace.js';
import { timeTrace } from './ena-time.js';
import { gateSpectrum } from './ena-gate.js';

const cache = new WeakMap();

export const formatSettings = trace => ({smoothing:trace.smoothing,aperturePercent:trace.aperturePercent});

export function displayAxis(trace) {
  return trace.transform?.enabled ? 's' : trace.axis ?? 'Hz';
}

function referenceImpedances(channel, parameter) {
  const active=channel?.fixture?.enabled&&channel.fixture.portZEnabled;
  return Array.from(parameter.slice(1),index=>active ? channel.fixture.portZ[Number(index)-1] : channel?.systemZ??50);
}

export function correctedSamples(trace, channel) {
  const parameter=trace.sampleParameter??trace.parameter;
  const data=extendPorts(trace.samples,parameter,channel?.extensions,trace.axis,trace.rfFrequency);
  if(!channel?.fixture?.enabled || !channel.fixture.portZEnabled || parameter[1]!==parameter[2])return data;
  const [reference]=referenceImpedances(channel,parameter);
  return renormalizeReflection(data,channel.systemZ,reference);
}

export function processedSamples(trace, channel, mode='trace') {
  const memory=mode==='memory'||trace.dataView==='Mem';
  const data=memory ? (trace.memory??[]) : trace.samples;
  if (!data.length) return data;
  const parameter=trace.sampleParameter??trace.parameter;
  const impedance=referenceImpedances(channel,parameter);
  const key=JSON.stringify([mode,trace.dataView,trace.dataMath,trace.electricalDelay,trace.phaseOffset,trace.transform,trace.gate,
    trace.conversion,trace.axis,trace.rfFrequency,parameter,channel?.extensions,channel?.fixture,channel?.systemZ]);
  let byMode=cache.get(trace);
  if(!byMode){byMode=new Map();cache.set(trace,byMode);}
  const stored=byMode.get(mode);
  if(stored?.key===key&&stored.raw===data&&stored.memory===trace.memory&&stored.length===data.length)return stored.rows;

  let rows=memory ? data : correctedSamples(trace,channel);
  if (!memory&&trace.dataMath!=='OFF')rows=complexTraceMath(rows,trace.memory,trace.dataMath.replace('Mem','Memory'));
  if (trace.electricalDelay||trace.phaseOffset) {
    rows=rows.map(([x,db,phase])=>[x,db,phase+trace.phaseOffset+360*(trace.axis==='Hz'?x:trace.rfFrequency)*trace.electricalDelay]);
  }
  if(trace.axis==='Hz'&&trace.gate?.enabled)rows=gateSpectrum(rows,trace.gate);
  if(trace.conversion?.enabled)rows=convertParameter(rows,trace.conversion.mode,...impedance);
  if(trace.transform?.enabled)rows=trace.axis==='Hz' ? timeTrace(rows,trace.transform) : [];

  byMode.set(mode,{key,raw:data,memory:trace.memory,length:data.length,rows});
  return rows;
}
