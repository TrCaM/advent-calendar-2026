const STARS = [
  { left: '6%', top: '8%', size: 3, delay: '0s' },
  { left: '14%', top: '16%', size: 2, delay: '0.7s' },
  { left: '22%', top: '6%', size: 3, delay: '1.3s' },
  { left: '31%', top: '13%', size: 2, delay: '0.4s' },
  { left: '42%', top: '7%', size: 3, delay: '1.8s' },
  { left: '53%', top: '11%', size: 2, delay: '0.9s' },
  { left: '64%', top: '5%', size: 3, delay: '1.5s' },
  { left: '72%', top: '15%', size: 2, delay: '0.2s' },
  { left: '83%', top: '9%', size: 3, delay: '1.1s' },
  { left: '91%', top: '17%', size: 2, delay: '0.6s' },
  { left: '10%', top: '24%', size: 2, delay: '1.7s' },
  { left: '47%', top: '22%', size: 2, delay: '2.1s' },
  { left: '78%', top: '25%', size: 2, delay: '1.4s' },
  { left: '94%', top: '28%', size: 3, delay: '0.8s' },
];

export function WinterBackdrop() {
  return (
    <div className="winter-backdrop" aria-hidden="true">
      <div className="winter-aurora" />

      <div className="winter-stars">
        {STARS.map((s, idx) => (
          <span
            key={idx}
            className="winter-star"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
            }}
          />
        ))}
      </div>

      {/* Layered snowy pine hills */}
      <svg
        className="winter-hills-svg"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        {/* Horizon warm glow */}
        <defs>
          <radialGradient id="horizonGlow" cx="50%" cy="85%" r="60%">
            <stop offset="0%" stopColor="rgba(255, 198, 120, 0.22)" />
            <stop offset="100%" stopColor="rgba(255, 198, 120, 0)" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="1440" height="320" fill="url(#horizonGlow)" />

        {/* Distant dark pine ridge */}
        <path
          d="M0,220 L120,175 L260,205 L410,160 L580,195 L760,150 L940,190 L1110,155 L1280,185 L1440,160 L1440,320 L0,320 Z"
          fill="#102033"
          opacity="0.92"
        />

        {/* Mid snowy hill */}
        <path
          d="M0,248 Q220,210 460,242 T960,234 T1440,246 L1440,320 L0,320 Z"
          fill="#182e47"
        />

        {/* Subtle distant pixel pine silhouettes */}
        <g fill="#0e1b2b" opacity="0.85">
          <polygon points="85,222 100,182 115,222" />
          <polygon points="105,224 118,190 131,224" />
          <polygon points="390,218 408,172 426,218" />
          <polygon points="418,220 432,186 446,220" />
          <polygon points="745,214 762,168 779,214" />
          <polygon points="1095,216 1112,174 1129,216" />
          <polygon points="1270,222 1286,184 1302,222" />
        </g>

        {/* Foreground snowdrift */}
        <path
          d="M0,278 Q360,252 720,274 T1440,268 L1440,320 L0,320 Z"
          fill="#223b58"
        />
        <path
          d="M0,295 Q360,274 720,292 T1440,288 L1440,320 L0,320 Z"
          fill="#cfe4f7"
          opacity="0.16"
        />
      </svg>
    </div>
  );
}
