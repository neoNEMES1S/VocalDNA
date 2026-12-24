import { useState } from "react";
import Link from "next/link";
import { useSession } from "./Session";
import { findSongs, parseCues, parseSections, type Song } from "../library";
import { Cover } from "./Art";
import { modes } from "../data";

function durationOf(file: File) {
  if (file.size > 24 * 1024 * 1024 || !file.type.startsWith("audio/"))
    throw Error("Choose an audio file under 24 MB.");
  const url = URL.createObjectURL(file);
  return new Promise<number>((resolve, reject) => {
    const audio = new Audio();
    const timeout = setTimeout(() => finish(false), 10000);
    function finish(ok: boolean) {
      const duration = Math.floor(audio.duration);
      clearTimeout(timeout);
      audio.onloadedmetadata = audio.onerror = null;
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
      if (ok && Number.isFinite(duration) && duration >= 15 && duration <= 600)
        resolve(duration);
      else
        reject(Error("Use a playable file lasting 15 seconds to 10 minutes."));
    }
    audio.onloadedmetadata = () => finish(true);
    audio.onerror = () => finish(false);
    audio.preload = "metadata";
    audio.src = url;
  });
}
export default function Library() {
  const { library, storeSongs, choose, selectSong, selection } = useSession();
  const [term, query] = useState(""),
    [language, lang] = useState(""),
    [genre, filter] = useState("");
  const [authorized, consent] = useState(false),
    [busy, pending] = useState(false),
    [error, fail] = useState("");
  const rows = findSongs(library, term, language, genre);
  function remove(id: string) {
    if (selection?.song.id === id) selectSong(null);
    storeSongs(library.filter((s) => s.id !== id));
    lang("");
    filter("");
  }
  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authorized || busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (k: string) => String(data.get(k) ?? "").trim();
    pending(true);
    fail("");
    try {
      const file = data.get("audio");
      const backing = file instanceof File && file.size ? file : undefined;
      const duration = backing
        ? await durationOf(backing)
        : Number(read("duration"));
      if (
        !read("title") ||
        !Number.isInteger(duration) ||
        duration < 15 ||
        duration > 600
      )
        throw Error("Add a title and a duration between 15 and 600 seconds.");
      const low = Number(read("low")) || undefined,
        high = Number(read("high")) || undefined;
      if (!!low !== !!high || (low && high && low > high))
        throw Error(
          "Provide both melody bounds, low to high, or leave both blank.",
        );
      const song: Song = {
        id: crypto.randomUUID(),
        title: read("title"),
        artist: read("artist"),
        album: read("album"),
        language: read("language"),
        genre: read("genre"),
        aliases: read("aliases"),
        duration,
        backing,
        low,
        high,
        cues: parseCues(read("lines"), duration),
        sections: parseSections(read("sections"), duration),
      };
      if (!form.isConnected) return;
      storeSongs([...library, song]);
      query("");
      lang("");
      filter("");
      form.reset();
      consent(false);
      form.closest("details")!.open = false;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not add this song.");
    } finally {
      pending(false);
    }
  }
  return (
    <section className="panel library">
      <h2>Your songbook</h2>
      <p>
        Add original or authorized material. Files, timings and lyrics stay in
        memory in this tab until removed or reloaded.
      </p>
      {library.length < 12 && (
        <details className="settings">
          <summary>Add your song</summary>
          <form onSubmit={add}>
            <fieldset disabled={busy}>
              <label>
                <input
                  type="checkbox"
                  required
                  checked={authorized}
                  onChange={(e) => {
                    consent(e.target.checked);
                    fail("");
                  }}
                />
                I own or have permission to use this song, text, timings and
                audio here.
              </label>
              {authorized && (
                <>
                  <div className="entry">
                    {[
                      "Title",
                      "Artist",
                      "Album",
                      "Language",
                      "Genre",
                      "Aliases",
                    ].map((name) => (
                      <label key={name}>
                        {name}
                        <input
                          name={name.toLowerCase()}
                          maxLength={100}
                          required={name === "Title"}
                        />
                      </label>
                    ))}
                  </div>
                  <label>
                    Optional backing audio
                    <input type="file" accept="audio/*" name="audio" />
                  </label>
                  <label>
                    Length in seconds without audio
                    <input type="number" min="15" max="600" name="duration" />
                  </label>
                  <p>Use only your own timings. Leave blank to sing freely.</p>
                  <label>
                    Timed lines
                    <textarea
                      dir="auto"
                      maxLength={8000}
                      name="lines"
                      placeholder="[mm:ss] followed by a line"
                    />
                  </label>
                  <label>
                    Sections in seconds
                    <textarea
                      name="sections"
                      maxLength={1000}
                      placeholder="start-end followed by a section name"
                    />
                  </label>
                  <p>Optional melody bounds for a range comparison.</p>
                  <div className="entry">
                    {["Low", "High"].map((name) => (
                      <label key={name}>
                        {name} (Hz)
                        <input
                          type="number"
                          step="any"
                          name={name.toLowerCase()}
                          min="50"
                          max="1200"
                        />
                      </label>
                    ))}
                  </div>
                  <button className="pill" type="submit">
                    {busy ? "Checking…" : "Add to songbook"}
                  </button>
                </>
              )}
            </fieldset>
            {error && <p role="alert">{error}</p>}
          </form>
        </details>
      )}
      {library.length > 0 && (
        <>
          <label className="searchbar">
            <input
              type="search"
              aria-label="Search songbook"
              value={term}
              onChange={(e) => query(e.target.value)}
              placeholder="Title, artist, album or alias"
            />
          </label>
          <div className="entry">
            {(["language", "genre"] as const).map((k) => (
              <label key={k}>
                {k === "language" ? "Song language" : "Genre"}
                <select
                  value={k === "language" ? language : genre}
                  onChange={(e) =>
                    (k === "language" ? lang : filter)(e.target.value)
                  }
                >
                  <option value="">All</option>
                  {Array.from(
                    new Set(library.map((s) => s[k]).filter(Boolean)),
                  ).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {!rows.length && <p role="status">No matches in your songbook.</p>}
          {rows.map((song, i) => (
            <div key={song.id} className="track flex-wrap">
              <Cover index={i % 3} />
              <div className="flex-1 min-w-0">
                <h3 dir="auto">{song.title}</h3>
                <p>
                  {[
                    song.artist,
                    song.album,
                    song.language,
                    song.duration + " s",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="actions">
                <Link
                  className="pill"
                  href="/studio"
                  onClick={() => {
                    choose(modes[0]);
                    selectSong({
                      song,
                      start: 0,
                      end: Math.min(30, song.duration),
                      play: false,
                    });
                  }}
                >
                  Practice
                </Link>
                <button
                  disabled={busy}
                  aria-label={"Remove " + song.title}
                  onClick={() => remove(song.id)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
