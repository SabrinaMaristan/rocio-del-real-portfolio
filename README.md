# Portafolio web

Portafolio web con un **cielo de constelaciones reales**: al acercar el cursor (o el dedo) a una constelación se dibujan sus líneas, aparecen los nombres de sus estrellas más brillantes y su nombre. Al tocar una, la página baja a Proyectos.

Constelaciones: Orión, Escorpio, Pléyades, Cruz del Sur y Can Mayor. Las posiciones y el brillo de las estrellas son reales (catálogo HYG v4.1 y líneas de Stellarium).

## Estructura

```
ro/
├── index.html
├── generar_constelaciones.py     (herramienta solo para tu computadora)
├── README.md
└── assets/
    ├── css/style.css
    └── js/
        ├── main.js
        └── constelaciones-datos.js   (estrellas reales; lo genera el .py)
```

## Ver el sitio en tu computador

- **Doble clic en `index.html`**: funciona.
- **Con un servidor local** (recomendado, es lo más parecido a GitHub Pages). Abre una terminal en esta carpeta y escribe:
  - Windows: `py -m http.server 8000`
  - Mac / Linux: `python3 -m http.server 8000`

  Luego abre <http://localhost:8000> en el navegador.

Necesitas internet para cargar las tipografías de Google Fonts.

## Publicar en GitHub Pages

1. Sube la carpeta al repositorio (por ejemplo `portafolio`).
2. En GitHub: **Settings → Pages**, rama `main`, carpeta `/ (root)`.
3. Tu página queda en `https://TU-USUARIO.github.io/portafolio/ro/`.

Todas las rutas son relativas (`assets/...`), así que funciona dentro de una subcarpeta sin cambiar nada.

## Idiomas

La página detecta el idioma del navegador (español si empieza con «es», inglés en cualquier otro caso) y tiene un botón **EN / ES** en el menú. Recuerda la elección de cada persona.

Los textos en los dos idiomas están en el bloque `TEXTOS` de `assets/js/main.js`. **Edita ahí tus textos**: lo que escribas dentro de `index.html` es solo el respaldo mientras carga la página, y se reemplaza por lo que diga `TEXTOS`.

Para agregar una frase bajo tu nombre: en `index.html`, dentro de `<div class="title">`, agrega `<p data-i18n="frase"></p>` y en `TEXTOS` (en `es` y en `en`) agrega `frase: 'tu texto'`.

## Personalizar

| Quiero cambiar... | Dónde |
| --- | --- |
| Mi nombre | `<h1>` y `<title>` en `index.html` |
| Proyectos, «Sobre mí» y demás textos | Bloque `TEXTOS` en `assets/js/main.js` |
| Mi correo | Enlace `.mail` en `index.html` |
| Colores | Variables de `:root` en `assets/css/style.css` |
| Dónde va cada constelación | Tablas `PLACE_LAND` (pantallas anchas) y `PLACE_PORT` (celular) en `main.js`: `[x, y, tamaño]` |

## El Python (`generar_constelaciones.py`)

**La página no lo necesita para funcionar**: ya trae las estrellas listas en `assets/js/constelaciones-datos.js`. GitHub Pages solo muestra archivos y **no ejecuta Python**, así que el `.py` simplemente se queda en el repositorio como herramienta.

Sirve para cambiar o agregar constelaciones. Se corre en tu computador, dentro de esta carpeta:

- Windows: `py generar_constelaciones.py`
- Mac / Linux: `python3 generar_constelaciones.py`

Necesita internet la primera vez (descarga unos 30 MB y los guarda en la carpeta temporal del sistema) y reescribe `assets/js/constelaciones-datos.js`.

Para **agregar una constelación** (por ejemplo Centauro):

1. En el `.py`, agrega `("Cen", "Centauro")` a la lista `CONSTELACIONES` y corre el script.
2. En `main.js`, agrega `'Centauro'` a `PLACE_LAND` y a `PLACE_PORT` (si falta en alguna tabla, la página no carga).
3. En `TEXTOS` (en `es` y en `en`) agrega `n_Centauro` (su nombre) e `i_Centauro` (la frase corta bajo el nombre).

Las abreviaturas oficiales de las 88 constelaciones están en <https://www.iau.org/public/themes/constellations/>.

## Cómo funciona

- Cada constelación se calculó con una proyección gnomónica: de ascensión recta y declinación a coordenadas planas, con el Norte arriba y el Este a la izquierda (como un mapa del cielo). En el cielo de Uruguay se ve «al revés».
- El tamaño de cada estrella sale de su magnitud real (menor número = más brillante).
- Las estrellitas del fondo son decorativas, no son reales.
- Las Pléyades son un cúmulo.
