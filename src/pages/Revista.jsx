import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONFIG } from "../config.js";
import { urlGrande, urlImagen, srcSetImagen } from "../lib/cloudinary.js";
import { useProductos } from "../lib/productos.js";
import { construirPaginas } from "../lib/revistaVirtual.js";
import { BarraCatalogo } from "../components/BarraCatalogo.jsx";
import { EstadoProductos } from "../components/EstadoProductos.jsx";
import "../revista.css";

const Flecha = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

const PdfIcono = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6z" />
    <path d="M14 3v6h6M8 14h8M8 17.5h5" />
  </svg>
);

function PiePagina({ numero, claro = false }) {
  return (
    <footer className={`rev-pag-pie${claro ? " claro" : ""}`}>
      <span>ANLOVER</span>
      <span>{CONFIG.lema}</span>
      <span>{String(numero).padStart(2, "0")}</span>
    </footer>
  );
}

function Portada({ p }) {
  return (
    <div className="rev-pag rev-pag-portada">
      <div className="rev-portada-foto">
        <img src={urlGrande(p.hero)} alt={`Portada de ${CONFIG.marca}`} />
        <span className="rev-portada-sombra" aria-hidden="true" />
        <img className="rev-portada-logo" src="./logo-badge.png" alt="" width="120" height="120" />
        <span className="rev-portada-edicion">Edición {p.edicion}</span>
      </div>
      <div className="rev-portada-texto">
        <p className="rev-kicker">Catálogo virtual · {CONFIG.marca}</p>
        <h2>Esencia y <em>estilo</em></h2>
        <p className="rev-portada-sub">para cada momento.</p>
        <p className="rev-portada-meta">{p.total} piezas · {p.colecciones} colecciones</p>
      </div>
      <span className="rev-folio">01</span>
    </div>
  );
}

function Indice({ p }) {
  return (
    <div className="rev-pag rev-pag-indice">
      <header className="rev-ind-cab">
        <p className="rev-kicker">Revista · Edición {p.edicion}</p>
        <h2>En esta <em>edición</em></h2>
        <p>
          {p.total} piezas en {p.colecciones} colecciones. Una guía para elegir, combinar y
          regalar. Los precios y el stock se confirman por WhatsApp.
        </p>
      </header>

      <ol className="rev-ind-lista">
        {p.secciones.map((s, i) => (
          <li key={s.cat.id}>
            <span className="rev-ind-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="rev-ind-foto">
              <img src={urlImagen(s.items[0], 260)} alt="" loading="lazy" />
            </span>
            <span className="rev-ind-txt">
              <b>{s.cat.nombre}</b>
              <span>{s.items.length} {s.items.length === 1 ? "pieza" : "piezas"}</span>
            </span>
            <span className="rev-ind-pag">{String(s.inicio).padStart(2, "0")}</span>
          </li>
        ))}
      </ol>

      <div className="rev-ind-nota">
        <span className="rev-kicker">Cómo pedir</span>
        <p>Elige tus códigos favoritos y escríbenos por WhatsApp. Te confirmamos stock, precio y entrega.</p>
      </div>
      <PiePagina numero={2} />
    </div>
  );
}

