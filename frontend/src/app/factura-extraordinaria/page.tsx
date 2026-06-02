"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface Producto { codigo: string; nombre: string; precio: string; clasificacion: string; unidad_medida: string; }
interface FilaFactura {
  codigo: string; nombre: string; precio: number; cantidad: number;
  clasificacion: string; unidad_medida: string;
}

export default function FacturaExtraordinaria() {
  const router = useRouter();

  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busquedaEscuela, setBusquedaEscuela] = useState("");
  const [sugerenciasEscuela, setSugerenciasEscuela] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);

  const [productos, setProductos] = useState<Producto[]>([]);
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [sugerenciasProducto, setSugerenciasProducto] = useState<Producto[]>([]);

  const [filas, setFilas] = useState<FilaFactura[]>([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas").then(r => r.json()).then(setEscuelas);
    fetch("http://localhost:5000/api/v1/productos").then(r => r.json()).then(setProductos);
  }, []);

  function handleBusquedaEscuela(v: string) {
    setBusquedaEscuela(v); setEscuela(null);
    if (!v.trim()) { setSugerenciasEscuela([]); return; }
    setSugerenciasEscuela(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(v.toLowerCase()) ||
      e.nit.toLowerCase().includes(v.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionarEscuela(e: Escuela) {
    setEscuela(e); setBusquedaEscuela(e.nombre); setSugerenciasEscuela([]);
  }

  function handleBusquedaProducto(v: string) {
    setBusquedaProducto(v);
    if (!v.trim()) { setSugerenciasProducto([]); return; }
    const yaAgregados = new Set(filas.map(f => f.codigo));
    setSugerenciasProducto(productos.filter(p =>
      (p.nombre.toLowerCase().includes(v.toLowerCase()) ||
       p.codigo.toLowerCase().includes(v.toLowerCase())) &&
      !yaAgregados.has(p.codigo)
    ).slice(0, 6));
  }

  function agregarProducto(p: Producto) {
    setFilas(prev => [...prev, {
      codigo: p.codigo,
      nombre: p.nombre,
      precio: parseFloat(p.precio) || 0,
      cantidad: 1,
      clasificacion: p.clasificacion,
      unidad_medida: p.unidad_medida,
    }]);
    setBusquedaProducto(""); setSugerenciasProducto([]);
  }

  function editarCantidad(codigo: string, valor: string) {
    const n = parseFloat(valor);
    setFilas(prev => prev.map(f =>
      f.codigo === codigo ? { ...f, cantidad: isNaN(n) || n < 0 ? 0 : n } : f
    ));
  }

  function eliminarFila(codigo: string) {
    setFilas(prev => prev.filter(f => f.codigo !== codigo));
  }

  const totalSubtotal = filas.reduce((a, f) => a + f.cantidad * f.precio, 0);
  const totalIva = totalSubtotal * 12 / 112;

  return (
    <>
      <style>{`
        @page { margin: 0; }
        @media print {
          body * { visibility: hidden !important; }
          #area-factura-ext, #area-factura-ext * { visibility: visible !important; }
          #area-factura-ext { position: fixed; top: 0; left: 0; width: 100%; padding: 24px; box-sizing: border-box; }
        }
      `}</style>

      <main className="min-h-screen bg-gray-100 p-6">
        <div className="w-full bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-5 min-h-[580px]">

          {/* Cabecera */}
          <div className="flex justify-between items-center">
            <p className="font-bold text-gray-800 text-xl">Factura Extraordinaria</p>
            <div className="flex gap-2">
              {filas.length > 0 && (
                <button onClick={() => window.print()}
                  className="px-4 py-2 text-sm font-semibold text-white rounded-lg"
                  style={{ backgroundColor: "#16a34a" }}>
                  📷 Capturar
                </button>
              )}
              <button onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg"
                style={{ backgroundColor: AZUL }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                ← Regresar
              </button>
            </div>
          </div>

          {/* Controles */}
          <div className="flex gap-3 items-start flex-wrap">
            {/* Buscador escuela */}
            <div className="relative flex-1 min-w-[240px]">
              <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
                <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input value={busquedaEscuela} onChange={e => handleBusquedaEscuela(e.target.value)}
                  placeholder="Buscar escuela..." className="flex-1 text-sm outline-none text-gray-700" />
              </div>
              {sugerenciasEscuela.length > 0 && (
                <div className="absolute z-20 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {sugerenciasEscuela.map(e => (
                    <div key={e.nit} onClick={() => seleccionarEscuela(e)}
                      className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                      <span className="font-medium">{e.nombre}</span> — {e.nit}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Buscador producto */}
            <div className="relative flex-1 min-w-[240px]">
              <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
                <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <input value={busquedaProducto} onChange={e => handleBusquedaProducto(e.target.value)}
                  placeholder="Agregar producto a la factura..." className="flex-1 text-sm outline-none text-gray-700" />
              </div>
              {sugerenciasProducto.length > 0 && (
                <div className="absolute z-20 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {sugerenciasProducto.map(p => (
                    <div key={p.codigo} onClick={() => agregarProducto(p)}
                      className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer flex justify-between items-center gap-2">
                      <span className="font-medium">{p.nombre}</span>
                      <span className="text-xs text-gray-400 shrink-0">Q{parseFloat(p.precio).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Info bar escuela */}
          {escuela && (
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
              {filas.length > 0 && (
                <>
                  <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                    <p className="text-xs font-semibold" style={{ color: AZUL }}>Total</p>
                    <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>Q{totalSubtotal.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#c7d8f0" }}>
                    <p className="text-xs font-semibold" style={{ color: AZUL }}>IVA Total</p>
                    <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>Q{totalIva.toFixed(2)}</p>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tabla */}
          <div id="area-factura-ext" className="flex-1">
            {filas.length === 0 ? (
              <p className="text-center text-gray-400 text-sm mt-20">
                Busca y agrega productos para construir la factura extraordinaria
              </p>
            ) : (
              <div className="flex flex-col gap-3">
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
                  {filas.map((fila, i) => {
                    const subtotal = fila.cantidad * fila.precio;
                    const iva = subtotal * 12 / 112;
                    return (
                      <div key={fila.codigo} className="grid grid-cols-7 text-sm px-3 py-2 border-b items-center"
                        style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
                        <span className="text-center font-medium">{i + 1}</span>
                        <span className="text-center">Bien</span>
                        <div className="flex items-center justify-center">
                          <input
                            type="number" min={0} step={1}
                            value={fila.cantidad}
                            onChange={e => editarCantidad(fila.codigo, e.target.value)}
                            className="w-16 text-center text-sm border rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-400"
                            style={{ borderColor: "#c7d8f0", color: "#1e3a5f" }}
                          />
                        </div>
                        <span className="text-center">{fila.nombre}</span>
                        <span className="text-center">Q{fila.precio.toFixed(2)}</span>
                        <span className="text-center font-semibold">Q{subtotal.toFixed(2)}</span>
                        <div className="flex items-center justify-center gap-2">
                          <span>Q{iva.toFixed(2)}</span>
                          <button onClick={() => eliminarFila(fila.codigo)}
                            className="text-red-400 hover:text-red-600 font-bold text-xs leading-none print:hidden"
                            title="Eliminar fila">✕</button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Total */}
                  <div className="grid grid-cols-7 text-sm font-bold px-3 py-3 border-t-2"
                    style={{ borderColor: AZUL, backgroundColor: "#e8f0fe", color: AZUL }}>
                    <span className="col-span-4 text-right pr-6">Total Factura:</span>
                    <span className="text-center" />
                    <span className="text-center">Q{totalSubtotal.toFixed(2)}</span>
                    <span className="text-center">Q{totalIva.toFixed(2)}</span>
                  </div>
                </div>

                {/* Botón Facturar */}
                <button className="w-full py-2.5 text-sm font-semibold text-white rounded-xl transition-colors print:hidden"
                  style={{ backgroundColor: AZUL }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                  Facturar
                </button>
              </div>
            )}
          </div>

        </div>
      </main>
    </>
  );
}
