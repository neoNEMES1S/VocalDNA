import { useEffect, useRef } from "react";
import type { Report } from "../audio/dsp";
export default function Spectrum({
  data,
}: {
  data: NonNullable<Report["spectrum"]>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { rows, centroid, peak, rolloff, spread, harmonicFraction } = data;
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const pixels = ctx.createImageData(rows.length, 128);
    const ramp = [
      [23, 21, 34],
      [62, 48, 104],
      [185, 165, 245],
      [242, 181, 212],
      [247, 231, 169],
    ];
    rows.forEach(({ bands }, x) =>
      bands.forEach((v, y) => {
        const t = (v / 255) * 4,
          i = Math.min(3, Math.floor(t));
        const offset = ((127 - y) * rows.length + x) * 4;
        for (let k = 0; k < 3; k++)
          pixels.data[offset + k] =
            ramp[i][k] + (t - i) * (ramp[i + 1][k] - ramp[i][k]);
        pixels.data[offset + 3] = 255;
      }),
    );
    ctx.putImageData(pixels, 0, 0);
  }, [rows]);
  return (
    <section className="panel">
      <h2>Sound spectrum</h2>
      <p>
        Brighter areas show stronger frequencies. This includes background sound
        and the effects of your microphone.
      </p>
      <div dir="ltr">
        <p>8 kHz</p>
        <canvas
          ref={ref}
          width={rows.length}
          height="128"
          className="w-full h-44 rounded-xl"
          role="img"
          aria-label={
            "Spectrogram from 0 to 8 kHz. Strongest frequency band near " +
            Math.round(peak) +
            " Hz. Data table below."
          }
        />
        <div className="row">
          <p>0 Hz · 0 s</p>
          <p>{rows.at(-1)!.time.toFixed(1)} s</p>
        </div>
      </div>
      <div className="split mt-4">
        <div className="metric">
          Spectral centroid<h3>{Math.round(centroid)} Hz</h3>
          <p>Average frequency weighted by signal power.</p>
        </div>
        <div className="metric">
          85% roll-off<h3>{Math.round(rolloff)} Hz</h3>
          <p>Frequency below which 85% of measured power falls.</p>
        </div>
      </div>
      {spread !== null && (
        <p>
          Level variation · {spread.toFixed(1)} dB across the middle 90% of
          windows above −50 dBFS.
        </p>
      )}
      {harmonicFraction !== null && (
        <p>
          In windows with a pitch estimate,{" "}
          {(100 * harmonicFraction).toFixed(1)}% of power fell near the
          fundamental and its multiples. This depends on pitch accuracy.
        </p>
      )}
      <details>
        <summary>Level and spectrum data</summary>
        <div className="max-h-64 overflow-auto" tabIndex={0} dir="ltr">
          <table className="w-full text-center">
            <thead>
              <tr>
                <th>Time (s)</th>
                <th>RMS (dBFS)</th>
                <th>Centroid (Hz)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.time}>
                  <td>{r.time.toFixed(3)}</td>
                  <td>{r.level?.toFixed(1) ?? "Silent"}</td>
                  <td>{r.centroid?.toFixed(0) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
