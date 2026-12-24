import type { NextApiRequest, NextApiResponse } from "next";
import { catalogue } from "../../catalog";
const lookup = catalogue();
export const config = { api: { bodyParser: { sizeLimit: "2kb" } } };
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (process.env.NEXT_PUBLIC_MB !== "enabled") return res.status(404).end();
  if (req.method !== "POST") return res.status(405).end();
  if (
    !req.headers["content-type"]?.startsWith("application/json") ||
    typeof req.body?.query !== "string"
  )
    return res.status(400).end();
  const result = await lookup(req.body.query);
  if (result.retry) res.setHeader("Retry-After", String(result.retry));
  return res
    .status(result.status)
    .json({ items: result.items, retry: result.retry });
}
