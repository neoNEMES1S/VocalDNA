// Local prototype v1. Input is mono PCM, resampled by OfflineAudioContext.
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
