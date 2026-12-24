"use client";
import { useState } from "react";
type Summary = {
  mode: string;
  median_hz: number;
  low_hz: number;
  high_hz: number;
};
export default function Shared() {
  const [item, view] = useState<Summary | null>(null);
  const [failed, fail] = useState(false);
  async function read() {
    const key = location.hash.slice(1);
    try {
      if (!/^[\w-]{43}$/.test(key)) throw Error();
      const r = await fetch("/account-api/v1/shared", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        body: JSON.stringify({ key }),
      });
      if (!r.ok) throw Error();
      view(await r.json());
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <h1>Shared summary</h1>
      <section className="panel">
        {process.env.NEXT_PUBLIC_ACCOUNTS !== "enabled" || failed ? (
          <p>Sharing is disabled or this link is no longer available.</p>
        ) : item ? (
          <>
            <h2>{item.mode}</h2>
            <p>
              Median {item.median_hz.toFixed(1)} Hz · Observed range{" "}
              {Math.round(item.low_hz)}–{Math.round(item.high_hz)} Hz
            </p>
            <p>Shared by the sender. No recording included.</p>
          </>
        ) : (
          <button className="pill" onClick={read}>
            View shared numbers
          </button>
        )}
      </section>
    </>
  );
}
