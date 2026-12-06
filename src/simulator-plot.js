import { adjustedPhases, formatValues, limitResult } from './ena-trace.js';
import { displayAxis, formatSettings, processedSamples } from './ena-processing.js';
import { conversionUnits } from './ena-conversion.js';

export function engineering(value) {
  const magnitude = Math.abs(value);
  if (magnitude >= 1e9) return (value / 1e9).toFixed(3) + ' GHz';
  if (magnitude >= 1e6) return (value / 1e6).toFixed(3) + ' MHz';
  if (magnitude >= 1e3) return (value / 1e3).toFixed(3) + ' kHz';
  return value.toFixed(0) + ' Hz';
}

export function axisText(value, axis = 'Hz') {
  if (axis==='dBm') return value.toFixed(2)+' dBm';
  if (axis==='s') {
    const magnitude=Math.abs(value);
    if(magnitude>=1)return value.toFixed(3)+' s';
    if(magnitude>=1e-3)return (value*1e3).toFixed(3)+' ms';
    if(magnitude>=1e-6)return (value*1e6).toFixed(3)+' µs';
    if(magnitude>=1e-9||value===0)return (value*1e9).toFixed(3)+' ns';
    return (value*1e12).toFixed(3)+' ps';
  }
  return engineering(value);
}

function shownSamples(trace, channel) {
  return trace.dataView==='OFF' ? [] : processedSamples(trace,channel);
}

const circular = format=>/^(Smith|Polar)/.test(format);
const phases = ['Phase','Positive Phase','Expand Phase'];
const unit = (format, value, trace={}) => {
  if(!Number.isFinite(value))return '—';
  if(format==='Group Delay')return (value*1e9).toFixed(3)+' ns';
  if(phases.includes(format))return value.toFixed(2)+'°';
  const converted=trace.conversion?.enabled&&!trace.transform?.enabled ? conversionUnits[trace.conversion.mode] : '';
  return value.toFixed(2)+(format==='Log Mag' ? ' dB'+(converted??'') : converted ? ' '+converted : '');
};

function nearest(samples, value) {
  let best=0;
  for(let index=1;index<samples.length;index++)if(Math.abs(samples[index][0]-value)<Math.abs(samples[best][0]-value))best=index;
  return best;
}

function textAt(trace,samples,index,value) {
  if (!circular(trace.format)) return unit(trace.format,value,trace);
  const [,db] = samples[index];
  const theta=adjustedPhases(samples)[index], rho=10**(db/20);
  const re=rho*Math.cos(theta*Math.PI/180), im=rho*Math.sin(theta*Math.PI/180);
  switch(trace.format.split(' - ')[1]) {
    case 'Log / Phase': return db.toFixed(2)+' dB / '+theta.toFixed(1)+'°';
    case 'Real / Imag': return re.toFixed(4)+' / '+im.toFixed(4);
    case 'R + jX': {
      const d=(1-re)**2+im**2;
      return ((1-re**2-im**2)/d*50).toFixed(2)+' Ω / j'+(100*im/d).toFixed(2)+' Ω';
    }
    case 'G + jB': {
      const d=(1+re)**2+im**2;
      return ((1-re**2-im**2)/d/50).toFixed(4)+' S / j'+(-2*im/d/50).toFixed(4)+' S';
    }
    default:return rho.toFixed(4)+' / '+theta.toFixed(1)+'°';
  }
}

export function markerReadout(trace,channel) {
  const samples=shownSamples(trace,channel);
  if (!samples.length || trace.marker === null) return '';
  const index=nearest(samples,trace.marker), values=formatValues(samples,trace.format,formatSettings(trace));
  const ref=trace.refMarkerMode && trace.markers[9]!==null && trace.activeMarker!==9 ? nearest(samples,trace.markers[9]) : null;
  let text=(trace.activeMarker===9?'Ref':'M'+(trace.activeMarker+1))+' ';
  if(ref===null || circular(trace.format))text+=axisText(samples[index][0],displayAxis(trace))+'  '+textAt(trace,samples,index,values[index]);
  else text+='Δ '+axisText(samples[index][0]-samples[ref][0],displayAxis(trace))+'  '+unit(trace.format,values[index]-values[ref],trace);
  if(trace.bandwidth && displayAxis(trace)==='Hz' && trace.format==='Log Mag') {
    const threshold=values[index]+trace.bandwidthLevel;
    let left=index,right=index;
    while(left>0&&values[left]>threshold)left--;
    while(right<samples.length-1&&values[right]>threshold)right++;
    if(left<index&&right>index&&values[left]<=threshold&&values[right]<=threshold) {
      const cross=(a,b)=>samples[a][0]+(samples[b][0]-samples[a][0])*(threshold-values[a])/(values[b]-values[a]);
      const low=cross(left,left+1),high=cross(right-1,right),center=(low+high)/2;
      text+='  ·  BW '+engineering(high-low)+'  ·  Q '+(center/(high-low)).toFixed(2);
    } else text+='  ·  BW —';
  }
  return text;
}

