// Google results through serper.dev. It only reads what Google already shows (title and
// snippet) and never opens the pages. Without a key, Larpedo carries on without it.
export async function searchGoogle(query) {
  const key = process.env.SERPER_API_KEY;
  if (!key) return [];

  const response = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: { "X-API-KEY": key, "Content-Type": "application/json" },
    body: JSON.stringify({ q: query }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    console.error(`Google search failed: ${response.status}`);
    return [];
  }

  const data = await response.json();
  const results = (data.organic || []).map((result) => ({ ...result, link: realLink(result.link) }));
  return results.filter((result) => result.link).map((result) => ({
    title: result.title || result.link,
    url: result.link,
    text: result.snippet || "",
    date: "", // Google gives dates like "8 months ago", which can't be sorted
  }));
}

// Google sometimes wraps a link in its own redirect. Without the real address we can't
// tell which site it is, so such a result is dropped.
function realLink(link) {
  if (!/^https?:\/\/(www\.)?google\.[a-z.]+\/(goto|url)\?/.test(link || "")) return link;
  const inside = new URL(link).searchParams.get("url") || "";
  return /^https?:\/\//.test(inside) ? inside : "";
}
