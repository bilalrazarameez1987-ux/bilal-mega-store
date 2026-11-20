export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "923343321074";

export const GENERAL_MESSAGE =
  "Assalamualaikum! I would like to know more about the watches at Bilal Mega Store.";

export function whatsappUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
