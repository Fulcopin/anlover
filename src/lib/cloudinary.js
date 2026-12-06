import { CONFIG } from "../config.js";

const base = () => `https://res.cloudinary.com/${CONFIG.cloud}/image`;

export function urlImagen(p, ancho = 600) {
  return `${base()}/upload/f_auto,q_auto,c_fill,g_auto,ar_4:5,w_${ancho}/v${p.version}/${p.public_id}.${p.format}`;
}

/** Varias medidas para que el navegador baje solo la que necesita. */
export function srcSetImagen(p, anchos = [280, 420, 600, 840]) {
  return anchos.map((w) => `${urlImagen(p, w)} ${w}w`).join(", ");
}

export function urlGrande(p) {
  return `${base()}/upload/f_auto,q_auto,w_1400,c_limit/v${p.version}/${p.public_id}.${p.format}`;
}

/** Imagen lista para el PDF: JPEG (no WebP/AVIF), recortada a la medida exacta. */
export function urlPdf(p, ancho = 900, alto = 0, calidad = 72) {
  const altoParte = alto ? `,h_${alto}` : "";
  return `${base()}/upload/f_jpg,q_${calidad},c_fill,g_auto,w_${ancho}${altoParte}/v${p.version}/${p.public_id}`;
}

export function categoriaPorId(id) {
  return CONFIG.categorias.find((c) => c.id === id) || null;
}

/**
 * Lee la lista pública de fotos con la etiqueta del catálogo.
 * Requiere desmarcar "Resource list" en Settings › Security › Restricted media types.
 */
export async function listarProductos({ sinCache = false } = {}) {
  const t = sinCache ? Date.now() : Math.floor(Date.now() / 60000);
  let r;
  try {
    r = await fetch(`${base()}/list/${CONFIG.tag}.json?t=${t}`, { cache: "no-store" });
  } catch {
    const e = new Error("No se pudo conectar con Cloudinary. Revisa tu conexión, desactiva bloqueadores y vuelve a intentar.");
    e.codigo = "red";
    throw e;
  }
  // 401/403 = el permiso "Resource list" sigue restringido en Cloudinary
  if (r.status === 401 || r.status === 403) {
    const e = new Error("Cloudinary tiene restringida la lista de imágenes.");
    e.codigo = "restringido";
    throw e;
  }
  // 404 o 420: la lista aún no se ha creado porque no hay fotos con esa etiqueta
  if (r.status === 404 || r.status === 420) return [];
  if (!r.ok) {
    const e = new Error(`Cloudinary respondió ${r.status}.`);
    e.codigo = "servidor";
    e.status = r.status;
    throw e;
  }

  let datos;
  try {
    const texto = await r.text();
    datos = texto.trim() ? JSON.parse(texto) : { resources: [] };
  } catch {
    const e = new Error("Cloudinary devolvió una respuesta que no se pudo leer.");
    e.codigo = "datos";
    throw e;
  }

  const productos = (datos.resources || []).map((r) => {
    const ctx = r.context?.custom || r.context || {};
    return {
      public_id: r.public_id,
      version: r.version,
      format: r.format,
      creado: r.created_at || "",
      nombre: ctx.nombre || ctx.caption || nombreLegible(r.public_id),
      precio: ctx.precio || "",
      categoria: ctx.categoria || "",
      orden: ctx.orden || "",
      archivo: ctx.archivo || "",
    };
  });

  const idx = (id) => {
    const i = CONFIG.categorias.findIndex((c) => c.id === id);
    return i < 0 ? 99 : i;
  };
  productos.sort((a, b) => {
    if (idx(a.categoria) !== idx(b.categoria)) return idx(a.categoria) - idx(b.categoria);
    const o = String(a.orden).localeCompare(String(b.orden), "es", { numeric: true });
    if (o !== 0) return o;
    return a.nombre.localeCompare(b.nombre, "es");
  });

  // código por categoría: CO-01, CO-02…
  const cuenta = {};
  for (const p of productos) {
    const pre = categoriaPorId(p.categoria)?.prefijo || "XX";
    cuenta[pre] = (cuenta[pre] || 0) + 1;
    p.codigo = `${pre}-${String(cuenta[pre]).padStart(2, "0")}`;
  }
  return productos;
}

function nombreLegible(publicId) {
  return publicId
    .split("/")
    .pop()
    .replace(/_[a-z0-9]{6}$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();
}

// Cloudinary usa "=" y "|" como separadores en context
const limpio = (v) => String(v ?? "").replace(/[=|]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Sube una foto (File o Blob) con sus datos. onProgreso recibe 0–100.
 * Usa XMLHttpRequest porque fetch no informa el progreso de subida.
 */
export function subirImagen({ archivo, nombreArchivo, datos }, onProgreso) {
  const campoCarpeta = CONFIG.modoCarpetas === "fijo" ? "folder" : "asset_folder";

  function cuerpo(campo) {
    const fd = new FormData();
    fd.append("file", archivo, nombreArchivo);
    fd.append("upload_preset", CONFIG.preset);
    if (CONFIG.carpeta && campo) fd.append(campo, CONFIG.carpeta);
    fd.append("tags", [CONFIG.tag, datos.categoria].filter(Boolean).join(","));
    fd.append(
      "context",
      [
        `nombre=${limpio(datos.nombre)}`,
        `categoria=${limpio(datos.categoria)}`,
        `precio=${limpio(datos.precio)}`,
        `orden=${limpio(datos.orden)}`,
        `archivo=${limpio(nombreArchivo)}`,
      ].join("|")
    );
    return fd;
  }

  function intento(campo) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `https://api.cloudinary.com/v1_1/${CONFIG.cloud}/image/upload`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgreso?.(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        let j = {};
        try { j = JSON.parse(xhr.responseText); } catch { /* respuesta vacía */ }
        if (xhr.status >= 200 && xhr.status < 300) resolve(j);
        else {
          const err = new Error(j?.error?.message || `Error ${xhr.status}`);
          err.status = xhr.status;
          reject(err);
        }
      };
      xhr.onerror = () => reject(new Error("Sin conexión con Cloudinary"));
      xhr.send(cuerpo(campo));
    });
  }

  // Si Cloudinary rechaza la carpeta (pasa cuando el modo de carpetas del config
  // no coincide con el de la cuenta), se reintenta con el otro campo y luego sin carpeta.
  const alternos = [campoCarpeta, campoCarpeta === "folder" ? "asset_folder" : "folder", null];

  return (async () => {
    let ultimo;
    for (const campo of alternos) {
      try {
        return await intento(campo);
      } catch (e) {
        ultimo = e;
        if (e.status !== 400) throw e;
      }
    }
    throw ultimo;
  })();
}