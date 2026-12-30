import { CONFIG } from "../config.js";

/* Arma las páginas de la revista virtual a partir de TODOS los productos.
   No recorta la lista: cada categoría se reparte en páginas de 6 piezas. */

export const POR_PAGINA = 6;

export function agruparProductos(productos) {
  const grupos = CONFIG.categorias
    .map((cat) => ({ cat, items: productos.filter((p) => p.categoria === cat.id) }))
    .filter((g) => g.items.length);

  const otros = productos.filter((p) => !CONFIG.categorias.some((c) => c.id === p.categoria));
  if (otros.length) {
    grupos.push({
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
  return grupos;
}

export function construirPaginas(productos) {
  const lista = (productos || []).filter((p) => p && p.public_id);
  if (!lista.length) return [];

  const grupos = agruparProductos(lista);
  const cfg = CONFIG.revista || {};
  const edicion = String(cfg.edicion || "01").padStart(2, "0");
  const hero =
    lista.find((p) => p.public_id === cfg.portada) ||
    lista.find((p) => p.categoria === "collares") ||
    lista[0];

  let numero = 3;
  const secciones = grupos.map(({ cat, items }) => {
    const paginas = Math.ceil(items.length / POR_PAGINA);
    const seccion = { cat, items, inicio: numero, paginas };
    numero += paginas;
    return seccion;
  });

  const paginas = [
    {
      tipo: "portada",
      hero,
      total: lista.length,
      colecciones: grupos.length,
      edicion,
      lema: CONFIG.lema,
    },
    {
      tipo: "indice",
      secciones,
      total: lista.length,
      colecciones: grupos.length,
      edicion,
    },
  ];

  for (const seccion of secciones) {
    for (let i = 0; i < seccion.paginas; i++) {
      paginas.push({
        tipo: "coleccion",
        cat: seccion.cat,
        items: seccion.items.slice(i * POR_PAGINA, (i + 1) * POR_PAGINA),
        totalItems: seccion.items.length,
        numero: seccion.inicio + i,
        parte: i + 1,
        partes: seccion.paginas,
        continuacion: i > 0,
        edicion,
      });
    }
  }

  paginas.push({ tipo: "contra", edicion, total: lista.length, numero });
  return paginas;
}

export function resumenRevista(productos) {
  const grupos = agruparProductos(productos || []);
  return {
    total: (productos || []).length,
    colecciones: grupos.length,
    secciones: grupos.map(({ cat, items }) => ({
      nombre: cat.nombre,
      cantidad: items.length,
    })),
  };
}
