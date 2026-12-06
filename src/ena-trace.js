function wrapPhase(degrees) {
  const wrapped = ((degrees % 360) + 540) % 360 - 180;
  return wrapped === -180 && degrees > 0 ? 180 : wrapped;
}

function unwrapPhases(samples) {
  let previous;
  return samples.map(([, , phase]) => {
    if (!Number.isFinite(phase)) return NaN;
    previous = previous === undefined ? phase : previous + wrapPhase(phase - previous);
    return previous;
  });
}

function phaseValues(samples, {electricalDelay = 0, phaseOffset = 0} = {}) {
  return unwrapPhases(samples).map((phase, index) =>
    phase + samples[index][0] * electricalDelay * 360 + phaseOffset);
}

export function adjustedPhases(samples, settings) {
  return phaseValues(samples, settings).map(wrapPhase);
}

function groupDelay(samples, phases, index) {
  const left = Math.max(0, index - 1);
  const right = Math.min(index + 1, samples.length - 1);
  const hertz = samples[right][0] - samples[left][0];
  return hertz ? (phases[left] - phases[right]) / (360 * hertz) : 0;
}

function smoothValues(samples, values, aperture) {
  if (values.length < 3 || !Number.isFinite(aperture) || aperture <= 0) return values;
  const sorted = samples
    .map(([stimulus], index) => ({stimulus, index, value: values[index]}))
    .sort((a,b) => a.stimulus - b.stimulus);
  const width = (sorted.at(-1).stimulus - sorted[0].stimulus) * Math.min(aperture, 100) / 200;
  if (!width) return values;
  const result = Array(values.length);
  let left = 0;
  let right = 0;
  let sum = 0;
  let count = 0;
  for (const {stimulus,index} of sorted) {
    while (right < sorted.length && sorted[right].stimulus <= stimulus + width) {
      const {value} = sorted[right++];
      if (Number.isFinite(value)) {
        sum += value;
        count += 1;
      }
    }
    while (left < right && sorted[left].stimulus < stimulus - width) {
      const {value} = sorted[left++];
      if (Number.isFinite(value)) {
        sum -= value;
        count -= 1;
      }
    }
    result[index] = count ? sum / count : values[index];
  }
  return result;
}

export function formatValues(samples, format, settings = {}) {
  const phases = phaseValues(samples, settings);
  const values = samples.map(([,db], index) => {
    const phase = phases[index];
    switch (format) {
      case 'Phase': return wrapPhase(phase);
      case 'Positive Phase': return ((phase % 360) + 360) % 360;
      case 'Expand Phase':
      case 'Expanded Phase': return phase;
      case 'Group Delay': return groupDelay(samples, phases, index);
      case 'Lin Mag':
      case 'Linear Mag': return 10 ** (db / 20);
      case 'Real': return 10 ** (db / 20) * Math.cos(phase * Math.PI / 180);
      case 'Imaginary': return 10 ** (db / 20) * Math.sin(phase * Math.PI / 180);
      case 'SWR': {
        const rho = 10 ** (db / 20);
        return rho < 1 ? (1 + rho) / (1 - rho) : Infinity;
      }
      default: return db;
    }
  });
  return settings.smoothing ? smoothValues(samples, values, settings.aperturePercent ?? 1) : values;
}

export function limitResult(samples, values, limits = [], {nearestPoint = true} = {}) {
  if (!samples.length || samples.length !== values.length) return null;
  let minimum = Infinity;
  let maximum = -Infinity;
  for (const [stimulus] of samples) {
    minimum = Math.min(minimum, stimulus);
    maximum = Math.max(maximum, stimulus);
  }
  let evaluated = false;
  const failed = new Set();
  for (const {type,x1,x2,y1,y2} of limits) {
    if (!['MAX','MIN'].includes(type) || ![x1,x2,y1,y2].every(Number.isFinite)) continue;
    const low = Math.min(x1,x2);
    const high = Math.max(x1,x2);
    if (high < minimum || low > maximum) continue;
    let nearest = 0;
    if (x1 === x2 && nearestPoint) {
      for (let index = 1; index < samples.length; index += 1) {
        if (Math.abs(samples[index][0] - x1) < Math.abs(samples[nearest][0] - x1)) nearest = index;
      }
    }
    samples.forEach(([stimulus], index) => {
      const value = values[index];
      const inRange = x1 === x2 && nearestPoint ? index === nearest : stimulus >= low && stimulus <= high;
      if (!inRange || Number.isNaN(value)) return;
      evaluated = true;
      const threshold = x1 === x2 ? y1 : y1 + (stimulus - x1) * (y2 - y1) / (x2 - x1);
      if (type === 'MAX' ? value > threshold : value < threshold) failed.add(index);
    });
  }
  return evaluated ? {passed: failed.size === 0, failedPoints: [...failed].sort((a,b) => a - b)} : null;
}

const operators = {
  'Data + Memory': '+', ADD: '+',
  'Data - Memory': '-', SUB: '-', SUBT: '-',
  'Data * Memory': '*', MULT: '*',
  'Data / Memory': '/', DIV: '/'
};

function toComplex([,db,phase]) {
  const magnitude = 10 ** (db / 20);
  const angle = phase * Math.PI / 180;
  return [magnitude * Math.cos(angle), magnitude * Math.sin(angle)];
}

export function complexTraceMath(samples, memory, operation) {
  const operator = operators[operation] ?? operation;
  if (!['+','-','*','/'].includes(operator) || !memory || memory.length !== samples.length
    || samples.some(([stimulus], index) => stimulus !== memory[index][0])) return samples;

  return samples.map((sample, index) => {
    const [stimulus,db,phase] = sample;
    const [,memoryDb,memoryPhase] = memory[index];
    if (operator === '*') return [stimulus, db + memoryDb, wrapPhase(phase + memoryPhase)];
    if (operator === '/') {
      if (memoryDb === -Infinity) return [stimulus, NaN, NaN];
      return [stimulus, db - memoryDb, wrapPhase(phase - memoryPhase)];
    }
    const [a,b] = toComplex(sample);
    const [c,d] = toComplex(memory[index]);
    const re = operator === '+' ? a + c : a - c;
    const im = operator === '+' ? b + d : b - d;
    const magnitude = Math.hypot(re, im);
    return [stimulus, 20 * Math.log10(magnitude), magnitude ? wrapPhase(Math.atan2(im,re) * 180 / Math.PI) : 0];
  });
}
