import { makeIQ, output } from './signal.js';

export function frequency(value) {
  const [unit, scale] = value >= 1e9 ? ['GHz',1e9] : value >= 1e6 ? ['MHz',1e6] : ['kHz',1e3];
  return Number((value/scale).toPrecision(10))+' '+unit;
}

function axes(ctx,x,y,w,h){
  ctx.strokeStyle='#39515c';ctx.lineWidth=1;
  for(let i=0;i<=8;i++){
    ctx.beginPath();ctx.moveTo(x+w*i/8,y);ctx.lineTo(x+w*i/8,y+h);ctx.stroke();
  }
  for(let i=0;i<=4;i++){
    ctx.beginPath();ctx.moveTo(x,y+h*i/4);ctx.lineTo(x+w,y+h*i/4);ctx.stroke();
  }
}

export function sampleWindow(count,rate){
  return Math.max(0,count-1)/rate;
}

function timeLabel(seconds){
  if(seconds>=1)return Number(seconds.toPrecision(4))+' s';
  if(seconds>=.001)return Number((seconds*1e3).toPrecision(4))+' ms';
  return Number((seconds*1e6).toPrecision(4))+' μs';
}

function plot(ctx,coords,w,h,rate){
  const points = coords.length > 180 ? coords.slice(0,180) : coords;
  const max = Math.max(1.55,...points.flat().map(Math.abs));
  const x=44,y=28,pw=w*.57,ph=h-66,side=ph,start=w-side-35;
  axes(ctx,x,y,pw,ph);
  axes(ctx,start,y,side,side);
  for(const [axis,color] of [[0,'#eed594'],[1,'#91ddcc']]){
    ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.beginPath();
    points.forEach((pt,i)=>ctx[i?'lineTo':'moveTo'](x+i*pw/Math.max(1,points.length-1),y+ph*(.5-pt[axis]/(2*max))));
    ctx.stroke();
  }
  ctx.fillStyle='#a9e6ce';
  for(const [i,q] of points){
    ctx.beginPath();ctx.arc(start+side*(.5+i/(max*2)),y+side*(.5-q/(max*2)),2.6,0,Math.PI*2);ctx.fill();
  }
  ctx.fillText('I / Q',x,y-8);ctx.fillText('I/Q',start,y-8);
  ctx.fillText('0',x,y+ph+22);
  const end=timeLabel(sampleWindow(points.length,rate));
  ctx.fillText(end,x+pw-ctx.measureText(end).width,y+ph+22);
}

export function drawPreview(canvas,state,destination,files,tr,active){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.fillStyle='#111d26';ctx.fillRect(0,0,w,h);ctx.font='16px Consolas, monospace';
  const rf=destination.startsWith('RF ');
  const stream=state.routing[destination];
  let result=rf ? output(state,destination.at(-1)) : {stream,type:'off'};
  if(!rf && stream && state.enabledIO[destination]){
    const path=state.paths[stream];
    result.type=path.input?'external':path.armed?'waiting':!path.running?'nodata':path.source==='ARB'?'arb':path.source==='EUTRA/LTE'?'lte':'iq';
  }
  if(!active)result={type:'off'};
  const labels={
    off:tr('输出关闭','Output off'),cw:tr('连续波','Continuous wave'),
    waiting:tr('等待外部触发','Waiting for external trigger'),
    nodata:tr('没有有效基带流','No valid baseband stream'),
    lte:tr('LTE 设置已启用，标准波形由实机生成','LTE settings enabled; waveform generation requires the instrument'),
    external:tr('外部 I/Q 路由已启用，训练台未采样信号','External IQ routed; samples are unavailable in the trainer'),
    arb:tr('ARB 波形回放','ARB waveform playback'),
    iq:tr('自定义数字调制','Custom digital modulation')
  };
  const prefix=rf && active && result.type!=='off' ? frequency(result.frequency)+' · '+result.level.toFixed(2)+' dBm · ' : '';
  const source=state.paths[result.stream];
  if(result.type==='cw'){
    const center=w*.5;
    axes(ctx,44,25,w-88,h-65);
    ctx.strokeStyle='#eed594';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(44,h-40);ctx.lineTo(center-1,h-40);ctx.lineTo(center,37);
    ctx.lineTo(center+1,h-40);ctx.lineTo(w-44,h-40);ctx.stroke();
    ctx.fillStyle='#d4eee7';ctx.textAlign='center';ctx.fillText(frequency(result.frequency),center,h-14);ctx.textAlign='left';
  }else if(result.type==='iq'){
    plot(ctx,makeIQ(source),w,h,source.rate);
  }else if(result.type==='arb'&&files[result.stream]?.length){
    plot(ctx,files[result.stream],w,h,source.rate);
  }else{
    ctx.fillStyle='#a9c3ca';ctx.textAlign='center';
    ctx.font='19px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.fillText(result.type==='arb'?tr('请在 ARB 中载入本地 I/Q CSV','Load a local IQ CSV in ARB'):labels[result.type],w/2,h/2,w-34);
    ctx.textAlign='left';
  }
  return prefix+labels[result.type]+(source&&result.type==='iq'?' · '+source.format:'')+
    (source?.noise && result.type==='iq'?' · SNR '+source.snr+' dB':'');
}

