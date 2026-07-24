import json
import os
import uuid
from datetime import datetime
from xml.etree import ElementTree as ET
from xml.sax.saxutils import escape as xml_escape

import requests


def _env(key: str) -> str:
    return os.getenv(key, "")


def _solicitar_token() -> str:
    url = _env("FEL_URL_SOLICITAR_TOKEN")
    usuario = _env("FEL_API_USUARIO")
    clave = _env("FEL_API_CLAVE")

    body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        "<SolicitaTokenRequest>"
        f"<usuario>{usuario}</usuario>"
        f"<apikey>{clave}</apikey>"
        "</SolicitaTokenRequest>"
    )
    resp = requests.post(
        url,
        data=body.encode("utf-8"),
        headers={"Content-Type": "application/xml"},
        timeout=15,
    )
    resp.raise_for_status()
    root = ET.fromstring(resp.text)
    token = root.findtext("token") or root.findtext("Token") or ""
    if not token:
        raise RuntimeError("No se obtuvo token del servidor FEL")
    return token


def _retornar_datos_cliente(token: str, nit: str) -> dict:
    url = _env("FEL_URL_RETORNAR_DATOS_CLIENTE")
    body = (
        "<?xml version='1.0' encoding='UTF-8'?>"
        "<RetornaDatosClienteRequest>"
        f"<nit>{nit}</nit>"
        "</RetornaDatosClienteRequest>"
    )
    resp = requests.post(
        url,
        data=body.encode("utf-8"),
        headers={
            "Content-Type": "application/xml",
            "Authorization": f"Bearer {token}",
        },
        timeout=15,
    )
    resp.raise_for_status()
    root = ET.fromstring(resp.text)
    if (root.findtext("tipo_respuesta") or "1") != "0":
        return {}
    return {
        "nombre": root.findtext("nombre") or "",
        "direccion": root.findtext(".//direccion") or "",
    }


