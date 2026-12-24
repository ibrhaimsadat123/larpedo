const BASE = "https://ai.hackclub.com/proxy/v1";
const BRAIN = process.env.HACKCLUB_MODEL || "anthropic/claude-haiku-5.5";
export const WATCHER = process.env.HACKCLUB_VIDEO_MODEL || "google/gemini-3.8-flash";

async function callHackClub(path, body, wait = 30000) {
  const response = await fetch(BASE + path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.HACKCLUB_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(wait),
  });

  if (!response.ok) {
    const details = (await response.text()).slice(0, 300);
    const error = new Error(`Hack Club API error ${response.status}: ${details}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

// Asks a model for JSON. If the reply is broken, it asks one more time.
export async function askAI(instructions, input, { model = BRAIN, wait, temperature = 0 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const data = await callHackClub(
        "/chat/completions",
        {
          model,
          temperature,
          max_tokens: 4000,
          messages: [
            { role: "system", content: instructions },
            { role: "user", content: input },
          ],
        },
        wait
      );
      const reply = data.choices[0].message.content;
      return JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    } catch (error) {
      // these will not get better by asking again
      const hopeless = [400, 401, 402, 403, 404].includes(error.status);
      if (hopeless || error.name === "TimeoutError" || attempt === 2) throw error;
    }
  }
}

export async function searchWeb(query, options = {}) {
  const data = await callHackClub("/exa/search", {
    query,
    numResults: 6,
    contents: { text: { maxCharacters: 3000 } },
    ...options,
  });

  return data.results.map((result) => ({
    title: result.title || result.url,
    url: result.url,
    text: result.text || "",
    date: (result.publishedDate || "").slice(0, 10),
  }));
}
