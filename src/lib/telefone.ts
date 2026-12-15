/** (81) 91234-5678 ou (81) 3333-4444, a partir dos dígitos nacionais (DDD + número). */
function formatarNacional(digitos: string) {
  const d = digitos.slice(0, 11);
  if (!d) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const numero = d.slice(2);
  if (numero.length <= 4) return `(${ddd}) ${numero}`;
  // Celular começa com 9 e tem 5 dígitos antes do hífen; fixo tem 4
  const corte = numero[0] === "9" ? 5 : 4;
  return numero.length <= corte
    ? `(${ddd}) ${numero}`
    : `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

/**
 * Máscara de telefone brasileiro enquanto a pessoa digita. Com "+55" no começo, mantém o código
 * do país; outros países ficam só com "+" e dígitos.
 */
export function formatarTelefone(texto: string) {
  const digitos = texto.replace(/\D/g, "");
  if (texto.trimStart().startsWith("+")) {
    if (digitos.startsWith("55")) {
      const nacional = formatarNacional(digitos.slice(2));
      return nacional ? `+55 ${nacional}` : "+55";
    }
    return digitos ? `+${digitos.slice(0, 15)}` : "+";
  }
  return formatarNacional(digitos);
}

/** Posição do cursor no texto formatado, logo depois do n-ésimo dígito. */
export function posicaoDoCursor(formatado: string, digitosAntes: number) {
  if (digitosAntes <= 0) return formatado.startsWith("+") ? 1 : 0;
  let contados = 0;
  for (let i = 0; i < formatado.length; i++) {
    if (/\d/.test(formatado[i]) && ++contados === digitosAntes) return i + 1;
  }
  return formatado.length;
}
