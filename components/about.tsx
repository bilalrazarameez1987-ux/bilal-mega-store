const details = [
  ["Day & date", "Always know the day and date at a glance."],
  ["Butterfly lock", "A clean, secure clasp built for all-day comfort."],
  ["Diamond-cut finish", "Polished chain and glass that catch the light."],
];

export function About() {
  return (
    <section className="about-section" id="about">
      <div className="container about-inner">
        <div className="about-copy">
          <p className="eyebrow">Our story</p>
          <h2>Style you can wear, quality you can feel.</h2>
          <p>
            Bilal Mega Store brings you thoughtfully selected AL HERMAIN timepieces —
            matching couple watches that look sharp, feel comfortable and arrive in
            gift-ready packaging.
          </p>
          <p>
            We keep things simple: clear prices, honest product details and a direct
            line to our team on WhatsApp. Ask us anything before you order.
          </p>

          <ul className="detail-list">
            {details.map(([title, text]) => (
              <li key={title}>
                <span className="detail-check" aria-hidden="true">✓</span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
