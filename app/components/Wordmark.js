// "LARPEDO" drawn as thick pipes, so no font file is needed.
const LETTERS = [
  "M7 7V57H35", // L
  "M7 57V22Q7 7 21 7T35 22V57M7 37H35", // A
  "M7 57V7H22Q35 7 35 20T22 33H7M22 33L35 57", // R
  "M7 57V7H22Q35 7 35 21T22 35H7", // P
  "M35 7H7V57H35M7 31H29", // E
  "M7 7H16Q35 7 35 32T16 57H7Z", // D
  "M21 7Q35 7 35 22V42Q35 57 21 57T7 42V22Q7 7 21 7Z", // O
];

export default function Wordmark() {
  return (
    <h1 className="wordmark">
      <svg viewBox="0 0 342 70" role="img" aria-label="Larpedo">
        {LETTERS.map((d, i) => (
          <g key={i} transform={`translate(${i * 50} 0)`} style={{ "--i": i }}>
            <path className="shadow" d={d} transform="translate(0 5)" />
            <path className="pipe" d={d} pathLength="1" />
          </g>
        ))}
      </svg>
    </h1>
  );
}
