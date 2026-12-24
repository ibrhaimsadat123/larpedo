import { useState } from "react";

const words = (text) => text.split(/\s+/).filter(Boolean).length;

// The plain version of a padded text.
export default function Unslopped({ slop, onClose }) {
  const [copied, setCopied] = useState(false);
  const { text, plain, cut, dropped, added } = slop;

  return (
    <section className="slate unslopped" aria-labelledby="unslopped-title">
      <h3 id="unslopped-title">In plain words</h3>
      <p>
        <strong>
          {words(text)} words down to {words(plain)}.
        </strong>{" "}
        {cut}
      </p>
      <p className="plain" dir="auto">
        {plain}
      </p>
      {added.length > 0 && <p>Careful: these numbers aren't written that way in your text: {added.join(", ")}</p>}
      {dropped.length > 0 && <p>Numbers left out: {dropped.join(", ")}</p>}
      <div className="actions">
        <button
          type="button"
          className="ghost"
          onClick={() => navigator.clipboard.writeText(plain).then(() => setCopied(true))}
        >
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </section>
  );
}
