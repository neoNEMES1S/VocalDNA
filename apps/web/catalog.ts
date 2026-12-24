export type Recording = {
  id: string;
  title: string;
  artist: string;
  version: string;
  language: string;
};
function field(v: unknown) {
  return typeof v === "string" ? v.trim().slice(0, 200) : "";
}
function objects(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v)
    ? v.filter((row) => row && typeof row === "object")
    : [];
}
export function recordings(data: unknown) {
  if (
    !data ||
    typeof data !== "object" ||
    !("recordings" in data) ||
    !Array.isArray(data.recordings)
  )
    throw Error("Invalid catalogue response");
  const matches = new Map<string, Recording>();
  for (const row of objects(data.recordings)) {
    const id = field(row.id),
      title = field(row.title);
    if (
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id) ||
      !title ||
      matches.has(id)
    )
      continue;
    const release = objects(row.releases)[0];
    const artist = objects(row["artist-credit"])
      .map((a) => field(a.name))
      .filter(Boolean)
      .join(", ");
    const version = [
      field(row.disambiguation),
      field(release?.title),
      field(row["first-release-date"]).slice(0, 4),
    ]
      .filter(Boolean)
      .join(" · ");
    const language = field(
      objects([release?.["text-representation"]])[0]?.language,
    );
    matches.set(id, { id, title, artist, version, language });
    if (matches.size === 8) break;
  }
  return [...matches.values()];
}
export function catalogue(request = fetch, now = Date.now) {
  const cache = new Map<string, { expires: number; items: Recording[] }>();
  let next = 0,
    busy = false;
  return async (input: string) => {
    const query = input.trim().normalize("NFC");
    if (query.length < 2 || query.length > 100) return { status: 400 };
    const key = query.toLowerCase();
    const cached = cache.get(key);
    if (cached && cached.expires > now())
      return { status: 200, items: cached.items };
    if (busy || next > now())
      return {
        status: 429,
        retry: Math.max(1, Math.ceil((next - now()) / 1000)),
      };
    busy = true;
    next = now() + 1100;
    try {
      const terms = query.match(/[\p{L}\p{N}\p{M}]+/gu);
      if (!terms) return { status: 400 };
      const params = new URLSearchParams({
        query: terms
          .slice(0, 12)
          .map((t) => '(recording:"' + t + '" OR artist:"' + t + '"^2)')
          .join(" AND "),
        limit: "12",
        fmt: "json",
      });
      const response = await request(
        "https://musicbrainz.org/ws/2/recording/?" + params,
        {
          headers: {
            "User-Agent":
              "VocalDNA/0.1 (https://github.com/neoNEMES1S/VocalDNA)",
          },
          signal: AbortSignal.timeout(6500),
          redirect: "error",
        },
      );
      if (response.status === 429 || response.status === 503) {
        const retry = Math.min(
          300,
          Math.max(2, Number(response.headers.get("retry-after")) || 5),
        );
        next = now() + retry * 1000;
        return { status: response.status, retry };
      }
      if (!response.ok) return { status: 502 };
      const items = recordings(await response.json());
      if (cache.size >= 64) cache.delete(cache.keys().next().value!);
      cache.set(key, { items, expires: now() + 300000 });
      return { status: 200, items };
    } catch {
      return { status: 502 };
    } finally {
      busy = false;
    }
  };
}
