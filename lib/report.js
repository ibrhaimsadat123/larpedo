// Makes report links. The whole report travels inside the link, so no database is needed.
// The server signs it, so nobody can edit a verdict and pass it off as ours.
import { createHmac, timingSafeEqual } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";

const MAX_LINK = 20000;

// a signing key made from the API key, which only the server knows
const sign = (data) =>
  createHmac("sha256", `larpedo-report:${process.env.HACKCLUB_API_KEY}`).update(data).digest("base64url");

export function seal({ claims, redFlags, score }) {
  const report = {
    checkedOn: new Date().toISOString().slice(0, 10),
    score,
    redFlags,
    // the first few sources are enough and keep the link shorter
    claims: claims.map((c) => ({ ...c, sources: (c.sources || []).slice(0, 4), posts: [] })),
  };
  const data = deflateRawSync(JSON.stringify(report)).toString("base64url");
  return `${data}.${sign(data)}`;
}

// Gives back the report, or null if the link was changed or cut off.
export function open(sealed) {
  if (typeof sealed !== "string" || sealed.length > MAX_LINK) return null;
  const [data, signature = ""] = sealed.split(".");
  const given = Buffer.from(signature);
  const real = Buffer.from(sign(data));
  if (given.length !== real.length || !timingSafeEqual(given, real)) return null;
  return JSON.parse(inflateRawSync(Buffer.from(data, "base64url")));
}
