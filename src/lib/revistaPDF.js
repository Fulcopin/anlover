import { CONFIG } from "../config.js";
import { urlPdf } from "./cloudinary.js";

/* ============================================================
   Revista / catálogo en PDF, hecha en el navegador.
   jsPDF y el QR se cargan solo cuando la persona toca "PDF",
   así la tienda sigue liviana.
   ============================================================ */

const C = {
  crema: [254, 251, 244],
  papel: [246, 239, 227],
  tinta: [43, 39, 36],
  suave: [110, 101, 94],
  coral: [178, 91, 69],
  cafe: [92, 59, 39],
  cafeClaro: [154, 113, 83],
  rosa: [232, 169, 184],
  linea: [222, 211, 196],
  blanco: [255, 255, 255],
};

const ANCHO = 210;
const ALTO = 297;
const M = 18;

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function datosRevista(productos) {
  const cfg = CONFIG.revista || {};
  const hoy = new Date();
  const usadas = CONFIG.categorias.filter((c) =>
    productos.some((p) => p.categoria === c.id)
  ).length;
  const otros = productos.some(
    (p) => !CONFIG.categorias.some((c) => c.id === p.categoria)
  );
  return {
    edicion: String(cfg.edicion || "01").padStart(2, "0"),
    mes: MESES[hoy.getMonth()],
    anio: hoy.getFullYear(),
    descripcion:
      cfg.descripcion ||
      "Una selección de piezas para acompañarte todos los días. Bienvenida a la revista de AnLover.",
    notaPedidos:
      cfg.notaPedidos ||
      "Los precios y el stock se confirman por WhatsApp. Escríbenos y te ayudamos a elegir.",
    whatsapp: CONFIG.whatsapp,
    telefono: telefonoBonito(CONFIG.whatsapp),
    total: productos.length,
    colecciones: usadas + (otros ? 1 : 0),
  };
}

