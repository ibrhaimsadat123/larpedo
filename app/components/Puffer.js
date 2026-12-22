"use client";

import { useState } from "react";
import { emit } from "./ocean-events";

const SPIKES = Array.from({ length: 22 }, (_, i) => (i * 360) / 22);

// The LARP itself: a fish that is mostly air. puff goes from 0 (calm) to 1
// (fully inflated). Poke it and it panics for a moment.
export default function Puffer({ puff, unsure, id }) {
  const [poked, setPoked] = useState(false);
  const size = poked ? 1 : puff;

  function poke(event) {
    const box = event.currentTarget.getBoundingClientRect();
    emit("ping", { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    setPoked(true);
    setTimeout(() => setPoked(false), 700);
  }

  return (
    <button type="button" id={id} className="puffer" onClick={poke} aria-label="Poke the pufferfish">
      <svg viewBox="-112 -112 224 224" aria-hidden="true">
        <g className="bob">
          <g className="body" style={{ transform: `scale(${0.62 + size * 0.5})` }}>
            <path className="tail" d="M58 0L98 -28Q88 0 98 28Z" />
            {SPIKES.map((angle) => (
              <path
                key={angle}
                className="spike"
                d="M-7 -60L0 -78L7 -60Z"
                style={{ transform: `rotate(${angle}deg) translateY(${-size * 10 + 8}px)` }}
              />
            ))}
            <circle r="66" fill="#ffc94a" />
            <path d="M-65 10Q0 34 65 10A66 66 0 0 1 -65 10Z" fill="#fff0c2" />
            <g fill="#d98a1f">
              <circle cx="4" cy="-44" r="6" />
              <circle cx="28" cy="-32" r="4" />
              <circle cx="-16" cy="-50" r="3" />
            </g>
            <path className="fin" d="M22 4Q50 -6 46 26Q30 24 22 4Z" />
            {[-36, 4].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-14" r="16" fill="#fff" />
                <circle className="pupil" cx={x} cy="-14" r={size > 0.7 ? 4 : 8} fill="#062029" />
              </g>
            ))}
            {size > 0.6 ? (
              <ellipse cx="-22" cy="24" rx="9" ry="11" fill="#7a2d1d" />
            ) : (
              <path d="M-36 20Q-22 32 -6 20" fill="none" stroke="#7a2d1d" strokeWidth="5" strokeLinecap="round" />
            )}
          </g>
          {unsure && <text y="-92" textAnchor="middle">?</text>}
        </g>
      </svg>
    </button>
  );
}
