const BASE = "https://ai.hackclub.com/proxy/v1";
const MODEL = process.env.HACKCLUB_MODEL || "openai/gpt-4o-mini";

async function callHackClub(path, body) {
  const response = await fetch(BASE + path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.HACKCLUB_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });

  if (!response.ok) {
    const error = new Error(`Hack Club API error ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export async function askAI(instructions, input) {
  const data = await callHackClub("/chat/completions", {
    model: MODEL,
    temperature: 0,
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: input },
    ],
  });

  const reply = data.choices[0].message.content;
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  return JSON.parse(reply.slice(start, end + 1));
}

export async function searchWeb(query) {
  const data = await callHackClub("/exa/search", {
    query: query,
    numResults: 5,
    contents: { text: { maxCharacters: 1200 } },
  });

  return data.results.map((result) => ({
    title: result.title || result.url,
    url: result.url,
    text: result.text || "",
  }));
}