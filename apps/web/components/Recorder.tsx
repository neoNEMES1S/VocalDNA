"use client";
import { useEffect, useRef, useState } from "react";
import { Segment } from "../components/Segment";

import { parseCues, type Cue, type Song } from "../library";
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
  const [recordingId, identify] = useState("");
  const saved = useRef(
    new Map<string, { lyrics: NonNullable<typeof lyrics>; duration: number }>(),
  );
  const [track, setTrack] = useState("");
  const [source, setSource] = useState<Song | null>(null);
  const [first, startLine] = useState(0);
  const [last, endLine] = useState<number | null>(null);
  const [offset, adjust] = useState(0);
  const [sectionStart, anchor] = useState<number | null>(null);
  function range(first = 0, last: number | null = null) {
    anchor(null);
    startLine(first);
    endLine(last);
    adjust(0);
  }
  function loadSong(song: Song) {
    identify("");
    setSource(song);
    setTrack(song.title);
    range();
    limit(30);
    const cues = song.cues;
    setLyrics({
      title: song.title,
      cues,
      lines: cues.map((c) => c.text),
      text: cues.map((c) => c.text).join("\n"),
    });
  }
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
  const origin =
    sectionStart ?? (source || first ? (lyrics?.cues?.[first]?.time ?? 0) : 0);
  const end = Math.min(
    last === null ? Infinity : last + 1,
    lyrics?.lines.length ?? 0,
  );
  const clip = lyrics?.cues
    ?.slice(first, end)
    .filter((c) => Math.round((c.time - origin) * 1000) < duration * 1000);
  const visibleLines =
    clip?.map((c) => c.text) ?? lyrics?.lines.slice(first, end) ?? [];
  const words = source
    ? clip
        ?.map(
          (c) =>
            "[00:" +
            (c.time - origin).toFixed(3).padStart(6, "0") +
            "] " +
            c.text,
        )
        .join("\n")
    : lyrics?.text;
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
                {ready && (
                  <details className="clip-options settings">
                    <summary>{duration}s · Choose lines or section</summary>
                    <label>
                      Duration
                      <select
                        value={duration}
                        onChange={(e) => limit(+e.target.value)}
                      >
                        {Array.from(new Set([15, 30, 45, 60, duration])).map(
                          (n) => (
                            <option key={n} value={n}>
                              {n} seconds
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                    {source?.sections.map((part, i) => {
                      const from = source.cues.findIndex(
                        (c) => c.time >= part.start && c.time < part.end,
                      );
                      return (
                        <button
                          className="pill"
                          key={i}
                          disabled={from < 0}
                          onClick={() => {
                            range(
                              from,
                              source.cues.findLastIndex(
                                (c) => c.time < part.end,
                              ),
                            );
                            anchor(part.start);
                            limit(part.end - part.start);
                          }}
                        >
                          {part.name}
                        </button>
                      );
                    })}
                    <label>
                      First line
                      <select
                        value={first}
                        onChange={(e) => range(+e.target.value)}
                      >
                        {lyrics.lines.map((l, i) => (
                          <option key={i} value={i}>
                            {i + 1}. {l.slice(0, 36)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Last line
                      <select
                        value={last ?? lyrics.lines.length - 1}
                        onChange={(e) => endLine(+e.target.value)}
                      >
                        {lyrics.lines.slice(first).map((l, i) => (
                          <option key={i} value={first + i}>
                            {first + i + 1}. {l.slice(0, 36)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {clip && (
                      <label>
                        Lyrics offset · {offset}s
                        <input
                          type="range"
                          min="-3"
                          max="3"
                          step="0.1"
                          value={offset}
                          onChange={(e) => adjust(+e.target.value)}
                        />
                      </label>
                    )}
                    <p>
                      {visibleLines.length} lines in this clip. Positive offset
                      advances the words.
                    </p>
                  </details>
                )}
                {!ready && (
                  <div className="mini-meter" aria-hidden="true">
                    <Visualizer
                      seconds={seconds}
                      status={status}
                      node={status === "Recording" ? node : null}
                    />
                  </div>
                )}
                {visibleLines.length === 0 ? (
                  <p>
                    No lines in this clip. Change the duration or first line.
                  </p>
                ) : (
                  <Prompter
                    key={[lyrics.text, first, last, duration].join("|")}
                    lines={visibleLines}
                    cue={clip?.findLastIndex(
                      (c) =>
                        Math.round((c.time - origin) * 1000) <=
                        Math.round((elapsed + offset) * 1000),
                    )}
                  />
                )}
              </>
            ) : (
              <>
                <h1 className={track ? "sing-title" : undefined}>
                  {track || (
                    <>
                      Discover your <span>voice.</span>
                    </>
                  )}
                </h1>
                <p className="intro">
                  {track ? (
                    <>
                      Lyrics unavailable for this title. Add authorized words or
                      sing for {duration}s.{" "}
                      <button
                        className="lyrics-link"
                        onClick={() => {
                          identify("");
                          setTrack("");
                        }}
                      >
                        Clear song
                      </button>
                    </>
                  ) : (
                    "Sing or hum for 30s to see your pitch and range."
                  )}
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
                  load={loadSong}
                  select={(item) => {
                    setTrack(
                      [item.title, item.artist].filter(Boolean).join(" · "),
                    );
                    identify(item.id);
                    const retained = saved.current.get(item.id);
                    setLyrics(retained?.lyrics ?? null);
                    setSource(null);
                    range();
                    limit(retained?.duration ?? 30);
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
                  key={JSON.stringify([recordingId, track, words])}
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
                        setSource(null);
                        range();
                        const nextLyrics = {
                          title: track,
                          text,
                          cues,
                          lines: cues
                            ? cues.map((c) => c.text)
                            : text
                                .split(/\r?\n/)
                                .map((l) => l.trim())
                                .filter(Boolean),
                        };
                        setLyrics(nextLyrics);
                        if (recordingId)
                          saved.current.set(recordingId, {
                            lyrics: nextLyrics,
                            duration,
                          });
                        editor.current?.close();
                      } catch {
                        explain(
                          "Use increasing [mm:ss] times on every line within the " +
                            duration +
                            "-second clip.",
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
                      with its time in the {duration}-second clip, like [00:05].
                    </p>
                    {recordingId && (
                      <p>
                        These words will reopen with this recording until you
                        clear them or leave the page.
                      </p>
                    )}
                    <textarea
                      name="words"
                      dir="auto"
                      aria-label="Lyrics"
                      placeholder="Paste your lyrics here"
                      defaultValue={words}
                      required
                      maxLength={10000}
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
                            saved.current.delete(recordingId);
                            identify("");
                            setLyrics(null);
                            setSource(null);
                            range();
                            limit(30);
                            setTrack("");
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
