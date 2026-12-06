import { useCallback, useEffect, useRef, useState } from "react";
import { CONFIG, sinConfigurar } from "../config.js";
import { listarProductos } from "./cloudinary.js";

/* Guarda la última lista buena en el navegador: el catálogo aparece al
   instante al volver a entrar y se actualiza solo por detrás. */
const CLAVE = "anlover:catalogo:v2";
const FRESCO = 1000 * 60;        // 1 minuto sin volver a pedir
const REVALIDAR = 1000 * 60 * 5; // al volver a la pestaña, si pasaron 5 min

function leerCache() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const datos = JSON.parse(crudo);
    if (!datos || !Array.isArray(datos.productos)) return null;
    if (datos.cloud !== CONFIG.cloud || datos.tag !== CONFIG.tag) return null;
    return datos;
  } catch {
    return null;
  }
}

function guardarCache(productos) {
  try {
    localStorage.setItem(
      CLAVE,
      JSON.stringify({ cloud: CONFIG.cloud, tag: CONFIG.tag, guardado: Date.now(), productos })
    );
  } catch {
    /* modo privado o almacenamiento lleno */
  }
}

export function useProductos() {
  const inicial = useRef(leerCache());
  const [productos, setProductos] = useState(() => inicial.current?.productos || []);
  const [estado, setEstado] = useState(() => {
    if (sinConfigurar()) return "sinconfig";
    return inicial.current ? "listo" : "cargando"; // cargando | listo | vacio | error | sinconfig
  });
  const [actualizando, setActualizando] = useState(Boolean(inicial.current));
  const [sinRed, setSinRed] = useState(false);
  const ultimo = useRef(inicial.current?.guardado || 0);
  const vivo = useRef(true);

  useEffect(() => () => { vivo.current = false; }, []);

  const cargar = useCallback(async ({ forzar = false } = {}) => {
    if (sinConfigurar()) {
      setEstado("sinconfig");
      return;
    }
    if (!forzar && Date.now() - ultimo.current < FRESCO) return;

    setActualizando(true);
    try {
      const lista = await listarProductos({ sinCache: forzar });
      if (!vivo.current) return;
      ultimo.current = Date.now();
      setProductos(lista);
      setEstado(lista.length ? "listo" : "vacio");
      setSinRed(false);
      guardarCache(lista);
    } catch {
      if (!vivo.current) return;
      // si ya había una lista guardada, la seguimos mostrando
      setSinRed(true);
      setEstado((e) => (productos.length ? "listo" : "error"));
    } finally {
      if (vivo.current) setActualizando(false);
    }
  }, [productos.length]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // al volver a la pestaña después de un rato, refresca sin molestar
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === "visible" && Date.now() - ultimo.current > REVALIDAR) {
        cargar({ forzar: true });
      }
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [cargar]);

  const recargar = useCallback(() => cargar({ forzar: true }), [cargar]);

  return { productos, estado, actualizando, sinRed, recargar };
}
