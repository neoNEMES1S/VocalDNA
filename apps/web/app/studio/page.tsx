"use client";
import { useEffect, useRef, useState } from "react";
import { Segment } from "../../components/Segment";
import { Mic, Square } from "lucide-react";
import { Capture, type Phase } from "../../audio/capture";
import { steps } from "../../audio/insights";
import { modes } from "../../data";
import { useSession } from "../../components/Session";
import Review from "../../components/Review";
import Inputs from "../../components/Inputs";
import { LyricsEditor, Prompter } from "../../components/Prompter";
import Visualizer from "../../components/Visualizer";

export default function Studio() {
  const { selection, mode, choose, prompt, take, save } = useSession();
  const [device, setDevice] = useState("");
  const [language, setLanguage] = useState("Unspecified");
  const [exercise, setExercise] = useState(false);
  const guided = !selection && mode === modes[0] && exercise;
  const [lines, setLines] = useState<string[]>([]);
  const [elapsed, position] = useState(0);
  const [seconds, timer] = useState(0);
  const [duration, limit] = useState(30);
  const [status, phase] = useState<Phase>("Ready");
  const [error, message] = useState("");
  const [node, meter] = useState<AnalyserNode | null>(null);
  const current = useRef<Capture | null>(null);
  function reset(error = "") {
    current.current?.cancel();
    current.current = null;
    setLines([]);
    phase("Ready");
    position(0);
    timer(0);
    meter(null);
    message(error);
  }
  useEffect(() => {
    function interrupt() {
      if (current.current)
        reset("Recording interrupted. Stay on this tab and try again.");
    }
    function visible() {
      if (document.hidden) interrupt();
    }
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pagehide", interrupt);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pagehide", interrupt);
      current.current?.cancel();
      current.current = null;
    };
  }, []);
  function begin() {
    if (current.current) return;
    message("");
    const recording = new Capture({
      status: phase,
      timer,
      position,
      meter,
      fail: reset,
      done(blob, report, error) {
        reset();
        setLines([]);
        save({
          id: crypto.randomUUID(),
          mode,
          guided,
          language,
          url: URL.createObjectURL(blob),
          report,
          error,
        });
      },
    });
    current.current = recording;
    void recording.begin(
      selection ? selection.end - selection.start : guided ? 15 : duration,
      device,
      selection ?? undefined,
    );
  }
  const ready = status === "Ready";
  const active = status === "Recording" || status === "Paused";
  return (
    <>
      <h1>{take ? "Listen back." : "Feel your sound."}</h1>
      {take ? (
        <Review />
      ) : (
        <section className="panel studio">
          {ready ? (
            <>
              <label className="compact">
                Mode{" "}
                <select
                  value={mode}
                  onChange={(e) => {
                    setLines([]);
                    choose(modes[e.target.selectedIndex]);
                  }}
                >
                  {modes.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <div className="actions choices justify-center">
                {modes.map((m) => (
                  <button
                    key={m}
                    aria-pressed={m === mode}
                    onClick={() => {
                      if (mode !== m) setLines([]);
                      choose(m);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <p>
                {prompt ||
                  [
                    "Sing an original melody without backing music.",
                    "What made you smile today? Tell the story in your own words.",
                    "Try humming, speaking or singing in any language.",
                  ][modes.indexOf(mode)]}
              </p>
              {selection && <Segment selection={selection} />}
              {!selection && mode === modes[0] && (
                <label className="field">
                  <input
                    type="checkbox"
                    checked={guided}
                    onChange={(e) => {
                      setExercise(e.target.checked);
                      setLines([]);
                    }}
                  />
                  15-second range exercise
                </label>
              )}
              {selection ? null : guided ? (
                <p>
                  Hold a comfortable low note twice, then a comfortable higher
                  note twice. Follow the four cues. Avoid extremes and stop if
                  uncomfortable.
                </p>
              ) : (
                <label>
                  Duration{" "}
                  <select
                    value={duration}
                    onChange={(e) => limit(Number(e.target.value))}
                  >
                    {[15, 30, 45, 60].map((n) => (
                      <option key={n} value={n}>
                        {n} seconds
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Inputs {...{ device, setDevice, language, setLanguage }} />
              {!selection && mode === modes[0] && !guided && (
                <LyricsEditor setLines={setLines} />
              )}
              <p>
                Start activates your mic for a 3-second countdown. Record only
                your voice. Audio stays in this tab. No uploads or training.
              </p>
            </>
          ) : (
            <h2>
              {selection?.song.title ?? mode} ·{" "}
              {selection
                ? selection.end - selection.start
                : guided
                  ? 15
                  : duration}
              s
            </h2>
          )}
          {guided && active && (
            <h2 aria-live="polite">
              {steps[Math.min(3, Math.floor(seconds / 3.75))]}
            </h2>
          )}
          {active && selection && selection.song.cues.length > 0 && (
            <Prompter
              lines={selection.song.cues.map((c) => c.text)}
              cue={selection.song.cues.findLastIndex(
                (c) => c.time <= elapsed + selection.start,
              )}
            />
          )}
          {!ready && lines.length > 0 && <Prompter lines={lines} />}
          {error && <p role="alert">{error}</p>}
          <Visualizer
            seconds={seconds}
            status={status}
            node={
              status === "Recording" || status === "Get ready" ? node : null
            }
          />
          <div className="actions controls justify-center">
            {ready ? (
              <button className="record" onClick={begin}>
                <Mic /> Start recording
              </button>
            ) : active ? (
              <>
                <button
                  className="record"
                  onClick={() => current.current?.stop()}
                >
                  <Square fill="currentColor" />
                  Stop recording
                </button>
                <button onClick={() => current.current?.toggle()}>
                  {status === "Paused" ? "Resume" : "Pause"}
                </button>
              </>
            ) : (
              <button onClick={() => reset()}>Cancel</button>
            )}
          </div>
          {active && (
            <p>
              Record at least 15 seconds for pitch analysis. Leaving this tab
              cancels the take.
            </p>
          )}
        </section>
      )}
    </>
  );
}
