import json
import os
from flask import Blueprint, Response, jsonify, request, stream_with_context
from .fel import flujo_facturar, consultar_factura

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

    nombre_archivo = f"{nit}_{codigo}_{opcion}.json"

    # Una escuela solo puede tener una opción activa por entrega/carpeta:
    # se eliminan otros archivos de opción de esta escuela antes de guardar el nuevo.
    for f in os.listdir(directorio):
        if f.startswith(f"{nit}_") and f.endswith(".json") and f != nombre_archivo:
            os.remove(os.path.join(directorio, f))

    filas_json = []
    for fila in filas:
        filas_json.append({
            "codigo":   fila.get("codigo", ""),
            "nombre":   fila.get("nombre", ""),
            "cantidad": str(fila.get("cantidad", "")),
            "precio":   str(fila.get("precio", "")),
        })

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


# ── FEL (Factura Electrónica en Línea) ───────────────────────────────────────

_FACTURAS_PDF_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "FacturasPDF")

# Mapeo fijo codigo_escuela → nombre exacto de carpeta en FacturasPDF/
_CARPETA_ESCUELA: dict[str, str] = {
    "pamp":         "Pampumay",
    "urba":         "Urbana",
    "agua":         "Aguacate Telesecundaria",
    "buevistele":   "Buena Vista Telesecundaria",
    "buevispri":    "Buena Vista Primaria",
    "cam":          "La Campana",
    "rio":          "Rio Chaparron",
    "cei":          "Ceiba",
    "cua":          "Cuajilote",
    "dur":          "Durazno",
    "esp":          "El Espino",
    "est":          "Estrella",
    "flo":          "Flor de Cafe",
    "pla":          "Plan de Lazaro",
    "lom":          "La Loma",
    "man":          "Manzanilla",
    "pie":          "Piedras Negras",
    "ald":          "Aldea Nueva",
    "san":          "San Nicolas",
    "pac":          "Pacayal",
    "pas":          "Pastoria",
    "pin":          "Pinalito Pirmaria",
    "pintel":       "Pinalito Telesecundaria",
    "que":          "Quequesquillo",
    "lag":          "Laguna Seca",
    "tec":          "Instituto Tecnologico",
    "urb":          "Zapote",
    "zun":          "Zunzo",
    "zuntel":       "Zunzo Telesecundaria",
    "pru":          "Escuela de Pruebas",
    "pru2":         "Escuela de Pruebas 2",
    "hie":          "Hierba Buena",
    "escopcadiver": "Escuela Diversificado OPC A",
    "escopcbdiver": "Escuela Diversificado OPC B",
    "escopcapri":   "Escuea Prumaria Opc A",
    "escopcbpri":   "Escuela Primaria Opc B",
}