def _construir_dte(escuela: dict, filas: list, cantidad_alumnos: int, fecha: str, datos_receptor: dict | None = None) -> str:
    nit_emisor = _env("FEL_NIT")
    now = datetime.now()
    hora_emision = f"{fecha}T{now.strftime('%H:%M:%S')}-06:00"

    nit_receptor = (escuela.get("nit") or "CF").strip()
    if nit_receptor.upper() == "CF" or not nit_receptor:
        nit_receptor = "CF"
        nombre_receptor = "CONSUMIDOR FINAL"
        direccion_receptor = "CIUDAD"
    else:
        sat_nombre = (datos_receptor or {}).get("nombre", "")
        nombre_receptor = xml_escape((sat_nombre or escuela.get("nombre", "")).upper())
        direccion_receptor = xml_escape((datos_receptor or {}).get("direccion", "") or "CIUDAD")

    items_xml = ""
    gran_total = 0.0
    total_iva = 0.0

    for i, fila in enumerate(filas, 1):
        cant_unit = float(fila["cantidad"])
        cant_total = round(cant_unit * cantidad_alumnos)
        precio_unit = float(fila["precio"])
        precio = round(cant_total * precio_unit, 2)
        monto_gravable = round(precio / 1.12, 2)
        monto_impuesto = round(precio - monto_gravable, 2)
        gran_total += precio
        total_iva += monto_impuesto
        descripcion = xml_escape(fila["nombre"].upper())

        items_xml += (
            f'\n        <dte:Item BienOServicio="B" NumeroLinea="{i}">'
            f"\n          <dte:Cantidad>{cant_total:.2f}</dte:Cantidad>"
            f"\n          <dte:UnidadMedida>UNI</dte:UnidadMedida>"
            f"\n          <dte:Descripcion>{descripcion}</dte:Descripcion>"
            f"\n          <dte:PrecioUnitario>{precio_unit:.2f}</dte:PrecioUnitario>"
            f"\n          <dte:Precio>{precio:.2f}</dte:Precio>"
            f"\n          <dte:Descuento>0.00</dte:Descuento>"
            f"\n          <dte:Impuestos>"
            f"\n            <dte:Impuesto>"
            f"\n              <dte:NombreCorto>IVA</dte:NombreCorto>"
            f"\n              <dte:CodigoUnidadGravable>1</dte:CodigoUnidadGravable>"
            f"\n              <dte:MontoGravable>{monto_gravable:.2f}</dte:MontoGravable>"
            f"\n              <dte:MontoImpuesto>{monto_impuesto:.2f}</dte:MontoImpuesto>"
            f"\n            </dte:Impuesto>"
            f"\n          </dte:Impuestos>"
            f"\n          <dte:Total>{precio:.2f}</dte:Total>"
            f"\n        </dte:Item>"
        )

    gran_total = round(gran_total, 2)
    total_iva = round(total_iva, 2)

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n'
        '<dte:GTDocumento xmlns:dte="http://www.sat.gob.gt/dte/fel/0.2.0"'
        ' xmlns:xd="http://www.w3.org/2000/09/xmldsig#" Version="0.1">\n'
        '  <dte:SAT ClaseDocumento="dte">\n'
        '    <dte:DTE ID="DatosCertificados">\n'
        '      <dte:DatosEmision ID="DatosEmision">\n'
        f'        <dte:DatosGenerales CodigoMoneda="GTQ"'
        f' FechaHoraEmision="{hora_emision}" Tipo="FACT"/>\n'
        f'        <dte:Emisor AfiliacionIVA="GEN" CodigoEstablecimiento="3"'
        f' CorreoEmisor="" NITEmisor="{nit_emisor}"'
        f' NombreComercial="COMERCIALIZADORA BLASS"'
        f' NombreEmisor="SANDOVAL ORELLANA SERGIO AUGUSTO">\n'
        '          <dte:DireccionEmisor>\n'
        '            <dte:Direccion>CIUDAD DE GUATEMALA</dte:Direccion>\n'
        '            <dte:CodigoPostal>0</dte:CodigoPostal>\n'
        '            <dte:Municipio>Guatemala</dte:Municipio>\n'
        '            <dte:Departamento>GUATEMALA</dte:Departamento>\n'
        '            <dte:Pais>GT</dte:Pais>\n'
        '          </dte:DireccionEmisor>\n'
        '        </dte:Emisor>\n'
        f'        <dte:Receptor CorreoReceptor="" IDReceptor="{nit_receptor}"'
        f' NombreReceptor="{nombre_receptor}">\n'
        '          <dte:DireccionReceptor>\n'
        f'            <dte:Direccion>{direccion_receptor}</dte:Direccion>\n'
        '            <dte:CodigoPostal>0</dte:CodigoPostal>\n'
        '            <dte:Municipio/>\n'
        '            <dte:Departamento/>\n'
        '            <dte:Pais>GT</dte:Pais>\n'
        '          </dte:DireccionReceptor>\n'
        '        </dte:Receptor>\n'
        '        <dte:Frases>\n'
        '          <dte:Frase CodigoEscenario="1" TipoFrase="1"/>\n'
        '        </dte:Frases>\n'
        f'        <dte:Items>{items_xml}\n'
        '        </dte:Items>\n'
        '        <dte:Totales>\n'
        '          <dte:TotalImpuestos>\n'
        f'            <dte:TotalImpuesto NombreCorto="IVA"'
        f' TotalMontoImpuesto="{total_iva:.2f}"/>\n'
        '          </dte:TotalImpuestos>\n'
        f'          <dte:GranTotal>{gran_total:.2f}</dte:GranTotal>\n'
        '        </dte:Totales>\n'
        '      </dte:DatosEmision>\n'
        '    </dte:DTE>\n'
        '  </dte:SAT>\n'
        '</dte:GTDocumento>'
    )


def _solicitar_firma(token: str, dte_xml: str) -> str:
    url = _env("FEL_URL_SOLICITAR_FIRMA")
    req_id = str(uuid.uuid4()).upper()

    body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        f'<FirmaDocumentoRequest id="{req_id}">'
        f"<xml_dte><![CDATA[{dte_xml}]]></xml_dte>"
        "</FirmaDocumentoRequest>"
    )
    resp = requests.post(
        url,
        data=body.encode("utf-8"),
        headers={
            "Content-Type": "application/xml",
            "Authorization": f"Bearer {token}",
        },
        timeout=30,
    )
    resp.raise_for_status()
    root = ET.fromstring(resp.text)

    tipo = root.findtext("tipo_respuesta") or ""
    if tipo != "0":
        errores = [e.findtext("desc_error") or "" for e in root.findall(".//error")]
        raise RuntimeError(f"Error en firma FEL: {'; '.join(filter(None, errores))}")

    xml_firmado = root.findtext("xml_dte") or ""
    if not xml_firmado:
        raise RuntimeError("La firma FEL no devolvió xml_dte")
    return xml_firmado


