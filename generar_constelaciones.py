"""
generar_constelaciones.py

Genera los datos REALES de las constelaciones que usa la página y los guarda en
    assets/js/constelaciones-datos.js

NO hace falta correrlo para que la página funcione: ese archivo ya viene generado.
Sirve solo si quieres cambiar o agregar constelaciones (edita la lista CONSTELACIONES).

GitHub Pages solo muestra archivos: no ejecuta Python. Este script se queda en el
repositorio como herramienta y se corre en TU computador.

Uso (en la carpeta donde está este archivo):
    Windows:      py generar_constelaciones.py      (o:  python generar_constelaciones.py)
    Mac / Linux:  python3 generar_constelaciones.py

Necesita internet la primera vez (descarga ~30 MB y los guarda en la carpeta temporal del sistema).

Fuentes:
  - Catálogo de estrellas HYG v4.1: posición (RA/Dec) y brillo reales.
  - Líneas de constelaciones de Stellarium (cultura "modern"), en números HIP.
"""

import csv
import json
import math
import os
import sys
import tempfile
import urllib.request

HYG_URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/master/hyg/CURRENT/hygdata_v41.csv"
STEL_URL = "https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern/index.json"

# Las rutas salen de la ubicación de ESTE archivo, así funcionan igual en Windows, Mac y Linux.
CARPETA = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(CARPETA, "assets", "js", "constelaciones-datos.js")
CACHE = os.path.join(tempfile.gettempdir(), "portafolio_astronomia")

# (abreviatura oficial IAU, nombre que se muestra). Puedes agregar más, por ejemplo ("Cen", "Centauro").
CONSTELACIONES = [
    ("Ori", "Orión"),
    ("Sco", "Escorpio"),
    ("CMa", "Can Mayor"),
    ("Cru", "Cruz del Sur"),
]


def bajar(url, nombre):
    """Descarga el archivo una sola vez y lo guarda en la carpeta temporal."""
    os.makedirs(CACHE, exist_ok=True)
    ruta = os.path.join(CACHE, nombre)

    if not os.path.exists(ruta):
        print("Descargando " + nombre + " ...")
        parcial = ruta + ".parcial"

        try:
            urllib.request.urlretrieve(url, parcial)
            os.replace(parcial, ruta)   # solo queda guardado si la descarga terminó completa
        except Exception as error:
            sys.exit("No pude descargar " + nombre + ". Revisa tu conexion a internet.\nDetalle: " + str(error))

    return ruta


def cargar_catalogo():
    estrellas = {}
    cercanas_pleyades = []

    with open(bajar(HYG_URL, "hyg_v41.csv"), newline="", encoding="utf-8") as f:
        for fila in csv.DictReader(f):
            if not fila["hip"]:
                continue

            hip = int(float(fila["hip"]))
            ra = float(fila["ra"]) * 15 * math.pi / 180   # RA viene en horas -> radianes (1 h = 15 grados)
            dec = float(fila["dec"]) * math.pi / 180      # Dec viene en grados -> radianes
            mag = float(fila["mag"])

            estrellas[hip] = {"hip": hip, "ra": ra, "dec": dec, "mag": mag, "name": fila["proper"]}

            # Pleyades: centro aprox. RA 3h47m (56.87 grados), Dec +24.1 grados.
            # Tomo las visibles a simple vista dentro de 1.4 grados del centro.
            dra = (ra - 56.87 * math.pi / 180) * math.cos(dec)
            ddec = dec - 24.1 * math.pi / 180

            if math.hypot(dra, ddec) < 1.4 * math.pi / 180 and mag < 5.8:
                cercanas_pleyades.append(hip)

    return estrellas, cercanas_pleyades


def cargar_lineas():
    with open(bajar(STEL_URL, "stellarium_modern.json"), encoding="utf-8") as f:
        stel = json.load(f)

    return {c["id"].split()[-1]: c["lines"] for c in stel["constellations"]}


