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
  modoCarpetas: "fijo",

  // WhatsApp con código de país, solo números
  whatsapp: "593962562478",

  marca: "AnLover",
  lema: "Esencia y estilo para cada momento",
  moneda: "$",

  // Clave del panel (#/admin). Cámbiala.
  // Solo evita que alguien entre por casualidad; no es seguridad fuerte.
  claveAdmin: "cambiala123",

  // Fotos más grandes que esto se reducen antes de subir (más rápido, igual de nítidas)
  maxLado: 2000,

  // id: sin tildes ni espacios · prefijo: letras del código (CO-01)
  // alias: nombres de carpeta dentro del zip que caen en esta categoría
  categorias: [
    { id: "collares",   nombre: "Collares",              prefijo: "CO", alias: ["collar", "cadenas"],
      bajada: "Capas finas, dijes y gargantillas en acero dorado." },
    { id: "pulseras",   nombre: "Pulseras y brazaletes", prefijo: "PU", alias: ["pulsera", "brazaletes", "brazalete"],
      bajada: "De la pulsera de dijes para diario al brazalete ancho." },
    { id: "tobilleras", nombre: "Tobilleras",            prefijo: "TO", alias: ["tobillera"],
      bajada: "Cadenas livianas con dijes de mar, corazones y perlas." },
    { id: "aretes",     nombre: "Aretes",                prefijo: "AR", alias: ["arete", "aretes", "zarcillos", "pendientes"],
      bajada: "Argollas, gotas y topos. Ligeros, para todo el día." },
    { id: "trebol",     nombre: "Línea trébol",          prefijo: "TR", alias: ["trebol", "trébol", "treboles"],
      bajada: "El clásico de cuatro hojas en nácar, verde, negro y rojo." },
    { id: "mochilas",   nombre: "Mochilas PINK",         prefijo: "MO", alias: ["mochila", "pink"],
      bajada: "Mochila escolar con bolsillo frontal y compartimento amplio." },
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
