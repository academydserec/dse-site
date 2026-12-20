/** Endereço público do site (SITE_URL na Vercel), sem barra no fim. Localmente, o endereço de desenvolvimento. */
export const URL_DO_SITE = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