def _registrar_documento(token: str, xml_firmado: str) -> dict:
    url = _env("FEL_URL_REGISTRAR_DOCUMENTO")
    req_id = str(uuid.uuid4()).upper()

    # xml_firmado is already decoded by ET; wrap in CDATA for the registro request
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        f'<RegistraDocumentoXMLRequest id="{req_id}">'
        f"<xml_dte><![CDATA[{xml_firmado}]]></xml_dte>"
        "</RegistraDocumentoXMLRequest>"
    )
    resp = requests.post(
        url,
        data=body.encode("utf-8"),
        headers={
            "Content-Type": "application/xml",
            "Authorization": f"Bearer {token}",
        },
        timeout=30,
    )
    resp.raise_for_status()
    root = ET.fromstring(resp.text)

    tipo = root.findtext("tipo_respuesta") or ""
    if tipo != "0":
        errores = [e.findtext("desc_error") or "" for e in root.findall(".//error")]
        raise RuntimeError(f"Error en registro FEL: {'; '.join(filter(None, errores))}")

    doc_uuid = root.findtext("uuid") or ""

    # Derive Número de DTE per MegaPrint manual §5.2:
    # positions 9-16 of UUID (without dashes) interpreted as hex → decimal
    numero_dte = ""
    if doc_uuid:
        sin_guiones = doc_uuid.replace("-", "")
        if len(sin_guiones) >= 16:
            try:
                numero_dte = str(int(sin_guiones[8:16], 16))
            except ValueError:
                pass

    return {
        "uuid": doc_uuid,
        "serie": root.findtext("serie") or (doc_uuid.split("-")[0] if doc_uuid else ""),
        "numero_autorizacion": root.findtext("numero_autorizacion") or "",
        "numero_dte": numero_dte,
        "fecha_certificacion": root.findtext("fecha_certificacion") or "",
    }


def _retornar_xml_dte(token: str, doc_uuid: str) -> dict:
    """Consulta MegaPrint retornarXML, parsea el DTE certificado y retorna todos los campos."""
    url = _env("FEL_URL_RETORNAR_XML")
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        "<RetornaXMLRequest>"
        f"<uuid>{doc_uuid}</uuid>"
        "</RetornaXMLRequest>"
    )
    resp = requests.post(
        url,
        data=body.encode("utf-8"),
        headers={
            "Content-Type": "application/xml",
            "Authorization": f"Bearer {token}",
        },
        timeout=30,
    )
    resp.raise_for_status()
    root = ET.fromstring(resp.text)

    tipo = root.findtext("tipo_respuesta") or ""
    if tipo != "0":
        desc = root.findtext("desc_respuesta") or "Error al consultar el documento"
        raise RuntimeError(f"FEL retornarXML: {desc}")

    uuid_cert  = root.findtext("uuid") or doc_uuid
    xml_dte_str = root.findtext("xml_dte") or ""
    if not xml_dte_str:
        raise RuntimeError("La respuesta de retornarXML no contiene xml_dte")

    ns = {"dte": "http://www.sat.gob.gt/dte/fel/0.2.0"}

    def _t(el, path, default=""):
        found = el.find(path, ns)
        return (found.text or default).strip() if found is not None else default

    dte_root = ET.fromstring(xml_dte_str)

    # Serie, número DTE y fecha de certificación — vienen del nodo dte:Certificacion
    # que SAT agrega al DTE cuando lo certifica. El sobre de retornarXML no los trae.
    cert_el    = dte_root.find(".//dte:Certificacion", ns)
    fecha_cert = ""
    serie      = ""
    numero_dte = ""
    if cert_el is not None:
        fecha_cert = _t(cert_el, "dte:FechaHoraCertificacion")
        num_auth   = cert_el.find("dte:NumeroAutorizacion", ns)
        if num_auth is not None:
            serie      = (num_auth.get("Serie") or "").strip()
            numero_dte = (num_auth.get("Numero") or "").strip()

    # Fallbacks si el nodo no estuviera presente
    if not serie:
        serie = uuid_cert.split("-")[0] if uuid_cert else ""
    if not numero_dte and uuid_cert:
        sin_guiones = uuid_cert.replace("-", "")
        if len(sin_guiones) >= 16:
            try:
                numero_dte = str(int(sin_guiones[8:16], 16))
            except ValueError:
                pass

    # Fecha emisión
    datos_gen = dte_root.find(".//dte:DatosGenerales", ns)
    fecha_hora_raw = (datos_gen.get("FechaHoraEmision") or "") if datos_gen is not None else ""
    fecha_emision = fecha_hora_raw[:10] if len(fecha_hora_raw) >= 10 else fecha_hora_raw

    # Receptor
    rec_el          = dte_root.find(".//dte:Receptor", ns)
    nit_receptor    = (rec_el.get("IDReceptor") or "CF").strip() if rec_el is not None else "CF"
    nombre_receptor = (rec_el.get("NombreReceptor") or "").strip() if rec_el is not None else ""
    dir_el          = dte_root.find(".//dte:DireccionReceptor/dte:Direccion", ns)
    direccion_receptor = (dir_el.text or "CIUDAD").strip() if dir_el is not None else "CIUDAD"

    # Items
    items_out = []
    for item_el in dte_root.findall(".//dte:Item", ns):
        cant_txt  = _t(item_el, "dte:Cantidad",       "0")
        desc_txt  = _t(item_el, "dte:Descripcion",    "")
        punit_txt = _t(item_el, "dte:PrecioUnitario", "0")
        total_txt = _t(item_el, "dte:Total",          "0")
        iva_el    = item_el.find(".//dte:Impuesto/dte:MontoImpuesto", ns)
        iva_txt   = (iva_el.text or "0").strip() if iva_el is not None else "0"
        try:
            items_out.append({
                "nombre":      desc_txt,
                "cant_total":  float(cant_txt),
                "precio_unit": float(punit_txt),
                "total":       float(total_txt),
                "iva":         float(iva_txt),
            })
        except ValueError:
            continue

    # Totales
    gran_total_el = dte_root.find(".//dte:GranTotal", ns)
    gran_total = float((gran_total_el.text or "0").strip()) if gran_total_el is not None else sum(i["total"] for i in items_out)

    total_iva = sum(i["iva"] for i in items_out)
    for tel in dte_root.findall(".//dte:TotalImpuesto", ns):
        if tel.get("NombreCorto") == "IVA":
            try:
                total_iva = float(tel.get("TotalMontoImpuesto") or total_iva)
            except ValueError:
                pass
            break

    return {
        "uuid":                uuid_cert,
        "serie":               serie,
        "numero_dte":          numero_dte,
        "fecha_certificacion": fecha_cert,
        "nit_receptor":        nit_receptor,
        "nombre_receptor":     nombre_receptor,
        "direccion_receptor":  direccion_receptor,
        "fecha_emision":       fecha_emision,
        "items":               items_out,
        "gran_total":          round(gran_total, 2),
        "total_iva":           round(total_iva, 2),
    }


