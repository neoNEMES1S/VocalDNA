import { useSession } from "./Session";
import { Coaching } from "./Coaching";
import { modes } from "../data";

export function Practice() {
  const { take, history, remember } = useSession();
  const stats = take?.report?.stats;
  const saved = history.some((item) => item.id === take?.id);
  if (!history.length && !stats) return null;
  return (
    <section className="panel">
      <h2>My practice</h2>
      {stats && take?.report && take.mode !== modes[1] && (
        <Coaching report={take.report} />
      )}
      {take && stats && (
        <>
          <p>
            {take.mode === modes[1]
              ? "Tell the same story twice. Try changing which words you emphasize and listen for differences."
              : take.guided
                ? "Repeat the exercise only if both notes felt comfortable. Stop if you feel any strain."
                : "Repeat a short phrase softly, then with more energy. Keep a comfortable pitch and listen for changes."}
          </p>
          <p>
            Save up to five summaries in this tab to compare takes. Retake or
            delete removes the audio. Saved numbers stay until you remove them
            or reload.
          </p>
          <div className="actions">
            <button
              disabled={saved || history.length >= 5}
              onClick={() =>
                remember([
                  ...history,
                  {
                    id: take.id,
                    mode: take.mode,
                    guided: take.guided,
                    ...stats,
                  },
                ])
              }
            >
              {saved ? "Summary saved" : "Save summary in tab"}
            </button>
          </div>
        </>
      )}
      {history.map((item, i) => {
        const delta =
          stats &&
          take?.mode === item.mode &&
          take.guided === item.guided &&
          item.id !== take.id
            ? 12 * Math.log2(stats.median / item.median)
            : null;
        return (
          <div className="row track" key={item.id}>
            <div>
              <h3>
                Take {i + 1} · {item.guided ? "Range exercise" : item.mode}
              </h3>
              <p>
                Median {item.median.toFixed(1)} Hz · {Math.round(item.low)}–
                {Math.round(item.high)} Hz
              </p>
              {delta !== null && (
                <p>Current median difference · {delta.toFixed(1)} semitones</p>
              )}
            </div>
            <button
              className="pill"
              aria-label={"Remove summary " + (i + 1)}
              onClick={() => remember(history.filter((h) => h.id !== item.id))}
            >
              Remove
            </button>
          </div>
        );
      })}
      {history.length > 0 && (
        <div className="actions">
          <a
            className="pill"
            download="practice.json"
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(
                JSON.stringify(
                  history.map(({ mode, guided, median, mean, low, high }) => ({
                    mode,
                    guided,
                    median,
                    mean,
                    low,
                    high,
                    unit: "Hz",
                  })),
                ),
              )
            }
          >
            Export summaries
          </a>
          <button onClick={() => remember([])}>Clear summaries</button>
        </div>
      )}
    </section>
  );
}