export function traceLimit(trace,channel) {
  if(!trace.limitEnabled)return null;
  const data=shownSamples(trace,channel);
  return limitResult(data,formatValues(data,trace.format,formatSettings(trace)),trace.limits);
}

function drawCell(ctx,x,y,width,height,sim,channel,index,trace,companions,split) {
  const active=channel===sim.channel&&trace===sim.trace;
  const ink=sim.invert ? '#314757' : '#b4c2d0', grid=sim.invert ? '#9faeb9' : '#40546a';
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle=active?'#789bb7':grid;ctx.lineWidth=1;
  ctx.strokeRect(.5,.5,width-1,height-1);
  ctx.fillStyle=ink;ctx.font=(height<200?'12':'15')+'px Consolas,monospace';
  if(split)ctx.fillText('Ch '+(index+1)+' · '+trace.parameter+' '+trace.format,7,15);
  const data=shownSamples(trace,channel);
  if(!data.length) {ctx.restore();return;}
  const isCircular=circular(trace.format);
  const inset=height<200 ? 19 : 27;
  const w=width-2*inset,h=height-2*inset,cx=width/2,cy=height/2;
  const radius=Math.min(w,h)/2;
  const values=formatValues(data,trace.format,formatSettings(trace)), finite=values.filter(Number.isFinite);
  const hi=finite.length?Math.max(...finite):1, lo=finite.length?Math.min(...finite):0;
  const span=Math.max(hi-lo,trace.format==='Group Delay'?1e-12:0.01);
  const divisionCount=channel.divisions||10;
  const perDiv=trace.scale??(span*1.12/divisionCount), ref=trace.refValue??(hi+lo)/2;
  const yAt=value=>inset+h*(1-(trace.refPosition+(value-ref)/perDiv)/divisionCount);
  const log=channel.sweepType==='Log Freq'&&displayAxis(trace)==='Hz';
  const order=displayAxis(trace)==='Hz'&&channel.sweepType==='Segment'&&channel.segmentView==='Order Base';
  const transform=value=>log?Math.log(value):value;
  const a=transform(data[0][0]), b=transform(data.at(-1)[0]);
  const xAt=(value,i)=>inset+w*(order||a===b?i/Math.max(1,data.length-1):(transform(value)-a)/(b-a));
  ctx.strokeStyle=grid;ctx.strokeRect(inset,inset,w,h);
  const circle=(px,py,r)=>{ctx.beginPath();ctx.arc(px,py,r,0,2*Math.PI);ctx.stroke();};
  const line=(x0,y0,x1,y1)=>{ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();};
  if(isCircular) {
    if(trace.format.startsWith('Smith')) {
      circle(cx,cy,radius);
      for(const r of [.2,.5,1,2,5])circle(cx+radius*r/(1+r),cy,radius/(1+r));
    } else for(const ratio of [.25,.5,.75,1])circle(cx,cy,radius*ratio);
    line(cx-radius,cy,cx+radius,cy);
    if(trace.format.startsWith('Polar'))line(cx,cy-radius,cx,cy+radius);
  } else {
    for(let index=1;index<10;index++)line(inset+w*index/10,inset,inset+w*index/10,inset+h);
    for(let index=1;index<divisionCount;index++)line(inset,inset+h*index/divisionCount,inset+w,inset+h*index/divisionCount);
    if(channel.graticule) {
      ctx.fillText(unit(trace.format,ref+(divisionCount-trace.refPosition)*perDiv,trace),inset+3,inset-3);
      ctx.fillText(unit(trace.format,ref-trace.refPosition*perDiv,trace),inset+3,inset+h-2);
    }
    if(sim.frequencies) {
      ctx.fillText(axisText(data[0][0],displayAxis(trace)),inset,height-5);
      ctx.textAlign='right';ctx.fillText(axisText(data.at(-1)[0],displayAxis(trace)),width-inset,height-5);ctx.textAlign='left';
    }
  }
  ctx.save();ctx.beginPath();ctx.rect(inset,inset,w,h);ctx.clip();
  if(trace.gate?.enabled && trace.transform?.enabled && !isCircular) {
    ctx.strokeStyle='#a0d4b5';
    for (const time of [trace.gate.start,trace.gate.stop]) {const px=xAt(time,nearest(data,time));line(px,inset,px,inset+h);}
  }
  if(trace.limitVisible&&!isCircular) {
    ctx.strokeStyle='#d87170';
    for(const l of trace.limits)line(xAt(l.x1,nearest(data,l.x1)),yAt(l.y1),xAt(l.x2,nearest(data,l.x2)),yAt(l.y2));
  }
  const curve=(samples,item,color,lineWidth) => {
    if (!samples.length) return;
    const angle=isCircular?adjustedPhases(samples):null;
    const displayed=formatValues(samples,trace.format,formatSettings(item));
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=lineWidth;
    let continuing=false;
    samples.forEach((sample,i)=>{
      const theta=angle?angle[i]*Math.PI/180:0;
      const length=radius*10**(sample[1]/20);
      const px=isCircular?cx+Math.cos(theta)*length:xAt(sample[0],i);
      const py=isCircular?cy-Math.sin(theta)*length:yAt(displayed[i]);
      if(!Number.isFinite(px)||!Number.isFinite(py)){continuing=false;return;}
      if(continuing)ctx.lineTo(px,py);else ctx.moveTo(px,py);
      continuing=true;
    });ctx.stroke();
  };
  for(const other of companions)if(displayAxis(other)===displayAxis(trace))curve(shownSamples(other,channel),other,'#78a9bd',1);
  if(trace.dataView==='Data & Mem')curve(processedSamples(trace,channel,'memory'),trace,'#d378ad',1);
  curve(data,trace,sim.invert?'#526500':'#f6d559',active?2.2:1.3);
  const angle=isCircular?adjustedPhases(data):null;
  for(const [marker,value] of trace.markers.entries()){
    if(value===null)continue;
    const index=nearest(data,value), len=radius*10**(data[index][1]/20), theta=(angle?.[index]??0)*Math.PI/180;
    const px=isCircular?cx+Math.cos(theta)*len:xAt(data[index][0],index),py=isCircular?cy-Math.sin(theta)*len:yAt(values[index]);
    if(!Number.isFinite(px)||!Number.isFinite(py))continue;
    ctx.fillStyle=sim.invert?'#405800':'#f5e985';ctx.beginPath();ctx.arc(px,py,3,0,2*Math.PI);ctx.fill();
    ctx.fillText(marker===9?'R':String(marker+1),px+6,py-4);
  }
  ctx.restore();ctx.restore();
}

