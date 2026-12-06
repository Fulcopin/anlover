# AnLover · Catálogo en React

> **Para ver la tienda no abras `index.html` con doble clic.** Usa la carpeta
> `listo-para-subir` en Netlify, o ejecuta `npm run dev` (en Windows también puedes
> hacer doble clic en `ABRIR-TIENDA.bat`). Mira la guía rápida en [README.md](README.md).

Catálogo web con panel para subir fotos en lote. Las fotos y sus datos (nombre, precio, categoría)
viven en Cloudinary, así que no necesitas servidor ni base de datos.

- **Catálogo:** `tusitio.com/`
- **Catálogo virtual:** `tusitio.com/#/revista`
- **Catálogo en PDF:** `tusitio.com/#/pdf`
- **Panel de subida:** `tusitio.com/#/admin`

El panel tiene dos formas de subir:

- **Carga masiva:** arrastras un `.zip` y todo lo que tenga dentro se sube de una vez, de tres en
  tres, con barra de progreso. Antes de subir puedes revisar nombres, precios y categorías.
- **Un producto:** eliges una foto (en el celular, también con la cámara), escribes nombre,
  categoría y precio, y tocas **Publicar producto**. El formulario queda listo para el siguiente
  con la misma categoría, así cargas varios seguidos rápido.

Todo lo que subes aparece en el catálogo en menos de un minuto.

---

## 1. Preparar Cloudinary (una sola vez)

1. Crea tu cuenta en cloudinary.com. En el **Dashboard** copia tu **Cloud name**.
2. `Settings › Upload › Upload presets › Add upload preset`
   - **Signing mode:** Unsigned
   - **Preset name:** `anlover_unsigned`
   - Guarda.
3. `Settings › Security › Restricted media types`: desmarca **Resource list** y **Uploaded**.
   Sin eso el catálogo sale vacío y las subidas fallan.

### La carpeta de la tienda

No hace falta crearla a mano: la primera foto que subas crea la carpeta `anlover` sola. Si la
quieres ver antes, entra a la Media Library y crea una carpeta con ese nombre.

Si tu cuenta dice **Dynamic folders** en el Dashboard (es el caso de AnLover), deja
`"modoCarpetas": "dinamico"` en `config.json`. En ese modo la carpeta se manda como `asset_folder`,
que es lo correcto; con `folder` las fotos quedarían con una ruta rara en su dirección.

Si prefieres que la carpeta quede fijada del lado de Cloudinary, en el upload preset
`anlover_unsigned` hay un campo **Asset folder**: escribe ahí `anlover` y guarda. Funciona igual.

### Nunca pongas el API Secret aquí

El catálogo solo necesita el **cloud name** y el nombre del **preset sin firma**, y ambos son
públicos por diseño. El **API Key** y sobre todo el **API Secret** no van en ningún archivo de este
proyecto: con el secret cualquiera puede borrar o subir lo que quiera en tu cuenta. Si alguna vez
se te escapa en un chat, un correo o una captura, ve a `Settings › Access Keys`, genera una clave
nueva y deshabilita la anterior.

## 2. Poner tus datos en `config.json`

Abre `config.json` con cualquier editor de texto (el Bloc de notas sirve) y cambia:

| Campo | Qué poner |
|---|---|
| `cloud` | tu Cloud name del paso 1 — ya está puesto: `dpczd4ufe` |
| `claveAdmin` | una clave tuya para entrar al panel — **cámbiala**, hoy dice `cambiala123` |
| `carpeta` | carpeta de Cloudinary donde se guardan las fotos (`anlover`) |
| `modoCarpetas` | `dinamico` o `fijo`, según diga "Folder mode" en tu Dashboard |

El WhatsApp (`593962562478`), la marca y las categorías ya están puestos. Cuida las comillas y
las comas: si se borra una, la página no carga la configuración.

## 3. Publicar la página

### Opción fácil, sin programar

Usa la carpeta **`listo-para-subir`**:

1. Edita el `config.json` que está dentro (paso 2).
2. Entra a **app.netlify.com/drop** y arrastra la carpeta completa. Te da un link al instante.
   También sirve subir esa carpeta a tu hosting (cPanel, Hostinger…) dentro de `public_html`.

Para cambiar algo después (la clave, una categoría) solo editas `config.json` y lo vuelves a subir.
No hay que compilar nada.

### Opción para programar

Necesitas Node.js 18 o superior.

