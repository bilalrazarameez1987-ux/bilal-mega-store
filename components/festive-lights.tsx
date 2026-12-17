export function FestiveLights() {
  const topBulbsLeft = [
    { x: 10, y: 18, c: "gold", d: "0s" },
    { x: 42, y: 34, c: "green", d: "0.6s" },
    { x: 78, y: 22, c: "gold", d: "1.1s" },
    { x: 118, y: 40, c: "green", d: "0.2s" },
    { x: 158, y: 26, c: "gold", d: "0.9s" },
    { x: 198, y: 44, c: "green", d: "1.5s" },
    { x: 238, y: 30, c: "gold", d: "0.4s" },
  ];

  const topBulbsRight = [
    { x: 10, y: 30, c: "gold", d: "0.3s" },
    { x: 50, y: 44, c: "green", d: "1.0s" },
    { x: 90, y: 24, c: "gold", d: "0.1s" },
    { x: 130, y: 40, c: "green", d: "1.3s" },
    { x: 170, y: 22, c: "gold", d: "0.7s" },
    { x: 210, y: 36, c: "green", d: "1.6s" },
    { x: 246, y: 20, c: "gold", d: "0.5s" },
  ];

  const stars = [
    { left: "6%", top: "78px", size: 10, d: "0s" },
    { left: "12%", top: "128px", size: 7, d: "1.2s" },
    { left: "18%", top: "58px", size: 6, d: "0.5s" },
    { left: "82%", top: "72px", size: 9, d: "0.8s" },
    { left: "88%", top: "132px", size: 7, d: "1.8s" },
    { left: "94%", top: "56px", size: 6, d: "0.2s" },
    { left: "24%", top: "18px", size: 5, d: "1.5s" },
    { left: "74%", top: "16px", size: 5, d: "0.9s" },
  ];

  return (
    <div className="festive-lights" aria-hidden="true">
      {/* Ambient corner glows */}
      <span className="fl-glow fl-glow-tl-gold" />
      <span className="fl-glow fl-glow-tl-green" />
      <span className="fl-glow fl-glow-tr-gold" />
      <span className="fl-glow fl-glow-tr-green" />

      {/* Top-left fairy lights */}
      <svg className="fl-wire fl-wire-left" viewBox="0 0 260 70" fill="none">
        <path d="M0 2 C 40 10, 70 52, 130 34 S 220 54, 260 18" className="fl-wire-line" />
        {topBulbsLeft.map((b, i) => (
          <g key={i}>
            <line x1={b.x} y1={b.y - 8} x2={b.x} y2={b.y - 2} className="fl-bulb-cap" />
            <circle
              cx={b.x}
              cy={b.y}
              r="4.5"
              className={`fl-bulb fl-bulb-${b.c}`}
              style={{ animationDelay: b.d }}
            />
            <circle
              cx={b.x}
              cy={b.y}
              r="8"
              className={`fl-bulb-halo fl-bulb-halo-${b.c}`}
              style={{ animationDelay: b.d }}
            />
          </g>
        ))}
      </svg>

      {/* Top-right fairy lights */}
      <svg className="fl-wire fl-wire-right" viewBox="0 0 260 70" fill="none">
        <path d="M0 18 C 40 54, 90 14, 130 38 S 220 10, 260 2" className="fl-wire-line" />
        {topBulbsRight.map((b, i) => (
          <g key={i}>
            <line x1={b.x} y1={b.y - 8} x2={b.x} y2={b.y - 2} className="fl-bulb-cap" />
            <circle
              cx={b.x}
              cy={b.y}
              r="4.5"
              className={`fl-bulb fl-bulb-${b.c}`}
              style={{ animationDelay: b.d }}
            />
            <circle
              cx={b.x}
              cy={b.y}
              r="8"
              className={`fl-bulb-halo fl-bulb-halo-${b.c}`}
              style={{ animationDelay: b.d }}
            />
          </g>
        ))}
      </svg>

      {/* Hanging lantern - left */}
      <div className="fl-lantern fl-lantern-left">
        <span className="fl-lantern-cord" />
        <span className="fl-lantern-top" />
        <span className="fl-lantern-body">
          <span className="fl-lantern-glow" />
          <span className="fl-lantern-cut fl-lantern-cut-1" />
          <span className="fl-lantern-cut fl-lantern-cut-2" />
        </span>
        <span className="fl-lantern-bottom" />
        <span className="fl-lantern-tassel" />
      </div>

      {/* Hanging lantern - right */}
      <div className="fl-lantern fl-lantern-right">
        <span className="fl-lantern-cord" />
        <span className="fl-lantern-top" />
        <span className="fl-lantern-body">
          <span className="fl-lantern-glow" />
          <span className="fl-lantern-cut fl-lantern-cut-1" />
          <span className="fl-lantern-cut fl-lantern-cut-2" />
        </span>
        <span className="fl-lantern-bottom" />
        <span className="fl-lantern-tassel" />
      </div>

      {/* Crescent moon made of light (decorative, no image/text) */}
      <div className="fl-moon" aria-hidden="true">
        <span className="fl-moon-glow" />
        <span className="fl-moon-shape" />
        <span className="fl-moon-spark fl-moon-spark-1" />
        <span className="fl-moon-spark fl-moon-spark-2" />
        <span className="fl-moon-spark fl-moon-spark-3" />
      </div>

      {/* Sparkling stars */}
      {stars.map((s, i) => (
        <span
          key={i}
          className="fl-star"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            animationDelay: s.d,
          }}
        />
      ))}
    </div>
  );
}
