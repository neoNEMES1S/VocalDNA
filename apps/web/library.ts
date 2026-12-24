export type Cue = { time: number; text: string };
export type Section = { name: string; start: number; end: number };
export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  genre: string;
  aliases: string;
  duration: number;
  backing?: File;
  cues: Cue[];
  sections: Section[];
  low?: number;
  high?: number;
};
export type Selection = {
  song: Song;
  start: number;
  end: number;
  play: boolean;
};
export function parseCues(text: string, duration: number) {
  let previous = -1;
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const match = line
        .trim()
        .match(/^\[(\d{1,2}):([0-5]\d(?:\.\d{1,3})?)\]\s*(.+)$/);
      if (!match) throw Error("Use [mm:ss] before every line.");
      const time = Number(match[1]) * 60 + Number(match[2]);
      if (time <= previous || time >= duration)
        throw Error("Line times must increase and fit within the song.");
      previous = time;
      return { time, text: match[3] };
    });
}
export function parseSections(text: string, duration: number) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const match = line.trim().match(/^(\d+)\s*-\s*(\d+)\s+(.+)$/);
      if (!match)
        throw Error("Enter each section as start-end followed by a label.");
      const [, a, b, name] = match,
        start = Number(a),
        end = Number(b);
      if (end > duration || end - start < 15 || end - start > 60)
        throw Error(
          "Sections must last 15 to 60 seconds and fit within the song.",
        );
      return { name, start, end };
    });
}
export function findSongs(
  songs: Song[],
  term: string,
  lang: string,
  genre: string,
) {
  const fold = (text: string) => text.normalize("NFKC").toLowerCase();
  return songs.filter(
    (s) =>
      (!lang || lang === s.language) &&
      (!genre || genre === s.genre) &&
      [s.artist, s.title, s.album, s.aliases].some((v) =>
        fold(v).includes(fold(term.trim())),
      ),
  );
}
// Nearest whole-semitone shift whose two melody bounds fit inside repeated notes.
export function shift(
  song: Pick<Song, "low" | "high">,
  range: { low: number; high: number },
) {
  if (!song.low || !song.high || song.high < song.low) return null;
  const min = Math.ceil(12 * Math.log2(range.low / song.low) - 1e-8);
  const max = Math.floor(12 * Math.log2(range.high / song.high) + 1e-8);
  return min > max ? null : Math.min(max, Math.max(0, min));
}
