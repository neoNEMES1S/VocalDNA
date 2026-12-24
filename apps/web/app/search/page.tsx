"use client";
import Library from "../../components/Library";
import Link from "next/link";
import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { useSession } from "../../components/Session";
import { capabilities, demo, modes } from "../../data";
import { Cover } from "../../components/Art";

export default function SearchPage() {
  const [term, setTerm] = useState("");
  const [language, setLanguage] = useState("All");
  const { demo: enabled, setDemo, choose } = useSession();
  const rows = enabled ? demo.search(term, language) : [];
  return (
    <>
      <h1>Find your favourite song.</h1>
      {!enabled && <Library />}
      {!enabled ? (
        <section className="panel">
          <h2>Online catalogue unavailable</h2>
          <p>{capabilities.catalogue.reason}</p>
          <div className="actions">
            <Link
              className="pill"
              href="/studio"
              onClick={() => choose(modes[0])}
            >
              Sing with your own lyrics
            </Link>
            <button className="pill" onClick={() => setDemo(true)}>
              Explore demo catalogue
            </button>
            <Link
              href="/studio"
              className="pill muted"
              onClick={() => choose(modes[2])}
            >
              Freestyle
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="panel">
            <div className="row">
              <strong>Demo mode · Sample titles only</strong>
              <button
                className="pill muted"
                onClick={() => {
                  setDemo(false);
                  choose(modes[2]);
                }}
              >
                Exit demo
              </button>
            </div>
            <p>
              {capabilities.lyrics.reason} Choose a title to open the local
              studio.
            </p>
            <label className="searchbar">
              <Search />
              <input
                type="search"
                aria-label="Search demo songs or artists"
                placeholder="Song or artist"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <div className="actions">
              {["All", "Hindi", "Punjabi", "English"].map((l) => (
                <button
                  key={l}
                  aria-pressed={l === language}
                  onClick={() => setLanguage(l)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <h2>Demo results</h2>
          <div className="panel">
            {!rows.length && (
              <p role="status">
                No matching samples. Try a different name or language.
              </p>
            )}
            {rows.map((r, i) => (
              <Link
                className="track"
                href="/studio"
                key={r.title}
                onClick={() =>
                  choose(
                    modes[0],
                    "Demo selection · " +
                      r.title +
                      ". Sing your own original melody.",
                  )
                }
              >
                <Cover index={i % 3} />
                <div>
                  <h3>{r.title}</h3>
                  <p>
                    {r.artist} · {r.language}
                  </p>
                </div>
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
