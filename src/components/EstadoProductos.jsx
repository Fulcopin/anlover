import { CONFIG } from "../config.js";

export function mensajeDeError(error) {
  if (error?.codigo === "restringido") {
    return "Cloudinary tiene restringida la lista de imágenes. Entra a Cloudinary › Settings › Security y desmarca “Resource list”.";
  }
  if (error?.codigo === "red") {
    return "No pudimos conectar con Cloudinary. Revisa tu conexión, desactiva bloqueadores de anuncios y vuelve a intentar.";
  }
  return error?.message || "No se pudo leer el catálogo desde Cloudinary.";
}

export function urlListaCloudinary() {
  return `https://res.cloudinary.com/${CONFIG.cloud}/image/list/${CONFIG.tag}.json`;
}

export function EstadoProductos({ estado, error, onRecargar, compacto = false }) {
  if (estado === "cargando") {
    return (
      <div className={`estado-prod${compacto ? " compacto" : ""}`} aria-busy="true">
        <span className="estado-spinner" aria-hidden="true" />
        <h2>Abriendo el catálogo…</h2>
        <p>Estamos leyendo las piezas publicadas en Cloudinary.</p>
      </div>
    );
  }

  if (estado === "sinconfig") {
    return (
      <div className={`estado-prod${compacto ? " compacto" : ""}`}>
        <h2>Falta configurar la tienda</h2>
        <p>
          Escribe tu <b>cloud name</b> de Cloudinary en <code>config.json</code>, en el campo
          <code>"cloud"</code>, y recarga la página.
        </p>
      </div>
    );
  }

  if (estado === "vacio") {
    return (
      <div className={`estado-prod${compacto ? " compacto" : ""}`}>
        <h2>Todavía no hay piezas publicadas</h2>
        <p>
          Sube tus fotos desde el panel. Cloudinary tarda hasta un minuto en actualizar la lista;
          después toca <b>Actualizar</b>.
        </p>
        <div className="estado-acciones">
          <button className="rev-btn-solido" onClick={onRecargar}>Actualizar ahora</button>
          <a className="rev-btn" href="#/admin">Ir al panel</a>
        </div>
      </div>
    );
  }

  if (estado === "error") {
    return (
      <div className={`estado-prod${compacto ? " compacto" : ""}`}>
        <h2>No pudimos leer los productos</h2>
        <p>{mensajeDeError(error)}</p>
        <div className="estado-acciones">
          <button className="rev-btn-solido" onClick={onRecargar}>Reintentar</button>
          <a className="rev-btn" href={urlListaCloudinary()} target="_blank" rel="noopener noreferrer">
            Ver lista de Cloudinary
          </a>
        </div>
        <details className="estado-detalle">
          <summary>¿Sigue sin funcionar?</summary>
          <p>
            Si la lista de Cloudinary sí muestra tus fotos pero la tienda no, revisa que el
            <code>cloud</code> y el <code>tag</code> de <code>config.json</code> coincidan.
            Si la lista responde 401, desmarca <b>Resource list</b> en Cloudinary › Settings ›
            Security.
          </p>
          <code>{urlListaCloudinary()}</code>
        </details>
      </div>
    );
  }

  return null;
}
