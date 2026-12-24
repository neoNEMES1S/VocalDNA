"use client";
import { useEffect, useRef, useState } from "react";
import { Segment } from "../components/Segment";

import { parseCues, type Cue } from "../library";
import SongSearch from "./SongSearch";
import { Orbit } from "./Art";
import { Mic, Square, LockKeyhole } from "lucide-react";
import { Capture, type Phase } from "../audio/capture";
import { steps } from "../audio/insights";
import { modes } from "../data";
import { useSession } from "../components/Session";
import Review from "../components/Review";
import Inputs from "../components/Inputs";
import { LyricsEditor, Prompter } from "../components/Prompter";
import Visualizer from "../components/Visualizer";

export default function Recorder({ quick = false }: { quick?: boolean }) {
  const editor = useRef<HTMLDialogElement>(null);
  const [lyrics, setLyrics] = useState<{
    text: string;
    lines: string[];
    cues?: Cue[];
    title?: string;
  } | null>(null);
  const [invalid, explain] = useState("");
  const session = useSession();
  const { choose, prompt, take, save } = session;
  const selection = quick ? null : session.selection;
  const mode = quick ? modes[2] : session.mode;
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
    if (quick) choose(modes[2]);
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
  if (quick)
    return (
      <section className="quick">
        {take ? (
          <div className="quick-review">
            <h1>Listen back.</h1>
            <Review home />
          </div>
        ) : (
          <>
            {lyrics ? (
              <>
                <h1 className="sing-title">
                  {ready ? (
                    lyrics.title || "Ready to sing?"
                  ) : (
                    <>
                      <span role="status">{status}</span> · {seconds}s
                    </>
                  )}
                </h1>
                <Prompter
                  key={lyrics.text}
                  lines={lyrics.lines}
                  cue={lyrics.cues?.findLastIndex((c) => c.time <= elapsed)}
                />
              </>
            ) : (
              <>
                <h1>
                  Discover your <span>voice.</span>
                </h1>
                <p className="intro">
                  Sing or hum for 30s to see your pitch and range.
                </p>
                {ready ? (
                  <div className="quick-art">
                    <Orbit mini />
                  </div>
                ) : (
                  <div className="studio">
                    <Visualizer
                      seconds={seconds}
                      status={status}
                      node={
                        status === "Recording" || status === "Get ready"
                          ? node
                          : null
                      }
                    />
                  </div>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            {ready ? (
              <button className="start-now" onClick={begin}>
                <Mic />
                Start recording
              </button>
            ) : active ? (
              <div className="actions justify-center">
                <button
                  className="start-now"
                  onClick={() => current.current?.stop()}
                >
                  <Square fill="currentColor" />
                  Stop recording
                </button>
                <button onClick={() => current.current?.toggle()}>
                  {status === "Paused" ? "Resume" : "Pause"}
                </button>
              </div>
            ) : (
              <button className="pill" onClick={() => reset()}>
                Cancel
              </button>
            )}
            <p>
              {ready
                ? "3s countdown after mic access."
                : "Stay in this tab. Record at least 15 seconds for analysis."}
            </p>
            <p className="privacy">
              <LockKeyhole size={15} />
              Private to this tab. No uploads.
            </p>
            {ready && (
              <>
                <SongSearch
                  load={(song) => {
                    const start = Math.round(song.cues[0].time * 1000);
                    const cues = song.cues
                      .map((c) => ({
                        ...c,
                        time: (Math.round(c.time * 1000) - start) / 1000,
                      }))
                      .filter((c) => c.time < 30);
                    setLyrics({
                      title: song.title,
                      cues,
                      lines: cues.map((c) => c.text),
                      text: cues
                        .map(
                          (c) =>
                            "[00:" +
                            c.time.toFixed(3).padStart(6, "0") +
                            "] " +
                            c.text,
                        )
                        .join("\n"),
                    });
                  }}
                />
                <button
                  className="lyrics-link"
                  aria-haspopup="dialog"
                  onClick={() => {
                    explain("");
                    editor.current?.showModal();
                  }}
                >
                  {lyrics ? "Edit lyrics" : "+ Add lyrics"}
                </button>
                <dialog
                  key={lyrics?.text ?? ""}
                  className="song-dialog"
                  ref={editor}
                  aria-labelledby="lyrics-title"
                >
                  <form
                    className="settings"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = String(
                        new FormData(e.currentTarget).get("words") ?? "",
                      ).trim();
                      if (!text) return explain("Add at least one line.");
                      try {
                        const cues = /^\s*\[\d+:/m.test(text)
                          ? parseCues(text, duration)
                          : undefined;
                        setLyrics({
                          text,
                          cues,
                          lines: cues
                            ? cues.map((c) => c.text)
                            : text
                                .split(/\r?\n/)
                                .map((l) => l.trim())
                                .filter(Boolean),
                        });
                        editor.current?.close();
                      } catch {
                        explain(
                          "Use increasing [mm:ss] times on every line, starting at 00:00 or later and below 00:30.",
                        );
                      }
                    }}
                  >
                    <div className="heading">
                      <h2 id="lyrics-title">On-screen lyrics</h2>
                      <button
                        type="button"
                        className="icon"
                        aria-label="Close"
                        onClick={() => editor.current?.close()}
                      >
                        ×
                      </button>
                    </div>
                    <p>
                      Paste one line per row. For auto-scroll, start each line
                      with its time in the 30-second clip, like [00:05].
                    </p>
                    <textarea
                      name="words"
                      dir="auto"
                      aria-label="Lyrics"
                      placeholder="Paste your lyrics here"
                      defaultValue={lyrics?.text}
                      required
                      maxLength={5000}
                    />
                    <label>
                      <input
                        type="checkbox"
                        required
                        defaultChecked={!!lyrics}
                      />{" "}
                      I wrote these lyrics or have permission to use them.
                    </label>
                    {invalid && <p role="alert">{invalid}</p>}
                    <div className="actions">
                      <button className="pill" type="submit">
                        Show lyrics
                      </button>
                      {lyrics && (
                        <button
                          type="button"
                          onClick={() => {
                            setLyrics(null);
                            editor.current?.close();
                          }}
                        >
                          Clear lyrics
                        </button>
                      )}
                    </div>
                  </form>
                </dialog>
              </>
            )}
          </>
        )}
      </section>
    );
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
                your voice. Private to this tab. No uploads.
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
