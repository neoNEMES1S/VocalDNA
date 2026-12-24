import { useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { findSongs, type Song } from "../library";
import { useSession } from "./Session";

export default function SongSearch({ load }: { load: (song: Song) => void }) {
  const { library } = useSession();
  const [term, search] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const results = findSongs(library, term, "", "");
  function pick(song: Song) {
    if (!song.cues.length) return;
    panel.current?.hidePopover();
    load(song);
  }
  return (
    <>
      <button
        className="song-toggle"
        aria-label="Search songs for lyrics"
        popoverTarget="song-search"
      >
        <Search size={19} />
      </button>
      <div
        ref={panel}
        id="song-search"
        popover="auto"
        onToggle={(e) => {
          if (e.currentTarget.matches(":popover-open"))
            e.currentTarget.querySelector("input")?.focus();
          else search("");
        }}
      >
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (results.length === 1) pick(results[0]);
          }}
        >
          <Search size={18} />
          <input
            type="search"
            aria-label="Song name"
            placeholder="Search your songbook"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <button
            type="button"
            aria-label="Close search"
            popoverTarget="song-search"
            popoverTargetAction="hide"
          >
            <X size={18} />
          </button>
        </form>
        <p role="status">
          {!library.length
            ? "Your songbook is empty. Add a song with timed lyrics to search it here."
            : !results.length
              ? "No match in your songbook."
              : "Choose a song to load 30 seconds from its first lyric."}
        </p>
        {results.map((song) => (
          <button
            key={song.id}
            className="song-result"
            disabled={!song.cues.length}
            onClick={() => pick(song)}
          >
            {song.title}
            {song.artist && " · " + song.artist}
            {!song.cues.length && " · No lyrics"}
          </button>
        ))}
        <Link href="/search">Manage songbook</Link>
      </div>
    </>
  );
}
