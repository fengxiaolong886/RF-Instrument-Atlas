const maxOutput = 1024;
const tau = 2 * Math.PI;
const radians = Math.PI / 180;
const betaForWindow = { Minimum: 0, Normal: 6, Maximum: 13 };

function besselI0(value) {
  const square = value * value / 4;
  let term = 1;
  let sum = 1;
  for (let index = 1; index < 40; index += 1) {
    term *= square / (index * index);
    sum += term;
    if (term <= sum * Number.EPSILON) break;
  }
  return sum;
}

function normalizeType(type) {
  if (type === 'Bandpass') return 'band';
  if (type === 'Lowpass Step') return 'step';
  if (type === 'Lowpass Imp.' || type === 'Lowpass Impulse') return 'impulse';
  return null;
}

function uniformGrid(samples) {
  const first = samples[0]?.[0];
  const step = (samples.at(-1)?.[0] - first) / (samples.length - 1);
  if (!(Number.isFinite(first) && first >= 0 && Number.isFinite(step) && step > 0)) return null;
  const tolerance = Math.max(step * 1e-6, samples.at(-1)[0] * Number.EPSILON * 8);
  for (const [index, [frequency, db, degrees]] of samples.entries()) {
    if (!Number.isFinite(frequency) || Math.abs(frequency - (first + index * step)) > tolerance
      || !(Number.isFinite(db) || db === -Infinity) || !Number.isFinite(degrees)) return null;
  }
  return {first, step, tolerance};
}

function spectrumCoefficients(samples, beta, lowpass) {
  const re = new Float64Array(samples.length);
  const im = new Float64Array(samples.length);
  const normalizer = besselI0(beta);
  let weights = lowpass ? 1 : 0;
  let dcReal = 0;
  for (const [index, [,db,degrees]] of samples.entries()) {
    const amplitude = 10 ** (db / 20);
    if (!Number.isFinite(amplitude)) return null;
    const coordinate = lowpass ? (index + 1) / samples.length : 2 * index / (samples.length - 1) - 1;
    const weight = besselI0(beta * Math.sqrt(Math.max(0, 1 - coordinate ** 2))) / normalizer;
    const angle = (degrees % 360) * radians;
    const real = amplitude * Math.cos(angle);
    // A harmonic lowpass spectrum starts at one bin above DC. Extrapolate DC's real part.
    if (lowpass && index === 0) dcReal = 2 * real;
    if (lowpass && index === 1) dcReal -= real;
    re[index] = weight * real;
    im[index] = weight * amplitude * Math.sin(angle);
    weights += weight * (lowpass ? 2 : 1);
  }
  return {re, im, dcReal, weights};
}

function inverseAt(time, type, grid, spectrum) {
  const { re, im, dcReal, weights } = spectrum;
  const { first, step } = grid;
  // Reducing to a single alias period improves the precision of each increment.
  const cycles = (time * step) % 1;
  const increment = tau * cycles;
  const carrier = type === 'band' ? tau * ((time * first) % 1) : increment;
  const cosStep = Math.cos(increment);
  const sinStep = Math.sin(increment);
  let cosine = Math.cos(carrier);
  let sine = Math.sin(carrier);
  let sumRe = 0;
  let sumIm = 0;
  for (let index = 0; index < re.length; index += 1) {
    const real = re[index] * cosine - im[index] * sine;
    const imaginary = re[index] * sine + im[index] * cosine;
    if (type === 'step') {
      // Integrate the conjugate pair analytically from the start of the centered period.
      const baseline = ((index % 2) === 0 ? -1 : 1) * im[index];
      sumRe += (imaginary - baseline) / (Math.PI * (index + 1));
    } else {
      sumRe += real;
      sumIm += imaginary;
    }
    const nextCosine = cosine * cosStep - sine * sinStep;
    sine = sine * cosStep + cosine * sinStep;
    cosine = nextCosine;
  }
  if (type === 'step') return [dcReal * (time * step + 0.5) + sumRe, 0];
  if (type === 'impulse') return [(dcReal + 2 * sumRe) / weights, 0];
  return [sumRe / weights, sumIm / weights];
}

/**
 * Transform a uniformly sampled complex sweep to the time domain. The impulse
 * peak is window-normalized. Lowpass step uses an extrapolated DC term and
 * integrates the periodic impulse over the displayed time range.
 */
export function timeTrace(samples, {type = 'Bandpass', window = 'Normal', beta = null, start = null, stop = null} = {}) {
  if (samples.length < 2) return [];
  const mode = normalizeType(type);
  const selectedBeta = beta ?? betaForWindow[window];
  const grid = uniformGrid(samples);
  if (!mode || !Number.isFinite(selectedBeta) || selectedBeta < 0 || selectedBeta > 13 || !grid) return [];
  const lowpass = mode !== 'band';
  if (lowpass && Math.abs(grid.first - grid.step) > grid.tolerance) return [];
  const spectrum = spectrumCoefficients(samples, selectedBeta, lowpass);
  if (!spectrum) return [];

  const count = Math.min(maxOutput, lowpass ? 2 * samples.length + 1 : samples.length);
  const aliasPeriod = 1 / grid.step;
  const defaultStart = -Math.floor(count / 2) * aliasPeriod / count;
  const minimum = start ?? defaultStart;
  const maximum = stop ?? (defaultStart + aliasPeriod * (count - 1) / count);
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum >= maximum) return [];

  return Array.from({length:count}, (_,index) => {
    const time = index === count - 1 ? maximum : minimum + (maximum - minimum) * index / (count - 1);
    const [re,im] = inverseAt(time, mode, grid, spectrum);
    const amplitude = Math.hypot(re, im);
    const phase = Math.atan2(im, re) / radians;
    return [time, 20 * Math.log10(Math.max(amplitude, 1e-15)), phase];
  });
}
