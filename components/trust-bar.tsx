import { GiftIcon, ShieldIcon, TruckIcon } from "@/components/icons";

const perks = [
  {
    icon: TruckIcon,
    title: "Pakistan-wide delivery",
    text: "Shipping to all major cities",
  },
  {
    icon: GiftIcon,
    title: "Gift-ready packaging",
    text: "VIP box with every couple set",
  },
  {
    icon: ShieldIcon,
    title: "Shop with confidence",
    text: "Questions? Chat with us first",
  },
];

export function TrustBar() {
  return (
    <section className="trust-bar" aria-label="Why shop with us">
      <div className="container trust-grid">
        {perks.map(({ icon: Icon, title, text }) => (
          <div className="trust-item" key={title}>
            <span className="trust-icon"><Icon className="trust-svg" /></span>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
