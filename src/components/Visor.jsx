import { useEffect, useRef } from "react";
import { CONFIG } from "../config.js";
import { urlGrande, urlImagen } from "../lib/cloudinary.js";

export function Visor({ lista, indice, onCambiar, onCerrar, enPedido, onAlternar }) {
  const p = lista[indice];
  const x0 = useRef(null);
  const cerrarRef = useRef(null);

  useEffect(() => {
    cerrarRef.current?.focus();
    const tecla = (e) => {
      if (e.key === "Escape") onCerrar();
      if (e.key === "ArrowLeft") onCambiar(-1);
      if (e.key === "ArrowRight") onCambiar(1);
    };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
    };
  }, [onCambiar, onCerrar]);

  if (!p) return null;
  const elegido = enPedido(p.public_id);

  return (
    <div
      className="visor"
      role="dialog"
      aria-modal="true"
      aria-label={p.nombre}
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      onTouchStart={(e) => (x0.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (x0.current == null) return;
        const d = e.changedTouches[0].clientX - x0.current;
        if (Math.abs(d) > 45) onCambiar(d < 0 ? 1 : -1);
        x0.current = null;
      }}
    >
      <button ref={cerrarRef} className="v-btn v-cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
      <button className="v-btn v-prev" onClick={() => onCambiar(-1)} aria-label="Anterior">‹</button>
      <button className="v-btn v-next" onClick={() => onCambiar(1)} aria-label="Siguiente">›</button>
      <span className="v-cuenta">{indice + 1} / {lista.length}</span>
      <img key={p.public_id} src={urlGrande(p)} alt={p.nombre} />
      <div className="v-pie">
        <span className="v-cod">{p.codigo}</span>
        <p className="v-nom">{p.nombre}</p>
        {p.precio && <p className="v-pre">{CONFIG.moneda}{p.precio}</p>}
        <button className={"v-add" + (elegido ? " si" : "")} onClick={() => onAlternar(p.public_id)}>
          {elegido ? "Quitar del pedido" : "Agregar al pedido"}
        </button>
      </div>
    </div>
  );
}

export function PanelPedido({ productos, ids, onQuitar, onVaciar, onCerrar }) {
  const elegidos = ids.map((id) => productos.find((p) => p.public_id === id)).filter(Boolean);

  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && onCerrar();
    const antes = document.body.style.overflow;
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
    };
  }, [onCerrar]);

  const texto =
    "Hola AnLover, me interesan estas piezas:\n\n" +
    elegidos
      .map((p) => `• ${p.codigo} — ${p.nombre}${p.precio ? ` (${CONFIG.moneda}${p.precio})` : ""}`)
      .join("\n");
  const enlace = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;

  return (
    <div className="panel" role="dialog" aria-modal="true" aria-label="Mi pedido">
      <div className="panel-fondo" onClick={onCerrar} />
      <aside className="panel-caja">
        <button className="panel-cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
        <h2>Mi pedido <span>{elegidos.length}</span></h2>
        <p className="panel-nota">
          Envíanos tu lista por WhatsApp y te confirmamos stock, precio y entrega.
        </p>
        {elegidos.length === 0 ? (
          <p className="panel-vacio">
            Aún no has elegido nada. Toca “Agregar” debajo de las piezas que te gusten.
          </p>
        ) : (
          <ul className="panel-lista">
            {elegidos.map((p) => (
              <li key={p.public_id}>
                <img src={urlImagen(p, 120)} alt="" loading="lazy" />
                <span>
                  <small>{p.codigo}</small>
                  {p.nombre}
                  {p.precio && <em> · {CONFIG.moneda}{p.precio}</em>}
                </span>
                <button onClick={() => onQuitar(p.public_id)} aria-label={`Quitar ${p.nombre}`}>✕</button>
              </li>
            ))}
          </ul>
        )}
        {elegidos.length > 0 && (
          <div className="panel-acciones">
            <a className="btn-wa" href={enlace} target="_blank" rel="noopener noreferrer">
              Enviar pedido por WhatsApp
            </a>
            <button className="btn-texto" onClick={onVaciar}>Vaciar lista</button>
          </div>
        )}
      </aside>
    </div>
  );
}
