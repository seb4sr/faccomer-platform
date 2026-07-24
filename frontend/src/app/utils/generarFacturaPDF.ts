const MESES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];

function calcularNumeroDTE(uuid: string): string {
  const sinGuiones = uuid.replace(/-/g, "");
  if (sinGuiones.length < 16) return "";
  return parseInt(sinGuiones.slice(8, 16), 16).toString();
}

function fmtFecha(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  return `${String(d.getDate()).padStart(2,"0")}-${MESES[d.getMonth()]}-${d.getFullYear()}`;
}

export interface FilaPDF {
  nombre: string;
  cantidad: number;
  precio: number;
}

export interface EscuelaPDF {
  nombre: string;
  nit: string;
  codigo: string;
}

export interface ResultadoPDF {
  uuid: string;
  serie: string;
  numero_autorizacion: string;
  numero_dte: string;
  fecha_certificacion: string;
  datos_receptor?: { nombre: string; direccion: string };
}

export interface FacturaPDFData {
  escuela: EscuelaPDF;
  filas: FilaPDF[];
  cantidadAlumnos: number;
  fecha: string;
  resultado: ResultadoPDF;
  carpeta: string;
  tipo: "Pere" | "NoPere";
}

function generarNombreFactura(carpeta: string, tipo: "Pere" | "NoPere", cantidadAlumnos: number, codigo: string): string {
  const cod = codigo.charAt(0).toUpperCase() + codigo.slice(1);
  return `${carpeta}_${tipo}_${cantidadAlumnos}_${cod}`;
}

export async function generarFacturaPDF(data: FacturaPDFData): Promise<string> {
  const { escuela, filas, cantidadAlumnos, fecha, resultado, carpeta, tipo } = data;

  const nit_receptor = (escuela.nit || "CF").trim().toUpperCase() === "CF" ? "CF" : escuela.nit;
  const nombre_receptor = nit_receptor === "CF"
    ? "CONSUMIDOR FINAL"
    : (resultado.datos_receptor?.nombre || escuela.nombre).toUpperCase();
  const direccion_receptor = nit_receptor === "CF"
    ? "CIUDAD"
    : (resultado.datos_receptor?.direccion || "CIUDAD");
  const serie = resultado.serie || resultado.uuid.split("-")[0] || "";
  const numero_dte = resultado.numero_dte || calcularNumeroDTE(resultado.uuid);
  const fechaEmision = fmtFecha(fecha);
  const fechaCert = fmtFecha(resultado.fecha_certificacion || fecha);

  const nombreArchivo = generarNombreFactura(carpeta, tipo, cantidadAlumnos, escuela.codigo);

  const filasBackend = filas.map(fila => {
    const cantTotal = Math.round(fila.cantidad * cantidadAlumnos);
    const total     = cantTotal * fila.precio;
    const iva       = total * 12 / 112;
    return { nombre: fila.nombre, cant_total: cantTotal, precio_unit: fila.precio, total, iva };
  });
  const gtBackend  = filasBackend.reduce((s, f) => s + f.total, 0);
  const ivaBackend = filasBackend.reduce((s, f) => s + f.iva, 0);

  const res = await fetch("http://localhost:5000/api/v1/fel/guardar-factura", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      codigo_escuela:    escuela.codigo,
      nombre_escuela:    escuela.nombre,
      nombre_archivo:    nombreArchivo,
      uuid:              resultado.uuid,
      serie,
      numero_dte,
      nit_receptor,
      nombre_receptor,
      direccion_receptor,
      fecha_emision:     fechaEmision,
      fecha_cert:        fechaCert,
      filas:             filasBackend,
      gran_total:        gtBackend,
      total_iva:         ivaBackend,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error || "Error al guardar la factura");
  }

  const json = await res.json() as { ruta: string };
  return json.ruta;
}
