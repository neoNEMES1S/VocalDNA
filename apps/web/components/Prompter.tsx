import { useState } from "react";
import { localLyrics, segment } from "../lyrics";

export function LyricsEditor({
  setLines,
}: {
  setLines: (lines: string[]) => void;
}) {
  const [text, edit] = useState("");
  const [permission, grant] = useState(false);
  const [first, start] = useState(1);
  const [last, end] = useState(1);
  const lines = localLyrics.lines(text, permission);
  function change(value: string, allowed: boolean) {
    edit(value);
    grant(allowed);
    const next = localLyrics.lines(value, allowed);
    start(1);
    end(next.length || 1);
    setLines(next);
  }
  return (
    <details className="settings">
      <summary>Sing with your own lyrics</summary>
      <p>
        Keep the words here for this Studio session. They won’t appear in a
        report or export.
      </p>
      <label>
        <input
          type="checkbox"
          checked={permission}
          onChange={(e) => change("", e.target.checked)}
        />
        I wrote these words or have permission to use them.
      </label>
      {permission && (
        <>
          <textarea
            aria-label="Your authorized lyrics"
            dir="auto"
            placeholder="One line at a time"
            maxLength={5000}
            value={text}
            onChange={(e) => change(e.target.value, true)}
          />
          {lines.length > 0 && (
            <>
              <p>
                Choose lines for the prompter. Move between them manually as you
                sing.
              </p>
              <label>
                First line · {first}
                <input
                  type="range"
                  min={1}
                  max={last}
                  value={first}
                  onChange={(e) => {
                    const n = +e.target.value;
                    start(n);
                    setLines(segment(lines, n, last));
                  }}
                />
              </label>
              <label>
                Last line · {last}
                <input
                  type="range"
                  min={first}
                  max={lines.length}
                  value={last}
                  onChange={(e) => {
                    const n = +e.target.value;
                    end(n);
                    setLines(segment(lines, first, n));
                  }}
                />
              </label>
              <button className="pill" onClick={() => change("", false)}>
                Clear lyrics
              </button>
            </>
          )}
        </>
      )}
    </details>
  );
}
export function Prompter({ lines, cue }: { lines: string[]; cue?: number }) {
  const [manual, move] = useState<number | null>(null);
  const index = manual ?? cue ?? 0;
  const [size, resize] = useState(24);
  return (
    <section className="prompter">
      <label>
        Text size
        <input
          type="range"
          min={18}
          max={40}
          value={size}
          onChange={(e) => resize(+e.target.value)}
        />
      </label>
      <p dir="auto">{lines[index - 1]}</p>
      <div dir="auto" style={{ fontSize: size }} aria-live="polite">
        <span key={index}>{index < 0 ? "…" : lines[index]}</span>
      </div>
      <p dir="auto">{lines[index + 1]}</p>
      <div className="actions justify-center">
        <button disabled={index <= 0} onClick={() => move(index - 1)}>
          Previous
        </button>
        {index + 1} / {lines.length}
        {cue !== undefined && (
          <button
            aria-pressed={manual === null}
            onClick={() => move(manual === null ? Math.max(0, index) : null)}
          >
            Auto-scroll
          </button>
        )}
        <button
          disabled={index === lines.length - 1}
          onClick={() => move(index + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
