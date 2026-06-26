"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface FilaSurtido { codigo: string; nombre: string; cantidad: number; precio: number; clasificacion: string; unidad_medida: string; }
interface RegistroSurtido {
  nit: string; codigo: string; nombre_escuela: string; nivel: string;
  fecha_inicio: string; fecha_fin: string; productos: FilaSurtido[];
}

export default function VisualizarSurtido() {
  const router = useRouter();

  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);
  const [fechaIni, setFechaIni] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [registros, setRegistros] = useState<RegistroSurtido[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [buscado, setBuscado] = useState(false);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas").then(r => r.json()).then(setEscuelas);
  }, []);

  function handleBusqueda(v: string) {
    setBusqueda(v); setEscuela(null);
    if (!v.trim()) { setSugerencias([]); return; }
    setSugerencias(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(v.toLowerCase()) || e.nit.toLowerCase().includes(v.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionar(e: Escuela) {
    setEscuela(e); setBusqueda(e.nombre); setSugerencias([]);
    setRegistros([]); setBuscado(false);
  }

  async function buscar() {
    if (!escuela) return;
    setBuscando(true); setBuscado(false); setRegistros([]);
    const params = new URLSearchParams();
    if (fechaIni) params.set("fecha_inicio", fechaIni);
    if (fechaFin) params.set("fecha_fin", fechaFin);
    const res = await fetch(`http://localhost:5000/api/v1/surtido/${escuela.nit}?${params}`);
    setRegistros(await res.json());
    setBuscando(false); setBuscado(true);
  }

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-[1400px] mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <p className="font-bold text-white text-xl">Surtido Semanal de Alimentos</p>
          <button onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
            ← Regresar
          </button>
        </div>

        {/* Controles de búsqueda en header */}
        <div className="max-w-[1400px] mx-auto px-8 pb-4 flex flex-wrap gap-3 items-end">

          {/* Escuela autocomplete */}
          <div className="relative flex-1 min-w-[260px]">
            <div className="flex items-center bg-white rounded-lg px-3 py-2 gap-2">
              <svg className="w-4 h-4 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input value={busqueda} onChange={e => handleBusqueda(e.target.value)}
                placeholder="Buscar escuela por nombre o NIT..." className="flex-1 text-sm outline-none text-gray-700" />
            </div>
            {sugerencias.length > 0 && (
              <div className="absolute z-30 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerencias.map(e => (
                  <div key={e.nit} onClick={() => seleccionar(e)}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                    <span className="font-medium">{e.nombre}</span>
                    <span className="text-gray-400 ml-1">— {e.nit}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fechas */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-blue-100">Fecha Inicio</span>
            <input type="date" value={fechaIni} onChange={e => setFechaIni(e.target.value)}
              className="bg-white rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-300" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-blue-100">Fecha Fin</span>
            <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)}
              className="bg-white rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-300" />
          </div>

          {/* Botón buscar */}
          <button onClick={buscar} disabled={!escuela || buscando}
            className="px-5 py-2 text-sm font-semibold text-white rounded-lg border border-white/30 hover:bg-white/10 disabled:opacity-40 transition-colors">
            {buscando ? "Buscando..." : "Buscar"}
          </button>
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 p-6 max-w-[1400px] mx-auto w-full flex flex-col gap-4">

        {/* Info escuela seleccionada */}
        {escuela && (
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl border-2"
            style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
            <div className="flex-1 min-w-[160px]">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: AZUL }}>Escuela seleccionada</p>
              <p className="text-sm font-bold text-gray-800">{escuela.nombre}</p>
            </div>
            <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
              <p className="text-xs font-semibold" style={{ color: AZUL }}>NIT</p>
              <p className="text-sm font-bold ml-2 text-yellow-600">{escuela.nit}</p>
            </div>
            <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
              <p className="text-xs font-semibold" style={{ color: AZUL }}>Nivel</p>
              <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>{escuela.nivel}</p>
            </div>
          </div>
        )}

        {/* Estado inicial */}
        {!buscado && !buscando && (
          <p className="text-center text-gray-400 text-sm mt-16">
            Selecciona una escuela y presiona Buscar para ver los registros de surtido semanal
          </p>
        )}

        {/* Sin resultados */}
        {buscado && registros.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-10">
            No se encontraron registros de surtido para esta escuela{fechaIni || fechaFin ? " en el rango de fechas indicado" : ""}.
          </p>
        )}

        {/* Resultados */}
        {registros.map((reg, ri) => {
          const total = reg.productos.reduce((a, p) => a + p.cantidad * p.precio, 0);
          return (
            <div key={ri} className="bg-white rounded-2xl border-2 overflow-hidden" style={{ borderColor: AZUL }}>

              {/* Encabezado del registro */}
              <div className="px-5 py-3 flex flex-wrap items-center gap-3" style={{ backgroundColor: "#e8f0fe" }}>
                <div className="flex-1 min-w-[150px]">
                  <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: AZUL }}>Escuela</p>
                  <p className="text-sm font-bold text-gray-800">{reg.nombre_escuela}</p>
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                  <p className="text-xs font-semibold" style={{ color: AZUL }}>NIT</p>
                  <p className="text-sm font-bold ml-2 text-yellow-600">{reg.nit}</p>
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                  <p className="text-xs font-semibold" style={{ color: AZUL }}>Nivel</p>
                  <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>{reg.nivel}</p>
                </div>
                {(reg.fecha_inicio || reg.fecha_fin) && (
                  <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                    <p className="text-xs font-semibold" style={{ color: AZUL }}>Período</p>
                    <p className="text-sm font-bold ml-2 text-gray-700">
                      {reg.fecha_inicio || "—"} → {reg.fecha_fin || "—"}
                    </p>
                  </div>
                )}
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                  <p className="text-xs font-semibold" style={{ color: AZUL }}>Total</p>
                  <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>Q{total.toFixed(2)}</p>
                </div>
              </div>

              {/* Tabla de productos */}
              <div className="grid grid-cols-6 text-white text-xs font-bold px-3 py-2" style={{ backgroundColor: AZUL }}>
                <span className="text-center">#</span>
                <span className="text-center">Código</span>
                <span className="col-span-2 text-center">Nombre</span>
                <span className="text-center">Cantidad</span>
                <span className="text-center">Precio Unit.</span>
              </div>

              {reg.productos.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-6">Sin productos registrados</p>
              ) : reg.productos.map((p, i) => (
                <div key={p.codigo} className="grid grid-cols-6 text-sm px-3 py-2 border-b items-center"
                  style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
                  <span className="text-center font-medium">{i + 1}</span>
                  <span className="text-center text-xs text-blue-600 font-medium">{p.codigo}</span>
                  <span className="col-span-2 text-center">{p.nombre}</span>
                  <span className="text-center font-semibold">{p.cantidad}</span>
                  <span className="text-center">Q{p.precio.toFixed(2)}</span>
                </div>
              ))}

              {/* Total del registro */}
              <div className="grid grid-cols-6 text-sm font-bold px-3 py-2 border-t-2"
                style={{ borderColor: AZUL, backgroundColor: "#e8f0fe", color: AZUL }}>
                <span className="col-span-5 text-right pr-4">Total Compras:</span>
                <span className="text-center">Q{total.toFixed(2)}</span>
              </div>

            </div>
          );
        })}

      </div>
    </main>
  );
}
