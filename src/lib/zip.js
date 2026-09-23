import JSZip from "jszip";
import { CONFIG } from "../config.js";

const EXT_IMAGEN = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

const sinTildes = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function extension(nombre) {
  const m = nombre.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "";
}

/** Busca la categoría por nombre de carpeta: "Collares", "aretes", "TREBOL"… */
function categoriaDeCarpeta(carpeta) {
  if (!carpeta) return "";
  const c = sinTildes(carpeta);
  for (const cat of CONFIG.categorias) {
    const opciones = [cat.id, cat.nombre, cat.prefijo, ...(cat.alias || [])].map(sinTildes);
    if (opciones.includes(c)) return cat.id;
  }
  return "";
}

/**
 * Interpreta el nombre del archivo.
 *  CO-01__Collar-doble.jpg      → collares, orden 01, "Collar doble"
 *  collares/Collar corazón.jpg  → collares (por la carpeta), "Collar corazón"
 *  IMG_2031.jpg                 → sin categoría, nombre vacío
 */
export function datosDesdeRuta(ruta) {
  const partes = ruta.split("/").filter(Boolean);
  const archivo = partes.pop() || ruta;
  const carpeta = partes.pop() || "";
  const base = archivo.replace(/\.[^.]+$/, "");

  let categoria = "", orden = "", texto = base;

  const m = base.match(/^([A-Za-z]{2})[-_ ]?(\d{1,3})(?:__?|[-_ ]+)(.+)$/);
  if (m) {
    const cat = CONFIG.categorias.find((c) => c.prefijo.toUpperCase() === m[1].toUpperCase());
    if (cat) {
      categoria = cat.id;
      orden = m[2];
      texto = m[3];
    }
  }
  if (!categoria) categoria = categoriaDeCarpeta(carpeta);

  // nombres de cámara o de apps no sirven como nombre de producto
  const generico = /^(img|dsc|pxl|photo|foto|image|imagen|whatsapp|screenshot|captura|storysave)/i.test(texto)
    || /^[\d_\- ]+$/.test(texto);

  texto = texto.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  const nombre = generico ? "" : texto.charAt(0).toUpperCase() + texto.slice(1);

  return { nombre, categoria, orden, precio: "" };
}

/** Abre un .zip y devuelve las imágenes que contiene (en cualquier carpeta). */
export async function leerZip(archivoZip, onAvance) {
  const zip = await JSZip.loadAsync(archivoZip);
  const entradas = Object.values(zip.files).filter((f) => {
    if (f.dir) return false;
    const nombre = f.name.split("/").pop();
    if (f.name.includes("__MACOSX") || nombre.startsWith(".")) return false;
    return Boolean(EXT_IMAGEN[extension(nombre)]);
  });

  const salida = [];
  let hechos = 0;
  for (const f of entradas) {
    const datos = await f.async("uint8array");
    const nombre = f.name.split("/").pop();
    const tipo = EXT_IMAGEN[extension(nombre)];
    salida.push({
      ruta: f.name,
      nombreArchivo: nombre,
      archivo: new File([datos], nombre, { type: tipo }),
    });
    hechos++;
    onAvance?.(hechos, entradas.length);
  }
  salida.sort((a, b) => a.ruta.localeCompare(b.ruta, "es", { numeric: true }));
  return salida;
}

/**
 * Reduce fotos muy grandes para que suban rápido.
 * Si ya son chicas, las deja tal cual.
 */
export async function prepararImagen(archivo, maxLado = CONFIG.maxLado) {
  if (archivo.type === "image/gif") return archivo;
  let bmp;
  try {
    bmp = await createImageBitmap(archivo);
  } catch {
    return archivo; // formato que el navegador no puede leer: se sube original
  }
  const lado = Math.max(bmp.width, bmp.height);
  if (lado <= maxLado && archivo.size < 3 * 1024 * 1024) {
    bmp.close?.();
    return archivo;
  }
  const escala = Math.min(1, maxLado / lado);
  const w = Math.round(bmp.width * escala);
  const h = Math.round(bmp.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // los PNG transparentes quedan con fondo blanco
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.88));
  if (!blob) return archivo;
  const nombre = archivo.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], nombre, { type: "image/jpeg" });
}