export function drawTrace(canvas, sim) {
  const width=canvas.width,height=canvas.height,ctx=canvas.getContext('2d');
  ctx.fillStyle=sim.invert&&sim.powered?'#ebf0f2':'#141d28';ctx.fillRect(0,0,width,height);
  if(!sim.powered)return;
  const channels=sim.channelMax ? [sim.channel] : sim.channels.slice(0,sim.channelCount);
  const cols=channels.length>1?2:1, rows=Math.ceil(channels.length/cols);
  channels.forEach((channel,index)=>{
    const x=index%cols*width/cols,y=Math.floor(index/cols)*height/rows;
    const w=width/cols,h=height/rows;
    const all=channel.traces.slice(0,channel.traceCount);
    const active=channel.traces[channel.traceIndex];
    const split=channel.traceLayout==='Split Display'&&all.length>1&&!(channel===sim.channel&&sim.wide);
    if(split) {
      const columns=Math.ceil(Math.sqrt(all.length)), lines=Math.ceil(all.length/columns);
      all.forEach((trace,i)=>drawCell(ctx,x+i%columns*w/columns,y+Math.floor(i/columns)*h/lines,w/columns,h/lines,
        sim,channel,sim.channels.indexOf(channel),trace,[],true));
    } else drawCell(ctx,x,y,w,h,sim,channel,sim.channels.indexOf(channel),active,
      channel===sim.channel&&sim.wide?[]:all.filter(trace=>trace!==active),channels.length>1);
  });
}

