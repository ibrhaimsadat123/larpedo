// Sites where anyone can write anything about themselves.
export const SOCIAL_SITES = [
  "linkedin.com", "x.com", "twitter.com", "facebook.com", "instagram.com", "threads.net", "threads.com",
  "tiktok.com", "youtube.com", "reddit.com", "bsky.app", "medium.com", "substack.com", "quora.com",
];

export function siteOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function isSocial(url) {
  const site = siteOf(url);
  return SOCIAL_SITES.some((social) => site === social || site.endsWith(`.${social}`));
}

// letters and numbers only, so commas, quotes and line breaks don't matter
const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Did the AI's quote really come from this page? AIs sometimes make quotes up.
export function quoteIsReal(quote, result) {
  const page = plain(`${result.title} ${result.text}`);
  const parts = String(quote || "")
    .split(/\.\.\.|…|\[.*?\]/)
    .map(plain)
    .filter(Boolean);
  return parts.join(" ").length >= 8 && parts.every((part) => page.includes(part));
}

const STANCES = ["supports", "contradicts", "partly"];

// Keeps only evidence that is about the right subject and has a real quote.
export function checkEvidence(results, ratings) {
  const proof = [];
  const posts = [];

  results.forEach((result, i) => {
    const rating = ratings.find((r) => Number(r.n) === i + 1);
    if (!rating || rating.same_subject !== true || !STANCES.includes(rating.stance)) return;
    if (!quoteIsReal(rating.quote, result)) return;

    const source = {
      title: result.title,
      url: result.url,
      site: siteOf(result.url),
      date: result.date || "",
      stance: rating.stance,
      quote: String(rating.quote).slice(0, 300),
    };
    // a post is what somebody said, not proof, unless it comes from those who were there
    if (isSocial(result.url) && rating.type !== "witness") return posts.push({ ...source, type: "self" });

    source.type = ["independent", "witness", "self", "echo"].includes(rating.type) ? rating.type : "echo";
    if (result.record) source.type = "independent";
    proof.push(source);
  });

  return { proof, posts };
}

// The AI describes each source. This code decides what they add up to.
export function decideVerdict(proof, posts) {
  const count = (stance, type = "independent") =>
    new Set(proof.filter((s) => s.type === type && s.stance === stance).map((s) => s.site)).size;
  const yes = count("supports");
  const no = count("contradicts");
  const partly = count("partly");

  if (yes + no + partly === 0) {
    // nobody outside has checked it, but somebody who would know has said so
    const told = count("supports", "witness");
    const denied = count("contradicts", "witness");
    if (told > 0 && denied === 0) return { verdict: "confirmed", strength: told };
    if (denied > 0 && told === 0) return { verdict: "contradicted", strength: 0 };

    const ownWord = [...proof, ...posts].some((s) => s.stance !== "contradicts");
    return { verdict: ownWord ? "self_reported" : "no_proof", strength: 0 };
  }

  let verdict = "disputed";
  if (partly > yes && partly >= no) verdict = "misleading";
  else if (no >= 2 * yes && no > 0) verdict = "contradicted";
  else if (yes >= 2 * no && yes > 0) verdict = "backed_up";

  const strength = { backed_up: yes, contradicted: no, misleading: partly, disputed: yes + no }[verdict];
  return { verdict, strength };
}

const LARPINESS = { contradicted: 1, misleading: 0.5, backed_up: 0, confirmed: 0 };

// The average over everything that could be settled.
// A clash inside the text can't be true, so it counts like a contradicted claim.
export function larpScore(claims, redFlags) {
  const marks = claims.filter((c) => c.verdict in LARPINESS).map((c) => LARPINESS[c.verdict]);
  redFlags.forEach(() => marks.push(1));
  if (marks.length === 0) return null;
  return Math.round((100 * marks.reduce((a, b) => a + b, 0)) / marks.length);
}