function telefonoBonito(numero) {
  const n = String(numero || "").replace(/\D/g, "");
  if (n.length === 12) return `+${n.slice(0, 2)} ${n.slice(2, 4)} ${n.slice(4, 7)} ${n.slice(7)}`;
  if (n.length === 13) return `+${n.slice(0, 2)} ${n.slice(2, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  return n ? `+${n}` : "";
}

/* ---------------- utilidades de texto ---------------- */

function kicker(doc, texto, x, y, color = C.cafeClaro, size = 6.3) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(size);
  doc.setTextColor(...color);
  doc.text(String(texto).toUpperCase(), x, y, { charSpace: 0.35 });
}

function titulo(doc, texto, x, y, { size = 26, color = C.tinta, italic = false, align = "left", serif = true } = {}) {
  doc.setFont(serif ? "times" : "helvetica", italic ? "italic" : "normal");
  doc.setFontSize(size);
  doc.setTextColor(...color);
  doc.text(texto, x, y, { align });
}

function parrafo(doc, texto, x, y, ancho, { size = 8.3, color = C.suave, lineHeight = 4.2, font = "helvetica", style = "normal", align = "left" } = {}) {
  doc.setFont(font, style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const lineas = doc.splitTextToSize(String(texto || ""), ancho);
  doc.text(lineas, x, y, { align });
  return y + lineas.length * lineHeight;
}

function fondo(doc, color = C.crema) {
  doc.setFillColor(...color);
  doc.rect(0, 0, ANCHO, ALTO, "F");
}

function linea(doc, x1, y1, x2, y2, color = C.linea, grosor = 0.3) {
  doc.setDrawColor(...color);
  doc.setLineWidth(grosor);
  doc.line(x1, y1, x2, y2);
}

function piePagina(doc, numero, claro = false) {
  const color = claro ? [236, 220, 208] : C.cafeClaro;
  linea(doc, M, 284, ANCHO - M, 284, claro ? [120, 86, 64] : C.linea, 0.25);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.8);
  doc.setTextColor(...color);
  doc.text(`ANLOVER · REVISTA N° ${datosRevista([]).edicion}`, M, 289, { charSpace: 0.3 });
  doc.setFont("times", "italic");
  doc.setFontSize(7.1);
  doc.text(CONFIG.lema, ANCHO / 2, 289, { align: "center" });
  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(...(claro ? C.rosa : C.coral));
  doc.text(String(numero).padStart(2, "0"), ANCHO - M, 289, { align: "right" });
}

function cabecera(doc, izq, numero, { continuacion = false, mini } = {}) {
  if (continuacion) {
    kicker(doc, izq, M, 18, C.coral);
    doc.setFont("times", "normal");
    doc.setFontSize(13);
    doc.setTextColor(...C.tinta);
    const nombre = mini || CONFIG.marca;
    const ancho = doc.getTextWidth(nombre);
    doc.text(nombre, ANCHO - M - 8, 18, { align: "right" });
    doc.setFont("times", "italic");
    doc.setTextColor(...C.coral);
    doc.text(String(numero).padStart(2, "0"), ANCHO - M, 18, { align: "right" });
    linea(doc, M, 23, ANCHO - M, 23, C.linea, 0.3);
    return;
  }
  kicker(doc, izq, M, 18);
  linea(doc, M, 23, ANCHO - M, 23, C.linea, 0.3);
}

/* ---------------- imágenes ---------------- */

function blobADataURL(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}

async function leerArchivo(url) {
  try {
    const r = await fetch(url, { mode: "cors", cache: "force-cache" });
    if (!r.ok) return null;
    return await blobADataURL(await r.blob());
  } catch {
    return null;
  }
}

async function imagen(doc, p, x, y, w, h, cache, progreso, ancho = 900, alto = 1000) {
  let data = null;
  if (p) {
    const clave = `${p.public_id}|${ancho}|${alto}`;
    if (!cache.has(clave)) {
      const prom = (async () => {
        try {
          const r = await fetch(urlPdf(p, ancho, alto, 70), { mode: "cors", cache: "force-cache" });
          if (!r.ok) return null;
          return await blobADataURL(await r.blob());
        } catch {
          return null;
        } finally {
          progreso?.();
        }
      })();
      cache.set(clave, prom);
    }
    data = await cache.get(clave);
  }
  if (data) {
    try {
      doc.addImage(data, "JPEG", x, y, w, h, undefined, "FAST");
      return;
    } catch {
      /* si el JPEG viene dañado, cae al marco vacío */
    }
  }
  doc.setFillColor(...C.papel);
  doc.rect(x, y, w, h, "F");
  if (p) {
    doc.setFont("times", "italic");
    doc.setFontSize(10);
    doc.setTextColor(...C.cafeClaro);
    doc.text(p.codigo || "", x + w / 2, y + h / 2, { align: "center" });
  }
}

/* ---------------- portada ---------------- */

async function portada(doc, productos, cache, progreso, datos) {
  fondo(doc, C.crema);
  const portadaCfg = CONFIG.revista?.portada;
  const hero =
    productos.find((p) => p.public_id === portadaCfg) ||
    productos.find((p) => p.categoria === "collares") ||
    productos[0];

  await imagen(doc, hero, 0, 0, ANCHO, 188, cache, progreso, 1400, 1240);

  // fundido hacia el papel
  doc.setFillColor(...C.crema);
  doc.setGState(new doc.GState({ opacity: 0.92 }));
  doc.rect(0, 170, ANCHO, 18, "F");
  doc.setGState(new doc.GState({ opacity: 0.6 }));
  doc.rect(0, 164, ANCHO, 8, "F");
  doc.setGState(new doc.GState({ opacity: 1 }));

  const logo = await leerArchivo("./logo.png");
  if (logo) doc.addImage(logo, "PNG", 14, 12, 32, 32);
  const sello = await leerArchivo("./logo-badge.png");
  if (sello) doc.addImage(sello, "PNG", 150, 150, 44, 44);

  kicker(doc, `Edición N° ${datos.edicion} · ${datos.mes} de ${datos.anio}`, M, 202, C.cafeClaro, 6.2);
  titulo(doc, "Esencia", M, 226, { size: 42 });
  titulo(doc, "y estilo", M, 245, { size: 42, italic: true, color: C.coral });
  titulo(doc, "para cada momento", M, 258, { size: 16.5, italic: true, color: C.cafe });
  parrafo(doc, datos.descripcion, M, 267, 120, { size: 8.1, lineHeight: 4.1 });

  const datosY = 281;
  const bloques = [
    [String(datos.total).padStart(2, "0"), "PIEZAS"],
    [String(datos.colecciones).padStart(2, "0"), "COLECCIONES"],
    [datos.edicion, "EDICIÓN"],
  ];
  bloques.forEach(([num, etiqueta], i) => {
    const x = M + i * 37;
    doc.setFont("times", "normal");
    doc.setFontSize(15);
    doc.setTextColor(...C.cafe);
    doc.text(num, x, datosY);
    kicker(doc, etiqueta, x, datosY + 4, C.cafeClaro, 5.2);
  });

  linea(doc, M, 289, ANCHO - M, 289, C.linea, 0.25);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.7);
  doc.setTextColor(...C.cafeClaro);
  doc.text(CONFIG.marca.toUpperCase(), M, 293, { charSpace: 0.3 });
  doc.text(CONFIG.lema.toUpperCase(), ANCHO / 2, 293, { align: "center", charSpace: 0.18 });
  doc.text(`WHATSAPP ${datos.telefono}`, ANCHO - M, 293, { align: "right", charSpace: 0.15 });
}

/* ---------------- índice ---------------- */

async function indice(doc, plan, productos, cache, progreso, datos) {
  fondo(doc);
  kicker(doc, `Revista · Edición N° ${datos.edicion}`, M, 20);
  titulo(doc, "En esta", M, 37, { size: 31 });
  titulo(doc, "edición", M, 51, { size: 31, italic: true, color: C.coral });

  const intro = `${datos.total} piezas en ${datos.colecciones} colecciones. Una guía para elegir, combinar y regalar. Los precios y el stock se confirman por WhatsApp.`;
  parrafo(doc, intro, 112, 23, 80, { size: 8.2, lineHeight: 4.1 });
  titulo(doc, "Con cariño,", 112, 58, { size: 11, italic: true, color: C.cafe });
  titulo(doc, CONFIG.marca, 112, 65, { size: 11, italic: true, color: C.coral });

  linea(doc, M, 71, ANCHO - M, 71, C.tinta, 0.45);

  const cols = 3;
  const anchoCard = 52;
  const gap = 6;
  for (let i = 0; i < plan.length; i++) {
    const { cat, items, pagina } = plan[i];
    const x = M + (i % cols) * (anchoCard + gap);
    const y = 80 + Math.floor(i / cols) * 84;
    await imagen(doc, items[0], x, y, anchoCard, anchoCard, cache, progreso, 500, 500);
    doc.setFillColor(...C.crema);
    doc.circle(x + 6, y + 6, 4.6, "F");
    doc.setFont("times", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.coral);
    doc.text(String(pagina).padStart(2, "0"), x + 6, y + 7.4, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(...C.tinta);
    const nombre = doc.splitTextToSize(cat.nombre, anchoCard);
    doc.text(nombre, x, y + 56);
    kicker(
      doc,
      `${items.length} ${items.length === 1 ? "pieza" : "piezas"} · pág. ${String(pagina).padStart(2, "0")}`,
      x,
      y + 56 + nombre.length * 3.6 + 2.4,
      C.cafeClaro,
      5.2
    );
  }

  // banda de pedidos
  doc.setFillColor(...C.cafe);
  doc.roundedRect(M, 258, ANCHO - 2 * M, 22, 1.2, 1.2, "F");
  kicker(doc, "Pedidos", M + 6, 265, C.rosa, 5.6);
  doc.setFont("times", "italic");
  doc.setFontSize(9.2);
  doc.setTextColor(...C.crema);
  doc.text(doc.splitTextToSize(datos.notaPedidos, 125), M + 6, 271);
  titulo(doc, CONFIG.marca, ANCHO - M - 6, 274, { size: 14, italic: true, color: C.rosa, align: "right" });

  piePagina(doc, 2);
}

/* ---------------- páginas de colección ---------------- */

function notaBanda(doc, cat) {
  doc.setFillColor(...C.cafe);
  doc.roundedRect(M, 262, ANCHO - 2 * M, 20, 1.2, 1.2, "F");
  kicker(doc, "Nota de colección", M + 6, 269, C.rosa, 5.4);
  doc.setFont("times", "italic");
  doc.setFontSize(9.2);
  doc.setTextColor(...C.crema);
  doc.text(doc.splitTextToSize(cat.nota || cat.bajada, 120), M + 6, 275);
  titulo(doc, CONFIG.marca, ANCHO - M - 6, 276, { size: 13, italic: true, color: C.rosa, align: "right" });
}

function ficha(doc, p, x, y, w, h, incluirPrecios, { destacada = false } = {}) {
  if (!p) return;
  return { x, y, w, h };
}

async function pintarFicha(doc, p, x, y, w, h, cache, progreso, opts, { destacada = false } = {}) {
  await imagen(doc, p, x, y, w, h, cache, progreso, destacada ? 1200 : 900, destacada ? 960 : 1000);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(destacada ? 8.1 : 6.1);
  doc.setTextColor(...C.coral);
  doc.text(p.codigo || "", x, y + h + 4.2, { charSpace: 0.25 });
  if (destacada) {
    titulo(doc, p.nombre, x, y + h + 11, { size: 13.5 });
  } else {
    parrafo(doc, p.nombre, x, y + h + 7.6, w, { size: 7.5, lineHeight: 3.4, color: C.tinta });
  }
  if (opts.incluirPrecios && p.precio) {
    const yy = destacada ? y + h + 18.5 : y + h + 16.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(destacada ? 9 : 7.2);
    doc.setTextColor(...C.cafe);
    doc.text(`${CONFIG.moneda}${p.precio}`, x, yy);
  }
}

async function apertura(doc, cat, items, cache, progreso, opts, numero, datos) {
  fondo(doc);
  titulo(doc, String(numero).padStart(2, "0"), M, 33, { size: 30, italic: true, color: C.coral });
  kicker(doc, "Colección", M + 24, 19, C.cafeClaro, 6.2);
  titulo(doc, cat.nombre, M + 24, 33, { size: 26 });
  parrafo(doc, cat.bajada, M + 24, 42, 128, { size: 8.2, lineHeight: 4 });
  linea(doc, M, 49, ANCHO - M, 49, C.tinta, 0.45);

  if (items.length === 1) {
    const p = items[0];
    await imagen(doc, p, M, 58, 118, 148, cache, progreso, 1200, 1500);
    kicker(doc, "Pieza de la colección", M + 130, 65, C.cafeClaro, 5.8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...C.coral);
    doc.text(p.codigo || "", M + 130, 75, { charSpace: 0.25 });

    doc.setFont("times", "normal");
    doc.setFontSize(17);
    doc.setTextColor(...C.tinta);
    const nombre = doc.splitTextToSize(p.nombre, 44);
    doc.text(nombre, M + 130, 84);
    const yTexto = 84 + nombre.length * 6.4 + 3;
    const yFin = parrafo(doc, cat.bajada, M + 130, yTexto, 44, { size: 8, lineHeight: 4 });
    if (opts.incluirPrecios && p.precio) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...C.cafe);
      doc.text(`${CONFIG.moneda}${p.precio}`, M + 130, yFin + 3);
    }
  } else if (items.length === 2) {
    const w = 83;
    const h = 145;
    for (let i = 0; i < items.length; i++) {
      const x = M + i * (w + 8);
      await pintarFicha(doc, items[i], x, 58, w, h, cache, progreso, opts);
    }
  } else if (items.length <= 4) {
    const w = 83;
    const h = 80;
    for (let i = 0; i < items.length; i++) {
      const x = M + (i % 2) * (w + 8);
      const y = 58 + Math.floor(i / 2) * 92;
      await pintarFicha(doc, items[i], x, y, w, h, cache, progreso, opts);
    }
  } else {
    const destacada = items[4];
    const chicas = items.slice(0, 4);
    await imagen(doc, destacada, M, 58, 174, 108, cache, progreso, 1300, 880);
    kicker(doc, "Pieza destacada", M, 172, C.cafeClaro, 5.8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...C.coral);
    doc.text(destacada.codigo || "", M, 177, { charSpace: 0.25 });
    titulo(doc, destacada.nombre, M, 184, { size: 15 });
    if (opts.incluirPrecios && destacada.precio) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...C.cafe);
      doc.text(`${CONFIG.moneda}${destacada.precio}`, M, 192);
    }

    const w = 40.5;
    const h = 38;
    for (let i = 0; i < chicas.length; i++) {
      const x = M + i * (w + 4.3);
      await pintarFicha(doc, chicas[i], x, 202, w, h, cache, progreso, opts);
    }
  }

  notaBanda(doc, cat);
  piePagina(doc, numero, false);
}

async function rejillaPagina(doc, cat, items, cache, progreso, opts, numero, datos) {
  fondo(doc);
  cabecera(doc, `${cat.nombre} · ${cat.prefijo}`, numero, { continuacion: true });
  const w = 83;
  const h = 92;
  for (let i = 0; i < items.length; i++) {
    const x = M + (i % 2) * (w + 8);
    const y = 31 + Math.floor(i / 2) * 107;
    await pintarFicha(doc, items[i], x, y, w, h, cache, progreso, opts);
  }
  // si sobra un hueco, invita a escribir
  if (items.length < 4) {
    const huecos = 4 - items.length;
    for (let j = 0; j < huecos; j++) {
      const indice = items.length + j;
      const x = M + (indice % 2) * (w + 8);
      const y = 31 + Math.floor(indice / 2) * 107;
      doc.setFillColor(...C.papel);
      doc.roundedRect(x, y, w, h, 1.2, 1.2, "F");
      kicker(doc, "Pide por WhatsApp", x + 5, y + 8, C.cafeClaro, 5.4);
      doc.setFont("times", "italic");
      doc.setFontSize(11);
      doc.setTextColor(...C.cafe);
      doc.text(doc.splitTextToSize("Cuéntanos qué buscas y te ayudamos a elegir.", w - 10), x + 5, y + 16);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...C.coral);
      doc.text(datos.telefono, x + 5, y + h - 5);
    }
  }
  notaBanda(doc, cat);
  piePagina(doc, numero, false);
}

/* ---------------- contraportada ---------------- */

async function contraportada(doc, productos, cache, progreso, datos, numero) {
  fondo(doc, C.cafe);
  doc.setDrawColor(154, 113, 83);
  doc.setLineWidth(0.3);
  doc.rect(8, 8, ANCHO - 16, ALTO - 16);

  const fotos = productos.slice(0, 3);
  const w = 56;
  for (let i = 0; i < fotos.length; i++) {
    await imagen(doc, fotos[i], M + i * (w + 3), 18, w, 68, cache, progreso, 700, 850);
  }
  if (!fotos.length) {
    doc.setFillColor(120, 86, 64);
    doc.rect(M, 18, 174, 68, "F");
  }

  kicker(doc, "Contraportada", M, 101, C.rosa, 5.8);
  titulo(doc, "Tres pasos", M, 120, { size: 31, color: C.crema });
  titulo(doc, "y es tuyo", M, 136, { size: 31, italic: true, color: C.rosa });
  parrafo(doc, "Elige tus favoritas, escríbenos y coordinamos todo. Así de simple.", M, 147, 95, {
    size: 8.4,
    lineHeight: 4.2,
    color: [222, 205, 194],
  });

  const pasos = [
    ["01", "Elige.", "Encuentra tus piezas favoritas en esta revista o en el catálogo."],
    ["02", "Escríbenos.", "Mándanos los códigos por WhatsApp y te confirmamos stock y precio."],
    ["03", "Recibe.", "Coordinamos el pago y la entrega que más te convenga."],
  ];
  pasos.forEach(([num, fuerte, resto], i) => {
    const y = 161 + i * 14;
    doc.setFont("times", "italic");
    doc.setFontSize(11);
    doc.setTextColor(...C.rosa);
    doc.text(num, M, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.1);
    doc.setTextColor(...C.crema);
    doc.text(fuerte, M + 13, y);
    doc.setTextColor(222, 205, 194);
    doc.text(doc.splitTextToSize(resto, 82), M + 13, y + 4.4);
  });

  doc.setFont("times", "italic");
  doc.setFontSize(9.2);
  doc.setTextColor(...C.rosa);
  doc.text("Gracias por elegir AnLover. Hecho con cariño para ti.", M, 214);

  // tarjeta QR
  doc.setFillColor(...C.crema);
  doc.roundedRect(126, 126, 66, 92, 2, 2, "F");
  const { QRCode, default: QRCodeDefault } = await import("qrcode");
  const QR = QRCode || QRCodeDefault;
  let qr = null;
  try {
    qr = await QR.toDataURL(`https://wa.me/${datos.whatsapp}`, {
      margin: 1,
      width: 512,
      color: { dark: "#3B2618", light: "#FEFBF4" },
    });
  } catch {
    /* sin QR: queda el teléfono escrito */
  }
  if (qr) doc.addImage(qr, "PNG", 136, 134, 46, 46);
  kicker(doc, "Escríbenos", 159, 187, C.cafeClaro, 5.6);
  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...C.cafe);
  doc.text(datos.telefono, 159, 194, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(...C.cafeClaro);
  doc.text("Escanea y pide por WhatsApp", 159, 200, { align: "center" });

  linea(doc, M, 228, ANCHO - M, 228, [132, 96, 72], 0.3);
  const logo = await leerArchivo("./logo.png");
  if (logo) doc.addImage(logo, "PNG", M, 235, 22, 22);
  titulo(doc, "Esencia y estilo", M + 27, 244, { size: 15, color: C.crema });
  titulo(doc, "para cada momento", M + 27, 251, { size: 15, italic: true, color: C.rosa });

  piePagina(doc, numero, true);
}

