import { ArrowIcon, WhatsAppIcon } from "@/components/icons";
import { GENERAL_MESSAGE, whatsappUrl } from "@/lib/whatsapp";

export function Contact() {
  return (
    <section className="contact-section" id="contact">
      <div className="container">
        <div className="contact-card">
          <div>
            <p className="eyebrow">We&apos;re here to help</p>
            <h2>Have a question about your order?</h2>
            <p>
              Message us on WhatsApp for availability, delivery times or bulk orders.
              We usually reply the same day.
            </p>
          </div>
          <div className="contact-actions">
            <a
              href={whatsappUrl(GENERAL_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-primary"
            >
              <WhatsAppIcon className="button-icon" /> Message us <ArrowIcon className="button-icon" />
            </a>
            <span className="contact-number">+92 334 332 1074</span>
          </div>
        </div>
      </div>
    </section>
  );
}
