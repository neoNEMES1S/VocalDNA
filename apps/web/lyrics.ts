export interface LyricsProvider {
  source: "user" | "licensed";
  lines: (text: string, authorized: boolean) => string[];
}
export const localLyrics: LyricsProvider = {
  source: "user",
  lines: (text, authorized) =>
    authorized
      ? text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      : [],
};
export function segment(lines: string[], first: number, last: number) {
  const start = Math.max(1, Math.min(first, lines.length));
  const end = Math.max(start, Math.min(last, lines.length));
  return lines.slice(start - 1, end);
}
