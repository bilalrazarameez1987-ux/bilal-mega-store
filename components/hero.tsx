import Link from "next/link";
import { ArrowIcon, StarIcon, WhatsAppIcon } from "@/components/icons";
import { GENERAL_MESSAGE, whatsappUrl } from "@/lib/whatsapp";

export function Hero() {
  return (
    <section className="hero" id="home">
      <div className="container hero-inner">
        <div className="hero-copy">
          <p className="eyebrow">AL HERMAIN · Premium Timepieces</p>
          <h1>Watches that make every moment count.</h1>
          <p className="hero-description">
            Discover beautifully crafted couple watches with day &amp; date displays,
            diamond-cut details and gift-ready packaging — delivered across Pakistan.
          </p>

          <div className="hero-actions">
            <Link href="#products" className="button button-primary">
              Shop the collection <ArrowIcon className="button-icon" />
            </Link>
            <a
              href={whatsappUrl(GENERAL_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-outline button-whatsapp"
            >
              <WhatsAppIcon className="button-icon" /> Chat with us
            </a>
          </div>

          <div className="hero-proof">
            <div className="proof-avatars" aria-hidden="true">
              <span>A</span><span>B</span><span>H</span>
            </div>
            <div>
              <div className="proof-stars" aria-label="Rated 4.8 out of 5">
                {Array.from({ length: 5 }, (_, index) => (
                  <StarIcon key={index} className="star-icon" />
                ))}
                <strong>4.8/5</strong>
              </div>
              <p>Trusted by 500+ happy customers</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
