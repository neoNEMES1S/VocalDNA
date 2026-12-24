import { AudioLines } from "lucide-react";

export function Orbit({ mini = false }: { mini?: boolean }) {
  return (
    <div className={mini ? "orbit mini" : "orbit"} aria-hidden="true">
      <svg viewBox="-155 -155 310 310" fill="none" stroke="currentColor">
        {[70, 77, 111, 137].map((r) => (
          <circle
            key={r}
            r={r}
            opacity=".32"
            strokeDasharray={r === 137 ? "1 6" : undefined}
          />
        ))}
        {Array.from({ length: 168 }, (_, i) => {
          const angle = (i * Math.PI) / 84;
          const radius =
            96 +
            15 * Math.sin(angle * 5) +
            9 * Math.cos(angle * 9) +
            21 * Math.sin(i * 51) ** 4;
          return (
            <line
              key={i}
              transform={"rotate(" + (i * 360) / 168 + ")"}
              y1={81}
              y2={radius.toFixed(2)}
              strokeWidth={2.1}
              strokeLinecap="round"
              stroke={
                mini
                  ? [
                      "var(--peach)",
                      "var(--mint)",
                      "var(--pink)",
                      "var(--lavender)",
                    ][Math.floor(i / 42)]
                  : "currentColor"
              }
            />
          );
        })}
        <ellipse rx="149" ry="48" transform="rotate(-34)" opacity=".65" />
        <circle cx="123" cy="-84" r="6" fill="currentColor" />
      </svg>
      <div className="core">
        <AudioLines size={mini ? 32 : 48} />
        {!mini && <b>DNA</b>}
      </div>
    </div>
  );
}
export function Cover({ index }: { index: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 140"
      preserveAspectRatio="xMidYMid slice"
      className={"cover art" + index}
    >
      <rect width="280" height="140" fill="currentColor" />
      <g fill="none" stroke="var(--ink)" strokeWidth="1.6">
        {Array.from({ length: 23 }, (_, i) =>
          index % 3 === 0 ? (
            <ellipse
              key={i}
              cx={94 + i * 4}
              cy="70"
              rx={68 - i}
              ry="49"
              transform={"rotate(" + i * 8 + " 140 70)"}
            />
          ) : index % 3 === 1 ? (
            <path
              key={i}
              d={`M-10 ${80 + i * 3} Q60 ${-110 + i * 8} 140 70 T300 ${30 - i * 4}`}
            />
          ) : (
            <circle key={i} cx={130 + i * 1.8} cy={90 - i * 3} r={10 + i * 4} />
          ),
        )}
      </g>
    </svg>
  );
}
