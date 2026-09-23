import { useEffect, useState } from "react";
import Catalogo from "./pages/Catalogo.jsx";
import Admin from "./pages/Admin.jsx";

// Rutas con # para que funcione en cualquier hosting sin configurar nada:
//   tusitio.com/         → catálogo
//   tusitio.com/#/admin  → panel de subida
function rutaActual() {
  return window.location.hash.replace(/^#/, "") || "/";
}

export default function App() {
  const [ruta, setRuta] = useState(rutaActual());
  useEffect(() => {
    const cambio = () => setRuta(rutaActual());
    window.addEventListener("hashchange", cambio);
    return () => window.removeEventListener("hashchange", cambio);
  }, []);
  return ruta.startsWith("/admin") ? <Admin /> : <Catalogo />;
}
