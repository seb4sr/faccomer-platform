"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface Fila { codigo: string; nombre: string; cantidad: string; precio: string; subtotal: string; subtotal_productos: string; }
interface EntregaOpcion { archivo: string; opcion: string; codigo: string; filas: Fila[]; }

export default function Empacar() {
  const router = useRouter();
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);
  const [carpeta, setCarpeta] = useState("32026");
  const [entregas, setEntregas] = useState<EntregaOpcion[]>([]);
  const [opcionIdx, setOpcionIdx] = useState(0);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas").then(r => r.json()).then(setEscuelas);
  }, []);

  function handleBusqueda(v: string) {
    setBusqueda(v); setEscuela(null); setEntregas([]);
    if (!v.trim()) { setSugerencias([]); return; }
    setSugerencias(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(v.toLowerCase()) || e.nit.toLowerCase().includes(v.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionar(e: Escuela) {
    setEscuela(e); setBusqueda(e.nombre); setSugerencias([]); setEntregas([]);
  }

  async function buscar() {
    if (!escuela || !carpeta.trim()) return;
    const res = await fetch(`http://localhost:5000/api/v1/visualizar/${carpeta.trim()}/${escuela.nit}`);
    setEntregas(await res.json());
    setOpcionIdx(0);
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

  return (
    <>
      <style>{`
        @page { margin: 0; }
        @media print {
          body * { visibility: hidden !important; }
          #area-empacar, #area-empacar * { visibility: visible !important; }
          #area-empacar { position: fixed; top: 0; left: 0; width: 100%; padding: 24px; box-sizing: border-box; }
        }
      `}</style>

      <main className="min-h-screen bg-gray-100 flex flex-col">

        {/* Header azul */}
        <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
          <div className="max-w-6xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
            <p className="font-bold text-white text-xl">Visualizador de Escuela - Opcion para Empacar</p>
            <button onClick={() => router.push("/dashboard")}
              className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
              ← Regresar
            </button>
          </div>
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
            <button onClick={buscar} disabled={!escuela}
              className="px-4 py-2 text-sm font-semibold text-white rounded-lg border border-white/30 hover:bg-white/10 disabled:opacity-40 transition-colors">
              Buscar
            </button>
            {entregas.length > 1 && (
              <select value={opcionIdx} onChange={e => setOpcionIdx(+e.target.value)}
                className="bg-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                {entregas.map((en, i) => <option key={en.archivo} value={i}>Opcion {en.opcion}</option>)}
              </select>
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
        <div className="flex-1 p-6 max-w-6xl mx-auto w-full">
          <div id="area-empacar">
            {entrega ? (
              <div className="flex flex-col gap-3">
                <div className="border-2 rounded-xl px-4 py-3 text-center font-semibold text-sm" style={{ borderColor: AZUL, color: AZUL }}>
                  {escuela?.nombre}
                </div>
                <div className="flex items-center gap-3">
                  <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm text-yellow-600 font-medium bg-white">{escuela?.nit}</div>
                  <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm font-semibold bg-white" style={{ color: AZUL }}>Opcion {entrega.opcion}</div>
                  <span className="text-sm font-semibold ml-2" style={{ color: AZUL }}>Cantidad de Alumnos</span>
                  <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm font-bold text-gray-800 bg-white min-w-[60px] text-center">{cantidadAlumnos}</div>
                </div>
                <div className="rounded-2xl overflow-hidden border-2" style={{ borderColor: AZUL }}>
                  <div className="grid grid-cols-6 text-white text-xs font-bold px-3 py-2" style={{ backgroundColor: AZUL }}>
                    <span className="text-center">#</span>
                    <span className="text-center">Nombre de Producto</span>
                    <span className="text-center">Cantidad</span>
                    <span className="text-center">Precio</span>
                    <span className="text-center">Subtotal</span>
                    <span className="text-center">Total Unidades (cantidad × alumnos)</span>
                  </div>
                  {entrega.filas.map((fila, i) => (
                    <div key={i} className="grid grid-cols-6 text-sm px-3 py-2 border-b items-center"
                      style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
                      <span className="text-center font-medium">{i + 1}</span>
                      <span className="text-center">{fila.nombre}</span>
                      <span className="text-center">{fila.cantidad}</span>
                      <span className="text-center">Q{fila.precio}</span>
                      <span className="text-center">Q{parseFloat(fila.subtotal || "0").toFixed(2)}</span>
                      <span className="text-center font-semibold">{Math.round(parseFloat(fila.cantidad || "0") * cantidadAlumnos)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-gray-400 text-sm mt-16">Selecciona una escuela y carpeta de entrega, luego presiona Buscar</p>
            )}
          </div>
        </div>

      </main>
    </>
  );
}
