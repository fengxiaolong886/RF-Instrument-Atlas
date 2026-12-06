export function newExtensionPort() {
  return {coax:0,waveguide:0,cutoff:0,dcLoss:0,loss1:0,freq1:1e9,loss2:0,freq2:2e9,include1:false,include2:false};
}

export function extensionLoss(frequency, extension) {
  const {dcLoss,include1,include2,loss1,loss2,freq1,freq2}=extension;
  if (frequency<=0 || !include1 || loss1===0) return dcLoss;
  if (include2 && loss2>0 && freq2>freq1) {
    const exponent=Math.log(loss1/loss2)/Math.log(freq1/freq2);
    return dcLoss+loss1*(frequency/freq1)**exponent;
  }
  return dcLoss+loss1*Math.sqrt(frequency/freq1);
}

function phaseAdvance(frequency, port) {
  if(port.waveguide!==0 && frequency<port.cutoff)return NaN;
  const guideFrequency=port.waveguide===0 ? 0 : Math.sqrt(frequency**2-port.cutoff**2);
  return 360*(frequency*port.coax + guideFrequency*port.waveguide);
}

export function extendPorts(samples, parameter, config, axis='Hz', fixedFrequency=0) {
  if(!config?.enabled)return samples;
  const ports=Array.from(parameter.slice(1),index=>config.ports[Number(index)-1]);
  if(ports.length!==2 || ports.some(port=>!port))return samples;
  return samples.map(([stimulus,db,phase])=>{
    const frequency=axis==='Hz'?stimulus:fixedFrequency;
    return [stimulus,db+ports.reduce((sum,port)=>sum+extensionLoss(frequency,port),0),
      phase+ports.reduce((sum,port)=>sum+phaseAdvance(frequency,port),0)];
  });
}
