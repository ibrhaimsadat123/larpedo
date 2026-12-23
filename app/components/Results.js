import { useState } from "react";
import Puffer from "./Puffer";

const VERDICTS = {
  backed_up: { label: "Backed up", icon: "M5 13l5 5 9-11" },
  confirmed: { label: "Confirmed by those involved", icon: "M5 13l5 5 9-11" },
  contradicted: { label: "Contradicted", icon: "M6 6l12 12M18 6L6 18" },
  no_proof: { label: "No proof found", icon: "M8 9a4 4 0 1 1 5 4q-1 .5-1 3M12 20v.5" },
  self_reported: { label: "Self-reported only", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20q7-9 14 0" },
  misleading: { label: "Misleading", icon: "M12 5v9M12 18.5v.5" },
  disputed: { label: "Sources disagree", icon: "M4 9h14l-4-4M20 15H6l4 4" },
  needs_name: { label: "Who is this?", icon: "M8 9a4 4 0 1 1 5 4q-1 .5-1 3M12 20v.5" },
  failed: { label: "Search failed", icon: "M6 6l12 12M18 6L6 18" },
  hunting: { label: "Hunting...", icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5" },
  cant_check: { label: "Can't be checked", icon: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" },
};

const STANCES = { supports: "supports it", contradicts: "contradicts it", partly: "partly supports it" };
const TYPES = { independent: "independent", witness: "was involved", self: "their own word", echo: "repeats others", post: "social post" };

export function headline(score) {
  return score === null ? "Not enough evidence for a LARP score" : `LARP level: ${score}%`;
}

function mood(score) {
  if (score === null) return "The water is too murky. Nothing here was clearly proven or disproven.";
  if (score === 0) return "No hot air found in the claims that could be settled.";
  if (score < 50) return "Mostly solid, with some air in it.";
  if (score < 100) return "This one is puffed up.";
  return "Nothing that could be settled held up.";
}

function strengthOf({ verdict, strength }) {
  if (verdict === "confirmed") return "No outside check. Open it to see the account is really theirs";
  if (!strength || verdict === "disputed") return "";
  if (strength === 1) return "1 independent site, so treat it as a lead";
  return `${strength} independent sites agree`;
}

// a plain text version for pasting elsewhere
function report({ score, claims, redFlags }) {
  const lines = ["LARPEDO REPORT", headline(score)];
  redFlags.forEach((flag) => lines.push("", `Red flag: ${flag}`));
  claims.forEach((c) => {
    lines.push("", `${(VERDICTS[c.verdict] || VERDICTS.no_proof).label.toUpperCase()}: ${c.claim}`, c.reason);
    if (c.proofNeeded) lines.push(`What would settle it: ${c.proofNeeded}`);
    (c.sources || []).forEach((s) => lines.push(`- ${s.title} (${STANCES[s.stance]}) ${s.url}`));
  });
  return lines.join("\n");
}

function Source({ source }) {
  return (
    <li>
      <a href={source.url} target="_blank" rel="noopener noreferrer">
        {source.title}
      </a>
      <small>
        {source.site} · {TYPES[source.type]} · {STANCES[source.stance]}
        {source.date && ` · ${source.date}`}
      </small>
      <blockquote dir="auto">{source.quote}</blockquote>
    </li>
  );
}

function Claim({ item, index }) {
  const verdict = VERDICTS[item.verdict] || VERDICTS.no_proof;
  const { sources = [], posts = [] } = item;
  const strength = strengthOf(item);

  return (
    <article className={`slate ${item.verdict}`} style={{ "--i": index }}>
      <p className="stamp">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={verdict.icon} />
        </svg>
        {verdict.label}
      </p>
      {strength && <span className="strength">{strength}</span>}
      <h3 dir="auto">{item.claim}</h3>
      <p>{item.reason}</p>
      {item.proofNeeded && (
        <p className="proof">
          <strong>What would settle it:</strong> {item.proofNeeded}
        </p>
      )}
      {sources.length > 0 && (
        <ul>
          {sources.map((source) => (
            <Source key={source.url} source={source} />
          ))}
        </ul>
      )}
      {posts.length > 0 && (
        <details>
          <summary>
            {posts.length} social {posts.length === 1 ? "post" : "posts"} about this (not counted as proof)
          </summary>
          <ul>
            {posts.map((post) => (
              <Source key={post.url} source={post} />
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export default function Results({ result, headingRef, onReset }) {
  const { score, claims, redFlags, done } = result;
  const [copied, setCopied] = useState("");

  async function copy(what, words) {
    try {
      await navigator.clipboard.writeText(words);
      setCopied(what);
    } catch {
      setCopied("blocked");
    }
    setTimeout(() => setCopied(""), 2500);
  }

  return (
    <section className="results">
      {done && (
        <div className="score">
          <Puffer puff={score === null ? 0.4 : score / 100} unsure={score === null} />
          <div>
            <h2 ref={headingRef} tabIndex={-1}>{headline(score)}</h2>
            <p>{mood(score)}</p>
            {score !== null && (
              <div className="tube" aria-hidden="true">
                <div style={{ width: `${score}%` }} />
              </div>
            )}
          </div>
        </div>
      )}

      {result.savedOn && (
        <p className="note">
          Saved example, checked on {result.savedOn}. It used no AI budget. Press Fire to check it again now.
        </p>
      )}

      {result.shared && (
        <p className="note">Shared report, checked on {result.checkedOn}. Things may have changed since.</p>
      )}

      {redFlags.length > 0 && (
        <article className="slate contradicted">
          <p className="stamp">The text contradicts itself</p>
          <ul>
            {redFlags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </article>
      )}

      {claims.map((item, index) => (
        <Claim key={index} item={item} index={index} />
      ))}

      {done && (
        <>
          {score !== null && (
            <p className="note">
              How the score works: it only counts claims that could be settled. Contradicted counts fully,
              misleading counts half, backed up counts zero.
              {redFlags.length > 0 && " Each contradiction inside the text counts like a contradicted claim."}
            </p>
          )}
          <p className="note">
            No proof found or self-reported doesn't mean someone is lying. AI rated these sources and can be
            wrong, so open them and judge for yourself.
          </p>
          <div className="actions">
            <button type="button" className="ghost" onClick={onReset}>
              Hunt another claim
            </button>
            <button type="button" className="ghost" onClick={() => copy("report", report(result))}>
              {copied === "report" ? "Copied" : "Copy report"}
            </button>
            {result.sealed && (
              <button
                type="button"
                className="ghost"
                onClick={() => copy("link", `${window.location.origin}/#report=${result.sealed}`)}
              >
                {copied === "link" ? "Link copied" : "Copy link"}
              </button>
            )}
            {copied === "blocked" && <p className="note">Your browser blocked copying.</p>}
          </div>
        </>
      )}
    </section>
  );
}
