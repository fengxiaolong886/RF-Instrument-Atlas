const tau = 2 * Math.PI;
const maxSamples = 32768;

// The E5071C defines gate ends at the -6 dB points and documents these cutoff times
// as multiples of 1 / span. Our edge profile is a raised-cosine teaching approximation.
const cutoff = {Minimum: 1.4, Normal: 2.8, Wide: 4.4, Maximum: 12.7};
export function minimumGateSpan(shape,frequencySpan) {
  return 2*cutoff[shape]/frequencySpan;
}

function transform(re, im, inverse) {
  const length = re.length;
  for (let index = 1, reverse = 0; index < length; index += 1) {
    let bit = length >> 1;
    while (reverse & bit) {
      reverse ^= bit;
      bit >>= 1;
    }
    reverse ^= bit;
    if (index < reverse) {
      let temporary = re[index];
      re[index] = re[reverse];
      re[reverse] = temporary;
      temporary = im[index];
      im[index] = im[reverse];
      im[reverse] = temporary;
    }
  }

  for (let width = 2; width <= length; width *= 2) {
    const half = width / 2;
    const angle = (inverse ? tau : -tau) / width;
    for (let offset = 0; offset < half; offset += 1) {
      const cos = Math.cos(angle * offset);
      const sin = Math.sin(angle * offset);
      for (let left = offset; left < length; left += width) {
        const right = left + half;
        const real = re[right] * cos - im[right] * sin;
        const imaginary = re[right] * sin + im[right] * cos;
        re[right] = re[left] - real;
        im[right] = im[left] - imaginary;
        re[left] += real;
        im[left] += imaginary;
      }
    }
  }

  if (!inverse) return;
  for (let index = 0; index < length; index += 1) {
    re[index] /= length;
    im[index] /= length;
  }
}

function edge(distance, width) {
  const fraction = distance / width + 0.5;
  if (fraction <= 0) return 0;
  if (fraction >= 1) return 1;
  return (1 - Math.cos(Math.PI * fraction)) / 2;
}

/**
 * Gate a complex sweep by weighting its baseband impulse response over an alias period.
 * Transforming back returns the original frequency bins, including for a padded FFT.
 * Invalid or disabled gates preserve the input reference.
 */
export function gateSpectrum(samples, {enabled, start, stop, type = 'Bandpass', shape = 'Normal'} = {}) {
  const width = cutoff[shape];
  if (!enabled || !Number.isFinite(start) || !Number.isFinite(stop) || stop <= start
    || !Number.isFinite(width) || !['Bandpass','Notch'].includes(type)
    || samples.length < 2 || samples.length > maxSamples) return samples;

  const first = samples[0][0];
  const last = samples.at(-1)[0];
  const span = last - first;
  const step = span / (samples.length - 1);
  if (!Number.isFinite(first) || first < 0 || !Number.isFinite(step) || step <= 0) return samples;
  const tolerance = Math.max(step * 1e-6, last * Number.EPSILON * 8);
  const size = 2 ** Math.ceil(Math.log2(samples.length));
  const real = new Float64Array(size);
  const imaginary = new Float64Array(size);
  for (const [index, [frequency, db, phase]] of samples.entries()) {
    const magnitude = 10 ** (db / 20);
    if (!Number.isFinite(frequency) || Math.abs(frequency - (first + step * index)) > tolerance
      || !Number.isFinite(magnitude) || !Number.isFinite(phase)) return samples;
    const angle = (phase % 360) * Math.PI / 180;
    real[index] = magnitude * Math.cos(angle);
    imaginary[index] = magnitude * Math.sin(angle);
  }

  transform(real, imaginary, true);
  const period = 1 / step;
  const center = start + (stop - start) / 2;
  const cutoffTime = width / span;
  for (let index = 0; index < size; index += 1) {
    const bin = index * period / size;
    const time = bin + Math.round((center - bin) / period) * period;
    const pass = Math.min(edge(time - start, cutoffTime), edge(stop - time, cutoffTime));
    const weight = type === 'Notch' ? 1 - pass : pass;
    real[index] *= weight;
    imaginary[index] *= weight;
  }
  transform(real, imaginary, false);

  return samples.map(([frequency], index) => {
    const re = real[index];
    const im = imaginary[index];
    const magnitude = Math.hypot(re, im);
    const phase = magnitude < 1e-15 ? 0 : Math.atan2(im, re) * 180 / Math.PI;
    return [frequency, 20 * Math.log10(Math.max(magnitude, 1e-15)), phase];
  });
}

