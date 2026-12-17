const ITEM = "BILAL MEGA STORE";
const SEPARATOR = "✦";
const REPEAT_COUNT = 10;

function MarqueeGroup({ hidden }: { hidden?: boolean }) {
  return (
    <div className="store-marquee-group" aria-hidden={hidden || undefined}>
      {Array.from({ length: REPEAT_COUNT }).map((_, index) => (
        <span className="store-marquee-item" key={index}>
          <span className="store-marquee-text">{ITEM}</span>
          <span className="store-marquee-sep" aria-hidden="true">
            {SEPARATOR}
          </span>
        </span>
      ))}
    </div>
  );
}

export function StoreMarquee() {
  return (
    <div className="store-marquee" role="region" aria-label="Bilal Mega Store">
      <div className="store-marquee-track">
        <MarqueeGroup />
        <MarqueeGroup hidden />
      </div>
    </div>
  );
}
