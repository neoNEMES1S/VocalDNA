import type { Recording } from "../catalog";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { findSongs, type Song } from "../library";
import { useSession } from "./Session";

export default function SongSearch({
  load,
  select,
}: {
  load: (song: Song) => void;
  select: (item: Recording) => void;
}) {
  const { library } = useSession();
  const [term, search] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const results = findSongs(library, term, "", "");
  const [online, enable] = useState(false);
  const [items, show] = useState<Recording[]>([]);
  const [message, tell] = useState("");
  const [attempt, retry] = useState(0);
  const query = term.trim();
  useEffect(() => {
    if (!online || query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/recordings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
          signal: controller.signal,
        });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          if (data.retry && attempt === 0) {
            tell("MusicBrainz is busy. Retrying…");
            retryTimer = setTimeout(() => retry(1), data.retry * 1000);
            return;
          }
          throw Error();
        }
        show(data.items);
        tell(
          data.items.length
            ? "MusicBrainz · titles only"
            : "No online matches. Try another spelling.",
        );
      } catch {
        if (!controller.signal.aborted)
          tell("Online search unavailable. Try again or use your songbook.");
      }
    }, 550);
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    return () => {
      clearTimeout(timer);
      clearTimeout(retryTimer);
      controller.abort();
    };
  }, [online, query, attempt]);
  function change(value: string) {
    if (value.trim() !== query) {
      show([]);
      tell("");
      retry(0);
    }
    search(value);
  }
  function chooseRecording(item: Recording) {
    panel.current?.hidePopover();
    select(item);
  }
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
          else {
            change("");
            enable(false);
          }
        }}
      >
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (results.length === 1 && results[0].cues.length)
              pick(results[0]);
            else if (items.length === 1) chooseRecording(items[0]);
          }}
        >
          <Search size={18} />
          <input
            type="search"
            aria-label="Song name"
            placeholder="Song or artist"
            maxLength={100}
            value={term}
            onChange={(e) => change(e.target.value)}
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
        {process.env.NEXT_PUBLIC_MB === "enabled" && (
          <label className="online-switch">
            <input
              type="checkbox"
              checked={online}
              onChange={(e) => {
                enable(e.target.checked);
                show([]);
                tell("");
                retry(0);
              }}
            />
            Send search text to MusicBrainz for song titles
          </label>
        )}
        {online && (
          <>
            <p role="status">
              {query.length < 2
                ? "Type at least two characters."
                : message || "Searching…"}
            </p>
            {message.startsWith("Online search unavailable") && (
              <button
                className="song-result"
                onClick={() => {
                  tell("");
                  retry((n) => n + 1);
                }}
              >
                Retry
              </button>
            )}
            {items.map((item) => (
              <button
                className="song-result metadata"
                key={item.id}
                onClick={() => chooseRecording(item)}
              >
                <strong dir="auto">
                  {item.title} {item.artist && " · " + item.artist}
                </strong>
                <small dir="auto">
                  {item.version}{" "}
                  {item.language && " · Release text: " + item.language} ·{" "}
                  {item.id.slice(0, 6)}
                </small>
              </button>
            ))}
          </>
        )}
        {(!online || results.length > 0) && (
          <p role="status">
            {!library.length
              ? "Your songbook is empty. Add a song with timed lyrics to search it here."
              : !results.length
                ? "No match in your songbook."
                : "Choose a song to load 30 seconds from its first lyric."}
          </p>
        )}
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