/* ---------------- armado completo ---------------- */

export async function generarRevistaPDF(productos, opciones = {}) {
  const { onProgreso, incluirPrecios = true } = opciones;
  const lista = productos.filter((p) => p && p.public_id);
  if (!lista.length) throw new Error("Todavía no hay productos para armar la revista.");

  const datos = datosRevista(lista);
  const categorias = CONFIG.categorias
    .map((cat) => ({ cat, items: lista.filter((p) => p.categoria === cat.id) }))
    .filter((x) => x.items.length);
  const otros = lista.filter((p) => !CONFIG.categorias.some((c) => c.id === p.categoria));
  if (otros.length) {
    categorias.push({
      cat: {
        id: "otros",
        nombre: "Otras piezas",
        prefijo: "OT",
        bajada: "Piezas especiales que también hacen parte de esta edición.",
        nota: "Cada pieza se elige a mano. Pregúntanos por la que te guste.",
      },
      items: otros,
    });
  }

  datos.total = lista.length;
  datos.colecciones = categorias.length;

  // reparto de páginas: apertura + rejillas
  let pagina = 3;
  const plan = categorias.map(({ cat, items }) => {
    const inicio = pagina;
    const resto = items.length > 5 ? items.length - 5 : 0;
    const rejillas = Math.ceil(resto / 4);
    pagina += 1 + rejillas;
    return { cat, items, pagina: inicio, rejillas };
  });

  const totalAprox = 1 + 1 + plan.reduce((n, p) => n + 1 + Math.min(4, p.items.length) + p.rejillas * 4, 0) + 3;
  let hechos = 0;
  const progreso = () => {
    hechos += 1;
    const pct = Math.min(97, Math.round((hechos / totalAprox) * 100));
    onProgreso?.({ porcentaje: pct });
  };

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  doc.setProperties({
    title: `${CONFIG.marca} · Revista Edición ${datos.edicion}`,
    subject: "Revista y catálogo de productos",
    author: CONFIG.marca,
    keywords: "catálogo, joyas, AnLover",
    creator: "AnLover",
  });

  const cache = new Map();
  onProgreso?.({ porcentaje: 1 });

  await portada(doc, lista, cache, progreso, datos);

  doc.addPage();
  await indice(doc, plan, lista, cache, progreso, datos);

  let numero = 3;
  for (const { cat, items, rejillas } of plan) {
    doc.addPage();
    await apertura(doc, cat, items, cache, progreso, { incluirPrecios }, numero, datos);
    numero += 1;

    const resto = items.length > 5 ? items.slice(5) : [];
    for (let i = 0; i < rejillas; i++) {
      doc.addPage();
      const trozo = resto.slice(i * 4, i * 4 + 4);
      await rejillaPagina(doc, cat, trozo, cache, progreso, { incluirPrecios }, numero, datos);
      numero += 1;
    }
  }

  doc.addPage();
  await contraportada(doc, lista, cache, progreso, datos, numero);

  onProgreso?.({ porcentaje: 100 });
  const nombre = `AnLover-Revista-${datos.edicion}.pdf`;
  return { doc, nombre, paginas: numero };
}

export async function descargarRevistaPDF(productos, opciones = {}) {
  const { doc, nombre, paginas } = await generarRevistaPDF(productos, opciones);
  doc.save(nombre);
  return { nombre, paginas };
}
