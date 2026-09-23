import { useCallback, useEffect, useState } from "react";

const CLAVE = "anlover-pedido";

function leer() {
  try {
    const v = localStorage.getItem(CLAVE);
    return v ? JSON.parse(v) : [];
  } catch {
    return [];
  }
}

/** Lista de public_id elegidos, guardada en el navegador de la clienta. */
export function usePedido() {
  const [ids, setIds] = useState(leer);
  useEffect(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify(ids)); } catch { /* modo privado */ }
  }, [ids]);

  const alternar = useCallback((id) => {
    setIds((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  }, []);
  const vaciar = useCallback(() => setIds([]), []);
  return { ids, alternar, vaciar, tiene: (id) => ids.includes(id) };
}
