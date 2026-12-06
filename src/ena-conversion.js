export const conversionUnits = Object.freeze({
  'Z:Reflection': 'Ω',
  'Z:Transmission': 'Ω',
  'Y:Reflection': 'S',
  'Y:Transmission': 'S',
  '1/S': '',
  'Z:Trans-Shunt': 'Ω',
  'Y:Trans-Shunt': 'S',
  Conjugation: ''
});

export const conversionModes = Object.freeze(Object.keys(conversionUnits));

const radians = Math.PI / 180;

function checkImpedance(value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('Reference impedance must be finite and positive');
}

function normalizedPhase(degrees) {
  const phase = ((degrees % 360) + 360) % 360;
  return phase > 180 ? phase - 360 : phase;
}

function rectangular(db, phase) {
  const magnitude = 10 ** (db / 20);
  const angle = phase * radians;
  return [
    Math.abs(phase % 180) === 90 ? 0 : magnitude * Math.cos(angle),
    phase % 180 === 0 ? 0 : magnitude * Math.sin(angle)
  ];
}

function ratio(stimulus, numerator, denominator) {
  const [a, b] = numerator;
  const [c, d] = denominator;
  const top = Math.hypot(a, b);
  const bottom = Math.hypot(c, d);
  // Subtract logarithms rather than divide first to preserve extreme magnitudes.
  const db = 20 * (Math.log10(top) - Math.log10(bottom));
  const phase = bottom === 0 ? NaN : top === 0 ? 0
    : normalizedPhase((Math.atan2(b, a) - Math.atan2(d, c)) / radians);
  return [stimulus, db, phase];
}

export function convertParameter(samples, mode, z0a = 50, z0b = 50) {
  if (!mode || mode === 'Off' || mode === 'OFF') return samples;
  if (!Object.hasOwn(conversionUnits, mode)) throw new RangeError('Unknown conversion mode: ' + mode);
  if (mode === '1/S' || mode === 'Conjugation') {
    return samples.map(([stimulus, db, phase]) => [
      stimulus,
      mode === '1/S' ? -db : db,
      mode === '1/S' && db === -Infinity ? NaN : normalizedPhase(-phase)
    ]);
  }

  checkImpedance(z0a);
  if (mode.endsWith('Reflection')) {
    return samples.map(([stimulus, db, phase]) => {
      const [real, imag] = rectangular(db, phase);
      const numerator = [z0a * (1 + real), z0a * imag];
      const denominator = [1 - real, -imag];
      return mode === 'Z:Reflection' ? ratio(stimulus, numerator, denominator) : ratio(stimulus, denominator, numerator);
    });
  }

  checkImpedance(z0b);
  const shunt = mode.endsWith('Trans-Shunt');
  // The shunt formula is the series formula in admittance coordinates.
  const a = shunt ? 1 / z0a : z0a;
  const b = shunt ? 1 / z0b : z0b;
  const geometricTerm = 2 * Math.sqrt(a) * Math.sqrt(b);
  const sum = a + b;
  const reciprocal = shunt ? mode === 'Z:Trans-Shunt' : mode === 'Y:Transmission';
  return samples.map(([stimulus, db, phase]) => {
    const [real, imag] = rectangular(db, phase);
    const numerator = [geometricTerm - sum * real, -sum * imag];
    const denominator = [real, imag];
    return reciprocal ? ratio(stimulus, denominator, numerator) : ratio(stimulus, numerator, denominator);
  });
}

export function renormalizeReflection(samples, from = 50, to = 50) {
  checkImpedance(from);
  checkImpedance(to);
  if (from === to) return samples;

  // Compose Z = from(1 + Γ)/(1 - Γ) with (Z - to)/(Z + to), canceling 1 - Γ
  // so an ideal open can be computed without an infinite intermediate impedance.
  const sum = from + to;
  const delta = from - to;
  return samples.map(([stimulus, db, phase]) => {
    const [real, imag] = rectangular(db, phase);
    return ratio(stimulus, [delta + sum * real, sum * imag], [sum + delta * real, delta * imag]);
  });
}
