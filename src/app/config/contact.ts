export const WHATSAPP_PHONE = '5588981077203';
export const WHATSAPP_URL = `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}`;

export function getWhatsAppUrl(message?: string) {
  if (!message) return WHATSAPP_URL;

  return `${WHATSAPP_URL}&text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(message?: string) {
  const url = getWhatsAppUrl(message);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.click();
}
