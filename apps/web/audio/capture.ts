import type { Selection } from "../library";
import { rate, type Report } from "./dsp";

export type Phase =
  | "Ready"
  | "Requesting mic"
  | "Get ready"
  | "Recording"
  | "Paused"
  | "Processing";
type Events = {
  status: (state: Phase) => void;
  position: (seconds: number) => void;
  timer: (seconds: number) => void;
  meter: (node: AnalyserNode | null) => void;
  fail: (message: string) => void;
  done: (blob: Blob, report?: Report, error?: string) => void;
};

export class Capture {
  private backing?: AudioBufferSourceNode;
  private buffer?: AudioBuffer;
  private trackStart = 0;
  private play() {
    if (!this.context || !this.buffer) return;
    const source = this.context.createBufferSource();
    source.buffer = this.buffer;
    const volume = this.context.createGain();
    volume.gain.value = 0.45;
    source.connect(volume).connect(this.context.destination);
    source.start(0, this.trackStart + this.elapsed / 1000);
    this.backing = source;
  }
  private stream?: MediaStream;
  private context?: AudioContext;
  private recorder?: MediaRecorder;
  private worker?: Worker;
  private ticker?: number;
  private cancelled = false;
  private elapsed = 0;
  private started = 0;
  private chunks: Blob[] = [];
  private events: Events;
  constructor(events: Events) {
    this.events = events;
  }
  private release() {
    window.clearInterval(this.ticker);
    this.backing?.stop();
    this.backing = undefined;
    this.buffer = undefined;
    this.stream?.getTracks().forEach((t) => {
      t.onmute = null;
      t.onended = null;
      t.stop();
    });
    if (this.context && this.context.state !== "closed")
      void this.context.close();
    this.context = undefined;
  }
  cancel() {
    this.cancelled = true;
    if (this.recorder && this.recorder.state !== "inactive")
      this.recorder.stop();
    this.release();
    this.worker?.terminate();
    this.chunks = [];
  }
  private fail(message: string) {
    if (this.cancelled) return;
    this.cancel();
    this.events.fail(message);
  }
  async begin(seconds: number, device = "", selection?: Selection) {
    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      !window.AudioContext ||
      !window.MediaRecorder
    ) {
      this.fail(
        "Recording needs HTTPS or localhost and a browser with microphone recording support.",
      );
      return;
    }
    this.events.status("Requesting mic");
    try {
      this.context = new AudioContext();
      const resumed = this.context.resume().catch(() => undefined);
      if (selection?.play && selection.song.backing) {
        try {
          const decoded = await this.context.decodeAudioData(
            await selection.song.backing.arrayBuffer(),
          );
          if (this.cancelled) return;
          if (decoded.duration < selection.end || decoded.duration > 601)
            throw Error();
          this.buffer = decoded;
          this.trackStart = selection.start;
        } catch {
          this.fail(
            "Could not decode this backing file. Try a different file or turn off playback.",
          );
          return;
        }
      }
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          ...(device ? { deviceId: { exact: device } } : {}),
        },
        video: false,
      });
      if (this.cancelled) {
        this.release();
        return;
      }
      const track = this.stream.getAudioTracks()[0];
      track.onmute = () =>
        this.fail("Microphone interrupted. Check the input and try again.");
      track.onended = () =>
        this.fail("Microphone disconnected. Reconnect and try again.");
      await resumed;
      if (this.cancelled) return;
      if (this.context.state !== "running") throw Error();
      const analyser = this.context.createAnalyser();
      analyser.fftSize = 2048;
      this.context.createMediaStreamSource(this.stream).connect(analyser);
      this.events.meter(analyser);
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = (this.recorder = new MediaRecorder(
        this.stream,
        mimeType ? { mimeType } : undefined,
      ));
      recorder.ondataavailable = (e) => {
        if (!this.cancelled && e.data.size) this.chunks.push(e.data);
      };
      recorder.onerror = () =>
        this.fail("Recording failed. Check the mic and try again.");
      recorder.onstop = () => {
        if (!this.cancelled) void this.process(recorder.mimeType);
      };
      this.events.status("Get ready");
      this.events.timer(3);
      const countdownEnd = performance.now() + 3000;
      this.ticker = window.setInterval(() => {
        const now = performance.now();
        if (now < countdownEnd) {
          this.events.timer(Math.ceil((countdownEnd - now) / 1000));
          return;
        }
        if (!this.started) {
          try {
            recorder.start();
            this.play();
          } catch {
            this.fail("Could not start recording. Try another browser.");
            return;
          }
          this.started = now;
          this.events.status("Recording");
        }
        if (recorder.state !== "recording") return;
        const time = (this.elapsed + now - this.started) / 1000;
        this.events.position(time);
        this.events.timer(Math.floor(time));
        // Allow for encoder startup at the minimum accepted duration.
        if (time >= seconds + (seconds === 15 ? 0.15 : 0)) this.stop();
      }, 80);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      this.fail(
        name === "NotAllowedError"
          ? "Microphone access denied. Allow it in site settings and try again."
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "No microphone found. Connect a mic and try again."
            : "Cannot open your mic. Close other recording apps and try again.",
      );
    }
  }
  toggle() {
    const recorder = this.recorder;
    if (recorder?.state === "recording") {
      recorder.pause();
      this.backing?.stop();
      this.backing = undefined;
      this.elapsed += performance.now() - this.started;
      this.events.status("Paused");
    } else if (recorder?.state === "paused") {
      recorder.resume();
      this.play();
      this.started = performance.now();
      this.events.status("Recording");
    }
  }
  stop() {
    if (this.recorder && this.recorder.state !== "inactive") {
      this.recorder.stop();
      this.release();
      this.events.meter(null);
      this.events.status("Processing");
    }
  }
  private async process(mime: string) {
    this.release();
    if (!this.chunks.length) {
      this.fail("The microphone returned no audio. Please try again.");
      return;
    }
    const blob = new Blob(this.chunks, { type: mime || this.chunks[0].type });
    this.chunks = [];
    const finish = (report?: Report) => {
      if (this.cancelled) return;
      this.worker?.terminate();
      this.events.done(
        blob,
        report,
        report
          ? undefined
          : "This take could not be analysed locally. Try another browser.",
      );
    };
    try {
      const decoder = new OfflineAudioContext(1, 1, rate);
      const decoded = await decoder.decodeAudioData(await blob.arrayBuffer());
      if (this.cancelled) return;
      const pcm = decoded.getChannelData(0);
      const worker = (this.worker = new Worker(
        new URL("./worker.ts", import.meta.url),
      ));
      worker.onmessage = (event: MessageEvent<Report>) => finish(event.data);
      worker.onerror = () => finish();
      worker.postMessage(pcm, [pcm.buffer]);
    } catch {
      finish();
    }
  }
}