function Coleccion({ p }) {
  const una = p.items.length === 1;
  const item = p.items[0];

  return (
    <div className="rev-pag rev-pag-col">
      <header className={`rev-col-cab${p.continuacion ? " cont" : ""}`}>
        <span className="rev-col-num">{String(p.numero).padStart(2, "0")}</span>
        <div className="rev-col-tit">
          <p className="rev-kicker">{p.continuacion ? "Continúa" : "Colección"}</p>
          <h2>{p.cat.nombre}</h2>
          {!p.continuacion && p.cat.bajada && <p>{p.cat.bajada}</p>}
        </div>
        <span className="rev-col-cuenta">{p.totalItems} {p.totalItems === 1 ? "pieza" : "piezas"}</span>
      </header>

      {una ? (
        <div className="rev-una">
          <div className="rev-una-foto">
            <img
              src={urlImagen(item, 800)}
              srcSet={srcSetImagen(item, [420, 600, 840])}
              sizes="(max-width: 900px) 80vw, 300px"
              alt={item.nombre}
              loading="lazy"
            />
          </div>
          <div className="rev-una-info">
            <span className="rev-cod">{item.codigo}</span>
            <h3>{item.nombre}</h3>
            <p>{p.cat.bajada || "Una pieza elegida para acompañarte todos los días."}</p>
            {item.precio
              ? <span className="rev-pre">{CONFIG.moneda}{item.precio}</span>
              : <span className="rev-pre consultar">Precio por WhatsApp</span>}
            <a className="rev-btn" href={`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`Hola AnLover, me interesa ${item.codigo} — ${item.nombre}`)}`} target="_blank" rel="noopener noreferrer">
              Consultar esta pieza <Flecha />
            </a>
          </div>
        </div>
      ) : (
        <div className={`rev-grid ${p.items.length <= 4 ? "pocas" : "muchas"}`}>
          {p.items.map((it) => (
            <figure className="rev-ficha" key={it.public_id}>
              <div className="rev-ficha-foto">
                <img
                  src={urlImagen(it, 600)}
                  srcSet={srcSetImagen(it, [280, 420, 600])}
                  sizes="(max-width: 900px) 42vw, 150px"
                  alt={it.nombre}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <figcaption>
                <span className="rev-cod">{it.codigo}</span>
                <span className="rev-nom">{it.nombre}</span>
                {it.precio && <span className="rev-pre">{CONFIG.moneda}{it.precio}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {(p.cat.nota || p.cat.bajada) && (
        <div className="rev-col-nota">
          <span className="rev-kicker">Nota de colección</span>
          <p>{p.cat.nota || p.cat.bajada}</p>
        </div>
      )}

      <PiePagina numero={p.numero} />
    </div>
  );
}

function Contraportada({ p }) {
  return (
    <div className="rev-pag rev-pag-contra">
      <img className="rev-contra-logo" src="./logo.png" alt="Emblema de AnLover" width="220" height="220" />
      <div className="rev-contra-texto">
        <p className="rev-kicker">Gracias por hojear</p>
        <h2>Hablemos de tu <em>próxima pieza</em>.</h2>
        <p>
          Elige tus favoritas, mándanos los códigos y coordinamos todo por WhatsApp.
        </p>
        <a className="rev-wa" href={`https://wa.me/${CONFIG.whatsapp}`} target="_blank" rel="noopener noreferrer">
          Escribir por WhatsApp <Flecha />
        </a>
      </div>
      <div className="rev-pasos">
        <div><span>01</span><b>Elige</b><p>Encuentra tus piezas favoritas en esta revista.</p></div>
        <div><span>02</span><b>Escríbenos</b><p>Mándanos los códigos por WhatsApp.</p></div>
        <div><span>03</span><b>Recibe</b><p>Coordinamos pago y entrega.</p></div>
      </div>
      <p className="rev-firma">{CONFIG.marca} · {CONFIG.lema}</p>
    </div>
  );
}

function Pagina({ p }) {
  if (p.tipo === "portada") return <Portada p={p} />;
  if (p.tipo === "indice") return <Indice p={p} />;
  if (p.tipo === "coleccion") return <Coleccion p={p} />;
  return <Contraportada p={p} />;
}

const etiquetaPagina = (p) => {
  if (p.tipo === "portada") return "Portada";
  if (p.tipo === "indice") return "Índice";
  if (p.tipo === "contra") return "Contraportada";
  return p.continuacion ? `${p.cat.nombre} ${p.parte}` : p.cat.nombre;
};

export default function Revista() {
  const { productos, estado, sinRed, respaldo, error, recargar } = useProductos();
  const paginas = useMemo(() => construirPaginas(productos), [productos]);
  const total = paginas.length;
  const [i, setI] = useState(0);
  const lector = useRef(null);
  const primera = useRef(true);
  const x0 = useRef(null);

  useEffect(() => {
    document.title = `Catálogo virtual · ${CONFIG.marca}`;
  }, []);

  useEffect(() => {
    setI((v) => Math.max(0, Math.min(v, Math.max(0, total - 1))));
  }, [total]);

  const ir = useCallback(
    (n) => setI((v) => Math.max(0, Math.min(n, Math.max(0, total - 1)))),
    [total]
  );
  const anterior = useCallback(() => ir(i - 1), [i, ir]);
  const siguiente = useCallback(() => ir(i + 1), [i, ir]);

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === "ArrowLeft") anterior();
      if (e.key === "ArrowRight") siguiente();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [anterior, siguiente]);

  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    if (window.matchMedia("(max-width: 900px)").matches) {
      lector.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [i]);

  const p = paginas[i];
  const edicion = paginas[0]?.edicion || String(CONFIG.revista?.edicion || "01").padStart(2, "0");
  const colecciones = paginas[0]?.colecciones || 0;

  return (
    <div className="rev-shell">
      <BarraCatalogo actual="revista" />

      {!p ? (
        <main className="rev-main rev-main-estado">
          <EstadoProductos estado={estado} error={error} onRecargar={recargar} />
        </main>
      ) : (
        <main className="rev-main" ref={lector}>
          {sinRed && (
            <div className="rev-aviso" role="status">
              <b>{respaldo ? "Copia de respaldo." : "Sin conexión."}</b>{" "}
              {respaldo
                ? "No pudimos leer la lista de Cloudinary; la revista usa las últimas piezas guardadas."
                : "La revista usa la última lista guardada."}{" "}
              <button onClick={recargar}>Actualizar</button>
            </div>
          )}

          <div className="rev-layout">
            <aside className="rev-info">
              <p className="rev-kicker">Catálogo virtual · Edición {edicion}</p>
              <h1>Hojea la <em>revista</em></h1>
              <p>
                Todas las piezas publicadas, con su código y precio. Pasa las páginas con las
                flechas, el teclado o deslizando.
              </p>
              <div className="rev-meta">
                <span><b>{productos.length}</b> piezas</span>
                <span><b>{colecciones}</b> colecciones</span>
              </div>
              <div className="rev-acciones">
                <a className="rev-btn-solido" href="#/pdf"><PdfIcono /> Descargar PDF</a>
                <a className="rev-btn" href="#/">Volver a la tienda</a>
              </div>

              <nav className="rev-lista-paginas" aria-label="Páginas de la revista">
                {paginas.map((pag, idx) => (
                  <button
                    key={idx}
                    className={idx === i ? "activa" : ""}
                    onClick={() => ir(idx)}
                    aria-current={idx === i ? "page" : undefined}
                  >
                    <span>{String(idx + 1).padStart(2, "0")}</span>
                    {etiquetaPagina(pag)}
                  </button>
                ))}
              </nav>
            </aside>

            <section className="rev-lector" aria-label="Revista virtual">
              <div
                className="rev-escenario"
                onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
                onTouchEnd={(e) => {
                  if (x0.current == null) return;
                  const d = e.changedTouches[0].clientX - x0.current;
                  if (Math.abs(d) > 45) (d < 0 ? siguiente : anterior)();
                  x0.current = null;
                }}
              >
                <div className="rev-pagina" key={i}>
                  <Pagina p={p} />
                </div>
              </div>

              <div className="rev-controles">
                <button onClick={anterior} disabled={i === 0} aria-label="Página anterior">‹</button>
                <span aria-live="polite"><b>{String(i + 1).padStart(2, "0")}</b> / {String(total).padStart(2, "0")}</span>
                <button onClick={siguiente} disabled={i >= total - 1} aria-label="Página siguiente">›</button>
              </div>
            </section>
          </div>
        </main>
      )}
    </div>
  );
}
