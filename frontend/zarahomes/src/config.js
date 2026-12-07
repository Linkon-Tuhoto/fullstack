// Update this number once and it will be used across the website.
// Use country code and digits only, e.g. 254712345678.
export const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "254743651359";
export const CONTACT_PHONE = `+${WHATSAPP_NUMBER.slice(0, 3)} ${WHATSAPP_NUMBER.slice(3, 6)} ${WHATSAPP_NUMBER.slice(6)}`;
