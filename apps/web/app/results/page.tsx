"use client";
import { useState } from "react";
import Spectrum from "../../components/Spectrum";
import { SongFits } from "../../components/SongFits";
import Card from "../../components/Card";
import { note, rangeTest } from "../../audio/insights";
import Account from "../../components/Account";
import { Practice } from "../../components/Practice";
import Link from "next/link";
import { useSession } from "../../components/Session";
import Review from "../../components/Review";
import { capabilities } from "../../data";
import type { Report } from "../../audio/dsp";

function Chart({ frames, duration }: Report) {
  const [position, seek] = useState(0);
  const [failed, setFailed] = useState(false);
  function play(time: number) {
    const audio = document.getElementById("take-player") as HTMLAudioElement;
    setFailed(false);
    seek(time);
    audio.currentTime = time;
    void audio.play().catch(() => setFailed(true));
  }
  const voiced = frames.flatMap((f) => (f.hz === null ? [] : [f.hz]));
  const max = Math.ceil(Math.max(...voiced) / 50) * 50;
  return (
    <section className="panel">
      <h2>Pitch over time</h2>
      <p>Gaps mark frames without a reliable estimate.</p>
      <div dir="ltr">
        <p>{max} Hz</p>
        <svg
          role="img"
          aria-label="Pitch estimates in hertz over the duration of this take. Values follow in the table."
          viewBox="0 0 800 160"
          className="plot"
        >
          {frames.map(
            ({ time, hz }) =>
              hz !== null && (
                <circle
                  key={time}
                  cx={(800 * time) / duration}
                  cy={158 - (156 * hz) / max}
                  r="2"
                  fill="currentColor"
                />
              ),
          )}
        </svg>
        <p className="row">
          <span>0 s</span>
          <span>{duration.toFixed(1)} s</span>
        </p>
        <label>
          Replay from {position.toFixed(1)} s
          <input
            className="seek w-full"
            type="range"
            min={0}
            max={Math.max(0, duration - 0.1)}
            step=".1"
            value={position}
            onChange={(e) => seek(+e.target.value)}
          />
        </label>
        <button className="pill" onClick={() => play(position)}>
          Play from here
        </button>
        {failed && (
          <p role="alert">Use the audio player above to replay this take.</p>
        )}
        <details>
          <summary>Pitch data</summary>
          <div className="max-h-64 overflow-auto" tabIndex={0}>
            <table className="w-full text-center">
              <thead>
                <tr>
                  <th>Time (s)</th>
                  <th>Pitch (Hz)</th>
                </tr>
              </thead>
              <tbody>
                {frames.map(({ time, hz }) => (
                  <tr key={time}>
                    <td>{time.toFixed(2)}</td>
                    <td>{hz?.toFixed(1) ?? "Unavailable"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
export default function Results() {
  const { take } = useSession();
  const report = take?.report;
  const stats = report?.stats;
  const range = take?.guided && report ? rangeTest(report.frames) : null;
  return (
    <>
      <h1>Your VocalDNA</h1>
      {!take ? (
        <section className="panel">
          <h2>No recording yet</h2>
          <p>
            Record 15–60 seconds to explore the pitch and signal level of your
            voice.
          </p>
          <Link className="pill mt-5" href="/studio">
            Open studio
          </Link>
        </section>
      ) : (
        <>
          <Review results />
          {take.guided && (
            <section className="panel">
              <h2>Range exercise</h2>
              {range ? (
                <p>
                  Repeated notes in this exercise · {note(range.low)} to{" "}
                  {note(range.high)}. This only describes the notes you repeated
                  comfortably.
                </p>
              ) : (
                <p>
                  Couldn’t confirm two stable repeats at each pitch. Try again
                  only if comfortable.
                </p>
              )}
              {range && <SongFits range={range} />}
            </section>
          )}
          {report && (
            <section className="panel">
              <h2>Measured acoustics</h2>
              <p>
                Local prototype v2 · {report.duration.toFixed(1)} s · RMS level{" "}
                {report.level === null
                  ? "unavailable"
                  : report.level.toFixed(1) + " dBFS"}
              </p>
              {stats ? (
                <>
                  <div className="split mt-4">
                    <div className="metric">
                      Median pitch<h3>{stats.median.toFixed(1)} Hz</h3>
                    </div>
                    <div className="metric">
                      Observed range
                      <h3>
                        {Math.round(stats.low)}–{Math.round(stats.high)} Hz
                      </h3>
                    </div>
                  </div>
                  <p>
                    Mean pitch {stats.mean.toFixed(1)} Hz. Pitch detected in{" "}
                    {Math.round(report.fraction! * 100)}% of frames. The range
                    shows the middle 90% of estimates in this take. Your
                    comfortable singing range may differ.
                  </p>
                  <p>
                    Pitch estimates can shift by an octave or follow background
                    sounds. Accuracy on real voices is still under evaluation.
                  </p>
                </>
              ) : (
                <p>Pitch unavailable for this take.</p>
              )}
            </section>
          )}
          {report && stats && (
            <>
              <Chart {...report} />
              {report.spectrum && <Spectrum data={report.spectrum} />}
              <Card report={report} />
            </>
          )}
        </>
      )}
      <Practice />
      {process.env.NEXT_PUBLIC_ACCOUNTS === "enabled" && <Account />}
      <div className="split">
        <div className="panel">
          <h3>Expressed emotion</h3>
          <p>{capabilities.expression.reason}</p>
        </div>
        <div className="panel">
          <h3>Listener impressions</h3>
          <p>{capabilities.perception.reason}</p>
        </div>
      </div>
      <div className="panel">
        <h3>Artist matches</h3>
        <p>{capabilities.matching.reason}</p>
      </div>
    </>
  );
}
