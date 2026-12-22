import { watch } from "@/lib/watch";

// Reads one public post through each platform's own public service.
// Only these fixed addresses are ever fetched, never whatever a visitor types.
async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new ReadError("I couldn't open that post. It may be private or deleted.");
  return response.json();
}

export class ReadError extends Error {}

const stripTags = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#x2F;/g, "/")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

async function bluesky(url) {
  const match = url.pathname.match(/^\/profile\/([\w.:-]+)\/post\/(\w+)/);
  if (!match) throw new ReadError("Paste the link to one Bluesky post, not a profile.");
  const [, who, post] = match;
  const api = "https://public.api.bsky.app/xrpc/";
  const did = who.startsWith("did:")
    ? who
    : (await getJson(`${api}com.atproto.identity.resolveHandle?handle=${encodeURIComponent(who)}`)).did;
  const uri = encodeURIComponent(`at://${did}/app.bsky.feed.post/${post}`);
  const data = await getJson(`${api}app.bsky.feed.getPosts?uris=${uri}`);
  const found = data.posts[0];
  if (!found) throw new ReadError("That post wasn't found.");
  return `${found.author.displayName || found.author.handle} posted: ${found.record.text}`;
}

async function hackerNews(url) {
  const id = url.searchParams.get("id");
  if (!/^\d+$/.test(id || "")) throw new ReadError("Paste a Hacker News item link.");
  const item = await getJson(`https://hn.algolia.com/api/v1/items/${id}`);
  return `${item.author} posted: ${stripTags(`${item.title || ""} ${item.text || ""}`)}`;
}

// A Short is watched like a reel. Longer videos would cost too much, so only the title is read.
async function youtube(url) {
  const data = await getJson(
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url.href)}`
  );
  const credit = `${data.author_name} published a video titled: ${data.title}`;
  if (!url.pathname.startsWith("/shorts/") || data.height <= data.width) return credit;
  try {
    const words = await watch([{ type: "video_url", video_url: { url: url.href } }]);
    return `${credit}\n${words}`;
  } catch (error) {
    console.error(error);
    return credit;
  }
}

const READERS = {
  "bsky.app": bluesky,
  "news.ycombinator.com": hackerNews,
  "youtube.com": youtube,
  "m.youtube.com": youtube,
  "youtu.be": youtube,
};

export async function readLink(link) {
  let url;
  try {
    url = new URL(link);
  } catch {
    throw new ReadError("That doesn't look like a link.");
  }
  const reader = READERS[url.hostname.replace(/^www\./, "")];
  if (!reader) {
    throw new ReadError("I can't open links from that site. Add a screenshot or the video instead.");
  }
  return reader(url);
}
