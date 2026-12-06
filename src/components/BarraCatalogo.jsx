import { CONFIG } from "../config.js";

export function BarraCatalogo({ actual = "revista" }) {
  const clase = (nombre) => (actual === nombre ? "activo" : undefined);
  return (
    <header className="cat-top">
      <a className="cat-top-marca" href="#/" aria-label="Volver a la tienda">
        <img src="./logo-badge.png" alt="" width="40" height="40" />
        <span>AnLover</span>
      </a>
      <nav className="cat-top-nav" aria-label="Catálogo">
        <a href="#/" className={clase("tienda")} aria-current={actual === "tienda" ? "page" : undefined}>
          Tienda
        </a>
        <a href="#/revista" className={clase("revista")} aria-current={actual === "revista" ? "page" : undefined}>
          Revista
        </a>
        <a href="#/pdf" className={clase("pdf")} aria-current={actual === "pdf" ? "page" : undefined}>
          PDF
        </a>
      </nav>
      <a
        className="cat-top-wa"
        href={`https://wa.me/${CONFIG.whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span aria-hidden="true" />
        WhatsApp
      </a>
    </header>
  );
}
