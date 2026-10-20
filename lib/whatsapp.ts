/** Link wa.me a partir de um telefone brasileiro (adiciona 55 quando falta o código do país). */
export function whatsappHref(phone: string, text = "") {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
