import { useSession } from "./Session";
import type { Selection } from "../library";

export function Segment({ selection }: { selection: Selection }) {
  const { selectSong } = useSession();
  const { song, start, end, play } = selection;
  return (
    <div className="settings">
      <h3 dir="auto">{song.title}</h3>
      <p>
        Your selection · {start}–{end} s of {song.duration} s
      </p>
      {song.sections.length > 0 && (
        <div className="actions">
          {song.sections.map((part, i) => (
            <button
              key={i}
              onClick={() =>
                selectSong({ ...selection, start: part.start, end: part.end })
              }
            >
              {part.name}
            </button>
          ))}
        </div>
      )}
      <label>
        Start · {start} s
        <input
          type="range"
          min={0}
          max={song.duration - 15}
          value={start}
          onChange={(e) => {
            const n = +e.target.value;
            selectSong({
              ...selection,
              start: n,
              end: Math.min(song.duration, n + end - start),
            });
          }}
        />
      </label>
      <label>
        End · {end} s
        <input
          type="range"
          min={start + 15}
          max={Math.min(start + 60, song.duration)}
          value={end}
          onChange={(e) => selectSong({ ...selection, end: +e.target.value })}
        />
      </label>
      {song.backing && (
        <label>
          <input
            type="checkbox"
            checked={play}
            onChange={(e) =>
              selectSong({ ...selection, play: e.target.checked })
            }
          />
          Play my backing through headphones during recording
        </label>
      )}
      <button className="pill" onClick={() => selectSong(null)}>
        Leave song
      </button>
    </div>
  );
}
