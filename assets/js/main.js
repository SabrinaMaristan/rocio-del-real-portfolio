/* main.js — Ro
   Orden de este archivo:
   1) base común  2) textos es/en  3) cambio de idioma  4) la página. */

/* =====================================================================
   1) BASE COMÚN (lienzo, puntero, bucle)
   ===================================================================== */

/* base.js — preparación común a todas las versiones.
   Lo que se declara aquí (W, H, t, ctx, ptr, R, lerp...) lo usan los scripts de cada página. */

const cv = document.getElementById('lienzo');
const ctx = cv.getContext('2d');  // el "pincel"
const hero = document.querySelector('.hero');
const siempre = document.body.hasAttribute('data-siempre');  // true = no pausar al salir de pantalla

// K frena las velocidades si la persona pidió "reducir movimiento" en su sistema.
const K = matchMedia('(prefers-reduced-motion: reduce)').matches ? .4 : 1;

let W;               // ancho en píxeles CSS
let H;               // alto en píxeles CSS
let D;               // densidad de píxeles (retina = 2)
let t = 0;           // reloj: cuenta los cuadros dibujados
let visible = true;
let listo = false;    // true cuando termina de cargar la base: desde ahí size() avisa a la página

// Número al azar entre a y b.
const R = (a, b) => a + Math.random() * (b - a);

// Limita v al rango [lo, hi].
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Interpolación lineal: k = 0 devuelve a, k = 1 devuelve b, k = .1 avanza el 10 % del camino.
// Si la usas cada cuadro con k pequeño, el movimiento se suaviza y parece tener inercia.
const lerp = (a, b, k) => a + (b - a) * k;

// Posición del puntero dentro del canvas (null = fuera).
const ptr =
{
  x: null,
  y: null,
  down: false
};

function size()
{
  D = Math.min(devicePixelRatio || 1, 2);
  W = hero.clientWidth;
  H = hero.clientHeight;

  // El canvas tiene un tamaño interno (píxeles reales) y uno visual (CSS).
  // Si no multiplico por D, en pantallas retina todo se ve borroso.
  cv.width = W * D;
  cv.height = H * D;
  ctx.setTransform(D, 0, 0, D, 0, 0);

  // Si la página define onResize(), la llamo para que recalcule sus medidas.
  // Solo después de la carga inicial: antes, las variables de la página todavía no existen
  // (las funciones se "elevan" al inicio del archivo, pero las variables const no).
  if (listo && typeof onResize === 'function')
  {
    onResize();
  }
}

// El evento da coordenadas de la pantalla; yo necesito las del canvas.
function pos(e)
{
  const b = cv.getBoundingClientRect();
  return [e.clientX - b.left, e.clientY - b.top];
}

const escucha = siempre ? document.documentElement : hero;

escucha.addEventListener('pointermove', e =>
{
  const [x, y] = pos(e);
  ptr.x = x;
  ptr.y = y;
});

escucha.addEventListener('pointerleave', () =>
{
  ptr.x = null;
  ptr.y = null;
});

escucha.addEventListener('pointerdown', e =>
{
  const [x, y] = pos(e);
  ptr.x = x;
  ptr.y = y;
  ptr.down = true;
});

addEventListener('pointerup', () =>
{
  ptr.down = false;
});

addEventListener('pointercancel', () =>
{
  ptr.down = false;
});

addEventListener('resize', size);
size();
listo = true;

// Pauso la animación cuando el hero no se ve (ahorra batería).
if (!siempre)
{
  new IntersectionObserver(e => visible = e[0].isIntersecting).observe(hero);
}

// Bucle principal: llama a draw() unas 60 veces por segundo.
function loop(draw)
{
  function frame()
  {
    requestAnimationFrame(frame);

    if (!visible)
    {
      return;
    }

    t++;
    draw();
  }

  frame();
}

/* =====================================================================
   TEXTOS (español / inglés)
   ===================================================================== */

