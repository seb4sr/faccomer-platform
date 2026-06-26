"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import logo from "../images/logo_blass.png";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface FilaGuardada { codigo: string; nombre: string; cantidad: string; precio: string; subtotal: string; subtotal_productos: string; }
interface FilaOriginal { codigo: string; nombre: string; cantidad: string; precio: string; }
interface EntregaOpcion { archivo: string; opcion: string; codigo: string; filas: FilaGuardada[]; }

export default function Visualizar() {
  const router = useRouter();
  const printRef = useRef<HTMLDivElement>(null);

  // ── Estado sección regular ────────────────────────────────────────────────
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);
  const [carpeta, setCarpeta] = useState("32026");
  const [entregas, setEntregas] = useState<EntregaOpcion[]>([]);
  const [opcionIdx, setOpcionIdx] = useState(0);
  const [mostrandoOriginal, setMostrandoOriginal] = useState(false);
  const [filasOriginales, setFilasOriginales] = useState<FilaOriginal[]>([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas").then(r => r.json()).then(setEscuelas);
  }, []);

  // ── Sección regular ───────────────────────────────────────────────────────
  function handleBusqueda(v: string) {
    setBusqueda(v); setEscuela(null); setEntregas([]);
    if (!v.trim()) { setSugerencias([]); return; }
    setSugerencias(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(v.toLowerCase()) || e.nit.toLowerCase().includes(v.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionar(e: Escuela) {
    setEscuela(e); setBusqueda(e.nombre); setSugerencias([]); setEntregas([]); setMostrandoOriginal(false);
  }

  async function buscarEntregas() {
    if (!escuela || !carpeta.trim()) return;
    const res = await fetch(`http://localhost:5000/api/v1/visualizar/${carpeta.trim()}/${escuela.nit}`);
    setEntregas(await res.json());
    setOpcionIdx(0); setMostrandoOriginal(false);
  }

  const entrega = entregas[opcionIdx] ?? null;

  const cantidadAlumnos = (() => {
    if (!entrega) return 0;
    for (const f of entrega.filas) {
      const sub = parseFloat(f.subtotal || "0");
      const subProd = parseFloat(f.subtotal_productos || "0");
      if (sub > 0 && subProd > 0) return Math.round(subProd / sub);
    }
    return 0;
  })();

  const totalUnitario = entrega ? entrega.filas.reduce((a, f) => a + parseFloat(f.subtotal || "0"), 0) : 0;

  async function toggleOriginal() {
    if (!escuela || !entrega) return;
    if (!mostrandoOriginal) {
      const res = await fetch(`http://localhost:5000/api/v1/bolsa/${escuela.nivel.toLowerCase()}/${entrega.opcion}`);
      setFilasOriginales(await res.json());
    }
    setMostrandoOriginal(v => !v);
  }

  const totalOriginal = filasOriginales.reduce((a, f) => a + parseFloat(f.cantidad || "0") * parseFloat(f.precio || "0"), 0);
  const filasMostradas = mostrandoOriginal ? filasOriginales : (entrega?.filas ?? []);

  return (
    <>
      <style>{`
        @page { margin: 0; }
        @media print {
          body * { visibility: hidden !important; }
          #area-impresion, #area-impresion * { visibility: visible !important; }
          #area-impresion { position: fixed; top: 0; left: 0; width: 100%; padding: 24px; box-sizing: border-box; }
        }
      `}</style>

      <main className="min-h-screen bg-gray-100 flex flex-col">

        {/* Header azul */}
        <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
          <div className="max-w-6xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
            <p className="font-bold text-white text-xl">Visualizador de Escuela - Opcion</p>
            <button onClick={() => router.push("/dashboard")}
              className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
              ← Regresar
            </button>
          </div>
          {/* Controles en header */}
          <div className="max-w-6xl mx-auto px-8 pb-4 flex gap-3 items-center flex-wrap">
            <div className="relative min-w-[240px] flex-1">
              <div className="flex items-center bg-white rounded-lg px-3 py-2 gap-2">
                <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input value={busqueda} onChange={e => handleBusqueda(e.target.value)}
                  placeholder="Escuela" className="flex-1 text-sm outline-none text-gray-700" />
              </div>
              {sugerencias.length > 0 && (
                <div className="absolute z-30 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {sugerencias.map(e => (
                    <div key={e.nit} onClick={() => seleccionar(e)} className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                      <span className="font-medium">{e.nombre}</span> — {e.nit}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-blue-100">Entrega</span>
              <input value={carpeta} onChange={e => setCarpeta(e.target.value)} placeholder="32026"
                className="bg-white rounded-lg px-3 py-2 text-sm text-center w-28 focus:outline-none focus:ring-2 focus:ring-blue-300 text-black font-medium" />
            </div>
            <button onClick={buscarEntregas} disabled={!escuela}
              className="px-4 py-2 text-sm font-semibold text-white rounded-lg border border-white/30 hover:bg-white/10 disabled:opacity-40 transition-colors">
              Buscar
            </button>
            {entregas.length > 1 && (
              <select value={opcionIdx} onChange={e => { setOpcionIdx(+e.target.value); setMostrandoOriginal(false); }}
                className="bg-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                {entregas.map((en, i) => <option key={en.archivo} value={i}>Opcion {en.opcion}</option>)}
              </select>
            )}
            {entrega && (
              <button onClick={toggleOriginal}
                className="px-4 py-2 text-sm font-semibold rounded-lg border transition-colors"
                style={mostrandoOriginal
                  ? { backgroundColor: "rgba(255,255,255,0.2)", color: "#fff", borderColor: "rgba(255,255,255,0.5)" }
                  : { backgroundColor: "transparent", color: "#bfdbfe", borderColor: "rgba(255,255,255,0.3)" }}>
                {mostrandoOriginal ? "Ver Asignacion Guardada" : "Mostrar Opcion Original"}
              </button>
            )}
            {entrega && (
              <button onClick={() => window.print()}
                className="px-4 py-2 text-sm font-semibold text-white rounded-lg border border-white/30 hover:bg-white/10">
                📷 Capturar
              </button>
            )}
          </div>
        </div>

        {/* Contenido */}
        <div className="flex-1 p-6 max-w-6xl mx-auto w-full flex flex-col gap-8">

          {/* ── Sección regular ─────────────────────────────────────────────── */}
          <div id="area-impresion" ref={printRef}>
            {entrega ? (
              <div className="flex flex-col gap-3">
                {mostrandoOriginal && (
                  <div className="text-center text-xs font-semibold py-1 rounded-lg" style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
                    Mostrando opción original — sin modificaciones de entrega
                  </div>
                )}
                <div className="border-2 rounded-xl px-4 py-3 text-center font-semibold text-sm" style={{ borderColor: AZUL, color: AZUL }}>
                  {escuela?.nombre}
                </div>
                <div className="flex items-center gap-3">
                  <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm text-yellow-600 font-medium bg-white">{escuela?.nit}</div>
                  <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm font-semibold bg-white" style={{ color: AZUL }}>Opcion {entrega.opcion}</div>
                  <span className="text-sm font-semibold text-gray-700 ml-2">Cantidad de Alumnos</span>
                  <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm font-bold text-gray-800 bg-white min-w-[60px] text-center">
                    {mostrandoOriginal ? "—" : cantidadAlumnos}
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-1 rounded-2xl overflow-hidden border-2" style={{ borderColor: AZUL }}>
                    <div className="grid grid-cols-5 text-white text-xs font-bold px-3 py-2" style={{ backgroundColor: AZUL }}>
                      <span className="text-center">#</span>
                      <span className="text-center">Nombre de Producto</span>
                      <span className="text-center">Cantidad</span>
                      <span className="text-center">Precio</span>
                      <span className="text-center">Subtotal</span>
                    </div>
                    {filasMostradas.map((fila, i) => {
                      const sub = mostrandoOriginal
                        ? parseFloat((fila as FilaOriginal).cantidad || "0") * parseFloat((fila as FilaOriginal).precio || "0")
                        : parseFloat((fila as FilaGuardada).subtotal || "0");
                      return (
                        <div key={i} className="grid grid-cols-5 text-sm px-3 py-2 border-b items-center"
                          style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
                          <span className="text-center font-medium">{i + 1}</span>
                          <span className="text-center">{fila.nombre}</span>
                          <span className="text-center">{fila.cantidad}</span>
                          <span className="text-center">Q{fila.precio}</span>
                          <span className="text-center font-medium">Q{sub.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="w-48 flex flex-col gap-3 shrink-0">
                    <div className="rounded-2xl p-4 flex flex-col items-center gap-1 border-2" style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
                      <p className="text-xs font-bold" style={{ color: AZUL }}>Total</p>
                      <p className="text-xl font-bold" style={{ color: AZUL }}>Q{(mostrandoOriginal ? totalOriginal : totalUnitario).toFixed(2)}</p>
                      <p className="text-xs text-gray-500 text-center">Suma de subtotales</p>
                    </div>
                    <div className="rounded-2xl border-2 p-4 flex items-center justify-center" style={{ borderColor: AZUL }}>
                      <Image src={logo} alt="FacComer" width={120} height={120} className="object-contain" />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-center text-gray-400 text-sm mt-8">Selecciona una escuela y carpeta de entrega, luego presiona Buscar</p>
            )}
          </div>

        </div>
      </main>
    </>
  );
}
