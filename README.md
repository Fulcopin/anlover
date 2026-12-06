# AnLover · Catálogo

Tienda y catálogo digital de AnLover: piezas en acero dorado, nácar y color.
Incluye tienda, **catálogo virtual** tipo revista, **catálogo en PDF** y panel para subir fotos.

![AnLover](public/og.png)

## Importante: cómo verla

**No abras `index.html` haciendo doble clic.** Ese archivo es la fuente del proyecto y
el navegador no puede ejecutarlo así; por eso se ve vacío o sin productos.

### Opción 1 · La más fácil (sin instalar nada)

Arrastra la carpeta **`listo-para-subir`** a [app.netlify.com/drop](https://app.netlify.com/drop).
Netlify te da un enlace al instante. Esa carpeta ya está compilada.

### Opción 2 · En tu computadora (Windows)

Haz doble clic en **`ABRIR-TIENDA.bat`**. Instala lo necesario la primera vez y abre
la tienda en `http://localhost:5173`.

También puedes hacerlo a mano:

```bash
npm install
npm run dev
```

### Opción 3 · Netlify conectado a GitHub

El archivo `netlify.toml` ya tiene la configuración. En Netlify elige el repositorio
y deja que compile con `npm run build`; publica la carpeta `dist`.

## Catálogo virtual y PDF

- **Tienda:** `tusitio.com/`
- **Catálogo virtual:** `tusitio.com/#/revista`
- **Catálogo en PDF:** `tusitio.com/#/pdf`
- **Panel de productos:** `tusitio.com/#/admin`

La revista virtual y el PDF se arman con **todas las piezas publicadas** en Cloudinary,
no solo con las que estén filtradas en la tienda. El PDF se genera en el navegador,
incluye portada, índice, una ficha por producto, contraportada y código QR de WhatsApp.

## Si no se ven los productos

1. Toca **Actualizar** en la tienda. Cloudinary tarda hasta un minuto en actualizar la lista.
2. Abre directamente la lista de Cloudinary:
   `https://res.cloudinary.com/dpczd4ufe/image/list/anlover.json`
   - Si ahí aparecen tus fotos, la tienda debería mostrarlas.
   - Si responde **401**, entra a Cloudinary › Settings › Security y desmarca **Resource list**.
3. Revisa que `config.json` tenga el mismo `cloud` y `tag` de tu cuenta.
4. Si Cloudinary no responde, la tienda muestra una **copia de respaldo** con las últimas
   piezas guardadas y un aviso. En cuanto vuelve la conexión, toca **Actualizar**.

## Panel y datos

- La clave del panel está en `public/config.json` (y en `listo-para-subir/config.json`).
  **Cámbiala**: hoy es `cambiala123`.
- Los productos, precios y categorías se editan en Cloudinary (Media Library › contexto
  `nombre`, `precio`, `categoria`).
- Si agregas una categoría, hazlo en `public/config.json`.

## Estructura rápida

```
src/pages/Catalogo.jsx      tienda
src/pages/Revista.jsx       catálogo virtual
src/pages/Pdf.jsx           catálogo en PDF
src/pages/Admin.jsx         panel de subida
src/lib/revistaPDF.js       generador del PDF
src/lib/revistaVirtual.js   páginas de la revista
src/lib/productos.js        carga, caché y respaldo
public/config.json          datos de la tienda
```

Para la guía completa de Cloudinary, zips y publicación, mira **[LEEME.md](LEEME.md)**.
