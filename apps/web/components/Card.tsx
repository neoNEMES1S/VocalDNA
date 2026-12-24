import { useEffect, useRef, useState } from "react";
import type { Report } from "../audio/dsp";
import { bands, note } from "../audio/insights";
import { Download } from "lucide-react";
function draw(
  canvas: HTMLCanvasElement,
  report: Report,
  pitch: boolean,
  range: boolean,
) {
  const stats = report.stats;
  const ctx = canvas.getContext("2d");
  if (!stats || !ctx) return;
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue("--" + name);
  const h = canvas.height;
  ctx.fillStyle = color("midnight");
  ctx.fillRect(0, 0, 1080, h);
  ctx.textAlign = "center";
  const label = (
    text: string,
    y: number,
    size: number,
    weight = 700,
    fill = "text",
  ) => {
    ctx.font = weight + " " + size + 'px "Space Grotesk Variable", sans-serif';
    ctx.fillStyle = color(fill);
    ctx.fillText(text, 540, y);
  };
  const cy = h * 0.47;
  label("VocalDNA", h * 0.115, 66);
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  const palette = ["lavender", "pink", "peach", "mint"];
  bands(report).forEach((v, i) => {
    if (v === null) return;
    const x = Math.sin((i * Math.PI) / 72),
      y = -Math.cos((i * Math.PI) / 72);
    const r = 290 + 170 * v;
    ctx.strokeStyle = color(palette[Math.floor(i / 36)]);
    ctx.beginPath();
    ctx.moveTo(540 + x * 265, cy + y * 265);
    ctx.lineTo(540 + x * r, cy + y * r);
    ctx.stroke();
  });
  ctx.lineWidth = 2;
  ctx.strokeStyle = color("lavender");
  ctx.beginPath();
  ctx.arc(540, cy, 246, 0, Math.PI * 2);
  ctx.stroke();
  label(pitch ? Math.round(stats.median) + " Hz" : "My sound", cy + 8, 78);
  label(pitch ? "Median pitch" : "Pitch pattern", cy + 72, 36, 500, "lavender");
  if (range)
    label(
      "Observed  ·  " + note(stats.low) + " – " + note(stats.high),
      h * 0.865,
      54,
    );
  label("One take  /  Local pitch estimate", h * 0.94, 32, 500, "muted");
}
export default function Card({ report }: { report: Report }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [pitch, showPitch] = useState(true);
  const [range, showRange] = useState(true);
  const [height, resize] = useState(1350);
  useEffect(() => {
    const canvas = ref.current!;
    draw(canvas, report, pitch, range);
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) draw(canvas, report, pitch, range);
    });
    return () => {
      live = false;
    };
  }, [report, pitch, range, height]);
  function download() {
    const link = document.createElement("a");
    link.download = "VocalDNA.png";
    link.href = ref.current!.toDataURL("image/png");
    link.click();
  }
  return (
    <section className="panel split share">
      <canvas
        ref={ref}
        width={1080}
        height={height}
        role="img"
        aria-label="Radial pitch pattern from this take. Longer lines indicate higher pitch relative to the median."
      />
      <div>
        <h2>Your pitch fingerprint</h2>
        <p>
          Read clockwise from the top. Longer strokes show higher pitch relative
          to your median. Gaps mark missing estimates.
        </p>
        <label className="field">
          Format
          <select value={height} onChange={(e) => resize(+e.target.value)}>
            <option value="1350">1080 × 1350</option>
            <option value="1920">1080 × 1920</option>
          </select>
        </label>
        <label className="field">
          Median pitch
          <input
            type="checkbox"
            checked={pitch}
            onChange={(e) => showPitch(e.target.checked)}
          />
        </label>
        <label className="field">
          Observed notes
          <input
            type="checkbox"
            checked={range}
            onChange={(e) => showRange(e.target.checked)}
          />
        </label>
        <button className="pill" onClick={download}>
          <Download size={18} />
          Download PNG
        </button>
        <p>
          The image includes the pitch pattern. Audio and lyrics stay out of the
          export.
        </p>
      </div>
    </section>
  );
}
