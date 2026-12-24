import { analyze } from "./dsp";
self.onmessage = (event: MessageEvent<Float32Array>) =>
  self.postMessage(analyze(event.data));
