"use client";
import { useEffect, useState } from "react";
import type { Song, Selection } from "../library";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  AudioLines,
  Settings,
  Compass,
  Search,
  CircleDot,
  Fingerprint,
  Sun,
  Moon,
  ShieldCheck,
  Languages,
  ArrowUpRight,
} from "lucide-react";
import {
  languageNames,
  messages,
  resolveLocale,
  modes,
  type Locale,
  type Mode,
} from "../data";
import { Session, type Summary, type Take } from "./Session";
import { Orbit } from "./Art";

const routes = [
  ["/discover", "home", Compass],
  ["/search", "search", Search],
  ["/studio", "studio", CircleDot],
  ["/results", "results", Fingerprint],
] as const;
function preference(key: string, value?: string) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    return null;
  }
}
export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname()?.replace(/\/$/, "") || "/";
  const [locale, setLocale] = useState<Locale>("en");
  const [choice, setChoice] = useState("");
  const [light, setLight] = useState(false);
  const [take, save] = useState<Take | null>(null);
  const [library, storeSongs] = useState<Song[]>([]);
  const [selection, selectSong] = useState<Selection | null>(null);
  const [history, remember] = useState<Summary[]>([]);
  const [mode, setMode] = useState<Mode>(modes[2]);
  const [prompt, setPrompt] = useState("");
  const [demo, setDemo] = useState(false);
  function choose(m: Mode, p = "") {
    selectSong(null);
    setMode(m);
    setPrompt(p);
  }
  function language(value: string) {
    setChoice(value);
    setLocale(resolveLocale(value ? [value] : navigator.languages));
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      language(preference("vd-language") || "");
      setLight(preference("vd-theme") === "light");
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const url = take?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [take?.url]);
  const t = messages[locale];
  const brand = (
    <Link href="/" className="brand" dir="ltr">
      <span>
        <AudioLines />
      </span>
      <strong>VocalDNA</strong>
    </Link>
  );
  return (
    <NextIntlClientProvider locale={locale} messages={t} timeZone="UTC">
      <Session.Provider
        value={{
          library,
          storeSongs,
          selection,
          selectSong,
          history,
          remember,
          take,
          save,
          mode,
          choose,
          prompt,
          demo,
          setDemo,
        }}
      >
        <div
          className={"app " + (light ? "light" : "")}
          dir={locale === "ur" || locale === "ar" ? "rtl" : "ltr"}
        >
          <div className={path === "/" ? "shell landing" : "shell"}>
            <nav lang={locale} aria-label="Main">
              {brand}
              {routes.map(([href, label, Icon]) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                >
                  <Icon />
                  <span>{t[label]}</span>
                </Link>
              ))}
            </nav>
            <main>
              <header>
                {brand}
                {path !== "/" && path !== "/search" && path !== "/studio" && (
                  <Link className="searchbar" href="/search">
                    <Search size={19} />
                    Search songs or artists
                  </Link>
                )}
                {path === "/" && (
                  <button
                    className="icon"
                    aria-label="Settings"
                    popoverTarget="settings"
                  >
                    <Settings />
                  </button>
                )}
                <div id="settings" popover={path === "/" ? "auto" : undefined}>
                  {path === "/" && (
                    <>
                      <Link href="/studio">Recording settings</Link>
                      <Link href="/discover">Explore VocalDNA</Link>
                    </>
                  )}
                  <div className="tools">
                    <label className="language">
                      <Languages size={18} />
                      {locale === "hi-Latn" ? "HG" : locale.toUpperCase()}
                      <select
                        aria-label="Navigation language (preview)"
                        value={choice}
                        onChange={(e) => {
                          language(e.target.value);
                          preference("vd-language", e.target.value);
                        }}
                      >
                        <option value="">Browser default</option>
                        {Object.entries(languageNames).map(([code, name]) => (
                          <option key={code} value={code}>
                            {name}
                            {code !== "en" && " · partial"}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="icon"
                      aria-label={light ? "Dark theme" : "Light theme"}
                      onClick={() => {
                        setLight(!light);
                        preference("vd-theme", light ? "" : "light");
                      }}
                    >
                      {light ? <Moon size={20} /> : <Sun size={20} />}
                    </button>
                  </div>
                </div>
              </header>
              {children}
            </main>
            <aside>
              <h2>Your VocalDNA</h2>
              <div className="panel text-center">
                <Orbit mini />
                <h3>
                  {take?.report?.stats
                    ? Math.round(take.report.stats.median) + " Hz"
                    : take
                      ? "Take ready"
                      : "Your first take"}
                </h3>
                <p>
                  {take?.report?.stats
                    ? "Median pitch"
                    : take
                      ? "Review your local recording."
                      : "Record a short clip to see your pitch and range."}
                </p>
                {path !== (take ? "/results" : "/studio") && (
                  <Link className="pill" href={take ? "/results" : "/studio"}>
                    {take ? "View report" : "Open studio"}
                    <ArrowUpRight size={17} />
                  </Link>
                )}
              </div>
              <div className="panel">
                <ShieldCheck className="safe" />
                <h3>Private by default</h3>
                <p>Your audio stays in this tab. No upload or training.</p>
              </div>
            </aside>
          </div>
        </div>
      </Session.Provider>
    </NextIntlClientProvider>
  );
}