const TEXTOS =
{
  es:
  {
    nav1: 'proyectos', nav2: 'sobre mí', nav3: 'contacto',
    h_proy: 'Proyectos', h_sobre: 'Sobre mí', h_cont: 'Contacto',
    p1: 'Proyecto uno', p2: 'Proyecto dos', p3: 'Proyecto tres',
    linea: 'Una línea sobre qué es y qué hiciste.',
    sobre: 'Escribe aquí dos o tres frases sobre quién eres y qué te gusta crear.',
    hint: 'Acerca el cursor a una constelación para dibujarla. Toca una para ver los proyectos.',
    n_Orión: 'Orión', n_Escorpio: 'Escorpio', n_Pléyades: 'Pléyades', 'n_Cruz del Sur': 'Cruz del Sur', 'n_Can Mayor': 'Can Mayor',
    i_Orión: 'con las Tres Marías en el cinturón', i_Escorpio: 'con Antares, su corazón rojo', i_Pléyades: 'las Siete Cabrillas',
    'i_Cruz del Sur': 'la guía del hemisferio sur', 'i_Can Mayor': 'donde brilla Sirio'
  },
  en:
  {
    nav1: 'projects', nav2: 'about me', nav3: 'contact',
    h_proy: 'Projects', h_sobre: 'About me', h_cont: 'Contact',
    p1: 'Project one', p2: 'Project two', p3: 'Project three',
    linea: 'One line about what it is and what you did.',
    sobre: 'Write two or three sentences here about who you are and what you like to make.',
    hint: 'Move your cursor close to a constellation to draw it. Tap one to see the projects.',
    n_Orión: 'Orion', n_Escorpio: 'Scorpius', n_Pléyades: 'Pleiades', 'n_Cruz del Sur': 'Southern Cross', 'n_Can Mayor': 'Canis Major',
    i_Orión: 'with the three stars of its belt', i_Escorpio: 'with Antares, its red heart', i_Pléyades: 'the Seven Sisters',
    'i_Cruz del Sur': 'the guide of the southern sky', 'i_Can Mayor': 'where Sirius shines'
  }
};

/* =====================================================================
   CAMBIO DE IDIOMA
   ===================================================================== */

/* =====================================================================
   idioma.js — español / inglés para las páginas del portafolio.

   CÓMO FUNCIONA
   1. Cada página define ANTES un diccionario:  const TEXTOS = { es: {...}, en: {...} };
   2. Los elementos HTML con data-i18n="clave" cambian su texto según el idioma.
   3. Los textos dibujados en el canvas usan tr('clave').
   4. Idioma inicial: el que la persona eligió antes (el navegador lo recuerda) o, si no hay,
      el idioma del navegador: español si empieza con "es", inglés en cualquier otro caso.
   5. El botón ES / EN se crea solo y se agrega al final del menú (<nav>).
   ===================================================================== */

let guardado = null;

try
{
  guardado = localStorage.getItem('idioma');
}
catch (e)
{
  // Si el navegador bloquea el almacenamiento (modo privado, por ejemplo), no recordamos la elección.
}