def consultar_factura(doc_uuid: str) -> dict:
    """Obtiene token FEL y consulta el DTE certificado por UUID."""
    token = _solicitar_token()
    return _retornar_xml_dte(token, doc_uuid)


def flujo_facturar(escuela: dict, filas: list, cantidad_alumnos: int, fecha: str):
    """Generator yielding SSE-formatted JSON strings for the 3-step FEL flow."""

    def ev(data: dict) -> str:
        return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"

    try:
        yield ev({"paso": 1, "estado": "procesando", "mensaje": "Solicitando token de autorización..."})
        token = _solicitar_token()
        yield ev({"paso": 1, "estado": "ok", "mensaje": "Token obtenido"})

        # Fetch SAT-registered client data (non-fatal if it fails)
        datos_receptor: dict = {}
        nit_receptor = (escuela.get("nit") or "").strip().upper()
        if nit_receptor and nit_receptor != "CF":
            try:
                datos_receptor = _retornar_datos_cliente(token, escuela["nit"])
            except Exception:
                pass

        yield ev({"paso": 2, "estado": "procesando", "mensaje": "Construyendo y firmando DTE..."})
        dte_xml = _construir_dte(escuela, filas, cantidad_alumnos, fecha, datos_receptor=datos_receptor)
        xml_firmado = _solicitar_firma(token, dte_xml)
        yield ev({"paso": 2, "estado": "ok", "mensaje": "Firma digital obtenida"})

        yield ev({"paso": 3, "estado": "procesando", "mensaje": "Registrando documento en SAT..."})
        resultado = _registrar_documento(token, xml_firmado)
        yield ev({"paso": 3, "estado": "ok", "mensaje": "Documento certificado"})

        yield ev({"completado": True, "resultado": {**resultado, "datos_receptor": datos_receptor}})

    except Exception as exc:
        yield ev({"error": str(exc)})