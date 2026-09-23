import { useCallback, useEffect, useMemo, useState } from "react";
import { CONFIG, sinConfigurar } from "../config.js";
import { listarProductos, urlImagen, categoriaPorId } from "../lib/cloudinary.js";
import { usePedido } from "../lib/pedido.js";
import { Visor, PanelPedido } from "../components/Visor.jsx";

const sinTildes = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Catalogo() {
  const [productos, setProductos] = useState([]);
  const [estado, setEstado] = useState("cargando"); // cargando | listo | vacio | error
  const [filtro, setFiltro] = useState("todo");
  const [busqueda, setBusqueda] = useState("");
  const [visor, setVisor] = useState(null);
  const [verPedido, setVerPedido] = useState(false);
  const pedido = usePedido();

  useEffect(() => {
    document.title = `${CONFIG.marca} · Catálogo`;
    if (sinConfigurar()) { setEstado("sinconfig"); return; }
    listarProductos()
      .then((ps) => {
        setProductos(ps);
        setEstado(ps.length ? "listo" : "vacio");
      })
      .catch(() => setEstado("error"));
  }, []);

  const categoriasUsadas = useMemo(
    () => CONFIG.categorias.filter((c) => productos.some((p) => p.categoria === c.id)),
    [productos]
  );

  // grupos visibles según filtro y búsqueda
  const grupos = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    const coincide = (p) => !q || sinTildes(`${p.nombre} ${p.codigo}`).includes(q);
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

  return (
    <>
      <header className="portada">
        <div className="portada-hueso" aria-hidden="true" />
        <img className="portada-logo" src="./logo.png" alt={CONFIG.marca} width="512" height="512" />
        <h1 className="portada-titulo">Catálogo</h1>
        <p className="portada-lema">{CONFIG.lema}</p>
        {estado === "listo" && (
          <p className="portada-cuenta">
            {productos.length} piezas en acero dorado, tobilleras, aretes y mochilas
          </p>
        )}
      </header>

      <nav className="barra" aria-label="Categorías">
        <div className="barra-in">
          <div className="chips">
            {[{ id: "todo", nombre: "Todo" }, ...categoriasUsadas].map((c) => (
              <button
                key={c.id}
                aria-pressed={filtro === c.id}
                onClick={() => {
                  setFiltro(c.id);
                  window.scrollTo({ top: document.querySelector(".barra").offsetTop, behavior: "smooth" });
                }}
              >
                {c.nombre}
              </button>
            ))}
          </div>
          <input
            className="buscar"
            type="search"
            placeholder="Buscar"
            aria-label="Buscar por nombre o código"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <button className="btn-pedido" onClick={() => setVerPedido(true)}>
            Mi pedido <span className="contador">{pedido.ids.length}</span>
          </button>
        </div>
      </nav>

      <main className="hoja">
        {estado === "cargando" && <p className="aviso">Cargando el catálogo…</p>}

        {estado === "sinconfig" && (
          <p className="aviso">
            Falta tu <b>cloud name</b> de Cloudinary. Escríbelo en <code>config.json</code>, en el campo
            <code>"cloud"</code>, y recarga la página.
          </p>
        )}

        {estado === "vacio" && (
          <p className="aviso">
            Todavía no hay productos publicados. Sube tus fotos desde <a href="#/admin">el panel</a>.
          </p>
        )}

        {estado === "error" && (
          <div className="aviso">
            <p>No se pudo leer el catálogo desde Cloudinary.</p>
            <p>
              Revisa en Cloudinary › Settings › Security que <b>Resource list</b> esté desmarcado,
              y que el <code>cloud</code> de <code>src/config.js</code> esté bien escrito.
            </p>
          </div>
        )}

        {estado === "listo" && grupos.length === 0 && (
          <p className="aviso">No hay piezas con “{busqueda}”. Prueba con otra palabra o con el código.</p>
        )}

        {grupos.map(({ cat, items }) => (
          <section className="sec" key={cat.id} id={cat.id}>
            <header className="sec-cab">
              <h2>{cat.nombre}</h2>
              {cat.bajada && <p>{cat.bajada}</p>}
              <span className="sec-cuenta">{items.length} modelos</span>
            </header>
            <div className="rejilla">
              {items.map((p) => {
                const i = visibles.indexOf(p);
                const elegido = pedido.tiene(p.public_id);
                return (
                  <figure className={"pieza" + (elegido ? " elegida" : "")} key={p.public_id}>
                    <button className="pieza-img" onClick={() => setVisor(i)} aria-label={`Ver ${p.nombre}`}>
                      <img src={urlImagen(p, 600)} alt={p.nombre} loading="lazy" decoding="async" />
                    </button>
                    <figcaption>
                      <span className="pieza-cod">{p.codigo}</span>
                      <span className="pieza-nom">{p.nombre}</span>
                      {p.precio && <span className="pieza-pre">{CONFIG.moneda}{p.precio}</span>}
                    </figcaption>
                    <button className="pieza-add" onClick={() => pedido.alternar(p.public_id)}>
                      {elegido ? "En tu pedido ✓" : "Agregar"}
                    </button>
                  </figure>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      <footer className="pie">
        <img src="./logo.png" alt="" width="64" height="64" />
        <p>¿Te gustó algo? Escríbenos con el código de la pieza.</p>
        <a className="btn-wa" href={`https://wa.me/${CONFIG.whatsapp}`} target="_blank" rel="noopener noreferrer">
          Escribir por WhatsApp
        </a>
      </footer>

      {pedido.ids.length > 0 && !verPedido && visor == null && (
        <button className="flotante" onClick={() => setVerPedido(true)}>
          Ver pedido ({pedido.ids.length})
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
