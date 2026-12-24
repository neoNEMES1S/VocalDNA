// Local prototype v2. Input is mono PCM, resampled by OfflineAudioContext.
export const rate = 16000;
const maxLag = rate / 50;
const windowSize = 640;
const hop = 320;
const db = (power: number) => (power > 0 ? 10 * Math.log10(power) : null);

// YIN cumulative mean normalized difference, first sufficiently periodic dip.
function pitch(x: Float32Array, start: number, d: Float64Array) {
  let sum = 0;
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    let diff = 0;
    for (let j = start; j < start + windowSize; j++) {
      const delta = x[j] - x[j + lag];
      diff += delta * delta;
    }
    sum += diff;
    d[lag] = sum === 0 ? 1 : (lag * diff) / sum;
    const i = lag - 1;
    if (i >= 13 && d[i] < 0.12 && d[i] < d[i - 1] && d[i] <= d[lag]) {
      const shift =
        (0.5 * (d[i - 1] - d[lag])) / (d[i - 1] + d[lag] - 2 * d[i]);
      const hz = rate / (i + shift);
      return hz >= 50 && hz <= 1200 ? hz : null;
    }
  }
  return null;
}
export function analyze(samples: Float32Array) {
  let energy = 0,
    clipped = 0;
  for (const s of samples) {
    energy += s * s;
    if (Math.abs(s) >= 0.99) clipped++;
  }
  const duration = samples.length / rate;
  const level = db(energy / samples.length);
  const issue =
    duration < 15
      ? "Record for at least 15 seconds."
      : duration > 60.5
        ? "Take too long. Try recording again."
        : level === null || level < -50
          ? "Very little sound. Check your mic and move closer."
          : clipped / samples.length > 0.005
            ? "Possible clipping. Move away from the mic or lower its gain."
            : null;
  const frames: { time: number; hz: number | null }[] = [];
  const valid: number[] = [];
  const d = new Float64Array(maxLag + 2);
  if (!issue)
    for (
      let start = 0;
      start + windowSize + maxLag < samples.length;
      start += hop
    ) {
      let power = 0;
      for (let j = start; j < start + windowSize; j++) power += samples[j] ** 2;
      const hz = power / windowSize > 1e-5 ? pitch(samples, start, d) : null;
      if (hz !== null) valid.push(hz);
      frames.push({ time: (start + windowSize / 2) / rate, hz });
    }
  const fraction = frames.length ? valid.length / frames.length : null;
  const quality =
    issue ??
    (fraction === null || fraction < 0.1
      ? "Too little consistent pitch. Try a quieter room or a steady hum."
      : null);
  valid.sort((a, b) => a - b);
  const percentile = (q: number) => valid[Math.round((valid.length - 1) * q)];
  return {
    duration,
    spectrum: quality ? null : spectrum(samples, frames),
    level,
    quality,
    fraction,
    frames: quality ? [] : frames,
    stats: quality
      ? null
      : {
          median: percentile(0.5),
          low: percentile(0.05),
          high: percentile(0.95),
          mean: valid.reduce((a, b) => a + b, 0) / valid.length,
        },
  };
}
export type Report = ReturnType<typeof analyze>;

// 64 ms Hann windows, 40 ms hop. Summaries use the one-sided power spectrum.
function spectrum(samples: Float32Array, frames: { hz: number | null }[]) {
  const n = 1024,
    bins = n / 2,
    step = rate / n;
  const real = new Float64Array(n),
    imag = new Float64Array(n);
  const taper = Float64Array.from(
    { length: n },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)),
  );
  const reversed = Uint16Array.from({ length: n }, (_, k) => {
    let j = 0;
    for (let bit = 0; bit < 10; bit++) {
      j = (j << 1) | (k & 1);
      k >>= 1;
    }
    return j;
  });
  const rows: {
    time: number;
    level: number | null;
    centroid: number | null;
    bands: Uint8Array;
  }[] = [];
  const totals = new Float64Array(bins);
  let peak = 0,
    harmonic = 0,
    voicedEnergy = 0;
  for (let offset = 0; offset + n <= samples.length; offset += hop * 2) {
    let power = 0;
    for (let j = 0; j < n; j++) {
      const s = samples[offset + j];
      power += s * s;
      real[reversed[j]] = s * taper[j];
    }
    imag.fill(0);
    for (let width = 2; width <= n; width *= 2) {
      const half = width / 2,
        cos = Math.cos((-2 * Math.PI) / width),
        sin = Math.sin((-2 * Math.PI) / width);
      let c = 1,
        s = 0;
      for (let j = 0; j < half; j++) {
        for (let u = j; u < n; u += width) {
          const v = u + half;
          const a = c * real[v] - s * imag[v],
            b = c * imag[v] + s * real[v];
          real[v] = real[u] - a;
          imag[v] = imag[u] - b;
          real[u] += a;
          imag[u] += b;
        }
        const next = c * cos - s * sin;
        s = c * sin + s * cos;
        c = next;
      }
    }
    const f0 = frames[Math.round((offset + n / 2 - windowSize / 2) / hop)]?.hz;
    const bands = new Uint8Array(128);
    let sum = 0,
      weighted = 0;
    for (let i = 1; i < bins; i++) {
      const p = real[i] ** 2 + imag[i] ** 2;
      const freq = i * step;
      totals[i] += p;
      sum += p;
      weighted += freq * p;
      // Four FFT bins per display band, peak amplitude mapped to -90..0 dBFS.
      const amplitude = (4 * Math.sqrt(p)) / n;
      bands[i >> 2] = Math.max(
        bands[i >> 2],
        Math.min(
          255,
          Math.round(((90 + 20 * Math.log10(amplitude)) * 255) / 90),
        ),
      );
      if (f0) {
        voicedEnergy += p;
        const multiple = Math.round(freq / f0);
        if (
          multiple > 0 &&
          Math.abs(freq - multiple * f0) <= Math.min(f0 * 0.25, step * 1.5)
        )
          harmonic += p;
      }
    }
    rows.push({
      time: (offset + n / 2) / rate,
      level: db(power / n),
      centroid: power / n > 1e-5 && sum ? weighted / sum : null,
      bands,
    });
  }
  let sum = 0,
    weighted = 0;
  totals.forEach((p, i) => {
    sum += p;
    weighted += p * i * step;
    if (p > totals[peak]) peak = i;
  });
  let cumulative = 0,
    k = 0;
  while (k < bins - 1 && cumulative < sum * 0.85) cumulative += totals[++k];
  const levels = rows
    .flatMap((r) => (r.level === null || r.level < -50 ? [] : [r.level]))
    .sort((a, b) => a - b);
  const spread = levels.length
    ? levels[Math.floor(levels.length * 0.95)] -
      levels[Math.floor(levels.length * 0.05)]
    : null;
  return sum
    ? {
        rows,
        centroid: weighted / sum,
        rolloff: k * step,
        peak: peak * step,
        spread,
        harmonicFraction: voicedEnergy ? harmonic / voicedEnergy : null,
      }
    : null;
}
