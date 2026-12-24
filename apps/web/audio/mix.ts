// Render only the supplied recordings. No source is connected to a live output.
export type Settings = {
  voice: number;
  second: number;
  offset: number;
  bass: number;
  treble: number;
  room: number;
  transpose: number;
};
export const defaults: Settings = {
  voice: 100,
  second: 60,
  offset: 0,
  bass: 0,
  treble: 0,
  room: 0,
  transpose: 0,
};
const rate = 44100;

export function wav(samples: Float32Array, sampleRate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const write = (offset: number, value: string) =>
    [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  write(0, "RIFF");
  view.setUint32(4, buffer.byteLength - 8, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let peak = 1;
  for (const x of samples) peak = Math.max(peak, Math.abs(x));
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + 2 * i, Math.round((samples[i] * 32767) / peak), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export async function render(
  url: string,
  extra: File | null,
  settings: Settings,
) {
  const decoder = new OfflineAudioContext(1, 1, rate);
  const first = await decoder.decodeAudioData(
    await (await fetch(url)).arrayBuffer(),
  );
  if (
    extra &&
    (!extra.type.startsWith("audio/") || extra.size > 12 * 1024 * 1024)
  )
    throw Error();
  const second = extra
    ? await decoder.decodeAudioData(await extra.arrayBuffer())
    : null;
  if (second && (second.duration > 61 || second.numberOfChannels > 2))
    throw Error();
  const speed = 2 ** (settings.transpose / 12);
  const offset = settings.offset / 1000;
  const duration =
    Math.max(first.duration / speed, second ? second.duration + offset : 0) +
    (settings.room ? 0.28 : 0);
  const ctx = new OfflineAudioContext(1, Math.ceil(duration * rate), rate);
  const bass = ctx.createBiquadFilter(),
    treble = ctx.createBiquadFilter();
  bass.type = "lowshelf";
  bass.frequency.value = 250;
  bass.gain.value = settings.bass;
  treble.type = "highshelf";
  treble.frequency.value = 3200;
  treble.gain.value = settings.treble;
  bass.connect(treble).connect(ctx.destination);
  function add(
    buffer: AudioBuffer,
    target: AudioNode,
    gain: number,
    shift: number,
    ratio: number,
  ) {
    const node = ctx.createBufferSource(),
      level = ctx.createGain();
    node.buffer = buffer;
    node.playbackRate.value = ratio;
    level.gain.value = gain / 100;
    node.connect(level).connect(target);
    node.start(Math.max(shift, 0), Math.max(-shift, 0));
  }
  add(first, bass, settings.voice, 0, speed);
  if (second) add(second, ctx.destination, settings.second, offset, 1);
  // Early reflections of the recorded voice, progressively attenuated.
  if (settings.room)
    for (const time of [
      0.019, 0.031, 0.047, 0.061, 0.083, 0.103, 0.131, 0.157, 0.193, 0.229,
      0.269,
    ]) {
      const delay = ctx.createDelay(0.3),
        gain = ctx.createGain();
      delay.delayTime.value = time;
      gain.gain.value = (settings.room / 100) * 0.21 * Math.exp(-time * 10);
      treble.connect(delay).connect(gain).connect(ctx.destination);
    }
  const out = await ctx.startRendering();
  return wav(out.getChannelData(0), rate);
}
