"use client";

import { useState } from "react";

const LABELS = {
  backed_up: "Backed up",
  contradicted: "Contradicted",
  no_proof: "No proof found",
  cant_check: "Can't be checked",
};

export default function Home() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function fire(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
    } catch (problem) {
      setError(problem.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>LARPEDO</h1>
      <p className="tagline">Paste a bold claim. We hunt down the evidence.</p>

      <form onSubmit={fire}>
        <label htmlFor="claim">Target</label>
        <textarea
          id="claim"
          rows={5}
          maxLength={1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Paste a post, a brag or a statistic"
        />
        <button disabled={loading || text.trim().length < 10}>
          {loading ? "Hunting..." : "Fire"}
        </button>
      </form>

      {loading && <div className="sonar" role="status" aria-label="Searching" />}
      {error && <p className="error" role="alert">{error}</p>}

      {result && (
        <section aria-live="polite">
          <Meter score={result.score} />
          {result.claims.map((item, index) => (
            <Claim key={index} item={item} />
          ))}
          <p className="note">
            No proof found doesn't mean someone is lying. Open the sources and judge for yourself.
          </p>
        </section>
      )}
    </main>
  );
}

function Meter({ score }) {
  if (score === null) {
    return <h2>Not enough evidence for a LARP score</h2>;
  }
  return (
    <div>
      <h2>LARP level: {score}%</h2>
      <div className="meter">
        <div style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function Claim({ item }) {
  return (
    <article className={item.verdict}>
      <strong>{LABELS[item.verdict]}</strong>
      <h3>{item.claim}</h3>
      <p>{item.reason}</p>
      <ul>
        {item.sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.title}
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}