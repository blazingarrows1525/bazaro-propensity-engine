/**
 * Static vector version of the hero composition ("from basket to better decisions"): an open
 * basket frame, unbranded product blocks, a rising quarter-arc (the outcome window) and signal
 * points. Rendered first, kept when WebGL is unavailable, on small screens, with reduced motion
 * or with data saving on. Decorative: the hero text carries the meaning.
 */
export function HeroFallback() {
  return (
    <svg viewBox="0 0 400 320" className="size-full" aria-hidden focusable="false">
      {/* basket frame in a light oblique projection */}
      <g fill="none" stroke="#14213d" strokeWidth="3" strokeLinejoin="round">
        <path d="M110 150 L250 150 L250 270 L110 270 Z" />
        <path d="M150 120 L290 120 L290 240" />
        <path d="M110 150 L150 120 M250 150 L290 120 M250 270 L290 240" />
        <path d="M110 270 L150 240 L290 240" strokeDasharray="4 6" opacity="0.45" />
        <path d="M150 120 L150 240" strokeDasharray="4 6" opacity="0.45" />
      </g>
      {/* product blocks */}
      <rect x="128" y="200" width="44" height="62" fill="#e3eef5" stroke="#2a6f97" strokeWidth="2" />
      <rect x="180" y="222" width="54" height="40" fill="#fbfbf8" stroke="#14213d" strokeWidth="2" />
      <rect x="196" y="178" width="30" height="44" fill="#f0e8f4" stroke="#7a4f8c" strokeWidth="2" />
      <ellipse cx="150" cy="196" rx="16" ry="5" fill="#2a6f97" />
      <rect x="276" y="236" width="40" height="30" fill="#e3eef5" stroke="#2a6f97" strokeWidth="2" />
      {/* the outcome window: a rising quarter arc */}
      <path d="M170 150 A150 150 0 0 1 320 30" fill="none" stroke="#c08a2a" strokeWidth="6" strokeLinecap="square" />
      <circle cx="320" cy="30" r="7" fill="#c08a2a" />
      {/* household signals */}
      <g fill="#2a6f97">
        <circle cx="70" cy="110" r="5" />
        <circle cx="62" cy="168" r="4" />
        <circle cx="86" cy="224" r="3.5" />
        <circle cx="336" cy="128" r="4.5" />
        <circle cx="352" cy="186" r="3.5" fill="#7a4f8c" />
        <circle cx="96" cy="70" r="3" fill="#7a4f8c" />
      </g>
      <path d="M70 110 Q120 60 170 150" fill="none" stroke="#2a6f97" strokeWidth="1.2" strokeDasharray="3 5" opacity="0.6" />
    </svg>
  );
}
