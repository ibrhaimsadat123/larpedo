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
  return (data.organic || []).map((result) => ({
    title: result.title || result.link,
    url: result.link,
    text: result.snippet || "",
    date: "", // Google gives dates like "8 months ago", which can't be sorted
  }));
}
