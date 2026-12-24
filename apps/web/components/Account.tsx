"use client";
import { useState } from "react";
import { useSession } from "./Session";
import { modes } from "../data";

type Item = {
  id: string;
  mode: string;
  low_hz: number;
  high_hz: number;
  median_hz: number;
  created_at: string;
};
type Profile = { handle: string; reports: Item[]; permissions: string[] };
function call(token: string, path: string, method: "DELETE"): Promise<void>;
function call<T>(
  token: string,
  path: string,
  method?: "GET" | "POST",
  payload?: unknown,
): Promise<T>;
async function call(
  token: string,
  path: string,
  method = "GET",
  payload?: unknown,
): Promise<unknown> {
  const res = await fetch("/account-api/v1/" + path, {
    method,
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(payload ? { "Content-Type": "application/json" } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  if (!res.ok)
    throw Error(
      (
        {
          401: "Sign in again.",
          409: "Handle already used or history full.",
          429: "Too many requests. Try again later.",
        } as Record<number, string>
      )[res.status] ?? "Account service unavailable or request declined.",
    );
  return res.status === 204 ? undefined : res.json();
}
export default function Account() {
  const { take } = useSession();
  const [token, login] = useState("");
  const [profile, update] = useState<Profile | null>(null);
  const [busy, working] = useState(false),
    [error, fail] = useState("");
  const [grant, agree] = useState(false),
    [deleting, confirm] = useState(false);
  const [link, show] = useState("");
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    working(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Please retry.");
    } finally {
      working(false);
    }
  }
  async function refresh(t: string) {
    update(await call<Profile>(t, "me/reports"));
  }
  function forget() {
    login("");
    update(null);
    agree(false);
    confirm(false);
    show("");
  }
  function permission(granted: boolean) {
    return call<{ consent_id: string }>(token, "consents", "POST", {
      purpose: "history",
      version: "review-v1",
      granted,
    });
  }
  const stats = take?.report?.stats;
  return (
    <section className="panel">
      <h2>Private history · review server</h2>
      <p>
        Optional. Your sign-in stays on this page. Only the summaries you
        explicitly save go to the server. No recording, lyrics or training use.
      </p>
      <fieldset className="settings" disabled={busy}>
        {!profile ? (
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                data = new FormData(form);
              const action =
                (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                  "value",
                ) ?? "login";
              void run(async () => {
                const result = await call<{ token: string }>(
                  "",
                  action,
                  "POST",
                  {
                    handle: data.get("handle"),
                    password: data.get("password"),
                  },
                );
                form.reset();
                login(result.token);
                await refresh(result.token);
              });
            }}
          >
            <label>
              Handle
              <input
                autoComplete="username"
                name="handle"
                required
                minLength={3}
                maxLength={32}
                pattern="[a-z0-9_]{3,32}"
              />
            </label>
            <label>
              Passphrase
              <input
                type="password"
                autoComplete="current-password"
                name="password"
                required
                minLength={15}
                maxLength={128}
              />
            </label>
            <p>
              Use 3–32 lowercase letters, digits or underscores and a unique
              passphrase of 15 or more characters. This test service has no
              recovery.
            </p>
            <div className="actions">
              <button value="login">Sign in</button>
              <button value="accounts">Create test account</button>
            </div>
          </form>
        ) : (
          <>
            <h3>{profile.handle}</h3>
            {stats && take && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={grant}
                    onChange={(e) => agree(e.target.checked)}
                  />
                  Save this mode, date, median pitch and range until I remove
                  them or withdraw permission.
                </label>
                <button
                  className="pill"
                  disabled={!grant}
                  onClick={() =>
                    run(async () => {
                      const { consent_id } = await permission(true);
                      await call(token, "me/reports", "POST", {
                        consent_id,
                        mode: ["singing", "speaking", "freestyle"][
                          modes.indexOf(take.mode)
                        ],
                        low_hz: stats.low,
                        high_hz: stats.high,
                        median_hz: stats.median,
                      });
                      agree(false);
                      await refresh(token);
                    })
                  }
                >
                  Save to account
                </button>
              </>
            )}
            {link && (
              <label>
                Anyone with this link can see the shared numbers for one hour.
                <input
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            )}
            {profile.reports.map((item) => (
              <div key={item.id} className="mt-4">
                <strong>
                  {item.mode} · {new Date(item.created_at).toLocaleDateString()}
                </strong>
                <p>
                  Median {item.median_hz.toFixed(1)} Hz · Range{" "}
                  {Math.round(item.low_hz)}–{Math.round(item.high_hz)} Hz
                </p>
                <div className="actions">
                  <button
                    onClick={() =>
                      run(async () => {
                        if (
                          !window.confirm(
                            "Create a link for one hour? Anyone with it can view the mode and pitch numbers until you revoke it.",
                          )
                        )
                          return;
                        const { key } = await call<{ key: string }>(
                          token,
                          "me/reports/" + item.id + "/shares",
                          "POST",
                          { granted: true, version: "link-v1" },
                        );
                        show(location.origin + "/shared#" + key);
                      })
                    }
                  >
                    Create link
                  </button>
                  <button
                    onClick={() =>
                      run(async () => {
                        await call(
                          token,
                          "me/reports/" + item.id + "/shares",
                          "DELETE",
                        );
                        show("");
                      })
                    }
                  >
                    Revoke links
                  </button>
                  <button
                    onClick={() =>
                      run(async () => {
                        await call(token, "me/reports/" + item.id, "DELETE");
                        show("");
                        await refresh(token);
                      })
                    }
                  >
                    Delete summary
                  </button>
                </div>
              </div>
            ))}
            <div className="actions">
              <a
                className="pill"
                download="profile.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(JSON.stringify(profile))
                }
              >
                Export profile
              </a>
              {profile.permissions.includes("history") && (
                <button
                  onClick={() =>
                    run(async () => {
                      if (
                        window.confirm(
                          "Withdraw consent and erase all stored summaries and their links?",
                        )
                      ) {
                        await permission(false);
                        show("");
                        agree(false);
                        await refresh(token);
                      }
                    })
                  }
                >
                  Withdraw & erase history
                </button>
              )}
              <button
                onClick={() =>
                  run(async () => {
                    try {
                      await call(token, "session", "DELETE");
                    } finally {
                      forget();
                    }
                  })
                }
              >
                Sign out
              </button>
              <button onClick={() => confirm(!deleting)}>Delete account</button>
            </div>
            {deleting && (
              <button
                className="pill"
                onClick={() =>
                  run(async () => {
                    await call(token, "me", "DELETE");
                    forget();
                  })
                }
              >
                Permanently delete account and history
              </button>
            )}
          </>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
