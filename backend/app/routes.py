import csv
import os
from flask import Blueprint, jsonify, request

CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "csv", "escuelas.csv")
CSV_HEADERS = ["codigo", "nombre", "nit", "nivel"]

PROD_CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "csv", "productos.csv")
PROD_CSV_HEADERS = ["codigo", "nombre", "precio", "clasificacion", "unidad_medida"]

main = Blueprint("main", __name__)


@main.route("/ok", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "Backend activo"}), 200


@main.route("/api/v1/example", methods=["GET"])
def example():
    return jsonify({"message": "FaCComer API funcionando"}), 200


@main.route("/api/v1/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = data.get("username", "")
    password = data.get("password", "")

    if username == "admin" and password == "sebas925":
        return jsonify({"success": True, "message": "Inicio de sesión exitoso"}), 200

    return jsonify({"success": False, "message": "Usuario o contraseña incorrectos"}), 401


def _leer_escuelas():
    if not os.path.exists(CSV_PATH):
        return []
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _escribir_escuelas(escuelas):
    with open(CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_HEADERS)
        writer.writeheader()
        writer.writerows(escuelas)


@main.route("/api/v1/escuelas", methods=["GET"])
def listar_escuelas():
    return jsonify(_leer_escuelas()), 200


@main.route("/api/v1/escuelas", methods=["POST"])
def registrar_escuela():
    data = request.get_json(silent=True) or {}
    codigo = data.get("codigo", "").strip()
    nombre = data.get("nombre", "").strip()
    nit = data.get("nit", "").strip()
    nivel = data.get("nivel", "").strip()

    if not all([codigo, nombre, nit, nivel]):
        return jsonify({"success": False, "message": "Todos los campos son requeridos"}), 400

    escuelas = _leer_escuelas()
    if any(e["nit"] == nit for e in escuelas):
        return jsonify({"success": False, "message": "Ya existe una escuela con ese NIT"}), 409

    escuelas.append({"codigo": codigo, "nombre": nombre, "nit": nit, "nivel": nivel})
    _escribir_escuelas(escuelas)

    return jsonify({"success": True, "message": "Escuela registrada"}), 201


@main.route("/api/v1/escuelas/<nit>", methods=["DELETE"])
def eliminar_escuela(nit):
    escuelas = _leer_escuelas()
    nuevas = [e for e in escuelas if e["nit"] != nit]

    if len(nuevas) == len(escuelas):
        return jsonify({"success": False, "message": "Escuela no encontrada"}), 404

    _escribir_escuelas(nuevas)
    return jsonify({"success": True, "message": "Escuela eliminada"}), 200


# ── Productos ──────────────────────────────────────────────────────────────

def _leer_productos():
    if not os.path.exists(PROD_CSV_PATH):
        return []
    with open(PROD_CSV_PATH, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _escribir_productos(productos):
    with open(PROD_CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=PROD_CSV_HEADERS)
        writer.writeheader()
        writer.writerows(productos)


@main.route("/api/v1/productos", methods=["GET"])
def listar_productos():
    return jsonify(_leer_productos()), 200


@main.route("/api/v1/productos", methods=["POST"])
def registrar_producto():
    data = request.get_json(silent=True) or {}
    codigo = data.get("codigo", "").strip()
    nombre = data.get("nombre", "").strip()
    precio = data.get("precio", "").strip()
    clasificacion = data.get("clasificacion", "").strip()
    unidad_medida = data.get("unidad_medida", "").strip()

    if not all([codigo, nombre, precio, clasificacion, unidad_medida]):
        return jsonify({"success": False, "message": "Todos los campos son requeridos"}), 400

    productos = _leer_productos()
    if any(p["codigo"] == codigo for p in productos):
        return jsonify({"success": False, "message": "Ya existe un producto con ese código"}), 409

    productos.append({"codigo": codigo, "nombre": nombre, "precio": precio,
                      "clasificacion": clasificacion, "unidad_medida": unidad_medida})
    _escribir_productos(productos)
    return jsonify({"success": True, "message": "Producto registrado"}), 201


@main.route("/api/v1/productos/<codigo>", methods=["PUT"])
def editar_producto(codigo):
    data = request.get_json(silent=True) or {}
    productos = _leer_productos()
    idx = next((i for i, p in enumerate(productos) if p["codigo"] == codigo), None)

    if idx is None:
        return jsonify({"success": False, "message": "Producto no encontrado"}), 404

    productos[idx]["nombre"] = data.get("nombre", productos[idx]["nombre"]).strip()
    productos[idx]["precio"] = data.get("precio", productos[idx]["precio"]).strip()
    productos[idx]["unidad_medida"] = data.get("unidad_medida", productos[idx]["unidad_medida"]).strip()
    nuevo_codigo = data.get("codigo", codigo).strip()

    if nuevo_codigo != codigo and any(p["codigo"] == nuevo_codigo for p in productos):
        return jsonify({"success": False, "message": "Ya existe un producto con ese código"}), 409

    productos[idx]["codigo"] = nuevo_codigo
    _escribir_productos(productos)
    return jsonify({"success": True, "producto": productos[idx]}), 200


@main.route("/api/v1/productos/<codigo>", methods=["DELETE"])
def eliminar_producto(codigo):
    productos = _leer_productos()
    nuevos = [p for p in productos if p["codigo"] != codigo]

    if len(nuevos) == len(productos):
        return jsonify({"success": False, "message": "Producto no encontrado"}), 404

    _escribir_productos(nuevos)
    return jsonify({"success": True, "message": "Producto eliminado"}), 200


# ── Bolsa Primaria ─────────────────────────────────────────────────────────

OPCION_HEADERS = ["codigo", "nombre", "cantidad", "precio"]
OPCIONES_VALIDAS = {"A", "B", "C", "D"}


def _opcion_path(nivel, opcion):
    return os.path.join(os.path.dirname(__file__), "..", "csv", f"opcion_{opcion}_{nivel}.csv")


def _leer_opcion(nivel, opcion):
    path = _opcion_path(nivel, opcion)
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _guardar_opcion(nivel, opcion, filas):
    with open(_opcion_path(nivel, opcion), "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=OPCION_HEADERS)
        writer.writeheader()
        writer.writerows(filas)


@main.route("/api/v1/bolsa/<nivel>/<opcion>", methods=["GET"])
def leer_opcion(nivel, opcion):
    if opcion.upper() not in OPCIONES_VALIDAS:
        return jsonify({"success": False, "message": "Opción inválida"}), 400
    return jsonify(_leer_opcion(nivel, opcion.upper())), 200


@main.route("/api/v1/bolsa/<nivel>/<opcion>", methods=["PUT"])
def guardar_opcion(nivel, opcion):
    if opcion.upper() not in OPCIONES_VALIDAS:
        return jsonify({"success": False, "message": "Opción inválida"}), 400
    filas = request.get_json(silent=True) or []
    limpias = [{"codigo": r.get("codigo", ""), "nombre": r.get("nombre", ""),
                "cantidad": r.get("cantidad", ""), "precio": r.get("precio", "")} for r in filas]
    _guardar_opcion(nivel, opcion.upper(), limpias)
    return jsonify({"success": True, "message": "Opción guardada"}), 200


# ── Asignacion Escuela-Opcion ───────────────────────────────────────────────

ENTREGAS_BASE = os.path.join(os.path.dirname(__file__), "..", "csv", "entregas")
ASIGNACION_HEADERS = ["codigo", "nombre", "cantidad", "precio", "subtotal", "subtotal_productos"]


@main.route("/api/v1/asignacion", methods=["POST"])
def guardar_asignacion():
    data = request.get_json(silent=True) or {}
    nit = data.get("nit", "").strip()
    codigo = data.get("codigo", "").strip()
    opcion = data.get("opcion", "").strip().upper()
    carpeta = data.get("carpeta", "").strip()
    cantidad_alumnos = float(data.get("cantidad_alumnos", 0) or 0)
    filas = data.get("filas", [])

    if not all([nit, codigo, opcion, carpeta]):
        return jsonify({"success": False, "message": "Faltan datos requeridos"}), 400

    directorio = os.path.join(ENTREGAS_BASE, carpeta)
    os.makedirs(directorio, exist_ok=True)

    nombre_archivo = f"{nit}_{codigo}_{opcion}.csv"
    ruta = os.path.join(directorio, nombre_archivo)

    with open(ruta, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=ASIGNACION_HEADERS)
        writer.writeheader()
        for fila in filas:
            cant = float(fila.get("cantidad", 0) or 0)
            precio = float(fila.get("precio", 0) or 0)
            subtotal = cant * precio
            subtotal_productos = subtotal * cantidad_alumnos
            writer.writerow({
                "codigo": fila.get("codigo", ""),
                "nombre": fila.get("nombre", ""),
                "cantidad": fila.get("cantidad", ""),
                "precio": fila.get("precio", ""),
                "subtotal": f"{subtotal:.2f}",
                "subtotal_productos": f"{subtotal_productos:.2f}",
            })

    return jsonify({"success": True, "archivo": nombre_archivo}), 201


# ── Visualizador ────────────────────────────────────────────────────────────

@main.route("/api/v1/visualizar/<carpeta>/<nit>", methods=["GET"])
def visualizar_asignacion(carpeta, nit):
    directorio = os.path.join(ENTREGAS_BASE, carpeta)
    if not os.path.exists(directorio):
        return jsonify([]), 200

    archivos = [f for f in os.listdir(directorio)
                if f.startswith(nit + "_") and f.endswith(".csv")]

    resultado = []
    for archivo in sorted(archivos):
        partes = archivo.replace(".csv", "").split("_")
        opcion = partes[-1]
        codigo = "_".join(partes[1:-1])
        with open(os.path.join(directorio, archivo), newline="", encoding="utf-8") as f:
            filas = list(csv.DictReader(f))
        resultado.append({"archivo": archivo, "opcion": opcion, "codigo": codigo, "filas": filas})

    return jsonify(resultado), 200


# ── Resumen Total de Entrega ────────────────────────────────────────────────

@main.route("/api/v1/entrega/<carpeta>", methods=["GET"])
def resumen_entrega(carpeta):
    directorio = os.path.join(ENTREGAS_BASE, carpeta)
    if not os.path.exists(directorio):
        return jsonify({"escuelas": []}), 200

    archivos = [f for f in os.listdir(directorio) if f.endswith(".csv")]
    productos_map = {p["codigo"]: p for p in _leer_productos()}
    escuelas_map = {e["nit"]: e["nombre"] for e in _leer_escuelas()}

    # Agrupar archivos por NIT
    nit_archivos: dict = {}
    for archivo in sorted(archivos):
        nit = archivo.split("_")[0]
        nit_archivos.setdefault(nit, []).append(archivo)

    resultado = []
    for nit, archivos_nit in sorted(nit_archivos.items()):
        agregados: dict = {}
        cantidad_alumnos = 0
        for archivo in archivos_nit:
            with open(os.path.join(directorio, archivo), newline="", encoding="utf-8") as f:
                filas = list(csv.DictReader(f))
            for fila in filas:
                cod = fila.get("codigo", "")
                precio = float(fila.get("precio") or 0)
                sub = float(fila.get("subtotal") or 0)
                sub_prod = float(fila.get("subtotal_productos") or 0)
                total_unidades = round(sub_prod / precio) if precio > 0 else 0
                if cantidad_alumnos == 0 and sub > 0 and sub_prod > 0:
                    cantidad_alumnos = round(sub_prod / sub)
                prod = productos_map.get(cod, {})
                if cod not in agregados:
                    agregados[cod] = {
                        "codigo": cod,
                        "nombre": fila.get("nombre", ""),
                        "precio": precio,
                        "total_unidades": total_unidades,
                        "total_valor": sub_prod,
                        "clasificacion": prod.get("clasificacion", "Perecedero"),
                    }
                else:
                    agregados[cod]["total_unidades"] += total_unidades
                    agregados[cod]["total_valor"] += sub_prod

        productos = sorted(
            [v for v in agregados.values() if v["total_unidades"] > 0],
            key=lambda x: x["nombre"]
        )
        resultado.append({
            "nit": nit,
            "nombre": escuelas_map.get(nit, nit),
            "cantidad_alumnos": cantidad_alumnos,
            "productos": productos,
        })

    return jsonify({"escuelas": resultado}), 200


# ── Visualización General de Escuelas para Empacar ──────────────────────────

@main.route("/api/v1/empacar-general/<carpeta>", methods=["GET"])
def empacar_general(carpeta):
    directorio = os.path.join(ENTREGAS_BASE, carpeta)
    if not os.path.exists(directorio):
        return jsonify([]), 200

    archivos = [f for f in os.listdir(directorio) if f.endswith(".csv")]
    escuelas_map = {e["nit"]: e for e in _leer_escuelas()}

    resultado = []
    for archivo in sorted(archivos):
        partes = archivo.replace(".csv", "").split("_")
        nit = partes[0]
        opcion = partes[-1]

        with open(os.path.join(directorio, archivo), newline="", encoding="utf-8") as f:
            filas = list(csv.DictReader(f))

        cantidad_alumnos = 0
        for fila in filas:
            sub = float(fila.get("subtotal") or 0)
            sub_prod = float(fila.get("subtotal_productos") or 0)
            if sub > 0 and sub_prod > 0:
                cantidad_alumnos = round(sub_prod / sub)
                break

        esc = escuelas_map.get(nit, {})
        resultado.append({
            "nit": nit,
            "nombre": esc.get("nombre", nit),
            "nivel": esc.get("nivel", ""),
            "opcion": opcion,
            "cantidad_alumnos": cantidad_alumnos,
            "filas": filas,
        })

    resultado.sort(key=lambda x: (x["nombre"], x["opcion"]))
    return jsonify(resultado), 200


# ── Factura ─────────────────────────────────────────────────────────────────

@main.route("/api/v1/factura/<carpeta>/<nit>", methods=["GET"])
def factura_escuela(carpeta, nit):
    directorio = os.path.join(ENTREGAS_BASE, carpeta)
    if not os.path.exists(directorio):
        return jsonify({"perecederos": [], "no_perecederos": [], "cantidad_alumnos": 0}), 200

    archivos = [f for f in os.listdir(directorio)
                if f.startswith(nit + "_") and f.endswith(".csv")]

    productos_map = {p["codigo"]: p for p in _leer_productos()}
    agregados = {}
    cantidad_alumnos = 0

    for archivo in sorted(archivos):
        with open(os.path.join(directorio, archivo), newline="", encoding="utf-8") as f:
            filas = list(csv.DictReader(f))

        for fila in filas:
            cod = fila.get("codigo", "")
            sub = float(fila.get("subtotal") or 0)
            sub_prod = float(fila.get("subtotal_productos") or 0)
            cant = float(fila.get("cantidad") or 0)
            precio = float(fila.get("precio") or 0)

            if cantidad_alumnos == 0 and sub > 0 and sub_prod > 0:
                cantidad_alumnos = round(sub_prod / sub)

            prod = productos_map.get(cod, {})

            if cod not in agregados:
                agregados[cod] = {
                    "codigo": cod,
                    "nombre": fila.get("nombre", ""),
                    "cantidad": cant,
                    "precio": precio,
                    "subtotal_total": sub_prod,
                    "clasificacion": prod.get("clasificacion", "Perecedero"),
                    "unidad_medida": prod.get("unidad_medida", "Unidad"),
                }
            else:
                agregados[cod]["cantidad"] += cant
                agregados[cod]["subtotal_total"] += sub_prod

    perecederos = [v for v in agregados.values() if v["clasificacion"] == "Perecedero"]
    no_perecederos = [v for v in agregados.values() if v["clasificacion"] != "Perecedero"]
    opciones = sorted(set(f.replace(".csv", "").split("_")[-1] for f in archivos))

    return jsonify({
        "perecederos": perecederos,
        "no_perecederos": no_perecederos,
        "cantidad_alumnos": cantidad_alumnos,
        "opciones": opciones,
    }), 200
