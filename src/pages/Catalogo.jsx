import { useCallback, useEffect, useMemo, useState } from "react";
import { CONFIG } from "../config.js";
import { urlImagen, srcSetImagen, categoriaPorId } from "../lib/cloudinary.js";
import { useProductos } from "../lib/productos.js";
import { usePedido } from "../lib/pedido.js";
import { Visor, PanelPedido } from "../components/Visor.jsx";

const sinTildes = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const enlaceWa = () => `https://wa.me/${CONFIG.whatsapp}`;

const Flecha = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

const Buscar = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

const WhatsApp = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.18-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 01-1.51-5.26c0-5.45 4.44-9.89 9.89-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 012.89 6.99c0 5.45-4.44 9.89-9.88 9.89M12.05 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L0 24l6.3-1.65a11.88 11.88 0 005.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.48-8.41A11.82 11.82 0 0012.05 0" />
  </svg>
);

const Brillo = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z" />
  </svg>
);

const Diamante = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h12l3 6-9 12L3 9l3-6z" />
    <path d="M3 9h18M9 3L6 9l6 12 6-12-3-6" />
  </svg>
);

const Envio = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7" />
    <circle cx="7" cy="18" r="1.6" />
    <circle cx="17.5" cy="18" r="1.6" />
  </svg>
);

const Corazon = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinejoin="round" aria-hidden="true">
    <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 000-7.8z" />
  </svg>
);

const Mano = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 13V5.5a1.5 1.5 0 013 0V11m0-2.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V15a5 5 0 01-5 5h-1.5a5.5 5.5 0 01-4.6-2.5L3.4 13a1.6 1.6 0 012.4-2.1L8 13" />
  </svg>
);

const Libro = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5.5A2.5 2.5 0 016.5 3H20v18H6.5A2.5 2.5 0 014 18.5v-13z" />
    <path d="M4 18.5A2.5 2.5 0 016.5 16H20" />
  </svg>
);

const PdfIcono = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6z" />
    <path d="M14 3v6h6M8 14h8M8 17.5h5" />
  </svg>
);

const RecargarIcono = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 11a8 8 0 10-2.4 6.8" />
    <path d="M20 4v7h-7" />
  </svg>
);

function esNuevo(p) {
  const t = Date.parse(p.creado);
  return Number.isFinite(t) && Date.now() - t < 1000 * 60 * 60 * 24 * 30;
}

