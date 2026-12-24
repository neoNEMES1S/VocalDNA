import { useEffect, useRef, useState } from "react";

export function Playback({ url }: { url: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const graph = useRef<{ ctx: AudioContext; filter: BiquadFilterNode } | null>(
    null,
  );
  const [rate, setRate] = useState(1);
  const [tone, setTone] = useState(0);
  const [failed, fail] = useState(false);
  useEffect(
    () => () => {
      void graph.current?.ctx.close();
      graph.current = null;
    },
    [],
  );
  async function adjust(value: number) {
    try {
      if (!graph.current) {
        const ctx = new AudioContext();
        const filter = ctx.createBiquadFilter();
        filter.type = "highshelf";
        filter.frequency.value = 3000;
        filter.connect(ctx.destination);
        ctx.createMediaElementSource(audio.current!).connect(filter);
        graph.current = { ctx, filter };
      }
      const { ctx, filter } = graph.current;
      if (ctx.state !== "running") await ctx.resume();
      filter.gain.setTargetAtTime(value, ctx.currentTime, 0.025);
      setTone(value);
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <audio
        ref={audio}
        id="take-player"
        className="w-full mt-4"
        aria-label="Your recording"
        controls
        src={url}
      />
      <details className="settings">
        <summary>Playback tools</summary>
        <label>
          Speed
          <select
            value={rate}
            onChange={(e) => {
              audio.current!.playbackRate = +e.target.value;
              setRate(+e.target.value);
            }}
          >
            {[0.75, 1, 1.25, 1.5].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </label>
        <label>
          Treble · {tone} dB
          <input
            type="range"
            min="-9"
            max="3"
            step="1"
            value={tone}
            disabled={failed}
            onChange={(e) => void adjust(+e.target.value)}
          />
        </label>
        <p>
          {failed
            ? "Equalizer unavailable on this device."
            : "Preview only. Measurements use your original recording."}
        </p>
        <button
          className="pill"
          onClick={() => {
            audio.current!.playbackRate = 1;
            setRate(1);
            if (graph.current) void adjust(0);
          }}
        >
          Reset playback
        </button>
      </details>
    </>
  );
}
