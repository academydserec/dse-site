// Textos e links do site institucional. Edite aqui, não nas páginas.
export const FUNDADORES = [
  {
    nome: "Caio Serpa",
    papel: "Cofundador",
    foto: "/fotos/caio-serpa.jpg",
    linkedin: "https://www.linkedin.com/in/caioeserpa/",
    github: "https://github.com/caioeserpa",
  },
  {
    nome: "Fernando Bertonceli",
    papel: "Cofundador",
    foto: "/fotos/fernando-bertonceli.jpg",
    linkedin: "https://www.linkedin.com/in/nandobb1411/",
  },
  {
    nome: "Felipe Bandeira",
    papel: "Cofundador",
    foto: "/fotos/felipe-bandeira.webp",
    linkedin: "https://www.linkedin.com/in/felipe-bandeira-4b1aa057/",
  },
] as { nome: string; papel?: string; foto?: string; linkedin?: string; github?: string }[];

export const LINKS_DA_COMUNIDADE = [
  { nome: "Instagram", url: "https://www.instagram.com/dsebrasil/" },
  { nome: "GitHub", url: "https://github.com/academydserec" },
  { nome: "LinkedIn", url: "https://www.linkedin.com/company/dse-community/" },
  { nome: "Medium", url: "https://medium.com/dse-brasil" },
  { nome: "YouTube", url: "https://www.youtube.com/@dsebrasil" },
];

export const FOTOS_DATA_TALKS = [
  { src: "/fotos/data-talks-palestra-1.jpg", alt: "Palestra sobre aprendizagem inteligente" },
  { src: "/fotos/data-talks-palestra-2.jpg", alt: "Palestra sobre gamificação e mapa de dependências" },
  { src: "/fotos/data-talks-brindes.jpg", alt: "Bottons e adesivos sobre uma mesa azul" },
];

export const COMUNIDADES_PARCEIRAS = [
  {
    nome: "OCCA",
    usuario: "@occa.space",
    url: "https://www.instagram.com/occa.space/",
    logo: "/parceiros/occa.png",
  },
  {
    nome: "RFEC",
    usuario: "@rfecommunity",
    url: "https://www.instagram.com/rfecommunity/",
    logo: "/parceiros/rfec.png",
  },
  {
    nome: "Virada no Café",
    usuario: "@viradanocafe",
    url: "https://www.instagram.com/viradanocafe/",
    logo: "/parceiros/virada-no-cafe.png",
  },
];

export const EMPRESAS_PARCEIRAS: { nome: string; url?: string }[] = [
  { nome: "Bunker Coworking", url: "https://www.instagram.com/bunkercoworking/" },
  { nome: "Café Boa Esperança", url: "https://www.instagram.com/cafeboaesperancaserradocaparao/" },
  { nome: "LS Treinamentos", url: "https://www.instagram.com/lstreinamentoss/" },
  { nome: "Feito Junto" },
  { nome: "Ninha Festas" },
  { nome: "NERD · Porto Digital", url: "https://share.google/uy5atlRZRIKznJh9M" },
  { nome: "Speak Smart", url: "https://www.instagram.com/speaksmart.com.br/" },
];

// Para onde vão os pedidos de parceria enviados pelo formulário do site
export const CONTATO_PARCERIA = {
  emailsDestino: ["academydserec@gmail.com", "recdseng@gmail.com"],
};