export default function Catalogo() {
  const { productos, estado, actualizando, sinRed, respaldo, error, recargar } = useProductos();
  const [filtro, setFiltro] = useState("todo");
  const [busqueda, setBusqueda] = useState("");
  const [visor, setVisor] = useState(null);
  const [verPedido, setVerPedido] = useState(false);
  const pedido = usePedido();

  useEffect(() => {
    document.title = `${CONFIG.marca} · Catálogo de joyas y accesorios`;
  }, []);

  const categoriasUsadas = useMemo(
    () => CONFIG.categorias.filter((c) => productos.some((p) => p.categoria === c.id)),
    [productos]
  );

  const grupos = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    const coincide = (p) =>
      !q || sinTildes(`${p.nombre} ${p.codigo} ${categoriaPorId(p.categoria)?.nombre || ""}`).includes(q);
    const lista = CONFIG.categorias
      .filter((c) => filtro === "todo" || filtro === c.id)
      .map((c) => ({ cat: c, items: productos.filter((p) => p.categoria === c.id && coincide(p)) }));
    if (filtro === "todo") {
      const otros = productos.filter((p) => !categoriaPorId(p.categoria) && coincide(p));
      if (otros.length) lista.push({ cat: { id: "otros", nombre: "Otros", bajada: "" }, items: otros });
    }
    return lista.filter((g) => g.items.length);
  }, [productos, filtro, busqueda]);

  const visibles = useMemo(() => grupos.flatMap((g) => g.items), [grupos]);

  const cambiarVisor = useCallback(
    (d) => setVisor((i) => (i == null ? i : (i + d + visibles.length) % visibles.length)),
    [visibles.length]
  );
  const cerrarVisor = useCallback(() => setVisor(null), []);
  const cerrarPedido = useCallback(() => setVerPedido(false), []);

  const irACategoria = (id) => {
    setFiltro(id);
    requestAnimationFrame(() =>
      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  };

  const irAlCatalogo = (e) => {
    e.preventDefault();
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const irArriba = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const anio = new Date().getFullYear();
  const urlLista = `https://res.cloudinary.com/${CONFIG.cloud}/image/list/${CONFIG.tag}.json`;
  const mensajeError =
    error?.codigo === "restringido"
      ? "Cloudinary tiene restringida la lista de imágenes. Entra a Cloudinary › Settings › Security y desmarca “Resource list”."
      : error?.codigo === "red"
        ? "No pudimos conectar con Cloudinary. Revisa tu conexión, desactiva bloqueadores de anuncios y vuelve a intentar."
        : error?.message || "No se pudo leer el catálogo desde Cloudinary.";

  return (
    <>
      <div className="anuncio">
        <p>
          <span className="anuncio-punto" aria-hidden="true" />
          Envíos a todo el Ecuador<span className="anuncio-extra"> · Piezas en acero dorado</span>
        </p>
        <a href={enlaceWa()} target="_blank" rel="noopener noreferrer">
          Pedidos por WhatsApp <Flecha />
        </a>
      </div>

      <header className="portada" id="inicio">
        <div className="portada-texto">
          <p className="eyebrow"><span className="eyebrow-linea" aria-hidden="true" />AnLover · Catálogo</p>
          <h1>Esencia y <em>estilo</em><br />para cada <em>momento</em>.</h1>
          <p className="portada-lema">
            Una selección de piezas en acero dorado, nácar y color, pensada para acompañarte
            todos los días. Elige tus favoritas y arma tu pedido en un minuto.
          </p>
          <div className="portada-acciones">
            <a className="btn-principal" href="#catalogo" onClick={irAlCatalogo}>Explorar el catálogo <Flecha /></a>
            <a className="btn-fantasma" href={enlaceWa()} target="_blank" rel="noopener noreferrer">
              <WhatsApp /> Pedir por WhatsApp
            </a>
          </div>
          <p className="portada-digital">
            <a href="#/revista"><Libro /> Hojear el catálogo virtual</a>
            <span aria-hidden="true">·</span>
            <a href="#/pdf"><PdfIcono /> Descargar PDF</a>
          </p>
          <ul className="portada-datos">
            {estado === "listo" ? (
              <li><b>{productos.length}</b> piezas</li>
            ) : (
              <li><b>Piezas</b> únicas</li>
            )}
            <li><b>{categoriasUsadas.length || 6}</b> líneas</li>
            <li><b>Envíos</b> a todo el país</li>
          </ul>
        </div>

        <div className="portada-emblema">
          <div className="emblema-aro" aria-hidden="true" />
          <div className="emblema-aro emblema-aro-2" aria-hidden="true" />
          <img
            className="portada-logo"
            src="./logo-badge.png"
            alt="AnLover: mono con un coco"
            width="512"
            height="512"
          />
          <span className="emblema-tag emblema-tag-a"><Brillo /> Acero dorado</span>
          <span className="emblema-tag emblema-tag-b">Hecho para ti</span>
        </div>
      </header>

      <section className="beneficios" aria-label="Por qué elegir AnLover">
        <div className="beneficio">
          <span className="beneficio-ico"><Diamante /></span>
          <div><b>Acero dorado</b><span>Piezas para el día a día</span></div>
        </div>
        <div className="beneficio">
          <span className="beneficio-ico"><Envio /></span>
          <div><b>Envíos nacionales</b><span>A todo el Ecuador</span></div>
        </div>
        <div className="beneficio">
          <span className="beneficio-ico"><Mano /></span>
          <div><b>Elegido a mano</b><span>Cada pieza, una a una</span></div>
        </div>
        <div className="beneficio">
          <span className="beneficio-ico"><Corazon /></span>
          <div><b>Atención cercana</b><span>Te asesoramos por WhatsApp</span></div>
        </div>
      </section>

      <nav className="barra" aria-label="Categorías y búsqueda">
        <div className="barra-in">
          <a className="marca-mini" href="#inicio" onClick={irArriba}>
            <img src="./logo-badge.png" alt="" width="44" height="44" />
            <span>AnLover</span>
          </a>

          <div className="chips">
            {[{ id: "todo", nombre: "Todo" }, ...categoriasUsadas].map((c) => (
              <button
                key={c.id}
                aria-pressed={filtro === c.id}
                onClick={() => {
                  setFiltro(c.id);
                  document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {c.nombre}
              </button>
            ))}
          </div>

          <div className="barra-herramientas">
            <a className="btn-revista" href="#/revista" aria-label="Abrir el catálogo virtual" title="Catálogo virtual">
              <Libro />
              <span>Revista</span>
            </a>
            <label className="buscar">
              <Buscar />
              <input
                type="search"
                placeholder="Buscar"
                aria-label="Buscar por nombre, código o categoría"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              {busqueda && (
                <button type="button" className="buscar-limpiar" onClick={() => setBusqueda("")} aria-label="Borrar búsqueda">
                  ✕
                </button>
              )}
            </label>
            <button className="btn-pedido" onClick={() => setVerPedido(true)}>
              Mi pedido <span className="contador">{pedido.ids.length}</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="hoja" id="catalogo">
        <div className="catalogo-cab">
          <div>
            <p className="eyebrow"><span className="eyebrow-linea" aria-hidden="true" />La colección</p>
            <h2>Elige tus favoritas</h2>
          </div>
          <div className="catalogo-lado">
            <span className="catalogo-cuenta" aria-live="polite">
              {estado === "listo" ? plural(visibles.length, "pieza disponible", "piezas disponibles") : "Piezas seleccionadas para ti"}
              {actualizando && <span className="pulso" title="Actualizando" aria-label="Actualizando" />}
            </span>
            <button className="btn-actualizar" onClick={recargar} disabled={actualizando}>
              <RecargarIcono />
              {actualizando ? "Actualizando…" : "Actualizar"}
            </button>
          </div>
        </div>

        {sinRed && productos.length > 0 && (
          <div className={`aviso-red${respaldo ? " es-respaldo" : ""}`} role="status">
            <span>
              <b>{respaldo ? "Copia de respaldo." : "Sin conexión."}</b>{" "}
              {respaldo
                ? "No pudimos leer la lista de Cloudinary; estas son las últimas piezas guardadas. Puede que falten las más recientes."
                : "Estás viendo la última lista guardada mientras vuelve la conexión."}
            </span>
            <button onClick={recargar} disabled={actualizando}>Reintentar</button>
            <a href={urlLista} target="_blank" rel="noopener noreferrer">Ver lista</a>
          </div>
        )}

        {estado === "cargando" && (
          <div className="rejilla esqueleto" aria-label="Cargando catálogo" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => (
              <div className="esqueleto-pieza" key={i}>
                <span className="esqueleto-img" />
                <span className="esqueleto-linea" />
                <span className="esqueleto-linea corta" />
              </div>
            ))}
          </div>
        )}

        {estado === "sinconfig" && (
          <div className="aviso">
            <h3>Falta configurar la tienda</h3>
            <p>
              Escribe tu <b>cloud name</b> de Cloudinary en <code>config.json</code>, en el campo
              <code>"cloud"</code>, y recarga la página.
            </p>
          </div>
        )}

        {estado === "vacio" && (
          <div className="aviso">
            <h3>Todavía no hay piezas publicadas</h3>
            <p>
              Cuando subas tus fotos desde <a href="#/admin">el panel</a>, aparecerán aquí
              automáticamente. Cloudinary tarda hasta un minuto en actualizar la lista.
            </p>
            <div className="aviso-acciones">
              <button className="btn-linea" onClick={recargar}>Actualizar ahora <RecargarIcono /></button>
              <a className="btn-linea" href="#/admin">Ir al panel <Flecha /></a>
            </div>
          </div>
        )}

        {estado === "error" && (
          <div className="aviso aviso-error">
            <h3>No pudimos cargar el catálogo</h3>
            <p>{mensajeError}</p>
            <div className="aviso-acciones">
              <button className="btn-linea" onClick={recargar}>Reintentar <RecargarIcono /></button>
              <a className="btn-linea" href={urlLista} target="_blank" rel="noopener noreferrer">
                Abrir lista de Cloudinary <Flecha />
              </a>
            </div>
            <details className="diagnostico">
              <summary>¿Sigue sin funcionar?</summary>
              <p>
                Abre la lista de Cloudinary en otra pestaña. Si ahí sí aparecen tus fotos pero la
                tienda no las muestra, revisa que el <code>cloud</code> y el <code>tag</code> de
                <code>config.json</code> sean los mismos. Si la lista da error 401, desmarca
                <b> Resource list</b> en Cloudinary › Settings › Security.
              </p>
              <code>{urlLista}</code>
            </details>
          </div>
        )}

        {estado === "listo" && grupos.length === 0 && (
          <div className="aviso">
            <h3>No encontramos “{busqueda}”</h3>
            <p>Prueba con otra palabra o con el código de la pieza.</p>
            <button className="btn-linea" onClick={() => { setBusqueda(""); setFiltro("todo"); }}>
              Ver todo el catálogo <Flecha />
            </button>
          </div>
        )}

        {grupos.map(({ cat, items }, gi) => (
          <section className="sec" key={cat.id} id={cat.id}>
            <header className="sec-cab">
              <span className="sec-num">{String(gi + 1).padStart(2, "0")}</span>
              <div className="sec-tit">
                <h2>{cat.nombre}</h2>
                {cat.bajada && <p>{cat.bajada}</p>}
              </div>
              <span className="sec-cuenta">{plural(items.length, "modelo", "modelos")}</span>
            </header>

            <div className="rejilla">
              {items.map((p) => {
                const i = visibles.indexOf(p);
                const elegido = pedido.tiene(p.public_id);
                const nuevo = esNuevo(p);
                return (
                  <figure className={"pieza" + (elegido ? " elegida" : "")} key={p.public_id}>
                    <div className="pieza-foto">
                      <button className="pieza-img" onClick={() => setVisor(i)} aria-label={`Ver ${p.nombre}`}>
                        <img
                          src={urlImagen(p, 600)}
                          srcSet={srcSetImagen(p)}
                          sizes="(max-width: 560px) 46vw, (max-width: 960px) 30vw, 270px"
                          alt={p.nombre}
                          width="600"
                          height="750"
                          loading="lazy"
                          decoding="async"
                        />
                        <span className="pieza-ver">Ver pieza <Flecha /></span>
                      </button>
                      <span className="pieza-cod">{p.codigo}</span>
                      {nuevo && <span className="pieza-nuevo">Nuevo</span>}
                    </div>
                    <figcaption>
                      <span className="pieza-nom">{p.nombre}</span>
                      {p.precio
                        ? <span className="pieza-pre">{CONFIG.moneda}{p.precio}</span>
                        : <span className="pieza-pre consultar">Consultar</span>}
                    </figcaption>
                    <button
                      className="pieza-add"
                      onClick={() => pedido.alternar(p.public_id)}
                      aria-pressed={elegido}
                    >
                      <span>{elegido ? "En tu pedido" : "Agregar al pedido"}</span>
                      <span aria-hidden="true">{elegido ? "✓" : "+"}</span>
                    </button>
                  </figure>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      <section className="digital" aria-labelledby="digital-titulo">
        <div className="digital-cab">
          <div>
            <p className="eyebrow"><span className="eyebrow-linea" aria-hidden="true" />Catálogo digital</p>
            <h2 id="digital-titulo">Llévate el catálogo contigo</h2>
          </div>
          <p>
            Hojea la revista en pantalla o descarga el PDF con todas las piezas, códigos y precios.
            Se arma solo con lo que ya está publicado.
          </p>
        </div>
        <div className="digital-cards">
          <a className="digital-card" href="#/revista">
            <span className="digital-ico"><Libro /></span>
            <span className="digital-kicker">En pantalla</span>
            <h3>Catálogo virtual</h3>
            <p>
              Una revista para hojear página por página: portada, colecciones y todas las piezas
              con su código y precio.
            </p>
            <span className="digital-cta">Abrir la revista <Flecha /></span>
          </a>
          <a className="digital-card digital-card-pdf" href="#/pdf">
            <span className="digital-ico"><PdfIcono /></span>
            <span className="digital-kicker">Para guardar o imprimir</span>
            <h3>Catálogo en PDF</h3>
            <p>
              Genera un PDF con todas las fotos y productos. Ideal para enviarlo por WhatsApp
              o llevarlo a una feria.
            </p>
            <span className="digital-cta">Preparar mi PDF <Flecha /></span>
          </a>
        </div>
      </section>

      <section className="esencia" id="esencia">
        <div className="esencia-visual">
          <span className="esencia-aro" aria-hidden="true" />
          <img src="./logo.png" alt="Emblema de AnLover" width="512" height="512" loading="lazy" />
        </div>
        <div className="esencia-texto">
          <p className="eyebrow"><span className="eyebrow-linea" aria-hidden="true" />Nuestra esencia</p>
          <h2>Pequeños detalles,<br /><em>grandes recuerdos.</em></h2>
          <p>
            En AnLover creemos que un accesorio no es un detalle menor: es la forma de contar
            quién eres. Por eso elegimos piezas en acero dorado, nácar y color que se sienten
            ligeras, se ven especiales y te acompañan desde la mañana hasta la última cita.
          </p>
          <ul className="esencia-lista">
            <li>Piezas seleccionadas una a una</li>
            <li>Materiales pensados para el uso diario</li>
            <li>Pedidos simples, atención de persona a persona</li>
          </ul>
          <a className="btn-linea" href={enlaceWa()} target="_blank" rel="noopener noreferrer">
            Conversemos <Flecha />
          </a>
        </div>
      </section>

      <footer className="pie">
        <div className="pie-in">
          <div className="pie-marca">
            <img src="./logo-badge.png" alt="" width="72" height="72" loading="lazy" />
            <div>
              <span className="pie-nombre">AnLover</span>
              <p>{CONFIG.lema}.</p>
            </div>
          </div>

          <div className="pie-col">
            <h3>Catálogo</h3>
            <ul>
              {categoriasUsadas.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <button onClick={() => irACategoria(c.id)}>{c.nombre}</button>
                </li>
              ))}
              <li className="pie-digital"><a href="#/revista">Catálogo virtual</a></li>
              <li><a href="#/pdf">Catálogo PDF</a></li>
            </ul>
          </div>

          <div className="pie-col pie-col-cta">
            <h3>Hablemos</h3>
            <p>Te ayudamos a elegir y coordinamos tu entrega por WhatsApp.</p>
            <a className="btn-wa" href={enlaceWa()} target="_blank" rel="noopener noreferrer">
              <WhatsApp /> Escribir ahora
            </a>
          </div>
        </div>

        <div className="pie-final">
          <span>© {anio} AnLover. Todos los derechos reservados.</span>
          <span className="pie-hecho">Hecho con cariño en Ecuador</span>
          <a href="#/admin">Panel de productos</a>
        </div>
      </footer>

      {pedido.ids.length > 0 && !verPedido && visor == null && (
        <button className="flotante" onClick={() => setVerPedido(true)}>
          Ver pedido <span>{pedido.ids.length}</span>
        </button>
      )}

      {visor != null && (
        <Visor
          lista={visibles}
          indice={visor}
          onCambiar={cambiarVisor}
          onCerrar={cerrarVisor}
          enPedido={pedido.tiene}
          onAlternar={pedido.alternar}
        />
      )}

      {verPedido && (
        <PanelPedido
          productos={productos}
          ids={pedido.ids}
          onQuitar={pedido.alternar}
          onVaciar={pedido.vaciar}
          onCerrar={cerrarPedido}
        />
      )}
    </>
  );
}
