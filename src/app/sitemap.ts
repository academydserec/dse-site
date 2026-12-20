import type { MetadataRoute } from "next";
import { EVENTOS } from "@/lib/eventos";
import { URL_DO_SITE } from "@/lib/site";

/** Páginas públicas para os buscadores. Fica de fora tudo o que é pessoal ou restrito (perfil, administração). */
export default function sitemap(): MetadataRoute.Sitemap {
  const paginas = ["", "/academy", "/eventos", "/spotlight", "/parcerias", "/impacto", ...EVENTOS.map((e) => `/eventos/${e.slug}`)];
  return paginas.map((p) => ({ url: `${URL_DO_SITE}${p}` }));
}
