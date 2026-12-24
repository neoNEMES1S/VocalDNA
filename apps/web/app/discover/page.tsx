"use client";
import Link from "next/link";
import {
  Music2,
  Mic,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  AudioLines,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { modes, prompts } from "../../data";
import { Cover, Orbit } from "../../components/Art";
import { useSession } from "../../components/Session";

export default function Discover() {
  const { choose } = useSession();
  const t = useTranslations();
  const lang = useLocale();
  return (
    <>
      <section className="hero">
        <div>
          <small>Find your sound</small>
          <h1 lang={lang}>
            {t("hero").split("|")[0]}
            <br />
            {t("hero").split("|")[1]}
          </h1>
          <p>Sing. Discover. Express.</p>
          <Link
            lang={lang}
            className="pill"
            href="/studio"
            onClick={() => choose(modes[2])}
          >
            <AudioLines size={20} />
            {t("cta")}
          </Link>
        </div>
        <Orbit />
      </section>
      <h2 lang={lang}>{t("modes")}</h2>
      <div className="tiles">
        {modes.map((mode, i) => {
          const Icon = [Music2, Mic, Sparkles][i];
          return (
            <Link
              className={"tile tone" + i}
              key={mode}
              href="/studio"
              onClick={() => choose(mode)}
            >
              <Icon size={36} />
              <div>
                <h3>{mode}</h3>
                <span>
                  {["Your own melody", "Tell a story", "Sing, hum or speak"][i]}
                </span>
              </div>
              <ArrowUpRight size={20} />
            </Link>
          );
        })}
      </div>
      <div className="heading">
        <h2 lang={lang}>{t("prompt")}</h2>
        <Link href="/search">
          Find a song <ArrowRight size={16} />
        </Link>
      </div>
      <div className="cards">
        {prompts.map((p, i) => (
          <Link
            key={p.title}
            className="card"
            href="/studio"
            onClick={() => choose(p.mode, p.hint)}
          >
            <Cover index={i} />
            <h3>{p.title}</h3>
            <p>{p.mode}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
