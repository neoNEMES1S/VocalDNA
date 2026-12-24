import { Playback } from "./Playback";
import { Mixer } from "./Mixer";
import { Listening } from "./Listening";
import Link from "next/link";
import { useSession } from "./Session";
export default function Review({
  results = false,
  home = false,
}: {
  results?: boolean;
  home?: boolean;
}) {
  const { take, save } = useSession();
  if (!take) return null;
  return (
    <section className="panel">
      <h2>Review your take</h2>
      <p>
        {take.mode} {take.language !== "Unspecified" && "· " + take.language} ·
        Private to this tab
      </p>
      <Playback key={take.id} url={take.url} />
      <Mixer key={"mix" + take.id} url={take.url} />
      <Listening key={"listening" + take.id} url={take.url} />
      {(take.error || take.report?.quality) && (
        <p role="status">{take.error || take.report?.quality}</p>
      )}
      <div className="actions">
        {!results && take.report && (
          <Link className="pill" href="/results">
            View report
          </Link>
        )}
        <Link
          className="pill muted"
          href={home ? "/" : "/studio"}
          onClick={() => save(null)}
        >
          Retake
        </Link>
        <button onClick={() => save(null)}>Delete take</button>
      </div>
    </section>
  );
}
