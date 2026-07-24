"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";
const AZUL_HOVER = "#002d63";
const V_OSC = "#3d5c34";

const MESES_ES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];

function fmtFecha(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  if (isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2,"0")}-${MESES_ES[d.getMonth()]}-${d.getFullYear()}`;
}

interface ItemFactura {
  nombre: string;
  cant_total: number;
  precio_unit: number;
  total: number;
  iva: number;
}

interface DatosFactura {
  uuid: string;
  serie: string;
  numero_dte: string;
  fecha_certificacion: string;
  nit_receptor: string;
  nombre_receptor: string;
  direccion_receptor: string;
  fecha_emision: string;
  items: ItemFactura[];
  gran_total: number;
  total_iva: number;
}

export default function ConsultarFactura() {
  const router = useRouter();
  const [uuid, setUuid] = useState("");
  const [consultando, setConsultando] = useState(false);
  const [datos, setDatos] = useState<DatosFactura | null>(null);
  const [errorConsulta, setErrorConsulta] = useState("");

  const [descargando, setDescargando] = useState(false);
  const [rutaPDF, setRutaPDF] = useState<string | null>(null);

  async function handleConsultar() {
    const uuidTrimmed = uuid.trim();
    if (!uuidTrimmed) return;
    setConsultando(true);
    setErrorConsulta("");
    setDatos(null);
    setRutaPDF(null);
    try {
      const res = await fetch("http://localhost:5000/api/v1/fel/consultar-factura", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uuid: uuidTrimmed }),
      });
      const json = await res.json() as DatosFactura & { error?: string };
      if (!res.ok) throw new Error(json.error || "Error al consultar la factura");
      setDatos(json);
    } catch (e) {
      setErrorConsulta(e instanceof Error ? e.message : String(e));
    } finally {
      setConsultando(false);
    }
  }

  async function handleDescargarPDF() {
    if (!datos || descargando) return;
    setDescargando(true);
    try {
      // Carpeta fija "Consultas" — no usa el mapeo _CARPETA_ESCUELA
      // Nombre = UUID completo para que sea único y trazable
      const res = await fetch("http://localhost:5000/api/v1/fel/guardar-factura", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo_escuela:    "",
          nombre_escuela:    "Consultas",
          nombre_archivo:    `Consulta_${datos.uuid}`,
          uuid:              datos.uuid,
          serie:             datos.serie,
          numero_dte:        datos.numero_dte,
          nit_receptor:      datos.nit_receptor,
          nombre_receptor:   datos.nombre_receptor || "CONSUMIDOR FINAL",
          direccion_receptor: datos.direccion_receptor,
          fecha_emision:     fmtFecha(datos.fecha_emision),
          fecha_cert:        fmtFecha(datos.fecha_certificacion),
          filas:             datos.items,
          gran_total:        datos.gran_total,
          total_iva:         datos.total_iva,
        }),
      });
      const json = await res.json() as { ruta?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Error al generar PDF");
      setRutaPDF(json.ruta || null);
    } catch (e) {
      alert(`Error al generar PDF: ${e instanceof Error ? e.message : e}`);
    } finally {
      setDescargando(false);
    }
  }

  function handleVerFactura() {
    if (!rutaPDF) return;
    fetch("http://localhost:5000/api/v1/abrir-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruta: rutaPDF }),
    }).catch(() => {});
  }

  function handleAbrirCarpeta() {
    if (!rutaPDF) return;
    fetch("http://localhost:5000/api/v1/abrir-carpeta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruta: rutaPDF }),
    }).catch(() => {});
  }

  const fmtQ = (n: number) => `Q ${n.toFixed(2)}`;

  return (
    <main className="min-h-screen bg-gray-100">

      {/* Header */}
      <header className="w-full shadow-md" style={{ backgroundColor: AZUL }}>
        <div className="max-w-[1200px] mx-auto px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-white/60 hover:text-white transition-colors shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-3">
            <svg className="w-6 h-6 text-white shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <line x1="15.5" y1="15.5" x2="21" y2="21" strokeLinecap="round" />
            </svg>
            <div>
              <p className="text-white font-bold text-lg leading-none">Consultar Factura FEL</p>
              <p className="text-blue-200 text-xs mt-0.5">Consulta y descarga facturas certificadas por UUID</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-8 py-8 flex flex-col gap-6">

        {/* Buscador UUID */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: AZUL }}>
            UUID de la factura a consultar
          </p>
          <div className="flex gap-3">
            <input
              type="text"
              value={uuid}
              onChange={e => { setUuid(e.target.value); setErrorConsulta(""); }}
              onKeyDown={e => e.key === "Enter" && handleConsultar()}
              placeholder="Ej: A1B2C3D4-E5F6-7890-ABCD-EF1234567890"
              className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 text-sm font-mono focus:outline-none focus:border-blue-400 transition-colors"
              style={{ color: "#1e3a5f" }}
              disabled={consultando}
              spellCheck={false}
            />
            <button
              onClick={handleConsultar}
              disabled={consultando || !uuid.trim()}
              className="px-6 py-3 text-sm font-semibold text-white rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2 shrink-0"
              style={{ backgroundColor: AZUL }}
              onMouseEnter={e => { if (!consultando && uuid.trim()) e.currentTarget.style.backgroundColor = AZUL_HOVER; }}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
            >
              {consultando ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <line x1="15.5" y1="15.5" x2="21" y2="21" strokeLinecap="round" />
                </svg>
              )}
              {consultando ? "Consultando..." : "Consultar"}
            </button>
          </div>
        </div>

        {/* Error */}
        {errorConsulta && (
          <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-5">
            <p className="text-sm font-bold text-red-700 mb-1">Error al consultar</p>
            <p className="text-sm text-red-600 break-words">{errorConsulta}</p>
          </div>
        )}

        {/* Resultados */}
        {datos && (
          <>
            {/* Banda UUID */}
            <div className="rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="grid" style={{ gridTemplateColumns: "1fr 180px 200px", backgroundColor: V_OSC }}>
                <div className="px-6 py-2.5">
                  <p className="text-white text-xs font-bold uppercase tracking-widest">UUID DE CERTIFICACIÓN</p>
                </div>
                <div className="px-6 py-2.5 border-l border-white/20">
                  <p className="text-white text-xs font-bold uppercase tracking-widest">SERIE</p>
                </div>
                <div className="px-6 py-2.5 border-l border-white/20">
                  <p className="text-white text-xs font-bold uppercase tracking-widest">No. DTE</p>
                </div>
              </div>
              <div className="grid" style={{ gridTemplateColumns: "1fr 180px 200px", backgroundColor: "#daeee1" }}>
                <div className="px-6 py-4">
                  <p className="font-bold text-base font-mono leading-relaxed break-all" style={{ color: "#1e3a5f" }}>
                    {datos.uuid}
                  </p>
                </div>
                <div className="px-6 py-4 border-l border-gray-200 flex items-center justify-center">
                  <p className="font-bold text-xl" style={{ color: V_OSC }}>{datos.serie}</p>
                </div>
                <div className="px-6 py-4 border-l border-gray-200 flex items-center justify-center">
                  <p className="font-bold text-lg" style={{ color: V_OSC }}>{datos.numero_dte}</p>
                </div>
              </div>
            </div>

            {/* Info: Receptor + Fechas */}
            <div className="grid grid-cols-3 gap-5">
              <div className="col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: AZUL }}>Receptor</p>
                <div className="grid grid-cols-3 gap-x-6 gap-y-3">
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide">NIT</p>
                    <p className="text-sm font-semibold text-gray-800 mt-0.5">{datos.nit_receptor}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide">Nombre</p>
                    <p className="text-sm font-semibold text-gray-800 mt-0.5">{datos.nombre_receptor || "—"}</p>
                  </div>
                  <div className="col-span-3">
                    <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide">Dirección</p>
                    <p className="text-sm text-gray-700 mt-0.5">{datos.direccion_receptor}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: AZUL }}>Fechas</p>
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide">Emisión</p>
                    <p className="text-sm font-semibold text-gray-800 mt-0.5">
                      {datos.fecha_emision ? fmtFecha(datos.fecha_emision) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide">Certificación SAT</p>
                    <p className="text-sm font-semibold text-gray-800 mt-0.5">
                      {datos.fecha_certificacion ? fmtFecha(datos.fecha_certificacion) : "—"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabla de items */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3" style={{ backgroundColor: AZUL }}>
                <p className="text-white font-bold text-sm">Detalle de Productos / Servicios</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ backgroundColor: "#eef4ff" }}>
                      <th className="px-6 py-3 text-left text-xs font-bold uppercase text-gray-500">#</th>
                      <th className="px-6 py-3 text-left text-xs font-bold uppercase text-gray-500">Descripción</th>
                      <th className="px-6 py-3 text-right text-xs font-bold uppercase text-gray-500">Cantidad</th>
                      <th className="px-6 py-3 text-right text-xs font-bold uppercase text-gray-500">P. Unit.</th>
                      <th className="px-6 py-3 text-right text-xs font-bold uppercase text-gray-500">IVA</th>
                      <th className="px-6 py-3 text-right text-xs font-bold uppercase text-gray-500">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datos.items.map((item, i) => (
                      <tr key={i} style={{ backgroundColor: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                        <td className="px-6 py-3 text-gray-400 text-xs">{i + 1}</td>
                        <td className="px-6 py-3 font-medium text-gray-800">{item.nombre}</td>
                        <td className="px-6 py-3 text-right tabular-nums text-gray-700">{item.cant_total.toFixed(2)}</td>
                        <td className="px-6 py-3 text-right tabular-nums text-gray-700">{fmtQ(item.precio_unit)}</td>
                        <td className="px-6 py-3 text-right tabular-nums text-gray-500">{fmtQ(item.iva)}</td>
                        <td className="px-6 py-3 text-right tabular-nums font-semibold text-gray-800">{fmtQ(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ backgroundColor: "#e8f0fe" }}>
                      <td colSpan={4} className="px-6 py-3 text-right text-xs font-bold uppercase text-gray-500">
                        Total IVA incluido
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums text-xs font-semibold text-gray-600">
                        {fmtQ(datos.total_iva)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums font-extrabold text-base" style={{ color: AZUL }}>
                        {fmtQ(datos.gran_total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Acciones PDF */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
              <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: AZUL }}>
                Descargar Factura en PDF
              </p>

              {!rutaPDF ? (
                <button
                  onClick={handleDescargarPDF}
                  disabled={descargando}
                  className="w-full py-3 text-sm font-semibold rounded-xl border-2 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ borderColor: AZUL, color: AZUL, backgroundColor: "#fff" }}
                  onMouseEnter={e => { if (!descargando) e.currentTarget.style.backgroundColor = "#e8f0fe"; }}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#fff")}
                >
                  {descargando ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3" />
                    </svg>
                  )}
                  {descargando ? "Generando PDF..." : "Descargar PDF"}
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-50 rounded-xl px-4 py-2.5 border border-green-200">
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    PDF generado correctamente
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleVerFactura}
                      className="flex-1 py-2.5 text-sm font-semibold rounded-xl border-2 transition-colors flex items-center justify-center gap-1.5"
                      style={{ borderColor: AZUL, color: AZUL, backgroundColor: "#fff" }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#e8f0fe")}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#fff")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Ver Factura
                    </button>
                    <button
                      onClick={handleAbrirCarpeta}
                      className="flex-1 py-2.5 text-sm font-semibold rounded-xl border-2 transition-colors flex items-center justify-center gap-1.5"
                      style={{ borderColor: AZUL, color: AZUL, backgroundColor: "#fff" }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#e8f0fe")}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#fff")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                      </svg>
                      Abrir Folder
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

      </div>
    </main>
  );
}
