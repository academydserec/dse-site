/** Links para compartilhar uma página. Só endereços http(s); nada de rastreadores nem programas de terceiros no site. */
export function linksDeCompartilhamento(url: string, texto: string) {
  const alvo = URL.parse(url);
  if (!alvo || (alvo.protocol !== "https:" && alvo.protocol !== "http:")) return null;
  const u = encodeURIComponent(alvo.href);
  const t = encodeURIComponent(texto.slice(0, 200));
  return {
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${texto.slice(0, 200)} ${alvo.href}`)}`,
    x: `https://x.com/intent/post?text=${t}&url=${u}`,
  };
}