const delNavegador = (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
let lang = (guardado === 'es' || guardado === 'en') ? guardado : delNavegador;

// Devuelve el texto de "clave" en el idioma actual. Si falta, devuelve la clave misma
// (así un texto olvidado se nota enseguida en la pantalla).
function tr(clave)
{
  const dic = TEXTOS[lang] || {};
  return dic[clave] !== undefined ? dic[clave] : clave;
}

const botonIdioma = document.createElement('button');
botonIdioma.type = 'button';
botonIdioma.className = 'idioma';

function aplicarIdioma()
{
  document.documentElement.lang = lang;

  for (const el of document.querySelectorAll('[data-i18n]'))
  {
    el.textContent = tr(el.dataset.i18n);
  }

  // El botón muestra el idioma AL QUE CAMBIARÍAS.
  botonIdioma.textContent = lang === 'es' ? 'EN' : 'ES';
  botonIdioma.setAttribute('aria-label', lang === 'es' ? 'Switch to English' : 'Cambiar a español');
}

botonIdioma.addEventListener('click', () =>
{
  lang = lang === 'es' ? 'en' : 'es';

  try
  {
    localStorage.setItem('idioma', lang);
  }
  catch (e)
  {
    // Sin almacenamiento: el idioma cambia igual, pero no se recuerda.
  }

  aplicarIdioma();
});

// El estilo del botón va aquí para no tener que tocar el CSS de cada página.
const estiloIdioma = document.createElement('style');
estiloIdioma.textContent =
  '.idioma{align-self:center;font:500 .8rem var(--sans,system-ui,sans-serif);color:inherit;background:none;' +
  'border:1px solid currentColor;border-radius:999px;padding:.15rem .7rem;cursor:pointer;opacity:.85}' +
  '.idioma:hover{color:var(--acento,var(--farol,#ffb454));opacity:1}' +
  '.idioma:focus-visible{outline:2px solid var(--acento,var(--farol,#ffb454));outline-offset:3px}';
document.head.appendChild(estiloIdioma);

document.querySelector('nav').appendChild(botonIdioma);
aplicarIdioma();

/* =====================================================================
   LA PÁGINA
   ===================================================================== */

/* =====================================================================
   CONSTELACIONES REALES
   Datos: catálogo de estrellas HYG v4.1 (posición y brillo reales) y líneas
   oficiales de Stellarium. Se calcularon con generar_constelaciones.py:
   de ascensión recta / declinación a coordenadas planas (proyección gnomónica).

   En SKY, cada constelación tiene su centro en (0, 0) y su borde en ±1,
   con el Norte arriba y el Este a la izquierda, como en un mapa del cielo.
   "mag" es la magnitud: MENOR número = estrella MÁS brillante (Sirio = -1.44).
   ===================================================================== */

// SKY (estrellas y líneas reales) viene de assets/js/constelaciones-datos.js,
// archivo que se carga ANTES que este. Lo genera generar_constelaciones.py.

// Dónde va cada una: [x, y, tamaño relativo]. x e y son porcentajes de la pantalla.
// Hay una tabla para pantallas anchas y otra para verticales (móvil).
const PLACE_LAND =
{
  'Orión': [.14, .36, 1],
  'Escorpio': [.47, .33, 1.15],
  'Pléyades': [.72, .28, .55],
  'Cruz del Sur': [.88, .52, .55],
  'Can Mayor': [.67, .56, .75]
};

const PLACE_PORT =
{
  'Orión': [.27, .28, 1],
  'Escorpio': [.72, .3, 1.15],
  'Pléyades': [.2, .56, .55],
  'Cruz del Sur': [.5, .6, .55],
  'Can Mayor': [.8, .6, .75]
};

const view = { x: 0, y: 0 };   // cursor suavizado
const cons = [];               // constelaciones listas para dibujar
const filler = [];             // estrellitas de fondo (decorativas, no son reales)
let hover = null;

for (const name of Object.keys(SKY))
{
  // show (0 a 1) = cuánto está "despierta" esa constelación: 0 apagada, 1 con líneas y nombres.
  cons.push({ name: name, stars: SKY[name].stars, lines: SKY[name].lines, show: 0, x: 0, y: 0, half: 0 });
}

for (let i = 0; i < 90; i++)
{
  filler.push({ x: R(0, 1), y: R(0, 1), z: R(.2, 1), r: R(.5, 1.3), ph: R(0, 6.28) });
}

function layout()
{
  const land = W >= H;
  const table = land ? PLACE_LAND : PLACE_PORT;

  // Tamaño base: lo que mide (en píxeles) la constelación de tamaño relativo 1.
  const base = land ? Math.min(W * .2, H * .42) : Math.min(W * .4, H * .22);

  for (const c of cons)
  {
    const p = table[c.name];
    c.x = W * p[0];
    c.y = H * p[1];
    c.half = base * p[2] / 2;  // media extensión: de (0,0) al borde (±1)
  }
}

function onResize()
{
  layout();
}

view.x = W / 2;
view.y = H / 2;
layout();

hero.addEventListener('pointerdown', e =>
{
  if (e.target.closest('a, button'))
  {
    return;
  }

  // Al tocar, uso la posición exacta del dedo (la "suavizada" llega con retraso).
  for (const c of cons)
  {
    if (Math.hypot(ptr.x - c.x, ptr.y - c.y) < c.half)
    {
      document.getElementById('proyectos').scrollIntoView({ behavior: 'smooth' });
    }
  }
});

function draw()
{
  // Cursor suavizado (o recorrido automático si no hay cursor: así las constelaciones se despiertan solas).
  const tx = ptr.x !== null ? ptr.x : W * (.5 + .38 * Math.sin(t * .0035 * K));
  const ty = ptr.y !== null ? ptr.y : H * (.4 + .18 * Math.cos(t * .0028 * K));
  view.x = lerp(view.x, tx, .06);
  view.y = lerp(view.y, ty, .06);

  // Fondo
  let g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#07061a');
  g.addColorStop(1, '#241a4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Nebulosas: manchas de luz que se mueven con senos/cosenos desfasados.
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < 3; i++)
  {
    const nx = W * (.25 + .25 * i + .08 * Math.sin(t * .002 * K + i * 2));
    const ny = H * (.45 + .15 * Math.cos(t * .0017 * K + i * 3));
    g = ctx.createRadialGradient(nx, ny, 0, nx, ny, Math.max(W, H) * .35);
    g.addColorStop(0, 'rgba(120,80,220,.16)');
    g.addColorStop(1, 'rgba(120,80,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.globalCompositeOperation = 'source-over';

  // Estrellitas de fondo con PARALLAX: se desplazan en sentido contrario al cursor,
  // proporcional a su profundidad z (las "cercanas" se mueven más).
  for (const s of filler)
  {
    s.x += .00002 * s.z * K;

    if (s.x > 1.02)
    {
      s.x = -.02;
    }

    const tw = .35 + .35 * Math.sin(t * .03 * K + s.ph);  // titileo
    ctx.fillStyle = 'rgba(255,250,235,' + tw + ')';
    ctx.beginPath();
    ctx.arc(s.x * W - (view.x - W / 2) * s.z * .04, s.y * H - (view.y - H / 2) * s.z * .04, s.r, 0, 6.28);
    ctx.fill();
  }

  hover = null;

  // Las constelaciones se mueven con el mismo desplazamiento (z = .6) para no deformarse.
  const offX = -(view.x - W / 2) * .025;
  const offY = -(view.y - H / 2) * .025;

  for (const c of cons)
  {
    const d = Math.hypot(view.x - c.x, view.y - c.y);

    // Cuánto debería despertar según la distancia del cursor a su centro:
    // 1 si está dentro de .6 de su tamaño, y baja linealmente hasta 0 más lejos.
    const target = clamp(1 - (d - c.half * .6) / (c.half * 1.2 + 50), 0, 1);
    c.show = lerp(c.show, target, .06);

    if (d < c.half)
    {
      hover = c;
    }

    // Posición en pantalla de cada estrella: centro + (x, y normalizados) × tamaño.
    const P = c.stars.map(s => ({ x: c.x + s.x * c.half + offX, y: c.y + s.y * c.half + offY }));

    // LÍNEAS con trazo progresivo: la línea i empieza a dibujarse cuando "show" ya cubrió
    // las i anteriores. p va de 0 a 1 y es qué fracción del segmento se ve.
    const n = c.lines.length;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(200,185,255,' + (.85 * c.show) + ')';

    for (let i = 0; i < n; i++)
    {
      const p = clamp(c.show * (n + 1) - i, 0, 1);

      if (p > 0)
      {
        const a = P[c.lines[i][0]];
        const b = P[c.lines[i][1]];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(lerp(a.x, b.x, p), lerp(a.y, b.y, p));
        ctx.stroke();
      }
    }

    // ESTRELLAS: el tamaño sale de la magnitud real (menos mag = más grande).
    for (let i = 0; i < c.stars.length; i++)
    {
      const s = c.stars[i];
      const r = clamp(.9 + (5.2 - s.mag) * .55, .9, 4.6) * (1 + .3 * c.show);
      const tw = .8 + .2 * Math.sin(t * .03 * K + i * 1.7);

      // Las más brillantes (mag < 2.6) tienen halo de luz cuando están despiertas.
      if (s.mag < 2.6 && c.show > .02)
      {
        g = ctx.createRadialGradient(P[i].x, P[i].y, 0, P[i].x, P[i].y, r * 6);
        g.addColorStop(0, 'rgba(255,240,205,' + (.55 * c.show * tw) + ')');
        g.addColorStop(1, 'rgba(255,240,205,0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(P[i].x, P[i].y, r * 6, 0, 6.28);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.fillStyle = 'rgba(255,250,235,' + (tw * (.6 + .4 * c.show)) + ')';
      ctx.beginPath();
      ctx.arc(P[i].x, P[i].y, r, 0, 6.28);
      ctx.fill();

      // Nombre propio de las estrellas más brillantes (aparece cuando la constelación está casi despierta).
      if (s.name && s.mag < 2.1 && c.show > .55)
      {
        ctx.fillStyle = 'rgba(246,237,211,' + ((c.show - .55) / .45 * .85) + ')';
        ctx.font = '12px Figtree, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(s.name, P[i].x + r + 6, P[i].y + 4);
      }
    }

    // Nombre de la constelación, arriba de ella.
    if (c.show > .15)
    {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(246,237,211,' + c.show + ')';
      ctx.font = 'italic 300 22px Fraunces, Georgia, serif';
      ctx.fillText(tr('n_' + c.name), c.x + offX, c.y - c.half - 34);
      ctx.fillStyle = 'rgba(246,237,211,' + (c.show * .7) + ')';
      ctx.font = '13px Figtree, sans-serif';
      ctx.fillText(tr('i_' + c.name), c.x + offX, c.y - c.half - 15);
    }
  }

  cv.style.cursor = hover ? 'pointer' : 'default';
}

loop(draw);
