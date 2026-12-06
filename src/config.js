/* ============================================================
   Valores por defecto. Lo que pongas en public/config.json
   (o en config.json junto al index.html ya publicado) los reemplaza,
   así no hace falta volver a compilar para cambiar datos.
   ============================================================ */

export const CONFIG = {
  // Cloudinary › Dashboard › "Cloud name"
  cloud: "dpczd4ufe",

  // Cloudinary › Settings › Upload › Upload presets (modo "Unsigned")
  preset: "anlover_unsigned",

  // Etiqueta que llevan todos los productos. No la cambies después de subir.
  tag: "anlover",

  // Carpeta dentro de Cloudinary donde se guardan las fotos
  carpeta: "anlover",

  // Cómo organiza carpetas tu cuenta: "dinamico" (Dynamic folders) o "fijo" (Fixed folders).
  // Aparece en el Dashboard, junto al cloud name, como "Folder mode".
  modoCarpetas: "dinamico",

  // WhatsApp con código de país, solo números
  whatsapp: "593962562478",

  marca: "AnLover",
  lema: "Esencia y estilo para cada momento",
  moneda: "$",

  // Revista virtual y PDF (edición que aparece en la portada)
  revista: {
    edicion: "01",
    titulo: "Esencia y estilo",
    subtitulo: "para cada momento",
    descripcion:
      "Una selección de piezas en acero dorado, nácar y color para acompañarte todos los días. Bienvenida a la revista de AnLover.",
    notaPedidos:
      "Los precios y el stock se confirman por WhatsApp. Escríbenos y te ayudamos a elegir.",
    // public_id de la foto de portada. Vacío = se usa la primera pieza del catálogo.
    portada: "",
  },

  // Clave del panel (#/admin). Cámbiala.
  // Solo evita que alguien entre por casualidad; no es seguridad fuerte.
  claveAdmin: "cambiala123",

  // Fotos más grandes que esto se reducen antes de subir (más rápido, igual de nítidas)
  maxLado: 2000,

  // id: sin tildes ni espacios · prefijo: letras del código (CO-01)
  // alias: nombres de carpeta dentro del zip que caen en esta categoría
  // nota: frase que aparece al pie de las páginas de la revista
  categorias: [
    { id: "collares",   nombre: "Collares",              prefijo: "CO", alias: ["collar", "cadenas"],
      bajada: "Capas finas, dijes y gargantillas en acero dorado.",
      nota: "Combina capas y mezcla dijes. Las piezas están pensadas para usarse juntas." },
    { id: "pulseras",   nombre: "Pulseras y brazaletes", prefijo: "PU", alias: ["pulsera", "brazaletes", "brazalete"],
      bajada: "De la pulsera de dijes para diario al brazalete ancho.",
      nota: "Del diario al evento: elige una o apila varias." },
    { id: "tobilleras", nombre: "Tobilleras",            prefijo: "TO", alias: ["tobillera"],
      bajada: "Cadenas livianas con dijes de mar, corazones y perlas.",
      nota: "Cadenas livianas para el mar, la playa y el verano." },
    { id: "aretes",     nombre: "Aretes",                prefijo: "AR", alias: ["arete", "aretes", "zarcillos", "pendientes"],
      bajada: "Argollas, gotas y topos. Ligeros, para todo el día.",
      nota: "Argollas y topos que acompañan todo el día." },
    { id: "trebol",     nombre: "Línea trébol",          prefijo: "TR", alias: ["trebol", "trébol", "treboles"],
      bajada: "El clásico de cuatro hojas en nácar, verde, negro y rojo.",
      nota: "Cuatro hojas para atraer buena suerte." },
    { id: "mochilas",   nombre: "Mochilas PINK",         prefijo: "MO", alias: ["mochila", "pink"],
      bajada: "Mochila escolar con bolsillo frontal y compartimento amplio.",
      nota: "Para el cole, el viaje y todo lo que viene." },
  ],
};

export async function cargarConfig() {
  try {
    const r = await fetch("./config.json", { cache: "no-store" });
    if (r.ok) Object.assign(CONFIG, await r.json());
  } catch {
    /* sin config.json: se usan los valores de arriba */
  }
}

export const sinConfigurar = () => !CONFIG.cloud || CONFIG.cloud === "TU_CLOUD_NAME";
