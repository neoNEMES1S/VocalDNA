import { useEffect, useState, useRef } from "react";
import { defaults, render, type Settings } from "../audio/mix";

export function Mixer({ url }: { url: string }) {
  const [settings, change] = useState(defaults);
  const [authorized, grant] = useState(false);
  const [file, choose] = useState<File | null>(null);
  const [preview, show] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function invalidate() {
    version.current++;
    show("");
    fail(false);
    setBusy(false);
  }
  async function mix() {
    invalidate();
    const current = version.current;
    setBusy(true);
    try {
      const output = await render(url, authorized ? file : null, settings);
      if (version.current === current) show(URL.createObjectURL(output));
    } catch {
      if (version.current === current) fail(true);
    } finally {
      if (version.current === current) setBusy(false);
    }
  }
  function control(
    key: keyof Settings,
    title: string,
    min: number,
    max: number,
    unit: string,
    step = 1,
  ) {
    return (
      <label>
        {title} · {settings[key]} {unit}
        <input
          type="range"
          value={settings[key]}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            invalidate();
            change({ ...settings, [key]: Number(e.target.value) });
          }}
        />
      </label>
    );
  }
  return (
    <details className="settings mixer">
      <summary>Mix & export audio</summary>
      <p>
        Edit a copy of this take on your device. Changing pitch also changes the
        speed and duration. Playback tool settings are separate.
      </p>
      {control("voice", "Voice level", 0, 125, "%")}
      {control("bass", "Bass", -9, 6, "dB")}
      {control("treble", "Highs", -9, 6, "dB")}
      {control("room", "Room reflections", 0, 100, "%")}
      {control("transpose", "Pitch shift", -6, 6, "semitones")}
      <label>
        <input
          type="checkbox"
          checked={authorized}
          onChange={(e) => {
            invalidate();
            choose(null);
            grant(e.target.checked);
          }}
        />
        I have permission from everyone involved to mix and export a second
        recording.
      </label>
      {authorized && (
        <>
          <label>
            Second recording · up to 60 s, 12 MB
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => {
                invalidate();
                choose(e.target.files?.[0] ?? null);
              }}
            />
          </label>
          {file && (
            <>
              {control("second", "Second level", 0, 125, "%")}
              {control("offset", "Second track offset", -3000, 3000, "ms", 10)}
            </>
          )}
        </>
      )}
      <div className="actions">
        <button disabled={busy} onClick={mix}>
          {busy ? "Rendering…" : "Render preview"}
        </button>
        <button
          onClick={() => {
            invalidate();
            change(defaults);
            choose(null);
            grant(false);
          }}
        >
          Reset mix
        </button>
      </div>
      {error && (
        <p role="alert">
          Cannot mix this recording. Check the duration, size and audio format.
        </p>
      )}
      {preview && (
        <>
          <audio
            className="w-full mt-4"
            controls
            src={preview}
            aria-label="Edited audio preview"
          />
          <p>
            This file contains audio. Anyone with a copy can hear it. Removing
            the take here will not delete a downloaded file.
          </p>
          <a className="pill" href={preview} download="VocalDNA-mix.wav">
            Download audio · WAV
          </a>
        </>
      )}
    </details>
  );
}