@main.route("/api/v1/fel/facturar", methods=["POST"])
def fel_facturar():
    data = request.get_json(silent=True) or {}
    escuela          = data.get("escuela", {})
    filas            = data.get("filas", [])
    cantidad_alumnos = int(data.get("cantidad_alumnos", 0) or 0)
    fecha            = data.get("fecha", "")

    if not escuela or not filas or cantidad_alumnos <= 0 or not fecha:
        return jsonify({"error": "Faltan datos: escuela, filas, cantidad_alumnos y fecha son requeridos"}), 400

    def generate():
        yield from flujo_facturar(escuela, filas, cantidad_alumnos, fecha)

    return Response(
        stream_with_context(generate()),
        content_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@main.route("/api/v1/fel/consultar-factura", methods=["POST"])
def consultar_factura_route():
    data = request.get_json(silent=True) or {}
    doc_uuid = (data.get("uuid") or "").strip()
    if not doc_uuid:
        return jsonify({"error": "El campo uuid es requerido"}), 400
    try:
        resultado = consultar_factura(doc_uuid)
        return jsonify(resultado), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@main.route("/api/v1/fel/guardar-factura", methods=["POST"])
def guardar_factura_pdf():
    import re
    from fpdf import FPDF

    data               = request.get_json(silent=True) or {}
    codigo_escuela     = data.get("codigo_escuela", "").strip()
    nombre_escuela     = data.get("nombre_escuela", "").strip()
    nombre_archivo     = data.get("nombre_archivo", "factura").strip()

    carpeta_nombre = _CARPETA_ESCUELA.get(codigo_escuela) or nombre_escuela
    if not carpeta_nombre:
        return jsonify({"error": "No se pudo determinar la carpeta de destino"}), 400

    uuid_val           = data.get("uuid", "")
    serie              = data.get("serie", "")
    numero_dte         = data.get("numero_dte", "")
    nit_receptor       = data.get("nit_receptor", "CF")
    nombre_receptor    = data.get("nombre_receptor", "")
    direccion_receptor = data.get("direccion_receptor", "CIUDAD")
    fecha_emision      = data.get("fecha_emision", "")
    fecha_cert         = data.get("fecha_cert", "")
    filas              = data.get("filas", [])
    gran_total         = float(data.get("gran_total", 0))
    total_iva          = float(data.get("total_iva", 0))

    logo_path = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "images", "logo_blass.png")

    V_OSC  = (61,  92,  52)
    V_MED  = (90, 128,  72)
    V_CLAR = (232, 245, 224)
    BLANC  = (255, 255, 255)
    GRIS   = (42,  42,  42)
    GRIS2  = (120, 120, 120)
    BORDE  = (200, 222, 184)

    # Página Carta — métricas de layout
    PAGE_W = 215.9
    PAGE_H = 279.4
    MARG   = 12
    UW     = PAGE_W - 2 * MARG   # 191.9mm
    RIGHT  = MARG + UW            # 203.9mm

    BAN_Y, BAN_H   = MARG, 16
    BRAND_Y        = BAN_Y + BAN_H + 2   # 30
    LOGO_H         = 30
    BRAND_H        = 38
    LOGO_X         = MARG + 8
    TX             = MARG + 56    # 68 — clearance del logo
    TEXT_W         = 95           # bloque de texto de marca

    UUID_Y      = BRAND_Y + BRAND_H + 2   # 70
    UUID_H      = 20
    UUID_COL_W  = 125
    SERIE_COL_W = 28
    DTE_COL_W   = UW - UUID_COL_W - SERIE_COL_W   # ~38.9mm

    SEP_Y  = UUID_Y + UUID_H + 2   # 92
    REC_Y  = SEP_Y + 3             # 95
    REC_H  = 26
    TBL_Y  = REC_Y + REC_H + 4    # 125

    # Columnas tabla (suma = 192mm para Carta con márgenes 12mm)
    COLS = [
        ("#",            8,  "C"),
        ("B/S",         10,  "C"),
        ("Cant.",       12,  "C"),
        ("Descripcion", 57,  "L"),
        ("P.Unit (Q)",  22,  "R"),
        ("Desc (Q)",    18,  "R"),
        ("O.Desc (Q)",  18,  "R"),
        ("Total (Q)",   23,  "R"),
        ("Impuestos",   24,  "R"),
    ]
    ROW_H = 6.0
    HDR_H = 7.0

    class _PDF(FPDF):
        def header(self): pass
        def footer(self): pass

    pdf = _PDF(orientation="P", unit="mm", format="Letter")
    pdf.add_page()
    pdf.set_margins(MARG, MARG, MARG)
    pdf.set_auto_page_break(False)

    # ── 1. BANNER ────────────────────────────────────────────────────────────
    pdf.set_fill_color(*V_OSC)
    pdf.rect(MARG, BAN_Y, UW, BAN_H, style="F")
    pdf.set_fill_color(*V_MED)
    pdf.rect(MARG, BAN_Y + BAN_H - 4, UW, 4, style="F")

    pdf.set_text_color(*BLANC)
    pdf.set_font("Helvetica", "B", 15)
    pdf.set_xy(MARG + 5, BAN_Y + 2)
    pdf.cell(80, 10, "FACTURA")
    pdf.set_font("Helvetica", "", 7)
    pdf.set_xy(MARG + 85, BAN_Y + 5)
    pdf.cell(UW - 90, 6, "Documento Tributario Electronico  ·  SAT Guatemala", align="R")

    # ── 2. SECCIÓN DE MARCA ───────────────────────────────────────────────────
    pdf.set_fill_color(247, 251, 245)
    pdf.set_draw_color(*BORDE)
    pdf.rect(MARG, BRAND_Y, UW, BRAND_H, style="FD")
    pdf.set_fill_color(*V_MED)
    pdf.rect(MARG, BRAND_Y, 5, BRAND_H, style="F")

    logo_top = BRAND_Y + (BRAND_H - LOGO_H) / 2
    if os.path.exists(logo_path):
        pdf.image(logo_path, x=LOGO_X, y=logo_top, h=LOGO_H)

    pdf.set_text_color(*GRIS2)
    pdf.set_font("Helvetica", "", 7.5)
    pdf.set_xy(TX, BRAND_Y + 3)
    pdf.cell(TEXT_W, 4.5, "SERGIO AUGUSTO SANDOVAL ORELLANA")

    pdf.set_text_color(*V_OSC)
    pdf.set_font("Helvetica", "B", 15)
    pdf.set_xy(TX, BRAND_Y + 8)
    pdf.cell(TEXT_W, 9, "COMERCIALIZADORA BLASS")

    pdf.set_draw_color(*V_MED)
    pdf.set_line_width(0.4)
    pdf.line(TX, BRAND_Y + 19, TX + TEXT_W - 2, BRAND_Y + 19)
    pdf.set_line_width(0.2)

    pdf.set_text_color(*V_MED)
    pdf.set_font("Helvetica", "I", 7.5)
    pdf.set_xy(TX, BRAND_Y + 21)
    pdf.cell(TEXT_W, 4, "Distribucion de productos de la canasta basica")

    pdf.set_font("Helvetica", "B", 7.5)
    pdf.set_text_color(*GRIS)
    pdf.set_xy(TX, BRAND_Y + 27)
    pdf.cell(20, 4, "NIT Emisor:")
    pdf.set_font("Helvetica", "", 7.5)
    pdf.cell(TEXT_W - 20, 4, "37466704")

    pdf.set_font("Helvetica", "", 7)
    pdf.set_text_color(*GRIS2)
    pdf.set_xy(TX, BRAND_Y + 33)
    pdf.cell(TEXT_W, 4, "BARRIO SAN PABLO, SAN PEDRO PINULA, JALAPA")

    # ── 3. BANDA UUID / SERIE / DTE — ancho completo ─────────────────────────
    UUID_HDR_H = 6
    UUID_VAL_H = UUID_H - UUID_HDR_H   # 14mm

    # Fila de encabezados
    pdf.set_fill_color(*V_OSC)
    pdf.set_text_color(*BLANC)
    pdf.set_font("Helvetica", "B", 7)
    pdf.set_xy(MARG, UUID_Y)
    pdf.cell(UUID_COL_W, UUID_HDR_H, "  NUMERO DE AUTORIZACION (UUID)", fill=True, align="L")
    pdf.cell(SERIE_COL_W, UUID_HDR_H, "SERIE", fill=True, align="C")
    pdf.cell(DTE_COL_W, UUID_HDR_H, "No. DTE", fill=True, align="C")

    # Fila de valores
    pdf.set_fill_color(218, 238, 210)
    pdf.set_text_color(*V_OSC)
    pdf.set_font("Helvetica", "B", 9)
    pdf.set_xy(MARG, UUID_Y + UUID_HDR_H)
    pdf.cell(UUID_COL_W, UUID_VAL_H, f"  {uuid_val.upper()}", fill=True, align="L")
    pdf.set_fill_color(*V_CLAR)
    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(SERIE_COL_W, UUID_VAL_H, serie, fill=True, align="C")
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(DTE_COL_W, UUID_VAL_H, numero_dte, fill=True, align="C")

    # Marco y divisores verticales
    pdf.set_draw_color(*V_OSC)
    pdf.set_line_width(0.5)
    pdf.rect(MARG, UUID_Y, UW, UUID_H, style="D")
    pdf.line(MARG + UUID_COL_W, UUID_Y, MARG + UUID_COL_W, UUID_Y + UUID_H)
    pdf.line(MARG + UUID_COL_W + SERIE_COL_W, UUID_Y, MARG + UUID_COL_W + SERIE_COL_W, UUID_Y + UUID_H)
    pdf.set_line_width(0.2)

    # ── 3. RECEPTOR (altura dinámica según largo de nombre/dirección) ────────
    VAL_W = 96   # cell del valor: de x=43 a x=139, DATE_X=145 → 6mm gap
    LH    = 4.5  # line height

    pdf.set_font("Helvetica", "", 7.5)
    nombre_lines = pdf.multi_cell(VAL_W, LH, nombre_receptor,    dry_run=True, output="LINES")
    dir_lines    = pdf.multi_cell(VAL_W, LH, direccion_receptor, dry_run=True, output="LINES")
    nombre_h = max(1, len(nombre_lines)) * LH
    dir_h    = max(1, len(dir_lines))    * LH

    REC_H_DYN = 3.5 + LH + 2 + nombre_h + 2 + dir_h + 2.5
    REC_H_DYN = max(REC_H_DYN, 26)

    pdf.set_fill_color(*V_CLAR)
    pdf.set_draw_color(*BORDE)
    pdf.rect(MARG, REC_Y, UW, REC_H_DYN, style="FD")
    pdf.set_fill_color(*V_MED)
    pdf.rect(MARG, REC_Y, 3.5, REC_H_DYN, style="F")

    LX     = MARG + 7
    NIT_Y  = REC_Y + 3.5
    NOMB_Y = NIT_Y + LH + 2
    DIR_Y  = NOMB_Y + nombre_h + 2

    for (row_y, lbl, val, multi) in [
        (NIT_Y,  "NIT Receptor:", nit_receptor,      False),
        (NOMB_Y, "Nombre:",       nombre_receptor,   True),
        (DIR_Y,  "Direccion:",    direccion_receptor, True),
    ]:
        pdf.set_xy(LX, row_y)
        pdf.set_font("Helvetica", "B", 7.5)
        pdf.set_text_color(*V_OSC)
        pdf.cell(24, LH, lbl)
        pdf.set_xy(LX + 24, row_y)
        pdf.set_font("Helvetica", "", 7.5)
        pdf.set_text_color(*GRIS)
        if multi:
            pdf.multi_cell(VAL_W, LH, val, align="L")
        else:
            pdf.cell(VAL_W, LH, val)

    DATE_X = MARG + 133
    for idx, (lbl, val) in enumerate([
        ("Fecha Emision:",       fecha_emision),
        ("Fecha Certificacion:", fecha_cert),
    ]):
        fy = REC_Y + 3 + idx * 10
        pdf.set_xy(DATE_X, fy)
        pdf.set_font("Helvetica", "B", 7)
        pdf.set_text_color(*V_OSC)
        pdf.cell(UW - 135, 4, lbl)
        pdf.set_xy(DATE_X, fy + 4)
        pdf.set_font("Helvetica", "", 7.5)
        pdf.set_text_color(*GRIS)
        pdf.cell(UW - 135, 4, val)

    # ── 4. TABLA ──────────────────────────────────────────────────────────────
    TBL_Y_DYN = REC_Y + REC_H_DYN + 4
    pdf.set_xy(MARG, TBL_Y_DYN)
    pdf.set_fill_color(*V_OSC)
    pdf.set_draw_color(*V_OSC)
    pdf.set_text_color(*BLANC)
    pdf.set_font("Helvetica", "B", 6.5)
    for lbl, w, _ in COLS:
        pdf.cell(w, HDR_H, lbl, border=1, align="C", fill=True)
    pdf.ln()

    pdf.set_draw_color(*BORDE)
    pdf.set_text_color(*GRIS)
    pdf.set_font("Helvetica", "", 7.5)

    for i, fila in enumerate(filas):
        nombre  = str(fila.get("nombre", "")) + "*"
        cant    = str(fila.get("cant_total", 0))
        precio  = f'{float(fila.get("precio_unit", 0)):.2f}'
        total_f = f'{float(fila.get("total", 0)):.2f}'
        iva_f   = f'IVA {float(fila.get("iva", 0)):.6f}'

        lines = pdf.multi_cell(COLS[3][1], ROW_H, nombre, dry_run=True, output="LINES")
        row_h = max(1, len(lines)) * ROW_H
        bg    = V_CLAR if i % 2 == 0 else BLANC
        pdf.set_fill_color(*bg)

        y0 = pdf.get_y()
        x  = float(MARG)
        row_data = [
            (str(i + 1), COLS[0][1], "C"),
            ("Bien",      COLS[1][1], "C"),
            (cant,        COLS[2][1], "C"),
            (nombre,      COLS[3][1], "L"),
            (precio,      COLS[4][1], "R"),
            ("0.00",      COLS[5][1], "R"),
            ("0.00",      COLS[6][1], "R"),
            (total_f,     COLS[7][1], "R"),
            (iva_f,       COLS[8][1], "R"),
        ]
        for j, (val, w, align) in enumerate(row_data):
            pdf.set_xy(x, y0)
            if j == 3:
                pdf.multi_cell(w, ROW_H, val, border=1, align=align, fill=True, max_line_height=ROW_H)
            else:
                pdf.cell(w, row_h, val, border=1, align=align, fill=True)
            x += w
        pdf.set_xy(MARG, y0 + row_h)

    pdf.set_fill_color(*V_MED)
    pdf.set_text_color(*BLANC)
    pdf.set_font("Helvetica", "B", 7.5)
    span = sum(c[1] for c in COLS[:4])
    pdf.cell(span,       ROW_H, "TOTALES:",              border=1, align="R", fill=True)
    pdf.cell(COLS[4][1], ROW_H, "",                      border=1, fill=True)
    pdf.cell(COLS[5][1], ROW_H, "0.00",                  border=1, align="R", fill=True)
    pdf.cell(COLS[6][1], ROW_H, "0.00",                  border=1, align="R", fill=True)
    pdf.cell(COLS[7][1], ROW_H, f'{gran_total:.2f}',     border=1, align="R", fill=True)
    pdf.cell(COLS[8][1], ROW_H, f'IVA {total_iva:.6f}',  border=1, align="R", fill=True)
    pdf.ln()

    # ── 5. PIE — anclado al fondo ─────────────────────────────────────────────
    BANNER2_H = 11
    CERT_H    = 14
    FOOT_BOT  = PAGE_H - MARG
    BANNER2_Y = FOOT_BOT - BANNER2_H
    CERT_Y    = BANNER2_Y - CERT_H - 2
    ISR_Y     = CERT_Y - 7

    pdf.set_xy(MARG, ISR_Y + 1.5)
    pdf.set_font("Helvetica", "I", 7.5)
    pdf.set_text_color(105, 105, 105)
    pdf.cell(UW, 4, "* Sujeto a pagos trimestrales ISR (Decreto 10-2012 y sus reformas)")

    pdf.set_fill_color(*V_CLAR)
    pdf.set_draw_color(*BORDE)
    pdf.rect(MARG, CERT_Y, UW, CERT_H, style="FD")
    pdf.set_fill_color(*V_OSC)
    pdf.rect(MARG, CERT_Y, UW, 6, style="F")
    pdf.set_xy(MARG + 4, CERT_Y + 1.5)
    pdf.set_font("Helvetica", "B", 7)
    pdf.set_text_color(*BLANC)
    pdf.cell(UW - 8, 3.5, "DATOS DEL CERTIFICADOR")
    pdf.set_xy(MARG + 4, CERT_Y + 7.5)
    pdf.set_font("Helvetica", "B", 7.5)
    pdf.set_text_color(*V_OSC)
    pdf.cell(46, 4, "Entidad Certificadora:")
    pdf.set_font("Helvetica", "", 7.5)
    pdf.set_text_color(*GRIS)
    pdf.cell(UW - 52, 4, "Superintendencia de Administracion Tributaria (SAT)   |   NIT: 16693949")

    pdf.set_fill_color(*V_OSC)
    pdf.rect(MARG, BANNER2_Y, UW, BANNER2_H, style="F")
    pdf.set_fill_color(*V_MED)
    pdf.rect(MARG, BANNER2_Y, UW, 3.5, style="F")
    pdf.set_text_color(*BLANC)
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_xy(MARG, BANNER2_Y + 4)
    pdf.cell(UW, 6, "Contribuyendo juntos por Guatemala  ·  COMERCIALIZADORA BLASS", align="C")

    # ── GUARDAR ───────────────────────────────────────────────────────────────
    ruta_dir = os.path.join(_FACTURAS_PDF_DIR, carpeta_nombre)
    os.makedirs(ruta_dir, exist_ok=True)

    nombre_limpio = re.sub(r"[^\w\-]", "_", nombre_archivo)
    ruta_pdf = os.path.join(ruta_dir, f"{nombre_limpio}.pdf")
    pdf.output(ruta_pdf)

    return jsonify({"ok": True, "ruta": ruta_pdf}), 200


@main.route("/api/v1/abrir-pdf", methods=["POST"])
def abrir_pdf():
    data  = request.get_json(silent=True) or {}
    ruta  = data.get("ruta", "").strip()
    if not ruta or not os.path.isfile(ruta):
        return jsonify({"error": "Archivo no encontrado"}), 404
    try:
        os.startfile(ruta)
        return jsonify({"ok": True}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@main.route("/api/v1/abrir-carpeta", methods=["POST"])
def abrir_carpeta():
    data    = request.get_json(silent=True) or {}
    ruta    = data.get("ruta", "").strip()
    carpeta = os.path.dirname(ruta) if ruta else ""
    if not carpeta or not os.path.isdir(carpeta):
        return jsonify({"error": "Carpeta no encontrada"}), 404
    try:
        os.startfile(carpeta)
        return jsonify({"ok": True}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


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