def proyectar(estrellas, hips, tramos):
    """Esfera celeste (RA, Dec) -> plano de pantalla, con proyeccion gnomonica centrada en la constelacion."""
    sx = sy = sz = 0

    for h in hips:
        e = estrellas[h]
        sx += math.cos(e["dec"]) * math.cos(e["ra"])
        sy += math.cos(e["dec"]) * math.sin(e["ra"])
        sz += math.sin(e["dec"])

    ra0 = math.atan2(sy, sx)
    dec0 = math.atan2(sz, math.hypot(sx, sy))
    puntos = []

    for h in hips:
        e = estrellas[h]
        dra = e["ra"] - ra0
        cosc = math.sin(dec0) * math.sin(e["dec"]) + math.cos(dec0) * math.cos(e["dec"]) * math.cos(dra)
        x = math.cos(e["dec"]) * math.sin(dra) / cosc
        y = (math.cos(dec0) * math.sin(e["dec"]) - math.sin(dec0) * math.cos(e["dec"]) * math.cos(dra)) / cosc

        # El ESTE queda a la izquierda al mirar el cielo: invierto x.
        # En pantalla y crece hacia abajo y el NORTE va arriba: invierto y.
        puntos.append([-x, -y])

    ext = max(max(abs(p[0]), abs(p[1])) for p in puntos)   # normalizo: la estrella mas lejana queda en 1
    indice = {h: i for i, h in enumerate(hips)}

    return {
        "stars": [
            {
                "x": round(p[0] / ext, 3),
                "y": round(p[1] / ext, 3),
                "mag": round(estrellas[h]["mag"], 2),
                "name": estrellas[h]["name"],
            }
            for h, p in zip(hips, puntos)
        ],
        "lines": [[indice[a], indice[b]] for a, b in tramos],
    }


def tramos_de(polilineas):
    """Cada polilinea [a, b, c] pasa a pares (a,b), (b,c), sin repetir."""
    vistos = set()
    salida = []

    for poli in polilineas:
        for a, b in zip(poli, poli[1:]):
            clave = tuple(sorted((a, b)))

            if clave not in vistos:
                vistos.add(clave)
                salida.append((a, b))

    return salida


def arbol_minimo(estrellas, hips):
    """Pleyades es un cumulo, no una constelacion con lineas oficiales: conecto cada estrella con su vecina mas cercana."""
    def dist(a, b):
        ea, eb = estrellas[a], estrellas[b]
        return math.hypot((ea["ra"] - eb["ra"]) * math.cos(ea["dec"]), ea["dec"] - eb["dec"])

    dentro = [hips[0]]
    fuera = list(hips[1:])
    tramos = []

    while fuera:
        a, b = min(((x, y) for x in dentro for y in fuera), key=lambda par: dist(*par))
        tramos.append((a, b))
        dentro.append(b)
        fuera.remove(b)

    return tramos


def construir():
    estrellas, cercanas = cargar_catalogo()
    lineas = cargar_lineas()
    resultado = {}

    for clave, nombre in CONSTELACIONES:
        tramos = tramos_de(lineas[clave])
        hips = sorted({h for t in tramos for h in t})
        resultado[nombre] = proyectar(estrellas, hips, tramos)

    hips_p = sorted(set(cercanas), key=lambda h: estrellas[h]["mag"])
    resultado["Pléyades"] = proyectar(estrellas, hips_p, arbol_minimo(estrellas, hips_p))
    return resultado


def a_javascript(datos):
    def texto(s):
        return s.replace("\\", "\\\\").replace("'", "\\'")

    sal = [
        "/* constelaciones-datos.js",
        "   GENERADO por generar_constelaciones.py: no lo edites a mano (se sobrescribe).",
        "   Cada constelacion tiene su centro en (0, 0) y su borde en +-1, con el Norte arriba y el Este a la izquierda.",
        "   mag = magnitud: MENOR numero = estrella MAS brillante. */",
        "",
        "const SKY =",
        "{",
    ]

    nombres = list(datos.keys())

    for ni, nombre in enumerate(nombres):
        v = datos[nombre]
        sal.append("  '" + texto(nombre) + "':")
        sal.append("  {")
        sal.append("    stars: [")

        for si, s in enumerate(v["stars"]):
            coma = "," if si < len(v["stars"]) - 1 else ""
            sal.append("      { x: %s, y: %s, mag: %s, name: '%s' }%s" % (s["x"], s["y"], s["mag"], texto(s["name"]), coma))

        sal.append("    ],")
        sal.append("    lines: " + json.dumps(v["lines"], separators=(",", ":")).replace("],[", "], ["))
        sal.append("  }" + ("," if ni < len(nombres) - 1 else ""))

    sal.append("};")
    return "\n".join(sal) + "\n"


def main():
    datos = construir()
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)

    with open(SALIDA, "w", encoding="utf-8", newline="\n") as f:
        f.write(a_javascript(datos))

    print("Listo: " + SALIDA)

    for nombre, v in datos.items():
        print("  " + nombre + ": " + str(len(v["stars"])) + " estrellas, " + str(len(v["lines"])) + " lineas")


if __name__ == "__main__":
    main()
