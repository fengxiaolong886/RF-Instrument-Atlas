import data from './vna-network-data.js';

export const vnaNetworkBand=[data.start,data.stop];

export function vnaNetworkResponse(dut,parameter,frequency,mode){
  const samples=data.rows[dut]?.[mode];
  if(!samples||!/^S[12][12]$/.test(parameter)||!Number.isFinite(frequency)||
    frequency<data.start||frequency>data.stop)return null;
  const index=(frequency-data.start)/data.step;
  const first=Math.floor(index),fraction=index-first;
  const a=samples[first],b=samples[Math.min(first+1,samples.length-1)];
  const entry=(Number(parameter[1])-1)*4+(Number(parameter[2])-1)*2;
  const real=a[entry]+fraction*(b[entry]-a[entry]);
  const imag=a[entry+1]+fraction*(b[entry+1]-a[entry+1]);
  return [20*Math.log10(Math.max(1e-6,Math.hypot(real,imag))),Math.atan2(imag,real)*180/Math.PI];
}
