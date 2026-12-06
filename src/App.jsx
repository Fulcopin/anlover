import { useEffect, useState } from "react";
import Catalogo from "./pages/Catalogo.jsx";
import Admin from "./pages/Admin.jsx";
import Revista from "./pages/Revista.jsx";
import Pdf from "./pages/Pdf.jsx";

// Rutas con # para que funcione en cualquier hosting sin configurar nada:
//   tusitio.com/           → catálogo
//   tusitio.com/#/revista  → catálogo virtual
//   tusitio.com/#/pdf      → catálogo en PDF
//   tusitio.com/#/admin    → panel de subida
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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ruta]);

  if (ruta.startsWith("/admin")) return <Admin />;
  if (ruta.startsWith("/revista")) return <Revista />;
  if (ruta.startsWith("/pdf")) return <Pdf />;
  return <Catalogo />;
}
