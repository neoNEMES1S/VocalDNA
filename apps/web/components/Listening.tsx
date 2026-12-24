import { useRef, useState } from "react";
const prompts = ["Calm", "Energetic", "Playful"];
type Rating = { heard: string; energy: string };

export function Listening({ url }: { url: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [authorized, allow] = useState(false);
  const [listening, accept] = useState(false);
  const [intention, choose] = useState("");
  const [result, report] = useState<Rating | null>(null);
  function close() {
    dialog.current?.close();
    accept(false);
  }
  function reset() {
    close();
    allow(false);
    report(null);
    choose("");
  }
  return (
    <details className="settings mixer">
      <summary>Listen together</summary>
      <p>
        Try a delivery challenge with one adult listener on this device. Choose
        your intention first. The listener sees the player without your answer
        or measurements. Either person can clear the response at any time.
        Nothing is sent or used for training.
      </p>
      {result ? (
        <div role="status">
          <h3>One listener’s impression</h3>
          <p>
            You chose {intention}. They heard {result.heard} and rated the
            delivery {result.energy} out of 5 for energy. This reflects one
            person’s response to this clip.
          </p>
          <button className="pill" onClick={reset}>
            Withdraw & erase response
          </button>
        </div>
      ) : (
        <>
          <label>
            My intended delivery
            <select value={intention} onChange={(e) => choose(e.target.value)}>
              <option value="">Choose</option>
              {prompts.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => allow(e.target.checked)}
            />
            I’m an adult and agree to let this listener hear my own take.
          </label>
          <button
            className="pill"
            disabled={!authorized || !intention}
            onClick={() => {
              document.querySelectorAll("audio").forEach((a) => a.pause());
              dialog.current?.showModal();
            }}
          >
            Hand to listener
          </button>
        </>
      )}
      <dialog ref={dialog} aria-labelledby="listen-title" onCancel={close}>
        <h2 id="listen-title">What delivery do you hear?</h2>
        <p>
          Only the person who recorded this will see your answer on this screen.
          It clears when you leave this page or withdraw.
        </p>
        <label>
          <input
            type="checkbox"
            checked={listening}
            onChange={(e) => accept(e.target.checked)}
          />
          I’m an adult and agree to listen and share my response here.
        </label>
        {listening && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const answers = new FormData(e.currentTarget);
              report({
                heard: String(answers.get("delivery")),
                energy: String(answers.get("energy")),
              });
              close();
            }}
          >
            <audio
              controls
              aria-label="Listener playback"
              className="w-full"
              src={url}
            />
            <label>
              Delivery
              <select name="delivery" required defaultValue="">
                <option disabled value="">
                  Choose
                </option>
                {[...prompts, "Unsure"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Energy
              <select name="energy" required defaultValue="">
                <option disabled value="">
                  Choose
                </option>
                {[
                  "1 · Very low",
                  "2 · Low",
                  "3 · Moderate",
                  "4 · High",
                  "5 · Very high",
                ].map((v, i) => (
                  <option key={v} value={i + 1}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <button className="pill">Show my response</button>
          </form>
        )}
        <button className="pill muted" onClick={reset}>
          Decline & clear
        </button>
      </dialog>
    </details>
  );
}
