import { useState } from "react";
import { note, steadyWindow } from "../audio/insights";
import type { Report } from "../audio/dsp";
export function Coaching({ report }: { report: Report }) {
  const [start, move] = useState(0);
  const sample = steadyWindow(report.frames, start);
  return (
    <details className="settings">
      <summary>Practise a steady note</summary>
      <p>
        Hum the same comfortable note for two seconds at a time, pausing to
        breathe. Choose a sustained sound below. Ignore the spread for speech,
        melodies and intentional vibrato.
      </p>
      <label className="field">
        Start · {start.toFixed(1)} s
        <input
          className="seek"
          type="range"
          min={0}
          max={Math.floor(report.duration) - 2}
          step=".5"
          value={start}
          onChange={(e) => move(+e.target.value)}
        />
      </label>
      {sample ? (
        <>
          <h3>
            {note(sample.median)} · {sample.median.toFixed(1)} Hz
          </h3>
          <p>
            The middle 80% of detected pitch spans {sample.cents.toFixed(0)}{" "}
            cents. One semitone is 100 cents.{" "}
            {sample.cents > 100
              ? "If you intended one note, try a shorter, quieter hum and listen back."
              : "Try repeating it after a rest. Compare how each attempt sounds."}
          </p>
        </>
      ) : (
        <p>
          Too many pitch gaps here. Choose another window or try a gentle hum in
          a quiet room.
        </p>
      )}
      <p>
        Stop if uncomfortable. Pitch shifts may come from the microphone or
        estimator.
      </p>
    </details>
  );
}
