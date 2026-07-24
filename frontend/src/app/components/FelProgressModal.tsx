"use client";

import { useState } from "react";
import { generarFacturaPDF, type FacturaPDFData } from "../utils/generarFacturaPDF";

const AZUL = "#003F87";

export type EstadoPaso = "pendiente" | "procesando" | "ok" | "error";

export interface Paso {
  label: string;
  estado: EstadoPaso;
}

export interface FelResultado {
  uuid: string;
  serie: string;
  numero_autorizacion: string;
  numero_dte: string;
  fecha_certificacion: string;
  datos_receptor?: { nombre: string; direccion: string };
}

interface Props {
  isOpen: boolean;
  pasos: Paso[];
  mensaje: string;
  error: string;
  resultado: FelResultado | null;
  facturaData: Omit<FacturaPDFData, "resultado"> | null;
  onClose: () => void;
}

function IconoPaso({ estado, index }: { estado: EstadoPaso; index: number }) {
  if (estado === "ok") {
    return (
      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    );
  }
  if (estado === "error") {
    return (
      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    );
  }
  if (estado === "procesando") {
    return <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />;
  }
  return <span className="text-gray-400 text-xs font-bold">{index + 1}</span>;
}

function colorBurbuja(estado: EstadoPaso): string {
  if (estado === "ok") return "#22c55e";
  if (estado === "error") return "#ef4444";
  if (estado === "procesando") return AZUL;
  return "#e5e7eb";
}

export function FelProgressModal({ isOpen, pasos, mensaje, error, resultado, facturaData, onClose }: Props) {
  const [descargando, setDescargando] = useState(false);
  const [rutaPDF, setRutaPDF] = useState<string | null>(null);

  if (!isOpen) return null;

  const okCount = pasos.filter(p => p.estado === "ok").length;
  const porcentaje = Math.round((okCount / pasos.length) * 100);
  const completado = resultado !== null;
  const hayError = !!error;
  const puedesCerrar = completado || hayError;
  const descargado = rutaPDF !== null;

  async function handleDescargar() {
    if (!resultado || !facturaData || descargando) return;
    setDescargando(true);
    try {
      const ruta = await generarFacturaPDF({ ...facturaData, resultado });
      setRutaPDF(ruta);
    } catch (e) {
      alert(`Error al guardar PDF: ${e instanceof Error ? e.message : e}`);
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.55)" }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 flex items-center gap-3" style={{ backgroundColor: AZUL }}>
          <svg className="w-6 h-6 text-white shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h2 className="text-white font-bold text-lg">Emitiendo Factura FEL</h2>
        </div>

        {/* Body */}
        <div className="px-6 py-6 flex flex-col gap-5">

          {/* Pasos */}
          <div className="flex flex-col gap-3">
            {pasos.map((paso, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300"
                  style={{ backgroundColor: colorBurbuja(paso.estado) }}
                >
                  <IconoPaso estado={paso.estado} index={i} />
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: paso.estado === "pendiente" ? "#9ca3af" : "#1e3a5f" }}>
                    {paso.label}
                  </p>
                  {paso.estado === "procesando" && mensaje && (
                    <p className="text-xs text-gray-500">{mensaje}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Barra de progreso */}
          <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-2 rounded-full transition-all duration-500"
              style={{
                width: `${porcentaje}%`,
                backgroundColor: hayError ? "#ef4444" : "#22c55e",
              }}
            />
          </div>

          {/* Resultado exitoso */}
          {resultado && (
            <div className="rounded-xl p-4 border-2 bg-green-50" style={{ borderColor: "#22c55e" }}>
              <p className="text-sm font-bold text-green-700 mb-2">Factura certificada exitosamente</p>
              <div className="space-y-1">
                <p className="text-xs text-gray-700 break-all">
                  <span className="font-semibold">UUID:</span> {resultado.uuid}
                </p>
                {resultado.serie && (
                  <p className="text-xs text-gray-700">
                    <span className="font-semibold">Serie:</span> {resultado.serie}
                  </p>
                )}
                {resultado.numero_dte && (
                  <p className="text-xs text-gray-700">
                    <span className="font-semibold">No. DTE:</span> {resultado.numero_dte}
                  </p>
                )}
                {resultado.numero_autorizacion && (
                  <p className="text-xs text-gray-700">
                    <span className="font-semibold">No. Autorización:</span> {resultado.numero_autorizacion}
                  </p>
                )}
                {resultado.fecha_certificacion && (
                  <p className="text-xs text-gray-700">
                    <span className="font-semibold">Certificada:</span> {resultado.fecha_certificacion}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Error */}
          {hayError && (
            <div className="rounded-xl p-4 border-2 bg-red-50 border-red-400">
              <p className="text-sm font-bold text-red-700 mb-1">Error al emitir factura</p>
              <p className="text-xs text-red-600 break-words">{error}</p>
            </div>
          )}

          {/* Botones */}
          {puedesCerrar && (
            <div className="flex flex-col gap-2">

              {/* Antes de descargar */}
              {completado && !descargado && (
                <button
                  onClick={handleDescargar}
                  disabled={descargando}
                  className="w-full py-2.5 text-sm font-semibold rounded-xl border-2 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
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
                  {descargando ? "Guardando..." : "Descargar PDF"}
                </button>
              )}

              {/* Después de descargar */}
              {descargado && (
                <>
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-50 rounded-xl px-4 py-2.5 border border-green-200">
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    Descarga completa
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
                </>
              )}

              <button
                onClick={onClose}
                className="w-full py-2.5 text-sm font-semibold text-white rounded-xl transition-colors"
                style={{ backgroundColor: AZUL }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
              >
                Cerrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
