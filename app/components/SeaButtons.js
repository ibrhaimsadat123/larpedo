// The main buttons, drawn as things you'd find at sea. The words sit inside the drawing.

export function Torpedo({ children, armed, ...props }) {
  return (
    <button className={armed ? "sea torpedo armed" : "sea torpedo"} {...props} aria-label={children}>
      <svg viewBox="0 0 360 96">
        <g className="wake" aria-hidden="true">
          <circle cx="8" cy="30" r="4" />
          <circle cx="16" cy="70" r="6" />
          <circle cx="4" cy="58" r="3" />
        </g>
        <g aria-hidden="true">
          <ellipse className="blade" cx="30" cy="34" rx="7" ry="15" />
          <ellipse className="blade" cx="30" cy="62" rx="7" ry="15" />
          <path className="fin" d="M48 36 L40 6 L88 20 Z M48 60 L40 90 L88 76 Z" />
          <path className="hull" d="M32 41 L66 20 Q78 14 98 14 H288 Q352 18 356 48 Q352 78 288 82 H98 Q78 82 66 76 L32 55 Z" />
          <path className="seam" d="M96 14 V82 M288 14 V82" />
          <path className="shine" d="M104 24 H276" />
        </g>
        <text x="192" y="58">{children}</text>
      </svg>
    </button>
  );
}

export function Bottle({ children, ...props }) {
  return (
    <button type="button" className="sea bottle" {...props} aria-label={children}>
      <svg viewBox="0 0 360 80">
        <g aria-hidden="true">
          <rect className="cork" x="330" y="29" width="24" height="22" rx="4" />
          <path className="glass" d="M30 8 H256 C284 8 288 27 306 27 H334 V53 H306 C288 53 284 72 256 72 H30 Q8 72 8 40 Q8 8 30 8 Z" />
          <rect className="paper" x="30" y="20" width="232" height="40" rx="5" />
          <path className="curl" d="M40 20 V60 M252 20 V60" />
          <path className="shine" d="M34 14 H220" />
        </g>
        <text x="146" y="46">{children}</text>
      </svg>
    </button>
  );
}

export function Whale({ children, ...props }) {
  return (
    <button type="button" className="sea whale" {...props} aria-label={children}>
      <svg viewBox="0 0 360 110">
        <g aria-hidden="true">
          <path className="spout" d="M88 30 Q86 8 64 10 M88 30 Q92 2 112 6 M88 30 V12" />
          <path className="body" d="M14 70 Q14 34 96 32 H214 Q262 34 292 62 Q306 66 318 52 Q316 30 298 24 Q322 20 334 36 Q344 20 358 26 Q354 46 336 52 Q330 84 292 92 Q250 106 150 106 Q14 106 14 70 Z" />
          <path className="belly" d="M20 82 Q70 90 120 88" />
          <circle className="eye" cx="46" cy="62" r="5" />
        </g>
        <text x="180" y="74">{children}</text>
      </svg>
    </button>
  );
}
