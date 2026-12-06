import { output } from '../smw/signal.js';

export const protocol = 'rf-atlas.link.v1';

export function encodeRF(state) {
  const {type,frequency,level,stream}=output(state,'A');
  if(type==='cw')return {kind:'cw',frequency,level};
  if(type==='iq')return {kind:'iq',frequency,level,rate:state.paths[stream].rate};
  return null;
}

export function readRF(value) {
  if(!value||!['cw','iq'].includes(value.kind))return null;
  const {kind,frequency,level,rate}=value;
  if(!Number.isFinite(frequency)||frequency<100e3||frequency>6e9||
    !Number.isFinite(level)||level<-130||level>30)return null;
  if(kind==='iq'&&(!Number.isFinite(rate)||rate<100||rate>20e6))return null;
  return kind==='iq'?{kind,frequency,level,rate}:{kind,frequency,level};
}
