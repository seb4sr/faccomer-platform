import json
import os
from flask import Blueprint, jsonify, request

# ── Rutas base ───────────────────────────────────────────────────────────────
_BASE = os.path.join(os.path.dirname(__file__), "..", "json")

ESC_JSON   = os.path.join(_BASE, "escuelas.json")
PROD_JSON  = os.path.join(_BASE, "productos.json")
ENTREGAS_JSON = os.path.join(_BASE, "entregas")

OPCIONES_VALIDAS = {"A", "B", "C", "D"}

main = Blueprint("main", __name__)


# ── Helpers JSON ─────────────────────────────────────────────────────────────

def _leer_json(path, default=None):
    if default is None:
        default = []
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)

def _escribir_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


# ── Health ───────────────────────────────────────────────────────────────────

@main.route("/ok", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "Backend activo"}), 200


@main.route("/api/v1/example", methods=["GET"])
def example():
    return jsonify({"message": "FaCComer API funcionando"}), 200


# ── Login ────────────────────────────────────────────────────────────────────

@main.route("/api/v1/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    if data.get("username") == "admin" and data.get("password") == "sebas925":
        return jsonify({"success": True, "message": "Inicio de sesión exitoso"}), 200
    return jsonify({"success": False, "message": "Usuario o contraseña incorrectos"}), 401


# ── Escuelas ─────────────────────────────────────────────────────────────────

def _leer_escuelas():
    return _leer_json(ESC_JSON)

def _escribir_escuelas(escuelas):
    _escribir_json(ESC_JSON, escuelas)


@main.route("/api/v1/escuelas", methods=["GET"])
def listar_escuelas():
    return jsonify(_leer_escuelas()), 200


@main.route("/api/v1/escuelas", methods=["POST"])
def registrar_escuela():
    data = request.get_json(silent=True) or {}
    codigo = data.get("codigo", "").strip()
    nombre = data.get("nombre", "").strip()
    nit    = data.get("nit", "").strip()
    nivel  = data.get("nivel", "").strip()

    if not all([codigo, nombre, nit, nivel]):
        return jsonify({"success": False, "message": "Todos los campos son requeridos"}), 400

    escuelas = _leer_escuelas()
    if any(e["nit"] == nit for e in escuelas):
        return jsonify({"success": False, "message": "Ya existe una escuela con ese NIT"}), 409

    escuelas.append({"codigo": codigo, "nombre": nombre, "nit": nit, "nivel": nivel})
    _escribir_escuelas(escuelas)
    return jsonify({"success": True, "message": "Escuela registrada"}), 201


@main.route("/api/v1/escuelas/<nit>", methods=["PUT"])
def editar_escuela(nit):
    data = request.get_json(silent=True) or {}
    escuelas = _leer_escuelas()
    idx = next((i for i, e in enumerate(escuelas) if e["nit"] == nit), None)
    if idx is None:
        return jsonify({"success": False, "message": "Escuela no encontrada"}), 404
    e = escuelas[idx]
    e["nombre"] = data.get("nombre", e["nombre"]).strip()
    e["nivel"]  = data.get("nivel",  e["nivel"]).strip()
    e["codigo"] = data.get("codigo", e["codigo"]).strip()
    _escribir_escuelas(escuelas)
    return jsonify({"success": True, "escuela": e}), 200


@main.route("/api/v1/escuelas/<nit>", methods=["DELETE"])
def eliminar_escuela(nit):
    escuelas = _leer_escuelas()
    nuevas = [e for e in escuelas if e["nit"] != nit]
    if len(nuevas) == len(escuelas):
        return jsonify({"success": False, "message": "Escuela no encontrada"}), 404
    _escribir_escuelas(nuevas)
    return jsonify({"success": True, "message": "Escuela eliminada"}), 200


# ── Productos ─────────────────────────────────────────────────────────────────

def _leer_productos():
    return _leer_json(PROD_JSON)

def _escribir_productos(productos):
    _escribir_json(PROD_JSON, productos)


@main.route("/api/v1/productos", methods=["GET"])
def listar_productos():
    return jsonify(_leer_productos()), 200


@main.route("/api/v1/productos", methods=["POST"])
def registrar_producto():
    data = request.get_json(silent=True) or {}
    codigo        = data.get("codigo", "").strip()
    nombre        = data.get("nombre", "").strip()
    precio        = data.get("precio", "").strip()
    clasificacion = data.get("clasificacion", "").strip()
    unidad_medida = data.get("unidad_medida", "").strip()

    if not all([codigo, nombre, precio, clasificacion, unidad_medida]):
        return jsonify({"success": False, "message": "Todos los campos son requeridos"}), 400

    productos = _leer_productos()
    if any(p["codigo"] == codigo for p in productos):
        return jsonify({"success": False, "message": "Ya existe un producto con ese código"}), 409

    productos.append({
        "codigo": codigo,
        "nombre": nombre,
        "precio": float(precio),
        "clasificacion": clasificacion,
        "unidad_medida": unidad_medida,
        "precio_compra": "",
    })
    _escribir_productos(productos)
    return jsonify({"success": True, "message": "Producto registrado"}), 201


@main.route("/api/v1/productos/<codigo>", methods=["PUT"])
def editar_producto(codigo):
    data = request.get_json(silent=True) or {}
    productos = _leer_productos()
    idx = next((i for i, p in enumerate(productos) if p["codigo"] == codigo), None)

    if idx is None:
        return jsonify({"success": False, "message": "Producto no encontrado"}), 404

    nuevo_codigo = data.get("codigo", codigo).strip()
    if nuevo_codigo != codigo and any(p["codigo"] == nuevo_codigo for p in productos):
        return jsonify({"success": False, "message": "Ya existe un producto con ese código"}), 409

    p = productos[idx]
    p["codigo"]        = nuevo_codigo
    p["nombre"]        = data.get("nombre", p["nombre"]).strip()
    p["precio"]        = float(data.get("precio", p["precio"]))
    p["unidad_medida"] = data.get("unidad_medida", p["unidad_medida"]).strip()
    if "precio_compra" in data:
        p["precio_compra"] = data["precio_compra"]

    _escribir_productos(productos)
    return jsonify({"success": True, "producto": p}), 200


@main.route("/api/v1/productos/<codigo>", methods=["DELETE"])
def eliminar_producto(codigo):
    productos = _leer_productos()
    nuevos = [p for p in productos if p["codigo"] != codigo]
    if len(nuevos) == len(productos):
        return jsonify({"success": False, "message": "Producto no encontrado"}), 404
    _escribir_productos(nuevos)
    return jsonify({"success": True, "message": "Producto eliminado"}), 200


# ── Bolsa (opciones) ──────────────────────────────────────────────────────────

def _opcion_path(nivel, opcion):
    carpeta = "opcionesPrimaria" if nivel.lower() == "primaria" else "opcionesDiversificado"
    return os.path.join(_BASE, carpeta, f"opcion_{opcion}_{nivel.lower()}.json")


def _leer_opcion(nivel, opcion):
    path = _opcion_path(nivel, opcion)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    # Soporta tanto array plano como { opcion, nivel, productos: [...] }
    return data.get("productos", data) if isinstance(data, dict) else data


def _guardar_opcion(nivel, opcion, filas):
    path = _opcion_path(nivel, opcion)
    data = {
        "opcion": opcion,
        "nivel": nivel.capitalize(),
        "productos": filas,
    }
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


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
    limpias = [
        {
            "codigo":   r.get("codigo", ""),
            "nombre":   r.get("nombre", ""),
            "cantidad": r.get("cantidad", ""),
            "precio":   r.get("precio", ""),
        }
        for r in filas
    ]
    _guardar_opcion(nivel, opcion.upper(), limpias)
    return jsonify({"success": True, "message": "Opción guardada"}), 200


# ── Asignación Escuela-Opción ─────────────────────────────────────────────────

@main.route("/api/v1/asignacion", methods=["POST"])
def guardar_asignacion():
    data = request.get_json(silent=True) or {}
    nit             = data.get("nit", "").strip()
    codigo          = data.get("codigo", "").strip()
    opcion          = data.get("opcion", "").strip().upper()
    carpeta         = data.get("carpeta", "").strip()
    cantidad_alumnos = float(data.get("cantidad_alumnos", 0) or 0)
    filas           = data.get("filas", [])

    if not all([nit, codigo, opcion, carpeta]):
        return jsonify({"success": False, "message": "Faltan datos requeridos"}), 400

    directorio = os.path.join(ENTREGAS_JSON, carpeta)
    os.makedirs(directorio, exist_ok=True)

    filas_json = []
    for fila in filas:
        filas_json.append({
            "codigo":   fila.get("codigo", ""),
            "nombre":   fila.get("nombre", ""),
            "cantidad": str(fila.get("cantidad", "")),
            "precio":   str(fila.get("precio", "")),
        })

    nombre_archivo = f"{nit}_{codigo}_{opcion}.json"
    ruta = os.path.join(directorio, nombre_archivo)

    _escribir_json(ruta, {
        "carpeta":          carpeta,
        "nit":              nit,
        "codigo_escuela":   codigo,
        "opcion":           opcion,
        "cantidad_alumnos": int(cantidad_alumnos),
        "filas":            filas_json,
    })

    return jsonify({"success": True, "archivo": nombre_archivo}), 201


# ── Visualizador ──────────────────────────────────────────────────────────────

@main.route("/api/v1/visualizar/<carpeta>/<nit>", methods=["GET"])
def visualizar_asignacion(carpeta, nit):
    directorio = os.path.join(ENTREGAS_JSON, carpeta)
    if not os.path.exists(directorio):
        return jsonify([]), 200

    archivos = [f for f in os.listdir(directorio)
                if f.startswith(nit + "_") and f.endswith(".json")]

    resultado = []
    for archivo in sorted(archivos):
        with open(os.path.join(directorio, archivo), encoding="utf-8") as f:
            data = json.load(f)

        cantidad_alumnos = float(data.get("cantidad_alumnos", 0) or 0)
        filas_calculadas = []
        for fila in data.get("filas", []):
            cant   = float(fila.get("cantidad", 0) or 0)
            precio = float(fila.get("precio", 0) or 0)
            subtotal           = cant * precio
            subtotal_productos = subtotal * cantidad_alumnos
            filas_calculadas.append({
                **fila,
                "subtotal":           f"{subtotal:.2f}",
                "subtotal_productos": f"{subtotal_productos:.2f}",
            })

        resultado.append({
            "archivo": archivo,
            "opcion":  data.get("opcion", ""),
            "codigo":  data.get("codigo_escuela", ""),
            "filas":   filas_calculadas,
        })

    return jsonify(resultado), 200


# ── Resumen Total de Entrega ──────────────────────────────────────────────────

@main.route("/api/v1/entrega/<carpeta>", methods=["GET"])
def resumen_entrega(carpeta):
    directorio = os.path.join(ENTREGAS_JSON, carpeta)
    if not os.path.exists(directorio):
        return jsonify({"escuelas": []}), 200

    archivos = [f for f in os.listdir(directorio) if f.endswith(".json")]
    productos_map = {p["codigo"]: p for p in _leer_productos()}
    escuelas_map  = {e["nit"]: e["nombre"] for e in _leer_escuelas()}

    nit_archivos: dict = {}
    for archivo in sorted(archivos):
        with open(os.path.join(directorio, archivo), encoding="utf-8") as f:
            data = json.load(f)
        nit = data.get("nit", archivo.split("_")[0])
        nit_archivos.setdefault(nit, []).append((archivo, data))

    resultado = []
    for nit, pares in sorted(nit_archivos.items()):
        agregados: dict = {}
        cantidad_alumnos = 0

        for _, data in pares:
            cantidad_alumnos = float(data.get("cantidad_alumnos", 0) or 0)
            for fila in data.get("filas", []):
                cod    = fila.get("codigo", "")
                cant   = float(fila.get("cantidad", 0) or 0)
                precio = float(fila.get("precio", 0) or 0)
                subtotal           = cant * precio
                subtotal_productos = subtotal * cantidad_alumnos
                total_unidades     = round(cant * cantidad_alumnos)

                prod = productos_map.get(cod, {})
                if cod not in agregados:
                    agregados[cod] = {
                        "codigo":         cod,
                        "nombre":         fila.get("nombre", ""),
                        "precio":         precio,
                        "total_unidades": total_unidades,
                        "total_valor":    subtotal_productos,
                        "clasificacion":  prod.get("clasificacion", "Perecedero"),
                    }
                else:
                    agregados[cod]["total_unidades"] += total_unidades
                    agregados[cod]["total_valor"]    += subtotal_productos

        productos_lista = sorted(
            [v for v in agregados.values() if v["total_unidades"] > 0],
            key=lambda x: x["nombre"]
        )
        resultado.append({
            "nit":              nit,
            "nombre":           escuelas_map.get(nit, nit),
            "cantidad_alumnos": cantidad_alumnos,
            "productos":        productos_lista,
        })

    return jsonify({"escuelas": resultado}), 200


# ── Visualización General para Empacar ────────────────────────────────────────

@main.route("/api/v1/empacar-general/<carpeta>", methods=["GET"])
def empacar_general(carpeta):
    directorio = os.path.join(ENTREGAS_JSON, carpeta)
    if not os.path.exists(directorio):
        return jsonify([]), 200

    archivos     = [f for f in os.listdir(directorio) if f.endswith(".json")]
    escuelas_map = {e["nit"]: e for e in _leer_escuelas()}

    resultado = []
    for archivo in sorted(archivos):
        with open(os.path.join(directorio, archivo), encoding="utf-8") as f:
            data = json.load(f)

        nit              = data.get("nit", "")
        opcion           = data.get("opcion", "")
        cantidad_alumnos = int(data.get("cantidad_alumnos", 0) or 0)

        # Calcular subtotales al vuelo para el frontend
        filas_calculadas = []
        for fila in data.get("filas", []):
            cant   = float(fila.get("cantidad", 0) or 0)
            precio = float(fila.get("precio", 0) or 0)
            subtotal           = cant * precio
            subtotal_productos = subtotal * cantidad_alumnos
            filas_calculadas.append({
                **fila,
                "subtotal":           f"{subtotal:.2f}",
                "subtotal_productos": f"{subtotal_productos:.2f}",
            })

        esc = escuelas_map.get(nit, {})
        resultado.append({
            "nit":              nit,
            "nombre":           esc.get("nombre", nit),
            "nivel":            esc.get("nivel", ""),
            "opcion":           opcion,
            "cantidad_alumnos": cantidad_alumnos,
            "filas":            filas_calculadas,
        })

    resultado.sort(key=lambda x: (x["nombre"], x["opcion"]))
    return jsonify(resultado), 200


# ── Factura ───────────────────────────────────────────────────────────────────

@main.route("/api/v1/factura/<carpeta>/<nit>", methods=["GET"])
def factura_escuela(carpeta, nit):
    directorio = os.path.join(ENTREGAS_JSON, carpeta)
    if not os.path.exists(directorio):
        return jsonify({"perecederos": [], "no_perecederos": [], "cantidad_alumnos": 0, "opciones": []}), 200

    archivos = [f for f in os.listdir(directorio)
                if f.startswith(nit + "_") and f.endswith(".json")]

    productos_map    = {p["codigo"]: p for p in _leer_productos()}
    agregados        = {}
    cantidad_alumnos = 0
    opciones_set     = set()

    for archivo in sorted(archivos):
        with open(os.path.join(directorio, archivo), encoding="utf-8") as f:
            data = json.load(f)

        opciones_set.add(data.get("opcion", ""))
        cantidad_alumnos = float(data.get("cantidad_alumnos", 0) or cantidad_alumnos)

        for fila in data.get("filas", []):
            cod    = fila.get("codigo", "")
            cant   = float(fila.get("cantidad", 0) or 0)
            precio = float(fila.get("precio", 0) or 0)
            subtotal_productos = cant * precio * cantidad_alumnos

            prod = productos_map.get(cod, {})

            if cod not in agregados:
                agregados[cod] = {
                    "codigo":         cod,
                    "nombre":         fila.get("nombre", ""),
                    "cantidad":       cant,
                    "precio":         precio,
                    "subtotal_total": subtotal_productos,
                    "clasificacion":  prod.get("clasificacion", "Perecedero"),
                    "unidad_medida":  prod.get("unidad_medida", "Unidad"),
                }
            else:
                agregados[cod]["cantidad"]      += cant
                agregados[cod]["subtotal_total"] += subtotal_productos

    perecederos    = [v for v in agregados.values() if v["clasificacion"] == "Perecedero"]
    no_perecederos = [v for v in agregados.values() if v["clasificacion"] != "Perecedero"]

    return jsonify({
        "perecederos":      perecederos,
        "no_perecederos":   no_perecederos,
        "cantidad_alumnos": cantidad_alumnos,
        "opciones":         sorted(opciones_set),
    }), 200


# ── Asignación de Alimentos Semanales ────────────────────────────────────────

_SURTIDO_JSON = os.path.join(_BASE, "entregas_surtido")

@main.route("/api/v1/asignacion-surtido", methods=["POST"])
def guardar_surtido():
    data   = request.get_json(silent=True) or {}
    nit    = data.get("nit", "").strip()
    codigo = data.get("codigo", "").strip()
    if not nit or not codigo:
        return jsonify({"success": False, "message": "nit y codigo son requeridos"}), 400

    archivo = os.path.join(_SURTIDO_JSON, f"{nit}_{codigo}.json")

    # Leer archivo existente o crear estructura nueva
    if os.path.exists(archivo):
        existente = _leer_json(archivo, {})
    else:
        existente = {
            "nit":            nit,
            "codigo":         codigo,
            "nombre_escuela": data.get("nombre_escuela", ""),
            "nivel":          data.get("nivel", ""),
            "entregas":       [],
        }

    # Agregar nueva entrega al array
    existente.setdefault("entregas", []).append({
        "fecha_inicio": data.get("fecha_inicio", ""),
        "fecha_fin":    data.get("fecha_fin", ""),
        "productos":    data.get("productos", []),
    })

    _escribir_json(archivo, existente)
    return jsonify({"success": True, "archivo": f"{nit}_{codigo}.json"}), 201


@main.route("/api/v1/asignacion-surtido/<nit>/<codigo>", methods=["GET"])
def leer_surtido(nit, codigo):
    archivo = os.path.join(_SURTIDO_JSON, f"{nit}_{codigo}.json")
    if not os.path.exists(archivo):
        return jsonify({}), 200
    return jsonify(_leer_json(archivo)), 200


@main.route("/api/v1/surtido/<nit>", methods=["GET"])
def buscar_surtido_nit(nit):
    """Devuelve entregas de surtido para un NIT, expandidas con metadata de la escuela,
    filtradas opcionalmente por rango de fechas (solapamiento)."""
    fecha_ini_q = request.args.get("fecha_inicio", "")
    fecha_fin_q = request.args.get("fecha_fin", "")

    if not os.path.exists(_SURTIDO_JSON):
        return jsonify([]), 200

    resultados = []
    for nombre_archivo in os.listdir(_SURTIDO_JSON):
        if not nombre_archivo.startswith(nit + "_") or not nombre_archivo.endswith(".json"):
            continue
        data = _leer_json(os.path.join(_SURTIDO_JSON, nombre_archivo), {})
        if not data:
            continue

        meta = {
            "nit":            data.get("nit", nit),
            "codigo":         data.get("codigo", ""),
            "nombre_escuela": data.get("nombre_escuela", ""),
            "nivel":          data.get("nivel", ""),
        }

        for entrega in data.get("entregas", []):
            fi = entrega.get("fecha_inicio", "")
            ff = entrega.get("fecha_fin", "")

            # Filtro por solapamiento de fechas
            if fecha_ini_q and fecha_fin_q and fi and ff:
                if ff < fecha_ini_q or fi > fecha_fin_q:
                    continue

            resultados.append({
                **meta,
                "fecha_inicio": fi,
                "fecha_fin":    ff,
                "productos":    entrega.get("productos", []),
            })

    return jsonify(resultados), 200
