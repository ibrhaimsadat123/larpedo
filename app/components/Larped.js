import { useState } from "react";

// The blown-up version of something small.
export default function Larped({ post, onClose }) {
  const [copied, setCopied] = useState(false);

  return (
    <section className="slate unslopped" aria-labelledby="larped-title">
      <h3 id="larped-title">In LinkedIn Language</h3>
      <p>A joke. The words are puffed up, so check it before you post.</p>
      <p className="plain" dir="auto">
        {post}
      </p>
      <div className="actions">
        <button
          type="button"
          className="ghost"
          onClick={() => navigator.clipboard.writeText(post).then(() => setCopied(true))}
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
