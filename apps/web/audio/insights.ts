import type { Report } from "./dsp";
export function note(hz: number) {
  const n = Math.round(69 + 12 * Math.log2(hz / 440));
  return (
    ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"][n % 12] +
    (Math.floor(n / 12) - 1)
  );
}
export const steps = [
  "Comfortable low",
  "Repeat low",
  "Comfortable high",
  "Repeat high",
];
export function rangeTest(frames: Report["frames"]) {
  const values: number[] = [];
  for (let i = 0; i < 4; i++) {
    const start = i * 3.75 + 0.75;
    const part = frames.filter((f) => f.time >= start && f.time < start + 2.25);
    const valid = part
      .flatMap((f) => (f.hz === null ? [] : [f.hz]))
      .sort((a, b) => a - b);
    if (valid.length < 75) return null;
    const q = (p: number) => valid[Math.floor(valid.length * p)];
    if (12 * Math.log2(q(0.9) / q(0.1)) > 1.5) return null;
    values.push(q(0.5));
  }
  const [a, b, c, d] = values;
  if (
    Math.abs(12 * Math.log2(a / b)) > 1 ||
    Math.abs(12 * Math.log2(c / d)) > 1 ||
    Math.min(c, d) <= Math.max(a, b)
  )
    return null;
  return { low: Math.sqrt(a * b), high: Math.sqrt(c * d) };
}
// V1 maps time to angle, relative pitch to length and presence to gaps.
export function bands(report: Report) {
  const { frames, stats } = report;
  if (!stats) return [];
  return Array.from({ length: 144 }, (_, i) => {
    const part = frames.slice(
      Math.floor((i * frames.length) / 144),
      Math.floor(((i + 1) * frames.length) / 144),
    );
    const voiced = part.flatMap((f) => (f.hz === null ? [] : [f.hz]));
    if (!voiced.length) return null;
    const mean = voiced.reduce((a, b) => a + b, 0) / voiced.length;
    return Math.max(
      0.06,
      Math.min(1, 0.48 + Math.log2(mean / stats.median) * 0.45),
    );
  });
}

export function steadyWindow(frames: Report["frames"], start: number) {
  const valid = frames
    .flatMap((f) =>
      f.time >= start && f.time < start + 2 && f.hz !== null ? [f.hz] : [],
    )
    .sort((a, b) => a - b);
  if (valid.length < 75) return null;
  const q = (p: number) => valid[Math.round((valid.length - 1) * p)];
  return { median: q(0.5), cents: 1200 * Math.log2(q(0.9) / q(0.1)) };
}
