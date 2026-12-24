import Link from "next/link";
import { useSession } from "./Session";
import { shift } from "../library";
import { note } from "../audio/insights";
import { modes } from "../data";
export function SongFits({ range }: { range: { low: number; high: number } }) {
  const { library, selectSong, choose, save } = useSession();
  const songs = library
    .filter((s) => s.low && s.high)
    .map((song) => ({ song, change: shift(song, range) }))
    .sort(
      (a, b) => Math.abs(a.change ?? Infinity) - Math.abs(b.change ?? Infinity),
    );
  return (
    <div>
      <h3 className="mt-5">Compare your songbook</h3>
      <p>
        This checks only the melody limits you entered against the two repeated
        notes. It can’t determine comfort, key, style or where most notes lie.
        Playback stays in the original key.
      </p>
      {!songs.length && (
        <Link className="pill mt-4" href="/search">
          Add a song with melody bounds
        </Link>
      )}
      {songs.map(({ song, change }) => (
        <div className="track flex-wrap" key={song.id}>
          <div className="flex-1 min-w-0 wrap-anywhere">
            <strong>{song.title}</strong>
            <p>
              {note(song.low!)}–{note(song.high!)} ·{" "}
              {change === null
                ? "Wider than the repeated interval"
                : change === 0
                  ? "Inside the repeated interval"
                  : "Try a shift of " +
                    (change > 0 ? "+" : "") +
                    change +
                    " semitones"}
            </p>
          </div>
          <Link
            className="pill"
            href="/studio"
            onClick={() => {
              save(null);
              choose(modes[0]);
              selectSong({
                song,
                start: 0,
                end: Math.min(30, song.duration),
                play: false,
              });
            }}
          >
            Discard take & practice
          </Link>
        </div>
      ))}
    </div>
  );
}
