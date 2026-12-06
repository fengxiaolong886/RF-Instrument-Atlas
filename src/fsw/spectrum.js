import { frontEnd } from '../verification/tasks.js';

export const MIN = 2;
export const MAX = 13.6e9;

export function createSweep() {
  return { start: MIN, stop: MAX, rbw: 3e6, vbw: 3e6, reference: 0, division: 10,
    attenuation: 10, sweepTime: .02, signal: 'cw', trigger: 'Free Run', triggerLevel: -35,
    detector: 'Auto Peak', traceMode: 'Clear Write', channelBW: 5e6, spacing: 5e6,
    measurement: 'Spectrum', referenceSource: 'Internal', externalRef: 10e6, limit: null, correction: 0 };
}

export function configureFrequency(sweep, field, value) {
  const center = (sweep.start + sweep.stop) / 2;
  const span = sweep.stop - sweep.start;
  let { start, stop } = sweep;
  if (field === 'start') start = value;
  if (field === 'stop') stop = value;
  if (field === 'center') {
    if (value < MIN || value > MAX) throw new RangeError('Center frequency');
    const half = Math.min(span / 2, value - MIN, MAX - value);
    start = value - half;
    stop = value + half;
  }
  if (field === 'span') {
    const midpoint = Math.min(MAX - value / 2, Math.max(MIN + value / 2, center));
    start = midpoint - value / 2;
    stop = midpoint + value / 2;
  }
  if (!Number.isFinite(start + stop) || start < MIN || stop > MAX || start > stop) {
    throw new RangeError('Frequency range');
  }
  Object.assign(sweep, { start, stop });
}

const tones = { none: [], cw: [[1e9, -24]], two: [[1e9, -24], [1.0009e9, -30]], pulse: [[1e9, -24]], nr: [], noise: [] };
export function autoTarget(sweep) {
  if (sweep.signal === 'nr') return {center:6.8e9,span:20e6,reference:-10};
  if (sweep.signal === 'smw') {
    if (!sweep.linked) return null;
    const {frequency,level,kind,rate} = sweep.linked;
    return {center:frequency,span:kind==='iq'?Math.max(8e6,6*rate):8e6,reference:Math.ceil((level+8)/5)*5};
  }
  if (!tones[sweep.signal]?.length) return null;
  return {center:1e9,span:8e6,reference:-10};
}

const mw = db => 10 ** (db / 10);
const dbm = power => 10 * Math.log10(Math.max(1e-20, power));

export function receiverNoise(sweep,fixture){
  const gain=fixture?frontEnd(sweep,fixture).gain:0;
  const density=(fixture?.noiseDensity??-138)+sweep.attenuation-10-gain;
  return {density,power:density+10*Math.log10(sweep.rbw)};
}

export function tracePoints(sweep, shot = 0, fixture) {
  const { start, stop, signal, rbw, vbw, sweepTime, detector } = sweep;
  const input=fixture&&frontEnd(sweep,fixture);
  const source=fixture?(fixture.connected?fixture.tones:[]):tones[signal]??[];
  const fixtureTones=input?.overload?[...source,[source[0][0]-2.6e6,source[0][1]-34]]:source;
  const zero = start === stop;
  const count = fixture&&!zero?Math.min(4001,Math.max(901,Math.ceil(2*(stop-start)/rbw)+1)):901;
  const smooth = Math.min(1, Math.sqrt(vbw / rbw));
  const detectorOffset = { 'Positive Peak': 3, 'Negative Peak': -3, RMS: 0, Sample: -1 }[detector] ?? 0;
  const meanNoise=mw(receiverNoise(sweep,fixture).power+detectorOffset);
  return Array.from({ length: count }, (_, i) => {
    const fraction = i / (count - 1);
    const x = zero ? fraction * sweepTime : start + fraction * (stop - start);
    const f = zero ? start : x;
    const grain = Math.sin(i * 2.33 + shot * .73) * Math.cos(i * .74 + shot * .32);
    let power = meanNoise*(1+.65*grain*smooth);
    for (const [tone, level] of fixtureTones) {
      const width = zero ? rbw : Math.max(rbw, (stop - start) / (count - 1) * .65);
      const pulse = (x % .004) >= .001 && (x % .004) <= .0025;
      const envelope = signal === 'pulse' && zero && !pulse ? -90 : 0;
      const received=level-(input?.pad??0)-(input?.overload?2:0);
      power += mw(received + envelope) * Math.exp(-Math.LN2 * (2 * (f - tone) / width) ** 2);
    }
    if (signal === 'smw' && sweep.linked) {
      const {kind,frequency,level,rate} = sweep.linked;
      const samplingWidth = zero ? 0 : (stop-start)/(count-1)*.65;
      const width = Math.max(Math.hypot(rbw,kind==='iq'?rate:0),samplingWidth);
      const fraction = kind==='iq'?Math.min(1,rbw/width):1;
      power += mw(level)*fraction*Math.exp(-Math.LN2*(2*(f-frequency)/width)**2);
    }
    if (signal === 'nr') {
      const main = Math.exp(-((Math.abs(f - 6.8e9) / 2.25e6) ** 10));
      const neighbors = Math.exp(-((Math.abs(Math.abs(f - 6.8e9) - 5e6) / 1.7e6) ** 6));
      power += (mw(-35) * main + mw(-80) * neighbors) * (1 + grain * .23) * Math.min(1, rbw / 1e5);
    }
    return { x, y: dbm(power) + sweep.correction };
  });
}

export function peak(points) {
  return points.reduce((top, point) => point.y > top.y ? point : top);
}

export function channelPower(points, center, bandwidth, binWeight = 1) {
  return dbm(points.reduce((total, point) =>
    Math.abs(point.x - center) <= bandwidth / 2 ? total + mw(point.y) * binWeight : total, 0));
}






