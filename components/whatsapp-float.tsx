import { WhatsAppIcon } from "@/components/icons";
import { GENERAL_MESSAGE, whatsappUrl } from "@/lib/whatsapp";

export function WhatsAppFloat() {
  return (
    <a
      href={whatsappUrl(GENERAL_MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-float"
      aria-label="Order on WhatsApp"
      title="Order on WhatsApp"
    >
      <WhatsAppIcon className="float-icon" />
      <span>Order on WhatsApp</span>
    </a>
  );
}
