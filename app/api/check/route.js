import { githubRecord } from "@/lib/github";
import { investigate, search, splitClaims } from "@/lib/investigate";
import { overLimit } from "@/lib/limit";
import { seal } from "@/lib/report";
import { cleanMe, describeMe } from "@/lib/me";
import { larpScore } from "@/lib/sources";

export const maxDuration = 60;

const MAX_LENGTH = 5000;

function explain(error) {
  if (error.status === 402) return "Out of torpedoes for today. The AI budget resets at midnight UTC.";
  if (error.status === 429) return "Too many shots at once. Wait a minute and try again.";
  if (error.status === 401) return "The Hack Club AI key isn't working. Check .env.local.";
  if (error.name === "TimeoutError") return "The search took too long. Try again.";
  return "The torpedo misfired. Try again.";
}

// Sends one line of JSON for each thing that happens, so the page can show it live.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim() : "";

  const writer = describeMe(cleanMe(body.me));

  if (text.length < 10 || text.length > MAX_LENGTH) {
    return Response.json({ error: `Paste between 10 and ${MAX_LENGTH} characters.` }, { status: 400 });
  }

  if (overLimit(request, "check")) {
    return Response.json({ error: "You've used your 5 checks for today. They come back at midnight UTC." }, { status: 429 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event) => {
        // the visitor may have pressed Stop
        if (!request.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };

      try {
        const [{ claims, redFlags }, record] = await Promise.all([splitClaims(text, writer), githubRecord(text)]);
        if (claims.length === 0 && redFlags.length === 0) {
          send({ type: "error", error: "I couldn't find a claim to check. Try a specific fact or number." });
          return;
        }
        send({ type: "claims", claims: claims.map((c) => c.claim), redFlags });

        // search for every claim first, so claims about one subject can share the pages
        const searches = claims.map((item) => search(item));
        searches.forEach((s) => s.catch(() => {})); // each failure is reported below
        const found = await Promise.allSettled(searches);
        const sisters = (item, index) =>
          claims.flatMap((other, i) =>
            i !== index && item.subject && other.subject === item.subject ? found[i].value || [] : []
          );

        const results = await Promise.all(
          claims.map(async (item, index) => {
            const judged = searches[index].then((own) =>
              investigate(item, record, writer, own, sisters(item, index))
            );
            const result = await judged.catch((error) => {
              console.error(error);
              return { claim: item.claim, verdict: "failed", reason: explain(error), sources: [], posts: [] };
            });
            send({ type: "result", index, result });
            return result;
          })
        );
        const score = larpScore(results, redFlags);
        // a report with a failed claim isn't worth sharing
        const sealed = results.some((r) => r.verdict === "failed") ? "" : seal({ claims: results, redFlags, score });
        send({ type: "done", score, sealed });
      } catch (error) {
        console.error(error);
        send({ type: "error", error: explain(error) });
      } finally {
        if (!request.signal.aborted) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
