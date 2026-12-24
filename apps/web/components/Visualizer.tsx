import { useEffect, useRef, useState } from "react";

export default function Visualizer({
  node,
  seconds,
  status,
}: {
  node: AnalyserNode | null;
  seconds: number;
  status: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState("DNA Orbit");
  const [level, setLevel] = useState("");
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const colors = ["--pink", "--lavender", "--peach", "--mint"].map((k) =>
      getComputedStyle(document.documentElement).getPropertyValue(k),
    );
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const bytes = new Uint8Array(node?.frequencyBinCount || 1024);
    const pcm = new Float32Array(node?.fftSize || 2048);
    let frame = 0,
      last = -1000,
      meter = -1000;
    function draw(now: number) {
      if (!ctx) return;
      if (node) frame = requestAnimationFrame(draw);
      if (now - last < (motion.matches ? 250 : 33)) return;
      last = now;
      if (node) {
        node.getFloatTimeDomainData(pcm);
        if (now - meter >= 250) {
          meter = now;
          const power = pcm.reduce((sum, s) => sum + s * s, 0) / pcm.length;
          setLevel(
            power > 0
              ? Math.round(10 * Math.log10(power)) + " dBFS"
              : "No signal",
          );
        }
        if (!motion.matches) node.getByteFrequencyData(bytes);
      }
      ctx.clearRect(0, 0, 640, 640);
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      for (let i = 0; i < 128; i++) {
        const angle = (i * Math.PI) / 64;
        const v =
          node && !motion.matches
            ? bytes[Math.floor((i % 32) ** 1.65)] / 255
            : 0;
        ctx.strokeStyle = colors[Math.floor(i / 32)];
        ctx.beginPath();
        if (style === "DNA Orbit") {
          const x = Math.sin(angle),
            y = -Math.cos(angle);
          const r = 188 + v * 120;
          ctx.moveTo(320 + 174 * x, 320 + 174 * y);
          ctx.lineTo(320 + r * x, 320 + r * y);
        } else {
          const x = 4 + i * 4.96;
          const y =
            style === "Spectrum"
              ? 540
              : 490 + (node && !motion.matches ? pcm[i * 8] * 100 : 0);
          ctx.moveTo(x, y);
          ctx.lineTo(x, y - (style === "Spectrum" ? 10 + v * 120 : 8));
        }
        ctx.stroke();
      }
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [node, style]);
  return (
    <>
      <label className="compact">
        Visual{" "}
        <select value={style} onChange={(e) => setStyle(e.target.value)}>
          {["DNA Orbit", "Fluid Waves", "Spectrum"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <div className="actions choices justify-center">
        {["DNA Orbit", "Fluid Waves", "Spectrum"].map((v) => (
          <button
            key={v}
            aria-pressed={style === v}
            onClick={() => setStyle(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="visual">
        <canvas aria-hidden="true" width="640" height="640" ref={ref} />
        <div>
          <div className="timer" dir="ltr">
            {status === "Get ready"
              ? seconds
              : String(Math.floor(seconds / 60)).padStart(2, "0") +
                ":" +
                String(seconds % 60).padStart(2, "0")}
          </div>
          <strong role="status">{status}</strong>
          <p>
            {node
              ? level || "Listening…"
              : status === "Paused"
                ? "Mic on"
                : "Mic off"}
          </p>
        </div>
      </div>
    </>
  );
}
