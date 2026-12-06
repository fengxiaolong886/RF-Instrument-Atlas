export const frequencyLimits = [300e3, 20e9];
export const sweepTypes = ['Linear Freq','Log Freq','Segment','Power Sweep'];
export const ports = [1,2,3,4];
export const portPairs = ports.flatMap(a => ports.filter(b => b > a).map(b => [a,b]));
export const emptySegment = {on:true,start:847.5e6,stop:1047.5e6,points:201,ifbw:10000,power:0,delay:0,time:0,mode:'Stepped'};

export function samplesFor(channel, port, rfOut) {
  const list = [];
  const add = (start,stop,points,log,segment = null) => {
    for (let index=0;index<points;index++) {
      const t=index/(points-1);
      const x=log ? start * (stop/start)**t : start+(stop-start)*t;
      const f=channel.sweepType==='Power Sweep' ? channel.cw : channel.start===channel.stop && !segment ? channel.start : x;
      const power=channel.sweepType==='Power Sweep' ? x : segment && channel.segmentPower ? segment.power
        : (channel.coupled ? channel.power : channel.portPower[port-1]) + (channel.slopeOn ? f/1e9*channel.slope : 0);
      const ifbw=segment && channel.segmentIFBW ? segment.ifbw : channel.ifbw;
      list.push({x,f,power:(rfOut ? power : -150),ifbw});
    }
  };
  if (channel.sweepType==='Segment') {
    for(const row of channel.segments) if (row.on) add(row.start,row.stop,row.points,false,row);
  } else if (channel.sweepType==='Power Sweep') add(channel.powerStart,channel.powerStop,channel.points,false);
  else if (channel.start===channel.stop) add(0,channel.time || .1,channel.points,false);
  else add(channel.start,channel.stop,channel.points,channel.sweepType==='Log Freq');
  return list;
}

export function validSegments(rows) {
  const enabled=rows.filter(row=>row.on);
  return enabled.length > 0 && enabled.every((row,i)=>[row.start,row.stop,row.ifbw,row.power,row.delay,row.time].every(Number.isFinite)
    && row.start>=frequencyLimits[0] && row.stop<=frequencyLimits[1] && row.start<=row.stop
    && (i===0 || row.start>=enabled[i-1].stop) && Number.isInteger(row.points) && row.points>=2
    && row.ifbw>=10 && row.ifbw<=1.5e6 && row.power>=-85 && row.power<=10
    && row.delay>=0 && row.time>=0) && enabled.reduce((sum,row)=>sum+row.points,0)<=1601;
}

export function referenceAxis(channel) {
  if(channel.sweepType==='Power Sweep') return 'dBm';
  if(channel.start===channel.stop && channel.sweepType!=='Segment') return 's';
  return 'Hz';
}

export function coversFrequencyRange(channel,start,stop){
  if(referenceAxis(channel)!=='Hz')return false;
  if(channel.sweepType!=='Segment')return channel.start<=start&&channel.stop>=stop;
  let edge=start;
  for(const segment of channel.segments){
    if(!segment.on||segment.stop<edge)continue;
    if(segment.start>edge)return false;
    edge=segment.stop;
    if(edge>=stop)return true;
  }
  return false;
}

export function calibrationSettings(channel) {
  const enabled=channel.segments.filter(row=>row.on);
  return {
    span: channel.sweepType==='Segment' ? [enabled[0]?.start, enabled.at(-1)?.stop] : [channel.start,channel.stop],
    points: channel.points, power: channel.power, ifbw:channel.ifbw, type:channel.sweepType,
    spectrum: JSON.stringify(channel.sweepType==='Segment' ? enabled : [channel.coupled,channel.portPower,channel.slope,channel.slopeOn,channel.cw,channel.powerStart,channel.powerStop])
  };
}

export function calibrationFlag(channel, trace) {
  if (!channel.corrected) return 'Off';
  if (!channel.availableCal) return '---';
  const covered=channel.calibrationSets?.find(set=>Array.from(trace.parameter.slice(1)).every(port=>set.ports.includes(Number(port))));
  if (!covered) return '---';
  const current=calibrationSettings(channel), saved=covered.settings;
  if (current.span[0]<saved.span[0] || current.span[1]>saved.span[1]) return 'C!';
  if (JSON.stringify(current)!==JSON.stringify(saved)) return 'C?';
  return 'Cor';
}
