import { useEffect, useMemo, useState } from "react";
import { CONFIG } from "../config.js";
import { urlGrande, urlImagen } from "../lib/cloudinary.js";
import { useProductos } from "../lib/productos.js";
import { descargarRevistaPDF } from "../lib/revistaPDF.js";
import { agruparProductos } from "../lib/revistaVirtual.js";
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

const Etiqueta = ({ n, texto }) => (
  <span className="pdf-dato"><b>{n}</b> {texto}</span>
);

export default function Pdf() {
  const { productos, estado, sinRed, respaldo, error, recargar } = useProductos();
  const [incluirPrecios, setIncluirPrecios] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [resultado, setResultado] = useState(null);
  const [fallo, setFallo] = useState("");

  const grupos = useMemo(() => agruparProductos(productos), [productos]);
  const edicion = String(CONFIG.revista?.edicion || "01").padStart(2, "0");
  const hero =
    productos.find((p) => p.public_id === CONFIG.revista?.portada) ||
    productos.find((p) => p.categoria === "collares") ||
    productos[0];

  useEffect(() => {
    document.title = `Catálogo en PDF · ${CONFIG.marca}`;
  }, []);

  async function generar() {
    if (generando || !productos.length) return;
    setGenerando(true);
    setProgreso(0);
    setResultado(null);
    setFallo("");
    try {
      const r = await descargarRevistaPDF(productos, {
        incluirPrecios,
        onProgreso: ({ porcentaje }) => setProgreso(porcentaje || 0),
      });
      setProgreso(100);
      setResultado(r);
    } catch (e) {
      setFallo(e?.message || "No se pudo generar el PDF. Vuelve a intentarlo.");
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="pdf-shell">
      <BarraCatalogo actual="pdf" />

      <main className="pdf-main">
        <header className="pdf-cab">
          <p className="rev-kicker">Catálogo en PDF · Edición {edicion}</p>
          <h1>Tu catálogo, listo para <em>compartir</em>.</h1>
          <p>
            Se arma con todas las fotos y productos publicados. Puedes guardarlo, imprimirlo o
            enviarlo por WhatsApp. La generación ocurre en tu navegador.
          </p>
        </header>

        {sinRed && productos.length > 0 && (
          <div className="rev-aviso" role="status">
            <b>{respaldo ? "Copia de respaldo." : "Sin conexión."}</b>{" "}
            {respaldo
              ? "El PDF usará las últimas piezas guardadas; puede que falten las más recientes."
              : "El PDF usará la última lista guardada."}{" "}
            <button onClick={recargar}>Actualizar</button>
          </div>
        )}

        {!productos.length ? (
          <EstadoProductos estado={estado} error={error} onRecargar={recargar} />
        ) : (
          <>
            <div className="pdf-layout">
              <div className="pdf-preview">
                <div className="pdf-hoja" aria-hidden="true">
                  <div className="pdf-hoja-foto">
                    {hero && <img src={urlGrande(hero)} alt="" />}
                    <img className="pdf-hoja-logo" src="./logo-badge.png" alt="" />
                  </div>
                  <div className="pdf-hoja-texto">
                    <span className="pdf-hoja-kicker">Catálogo · Edición {edicion}</span>
                    <strong>Esencia y <em>estilo</em></strong>
                    <span>para cada momento.</span>
                    <small>{productos.length} piezas · {grupos.length} colecciones</small>
                  </div>
                </div>
                <p className="pdf-preview-nota">Vista aproximada de la portada.</p>
              </div>

              <div className="pdf-panel">
                <p className="rev-kicker">Antes de descargar</p>
                <h2>Incluye {productos.length} {productos.length === 1 ? "pieza" : "piezas"} y {grupos.length} {grupos.length === 1 ? "colección" : "colecciones"}.</h2>
                <div className="pdf-datos">
                  <Etiqueta n={grupos.length} texto="colecciones" />
                  <Etiqueta n={productos.length} texto="productos" />
                  <Etiqueta n={edicion} texto="edición" />
                </div>

                <ul className="pdf-incluye">
                  <li>Portada con foto principal</li>
                  <li>Índice de todas las colecciones</li>
                  <li>Una ficha por pieza, con código{incluirPrecios ? " y precio" : ""}</li>
                  <li>Contraportada con WhatsApp y código QR</li>
                </ul>

                <label className="pdf-check">
                  <input
                    type="checkbox"
                    checked={incluirPrecios}
                    onChange={(e) => setIncluirPrecios(e.target.checked)}
                    disabled={generando}
                  />
                  Incluir precios en el PDF
                </label>

                <button className="pdf-generar" onClick={generar} disabled={generando}>
                  <PdfIcono />
                  {generando ? `Generando… ${progreso}%` : "Generar y descargar PDF"}
                </button>

                {generando && (
                  <div className="pdf-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progreso}>
                    <span style={{ width: `${Math.max(2, progreso)}%` }} />
                  </div>
                )}

                {resultado && !generando && (
                  <p className="pdf-ok" role="status">
                    Listo: <b>{resultado.paginas} páginas</b>. Revisa la descarga de tu navegador.
                  </p>
                )}
                {fallo && <p className="pdf-error" role="alert">{fallo}</p>}

                <p className="pdf-nota">
                  Si acabas de subir fotos, primero toca <b>Actualizar</b> en la tienda y espera
                  un minuto a que Cloudinary actualice la lista.
                </p>
                <a className="pdf-link" href="#/revista">Prefiero hojear la revista virtual <Flecha /></a>
              </div>
            </div>

            <section className="pdf-productos" aria-labelledby="pdf-lista">
              <div className="pdf-productos-cab">
                <div>
                  <p className="rev-kicker">Contenido del PDF</p>
                  <h2 id="pdf-lista">Todas las piezas incluidas</h2>
                </div>
                <button className="pdf-recargar" onClick={recargar}>Actualizar lista</button>
              </div>

              {grupos.map(({ cat, items }) => (
                <div className="pdf-grupo" key={cat.id}>
                  <h3>{cat.nombre} <span>{items.length}</span></h3>
                  <div className="pdf-mini">
                    {items.map((p) => (
                      <figure key={p.public_id}>
                        <img src={urlImagen(p, 180)} alt={p.nombre} loading="lazy" />
                        <figcaption>
                          <b>{p.codigo}</b>
                          <span>{p.nombre}</span>
                          {incluirPrecios && p.precio && <em>{CONFIG.moneda}{p.precio}</em>}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
