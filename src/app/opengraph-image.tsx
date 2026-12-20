import { ImageResponse } from "next/og";

export const alt = "DSE — Data Science Engineering Community";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Prévia que aparece quando o site é compartilhado (LinkedIn, WhatsApp, X...). */
export default function Imagem() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #0E1A58 0%, #162F96 100%)",
          color: "white",
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: -2 }}>DSE</div>
        <div style={{ fontSize: 40, marginTop: 8, color: "#B4C3F2" }}>Data Science Engineering Community</div>
        <div style={{ fontSize: 52, fontWeight: 700, marginTop: 56, lineHeight: 1.15, maxWidth: 980 }}>
          Do primeiro passo à liderança em dados
        </div>
        <div style={{ fontSize: 30, marginTop: 28, color: "#DCE5FB" }}>Vagas, trilhas de estudo, eventos e comunidade · Recife</div>
      </div>
    ),
    size,
  );
}
