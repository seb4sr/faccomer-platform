"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface FilaFactura {
  codigo: string; nombre: string; cantidad: number; precio: number;
  subtotal_total: number; clasificacion: string; unidad_medida: string;
}
interface DatosFactura {
  perecederos: FilaFactura[]; no_perecederos: FilaFactura[]; cantidad_alumnos: number;
  opciones: string[];
}

function TablaSeccion({ titulo, filas, cantidadAlumnos }: {
  titulo: string; filas: FilaFactura[]; cantidadAlumnos: number;
}) {
  const totalSubtotal = filas.reduce((a, f) => a + f.cantidad * f.precio * cantidadAlumnos, 0);
  const totalIva = totalSubtotal * 12 / 112;

  return (
    <div className="flex-1 flex flex-col gap-3 min-w-0">
      {/* Título */}
      <div className="border-2 rounded-xl px-4 py-2.5 text-center text-sm font-bold"
        style={{ borderColor: AZUL, color: AZUL }}>
        {titulo}
      </div>

      {/* Tabla */}
      <div className="rounded-2xl overflow-hidden border-2" style={{ borderColor: AZUL }}>
        {/* Encabezado */}
        <div className="grid grid-cols-7 text-white text-xs font-bold px-3 py-3"
          style={{ backgroundColor: AZUL }}>
          <span className="text-center">#</span>
          <span className="text-center">Bien/Servicio</span>
          <span className="text-center">Cantidad</span>
          <span className="text-center">Descripcion</span>
          <span className="text-center">Precio Unitario</span>
          <span className="text-center">Subtotal</span>
          <span className="text-center">Impuesto (IVA 12%)</span>
        </div>

        {/* Filas */}
        {filas.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-8">Sin productos</p>
        ) : filas.map((fila, i) => {
          const cantTotal = Math.round(fila.cantidad * cantidadAlumnos);
          const subtotal = fila.cantidad * fila.precio * cantidadAlumnos;
          const iva = subtotal * 12 / 112;
          return (
            <div key={fila.codigo} className="grid grid-cols-7 text-sm px-3 py-3 border-b items-center"
              style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
              <span className="text-center font-medium">{i + 1}</span>
              <span className="text-center">Bien</span>
              <span className="text-center font-medium">{cantTotal}</span>
              <span className="text-center">{fila.nombre}</span>
              <span className="text-center">Q{fila.precio.toFixed(2)}</span>
              <span className="text-center font-semibold">Q{subtotal.toFixed(2)}</span>
              <span className="text-center">Q{iva.toFixed(2)}</span>
            </div>
          );
        })}

        {/* Fila Total */}
        {filas.length > 0 && (
          <div className="grid grid-cols-7 text-sm font-bold px-3 py-3 border-t-2"
            style={{ borderColor: AZUL, backgroundColor: "#e8f0fe", color: AZUL }}>
            <span className="col-span-4 text-right pr-6">Total Factura:</span>
            <span className="text-center" />
            <span className="text-center">Q{totalSubtotal.toFixed(2)}</span>
            <span className="text-center">Q{totalIva.toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* Botón Facturar */}
      <button className="w-full py-2.5 text-sm font-semibold text-white rounded-xl transition-colors"
        style={{ backgroundColor: AZUL }}
        onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
        onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
        Facturar
      </button>
    </div>
  );
}

export default function Factura() {
  const router = useRouter();
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);
  const [carpeta, setCarpeta] = useState("32026");
  const [datos, setDatos] = useState<DatosFactura | null>(null);
  const [cantidadAlumnos, setCantidadAlumnos] = useState(0);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas")
      .then(r => r.json()).then(setEscuelas);
  }, []);

  function handleBusqueda(v: string) {
    setBusqueda(v); setEscuela(null); setDatos(null); setCantidadAlumnos(0);
    if (!v.trim()) { setSugerencias([]); return; }
    setSugerencias(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(v.toLowerCase()) ||
      e.nit.toLowerCase().includes(v.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionar(e: Escuela) {
    setEscuela(e); setBusqueda(e.nombre); setSugerencias([]); setDatos(null); setCantidadAlumnos(0);
  }

  async function buscar() {
    if (!escuela || !carpeta.trim()) return;
    const res = await fetch(`http://localhost:5000/api/v1/factura/${carpeta.trim()}/${escuela.nit}`);
    const data: DatosFactura = await res.json();
    setDatos(data);
    setCantidadAlumnos(data.cantidad_alumnos);
  }

  // Precio de opción: suma de (cantidad × precio) por alumno — no cambia con cantidadAlumnos
  const precioOpcion = datos
    ? [...datos.perecederos, ...datos.no_perecederos].reduce((a, f) => a + f.cantidad * f.precio, 0)
    : 0;

  const totalGeneral = precioOpcion * cantidadAlumnos;

  return (
    <>
      <style>{`
        @page { margin: 0; }
        @media print {
          body * { visibility: hidden !important; }
          #area-factura, #area-factura * { visibility: visible !important; }
          #area-factura { position: fixed; top: 0; left: 0; width: 100%; padding: 24px; box-sizing: border-box; }
        }
      `}</style>

      <main className="min-h-screen bg-gray-100 p-6">
        <div className="w-full bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-5 min-h-[580px]">

          {/* Cabecera */}
          <div className="flex justify-between items-center">
            <p className="font-bold text-gray-800 text-xl">Factura de Alimentos de Escuela Opcion</p>
            <button onClick={() => router.push("/dashboard")}
              className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg"
              style={{ backgroundColor: AZUL }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
              ← Regresar
            </button>
          </div>

          {/* Controles */}
          <div className="flex gap-3 items-center flex-wrap">
            <div className="relative flex-1 min-w-[240px]">
              <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
                <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input value={busqueda} onChange={e => handleBusqueda(e.target.value)}
                  placeholder="Escuela" className="flex-1 text-sm outline-none text-gray-700" />
              </div>
              {sugerencias.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {sugerencias.map(e => (
                    <div key={e.nit} onClick={() => seleccionar(e)}
                      className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                      <span className="font-medium">{e.nombre}</span> — {e.nit}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-700">Entrega</span>
              <input value={carpeta} onChange={e => setCarpeta(e.target.value)}
                className="border border-gray-400 rounded-lg px-3 py-2 text-sm text-center w-28 focus:outline-none focus:ring-2 focus:ring-blue-400 text-black font-medium"
                placeholder="32026" />
            </div>

            <button onClick={buscar} disabled={!escuela}
              className="px-6 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-40"
              style={{ backgroundColor: AZUL }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
              Buscar
            </button>
          </div>

          {/* Info bar */}
          {datos && escuela && (
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl border-2"
              style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
              <div className="flex-1 min-w-[160px]">
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: AZUL }}>Escuela</p>
                <p className="text-sm font-bold text-gray-800">{escuela.nombre}</p>
              </div>
              <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                <p className="text-xs font-semibold" style={{ color: AZUL }}>NIT</p>
                <p className="text-sm font-bold ml-2 text-yellow-600">{escuela.nit}</p>
              </div>

              {/* Alumnos — editable */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                <p className="text-xs font-semibold" style={{ color: AZUL }}>Alumnos</p>
                <input
                  type="number" min={0} step={1}
                  value={cantidadAlumnos}
                  onChange={e => {
                    const n = parseInt(e.target.value);
                    setCantidadAlumnos(isNaN(n) || n < 0 ? 0 : n);
                  }}
                  className="w-16 text-center text-sm font-bold border rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-400"
                  style={{ borderColor: "#c7d8f0", color: AZUL }}
                />
              </div>

              <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                <p className="text-xs font-semibold" style={{ color: AZUL }}>Total General</p>
                <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>Q{totalGeneral.toFixed(2)}</p>
              </div>

              {cantidadAlumnos > 0 && (
                <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                  <p className="text-xs font-semibold" style={{ color: AZUL }}>Precio de Opción</p>
                  <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>Q{precioOpcion.toFixed(2)}</p>
                </div>
              )}

              {datos.opciones.length > 0 && (
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold" style={{ color: AZUL }}>Opciones</p>
                  <div className="flex gap-1.5">
                    {datos.opciones.map(op => (
                      <span key={op} className="text-xs font-bold px-2.5 py-1 rounded-full text-white"
                        style={{ backgroundColor: AZUL }}>
                        Opción {op}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tablas */}
          <div id="area-factura" className="flex-1">
            {datos ? (
              <div className="flex gap-8">
                <TablaSeccion
                  titulo="Tabla de Factura para Perecederos"
                  filas={datos.perecederos}
                  cantidadAlumnos={cantidadAlumnos}
                />
                <TablaSeccion
                  titulo="Tabla de Factura para No Perecederos"
                  filas={datos.no_perecederos}
                  cantidadAlumnos={cantidadAlumnos}
                />
              </div>
            ) : (
              <p className="text-center text-gray-400 text-sm mt-20">
                Selecciona una escuela y carpeta de entrega, luego presiona Buscar
              </p>
            )}
          </div>

        </div>
      </main>
    </>
  );
}
