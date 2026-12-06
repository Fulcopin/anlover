import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONFIG, sinConfigurar } from "../config.js";
import { listarProductos, subirImagen, urlImagen } from "../lib/cloudinary.js";
import { leerZip, datosDesdeRuta, prepararImagen } from "../lib/zip.js";

const SIMULTANEAS = 3;
let contadorId = 0;

function nuevoItem({ ruta, nombreArchivo, archivo }) {
  return {
    key: ++contadorId,
    ruta,
    nombreArchivo,
    archivo,
    preview: URL.createObjectURL(archivo),
    datos: datosDesdeRuta(ruta),
    estado: "pendiente", // pendiente | subiendo | listo | error
    progreso: 0,
    error: "",
  };
}

function OpcionesCategoria() {
  return (
    <>
      <option value="">Categoría…</option>
      {CONFIG.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
    </>
  );
}

/* ================= puerta ================= */
function Puerta({ onEntrar }) {
  const [clave, setClave] = useState("");
  const [mal, setMal] = useState(false);
  const probar = (e) => {
    e.preventDefault();
    if (clave === CONFIG.claveAdmin) onEntrar();
    else setMal(true);
  };
  return (
    <form className="puerta" onSubmit={probar}>
      <img src="./logo-badge.png" alt={CONFIG.marca} width="120" height="120" />
      <h1>Panel de productos</h1>
      <label htmlFor="clave">Clave</label>
      <input id="clave" type="password" value={clave} autoFocus
        onChange={(e) => { setClave(e.target.value); setMal(false); }} />
      {mal && <p className="error">Clave incorrecta.</p>}
      <button className="btn" type="submit">Entrar</button>
      <a className="volver" href="#/">Volver al catálogo</a>
    </form>
  );
}

export default function Admin() {
  const [dentro, setDentro] = useState(() => {
    try { return sessionStorage.getItem("anlover-admin") === "1"; } catch { return false; }
  });
  const entrar = () => {
    try { sessionStorage.setItem("anlover-admin", "1"); } catch { /* sin storage */ }
    setDentro(true);
  };
  return dentro ? <Panel /> : <Puerta onEntrar={entrar} />;
}

/* ================= panel con las dos opciones ================= */
function Panel() {
  const [modo, setModo] = useState("masiva"); // masiva | una
  const [publicados, setPublicados] = useState([]);
  const [errorLista, setErrorLista] = useState("");

  const cargarPublicados = useCallback(() => {
    if (sinConfigurar()) return;
    listarProductos({ sinCache: true })
      .then((ps) => { setPublicados(ps); setErrorLista(""); })
      .catch(() => setErrorLista("No se pudo leer lo publicado. Revisa el cloud name y el permiso Resource list."));
  }, []);
  useEffect(cargarPublicados, [cargarPublicados]);

  // después de subir, Cloudinary tarda unos segundos en incluir la foto en la lista
  const alSubir = useCallback(() => setTimeout(cargarPublicados, 2500), [cargarPublicados]);

  const yaPublicados = useMemo(
    () => new Set(publicados.map((p) => p.archivo).filter(Boolean)),
    [publicados]
  );

  return (
    <div className="admin">
      <header className="admin-cab">
        <img src="./logo-badge.png" alt="" width="52" height="52" />
        <div>
          <h1>Subir productos</h1>
          <p>Las fotos se publican en tu Cloudinary y aparecen solas en el catálogo.</p>
        </div>
        <a className="volver" href="#/">Ver catálogo</a>
      </header>

      {sinConfigurar() && (
        <p className="aviso-admin" role="alert">
          Antes de subir, escribe tu cloud name de Cloudinary en <code>config.json</code> (campo "cloud").
        </p>
      )}

      <div className="modos" role="tablist" aria-label="Forma de subir">
        <button role="tab" aria-selected={modo === "masiva"} onClick={() => setModo("masiva")}>
          <b>Carga masiva</b>
          <span>Un .zip con muchas fotos</span>
        </button>
        <button role="tab" aria-selected={modo === "una"} onClick={() => setModo("una")}>
          <b>Un producto</b>
          <span>Una foto con sus datos</span>
        </button>
      </div>

      {/* se mantienen montadas para no perder lo que ya estaba cargado al cambiar de pestaña */}
      <div hidden={modo !== "masiva"}><CargaMasiva yaPublicados={yaPublicados} onSubido={alSubir} /></div>
      <div hidden={modo !== "una"}><UnProducto onSubido={alSubir} /></div>

      <section className="publicados">
        <div className="publicados-cab">
          <h2>Ya en el catálogo <span>({publicados.length})</span></h2>
          <button className="btn claro" onClick={cargarPublicados}>Actualizar</button>
        </div>
        {errorLista && <p className="fila-mal">{errorLista}</p>}
        <p className="gris">Para borrar o cambiar un precio, entra a tu Media Library en Cloudinary.</p>
        <div className="mini">
          {publicados.map((p) => (
            <figure key={p.public_id}>
              <img src={urlImagen(p, 180)} alt="" loading="lazy" />
              <figcaption><b>{p.codigo}</b> {p.nombre}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ================= opción 1: carga masiva ================= */
function CargaMasiva({ yaPublicados, onSubido }) {
  const [items, setItems] = useState([]);
  const [leyendo, setLeyendo] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [aviso, setAviso] = useState("");
  const [sobre, setSobre] = useState(false);
  const [lote, setLote] = useState({ categoria: "", precio: "", soloVacias: true });
  const [incluirRepetidas, setIncluirRepetidas] = useState(false);
  const input = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.preview)), []);

  async function recibir(lista) {
    setAviso("");
    const nuevos = [];
    for (const f of Array.from(lista)) {
      const esZip = f.type.includes("zip") || /\.zip$/i.test(f.name);
      if (esZip) {
        try {
          setLeyendo(`Abriendo ${f.name}…`);
          const fotos = await leerZip(f, (n, total) => setLeyendo(`Abriendo ${f.name}: ${n} de ${total}`));
          if (!fotos.length) setAviso(`${f.name} no tiene fotos JPG, PNG o WEBP.`);
          nuevos.push(...fotos.map(nuevoItem));
        } catch {
          setAviso(`No se pudo abrir ${f.name}. Asegúrate de que sea un .zip válido.`);
        }
      } else if (f.type.startsWith("image/")) {
        nuevos.push(nuevoItem({ ruta: f.name, nombreArchivo: f.name, archivo: f }));
      }
    }
    setLeyendo("");
    setItems((a) => [...a, ...nuevos]);
  }

  const cambiar = (key, campo, valor) =>
    setItems((a) => a.map((i) => (i.key === key ? { ...i, datos: { ...i.datos, [campo]: valor } } : i)));
  const actualizar = (key, cambios) =>
    setItems((a) => a.map((i) => (i.key === key ? { ...i, ...cambios } : i)));
  const quitar = (key) =>
    setItems((a) => {
      const it = a.find((i) => i.key === key);
      if (it) URL.revokeObjectURL(it.preview);
      return a.filter((i) => i.key !== key);
    });
  const limpiar = () => {
    items.forEach((i) => URL.revokeObjectURL(i.preview));
    setItems([]);
    setAviso("");
  };
  const aplicarLote = () =>
    setItems((a) =>
      a.map((i) => {
        if (i.estado === "listo") return i;
        const d = { ...i.datos };
        if (lote.categoria && (!lote.soloVacias || !d.categoria)) d.categoria = lote.categoria;
        if (lote.precio && (!lote.soloVacias || !d.precio)) d.precio = lote.precio;
        return { ...i, datos: d };
      })
    );

  const esRepetida = (i) => yaPublicados.has(i.nombreArchivo);
  const porSubir = items.filter((i) => i.estado !== "listo" && (incluirRepetidas || !esRepetida(i)));
  const sinCategoria = porSubir.filter((i) => !i.datos.categoria).length;
  const listos = items.filter((i) => i.estado === "listo").length;
  const conError = items.filter((i) => i.estado === "error").length;
  const repetidas = items.filter((i) => i.estado !== "listo" && esRepetida(i)).length;

  async function subirTodo() {
    if (sinConfigurar()) {
      setAviso("Falta el cloud name en config.json. Sin eso las fotos no tienen a dónde subir.");
      return;
    }
    setAviso("");
    setSubiendo(true);
    const cola = [...porSubir];
    let ok = 0, fallos = 0;

    async function trabajador() {
      while (cola.length) {
        const it = cola.shift();
        actualizar(it.key, { estado: "subiendo", progreso: 0, error: "" });
        try {
          const archivo = await prepararImagen(it.archivo);
          await subirImagen(
            { archivo, nombreArchivo: it.nombreArchivo, datos: it.datos },
            (p) => actualizar(it.key, { progreso: p })
          );
          actualizar(it.key, { estado: "listo", progreso: 100 });
          ok++;
        } catch (e) {
          actualizar(it.key, { estado: "error", error: e.message });
          fallos++;
        }
      }
    }
    await Promise.all(Array.from({ length: SIMULTANEAS }, trabajador));
    setSubiendo(false);
    setAviso(
      fallos
        ? `Publicadas ${ok}. Fallaron ${fallos}: revisa el mensaje en rojo y toca “Subir” de nuevo para reintentar solo esas.`
        : `Listo: ${ok} foto(s) publicadas. Aparecen en el catálogo en menos de un minuto.`
    );
    onSubido();
  }

  const totalProgreso = porSubir.length || subiendo
    ? Math.round(items.reduce((s, i) => s + (i.estado === "listo" ? 100 : i.progreso), 0) / Math.max(items.length, 1))
    : 0;

  return (
    <>
      <div
        className={"zona" + (sobre ? " sobre" : "")}
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => { e.preventDefault(); setSobre(false); recibir(e.dataTransfer.files); }}
      >
        <p className="zona-t">{leyendo || "Arrastra aquí tu .zip"}</p>
        <p className="zona-s">o toca para elegirlo. También puedes seleccionar varias fotos a la vez.</p>
      </div>
      <input ref={input} type="file" hidden multiple accept=".zip,application/zip,image/*"
        onChange={(e) => { recibir(e.target.files); e.target.value = ""; }} />

      <details className="ayuda">
        <summary>¿Cómo se llenan solos el nombre y la categoría?</summary>
        <p>Si dentro del zip hay carpetas con el nombre de la categoría (<code>Collares/</code>, <code>Aretes/</code>, <code>Tobilleras/</code>…), cada foto toma la categoría de su carpeta.</p>
        <p>Si el archivo se llama <code>CO-01__Collar-doble.jpg</code>, toma la categoría por las letras (CO = Collares), el orden por el número y el nombre por el resto.</p>
        <p>Las fotos sin carpeta ni código se publican igual, en la sección “Otros”, a menos que les pongas categoría antes de subir.</p>
      </details>

      {items.length > 0 && (
        <>
          <div className="acciones arriba">
            <button className="btn" onClick={subirTodo} disabled={subiendo || porSubir.length === 0}>
              {subiendo ? `Subiendo… ${totalProgreso}%` : `Subir todo (${porSubir.length})`}
            </button>
            <span className="resumen">
              {items.length} fotos · {listos} publicadas
              {conError > 0 && ` · ${conError} con error`}
              {sinCategoria > 0 && ` · ${sinCategoria} irán a “Otros”`}
            </span>
          </div>

          <div className="lote">
            <span className="lote-t">Aplicar a todas</span>
            <select value={lote.categoria} aria-label="Categoría para todas"
              onChange={(e) => setLote({ ...lote, categoria: e.target.value })}>
              <OpcionesCategoria />
            </select>
            <input type="text" inputMode="decimal" placeholder="Precio" value={lote.precio}
              aria-label="Precio para todas" onChange={(e) => setLote({ ...lote, precio: e.target.value })} />
            <label className="check">
              <input type="checkbox" checked={lote.soloVacias}
                onChange={(e) => setLote({ ...lote, soloVacias: e.target.checked })} />
              Solo donde está vacío
            </label>
            <button className="btn claro" onClick={aplicarLote}>Aplicar</button>
          </div>

          {repetidas > 0 && (
            <label className="check repetidas">
              <input type="checkbox" checked={incluirRepetidas}
                onChange={(e) => setIncluirRepetidas(e.target.checked)} />
              {repetidas} foto(s) ya están publicadas con el mismo nombre de archivo y se van a saltar.
              Marca aquí para subirlas otra vez.
            </label>
          )}

          <ul className="filas">
            {items.map((it) => {
              const rep = esRepetida(it) && it.estado !== "listo";
              const bloqueado = it.estado === "listo" || subiendo;
              return (
                <li key={it.key} className={`fila ${it.estado}${rep && !incluirRepetidas ? " saltada" : ""}`}>
                  <img src={it.preview} alt="" />
                  <div className="fila-campos">
                    <input value={it.datos.nombre} placeholder="Nombre del producto" aria-label="Nombre"
                      disabled={bloqueado} onChange={(e) => cambiar(it.key, "nombre", e.target.value)} />
                    <select value={it.datos.categoria} aria-label="Categoría" disabled={bloqueado}
                      className={!it.datos.categoria ? "falta" : ""}
                      onChange={(e) => cambiar(it.key, "categoria", e.target.value)}>
                      <OpcionesCategoria />
                    </select>
                    <input value={it.datos.precio} placeholder="Precio" inputMode="decimal" aria-label="Precio"
                      disabled={bloqueado} onChange={(e) => cambiar(it.key, "precio", e.target.value)} />
                    <span className="fila-archivo" title={it.ruta}>{it.ruta}</span>
                    {it.estado === "subiendo" && (
                      <span className="barra-prog"><span style={{ width: `${it.progreso}%` }} /></span>
                    )}
                    {it.estado === "listo" && <span className="fila-ok">Publicada</span>}
                    {it.estado === "error" && <span className="fila-mal">{it.error}</span>}
                    {rep && !incluirRepetidas && <span className="fila-rep">Ya publicada, se salta</span>}
                  </div>
                  {it.estado !== "subiendo" && (
                    <button className="fila-quitar" onClick={() => quitar(it.key)}
                      aria-label={`Quitar ${it.nombreArchivo}`} disabled={subiendo}>✕</button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="acciones">
            <button className="btn" onClick={subirTodo} disabled={subiendo || porSubir.length === 0}>
              {subiendo ? `Subiendo… ${totalProgreso}%` : `Subir todo (${porSubir.length})`}
            </button>
            <button className="btn claro" onClick={limpiar} disabled={subiendo}>Vaciar lista</button>
          </div>
        </>
      )}

      {aviso && <p className="aviso-admin" role="status">{aviso}</p>}
    </>
  );
}

/* ================= opción 2: un producto ================= */
const VACIO = { nombre: "", categoria: "", precio: "" };

function UnProducto({ onSubido }) {
  const [foto, setFoto] = useState(null);      // File
  const [preview, setPreview] = useState("");
  const [datos, setDatos] = useState(VACIO);
  const [estado, setEstado] = useState("");    // "" | subiendo | listo | error
  const [progreso, setProgreso] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const [recientes, setRecientes] = useState([]);
  const input = useRef(null);
  const nombreRef = useRef(null);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function elegir(f) {
    if (!f || !f.type.startsWith("image/")) {
      setMensaje("Elige una foto JPG, PNG o WEBP.");
      return;
    }
    setFoto(f);
    setPreview(URL.createObjectURL(f));
    setEstado("");
    setMensaje("");
    // si el archivo tiene un nombre útil, lo propone
    const d = datosDesdeRuta(f.name);
    setDatos((a) => ({
      nombre: a.nombre || d.nombre,
      categoria: a.categoria || d.categoria,
      precio: a.precio,
    }));
    setTimeout(() => nombreRef.current?.focus(), 0);
  }

  const faltan = [
    !foto && "la foto",
    !datos.nombre.trim() && "el nombre",
    !datos.categoria && "la categoría",
  ].filter(Boolean);

  async function publicar(e) {
    e.preventDefault();
    if (sinConfigurar()) {
      setMensaje("Falta el cloud name en config.json. Sin eso la foto no tiene a dónde subir.");
      return;
    }
    if (faltan.length) {
      setMensaje(`Falta ${faltan.join(", ")}.`);
      return;
    }
    setEstado("subiendo");
    setProgreso(0);
    setMensaje("");
    try {
      const archivo = await prepararImagen(foto);
      await subirImagen({ archivo, nombreArchivo: foto.name, datos }, setProgreso);
      setRecientes((r) => [{ preview, ...datos, key: Date.now() }, ...r].slice(0, 6));
      setEstado("listo");
      setMensaje(`“${datos.nombre}” publicado. Ya puedes cargar el siguiente.`);
      // deja la categoría puesta: lo normal es cargar varias del mismo tipo seguidas
      setFoto(null);
      setPreview("");
      setDatos((d) => ({ ...VACIO, categoria: d.categoria }));
      onSubido();
    } catch (err) {
      setEstado("error");
      setMensaje(`No se pudo publicar: ${err.message}. Revisa la conexión y toca “Publicar” otra vez.`);
    }
  }

  return (
    <form className="uno" onSubmit={publicar}>
      <button
        type="button"
        className={"uno-foto" + (preview ? " con" : "")}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); elegir(e.dataTransfer.files[0]); }}
        aria-label={preview ? "Cambiar foto" : "Elegir foto"}
      >
        {preview ? (
          <>
            <img src={preview} alt="Vista previa" />
            <span className="uno-cambiar">Cambiar foto</span>
          </>
        ) : (
          <span>
            <b>Toca para elegir la foto</b>
            En el celular puedes tomarla con la cámara
          </span>
        )}
      </button>
      <input ref={input} type="file" hidden accept="image/*"
        onChange={(e) => { elegir(e.target.files[0]); e.target.value = ""; }} />

      <div className="uno-campos">
        <label>
          Nombre del producto
          <input ref={nombreRef} value={datos.nombre} placeholder="Ej. Collar doble con corazón"
            disabled={estado === "subiendo"}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} />
        </label>
        <label>
          Categoría
          <select value={datos.categoria} disabled={estado === "subiendo"}
            onChange={(e) => setDatos({ ...datos, categoria: e.target.value })}>
            <OpcionesCategoria />
          </select>
        </label>
        <label>
          Precio <small>(opcional)</small>
          <input value={datos.precio} placeholder="Ej. 12.50" inputMode="decimal"
            disabled={estado === "subiendo"}
            onChange={(e) => setDatos({ ...datos, precio: e.target.value })} />
        </label>

        {estado === "subiendo" && (
          <span className="barra-prog grande"><span style={{ width: `${progreso}%` }} /></span>
        )}

        <button className="btn" type="submit" disabled={estado === "subiendo"}>
          {estado === "subiendo" ? `Publicando… ${progreso}%` : "Publicar producto"}
        </button>

        {mensaje && (
          <p className={estado === "listo" ? "fila-ok" : "fila-mal"} role="status">{mensaje}</p>
        )}
      </div>

      {recientes.length > 0 && (
        <div className="uno-recientes">
          <p className="gris">Publicados en esta sesión</p>
          <div className="mini">
            {recientes.map((r) => (
              <figure key={r.key}>
                <img src={r.preview} alt="" />
                <figcaption>{r.nombre}{r.precio && ` · ${CONFIG.moneda}${r.precio}`}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