```bash
npm install
npm run dev        # abre http://localhost:5173 para probar
npm run build      # genera la carpeta dist/ lista para publicar
```

La configuración está en `public/config.json`. El código:

```
src/
  config.js            valores por defecto y carga de config.json
  lib/cloudinary.js    leer la lista, armar URLs, subir con progreso
  lib/zip.js           abrir el .zip, leer nombres y carpetas, reducir fotos pesadas
  lib/pedido.js        la lista "Mi pedido" de cada clienta
  pages/Catalogo.jsx   la página pública
  pages/Admin.jsx      el panel de subida
  components/Visor.jsx visor de fotos y panel de pedido por WhatsApp
```

## 4. Primera carga: las 64 fotos

Entra a `tusitio.com/#/admin`, pon tu clave y arrastra **`fotos-anlover.zip`**. Las 64 fotos
entran con su categoría y nombre ya puestos. Solo te falta el precio:

- Uno por uno en cada fila, o
- En **Aplicar a todas**: elige una categoría y un precio para ponérselo a todas las de esa
  categoría de una vez.

Toca **Subir todo (64)**.

Las fotos que no tengan categoría no bloquean la subida: se publican igual en una sección
“Otros” del catálogo. El resumen te avisa cuántas van a quedar ahí, por si prefieres asignarles
categoría antes.

## Subir un producto suelto

En el panel, elige la pestaña **Un producto**. Toca el recuadro para elegir la foto, llena nombre y
categoría (el precio es opcional) y toca **Publicar producto**. Abajo verás los que publicaste en
esa sesión.

## 5. Cómo armar un zip nuevo

El panel entiende dos formas de organizar las fotos, y puedes mezclarlas.

**Por carpetas** (la más cómoda desde el celular o la compu):

```
nuevos.zip
├── Collares/
│   ├── IMG_2031.jpg
│   └── Collar corazón dorado.jpg
├── Aretes/
│   └── argollas grandes.jpg
└── Tobilleras/
    └── ...
```

Cada foto toma la categoría de su carpeta. Si el archivo tiene un nombre descriptivo, se usa como
nombre del producto; si es un nombre de cámara como `IMG_2031`, queda vacío para que lo escribas.

**Por nombre de archivo:** `CO-01__Collar-doble.jpg` → Collares, orden 01, "Collar doble".
Las letras son el prefijo de cada categoría (CO, PU, TO, AR, TR, MO).

Si subes un zip con fotos que ya estaban publicadas (mismo nombre de archivo), el panel te avisa
y las salta para no duplicarlas.

## 6. Agregar una categoría nueva

En `config.json`, dentro de `"categorias"`, copia una categoría y cambia sus datos. Por ejemplo:

```json
{ "id": "anillos", "nombre": "Anillos", "prefijo": "AN", "alias": ["anillo"], "bajada": "Anillos ajustables en acero dorado." }
```

`alias` son otros nombres de carpeta que también caen en esa categoría.

## 7. Cambiar un precio o borrar un producto

Desde la **Media Library** de Cloudinary: abre la foto, busca sus metadatos (context) y edita
`precio`, `nombre` o `categoria`. Para quitarla del catálogo, bórrala ahí.

---

## Lo que debes saber

**La clave del panel es de cortesía.** Evita que una clienta entre al panel por casualidad, pero
está en `config.json`, que cualquiera puede abrir escribiendo `tusitio.com/config.json`. Lo mismo
pasa con el preset sin firma: quien lo encuentre podría subir imágenes a tu Cloudinary. Para una
tienda pequeña el riesgo es bajo. Si algún día aparecen fotos extrañas en tu Media Library, borra
el preset, crea otro con nombre distinto y actualiza `config.json`. La protección real requiere un
pequeño servidor que firme las subidas.

**La lista tarda hasta un minuto en actualizarse** porque Cloudinary la guarda en caché.

**Fotos pesadas:** las de más de 2000 px o más de 3 MB se reducen en tu navegador antes de subir.
Se ven igual de nítidas en el catálogo y suben mucho más rápido con datos móviles.

**Si el catálogo dice que no pudo leer Cloudinary:** casi siempre es **Resource list** marcado
(paso 1.3) o una letra mal en `cloud`. Para comprobarlo abre
`https://res.cloudinary.com/TU_CLOUD_NAME/image/list/anlover.json`: si ves texto con tus fotos, el
problema está en `config.json`.
