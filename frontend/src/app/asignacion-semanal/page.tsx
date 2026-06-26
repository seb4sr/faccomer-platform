"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "../components/ConfirmModal";

const AZUL = "#003F87";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface Producto { codigo: string; nombre: string; precio: string; clasificacion: string; unidad_medida: string; }
interface FilaSurtido { codigo: string; nombre: string; cantidad: number; precio: number; clasificacion: string; unidad_medida: string; }

export default function AsignacionSemanal() {
  const router = useRouter();

  // Escuela
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busquedaEsc, setBusquedaEsc] = useState("");
  const [sugerenciasEsc, setSugerenciasEsc] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);

  // Productos
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busquedaProd, setBusquedaProd] = useState("");
  const [sugerenciasProd, setSugerenciasProd] = useState<Producto[]>([]);

  // Tabla
  const [filas, setFilas] = useState<FilaSurtido[]>([]);
  const [editando, setEditando] = useState<string | null>(null);
  const [confirmarEliminar, setConfirmarEliminar] = useState<string | null>(null);

  // Fechas
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");

  // Estado guardado
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas").then(r => r.json()).then(setEscuelas);
    fetch("http://localhost:5000/api/v1/productos").then(r => r.json()).then(setProductos);
  }, []);

  // ── Escuela ──────────────────────────────────────────────────────────────────
  function handleBusquedaEsc(v: string) {
    setBusquedaEsc(v); setEscuela(null);
    if (!v.trim()) { setSugerenciasEsc([]); return; }
    setSugerenciasEsc(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(v.toLowerCase()) ||
      e.nit.toLowerCase().includes(v.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionarEscuela(e: Escuela) {
    setEscuela(e); setBusquedaEsc(e.nombre); setSugerenciasEsc([]);
    setGuardado(false); setError("");
  }

  // ── Productos ────────────────────────────────────────────────────────────────
  function handleBusquedaProd(v: string) {
    setBusquedaProd(v);
    if (!v.trim()) { setSugerenciasProd([]); return; }
    const yaAgregados = new Set(filas.map(f => f.codigo));
    setSugerenciasProd(productos.filter(p =>
      (p.nombre.toLowerCase().includes(v.toLowerCase()) ||
       p.codigo.toLowerCase().includes(v.toLowerCase())) &&
      !yaAgregados.has(p.codigo)
    ).slice(0, 6));
  }

  function agregarProducto(p: Producto) {
    setFilas(prev => [...prev, {
      codigo: p.codigo,
      nombre: p.nombre,
      cantidad: 1,
      precio: parseFloat(p.precio) || 0,
      clasificacion: p.clasificacion,
      unidad_medida: p.unidad_medida,
    }]);
    setBusquedaProd(""); setSugerenciasProd([]);
    setGuardado(false);
  }

  function editarFila(codigo: string, campo: "cantidad" | "precio", valor: string) {
    const n = parseFloat(valor);
    setFilas(prev => prev.map(f =>
      f.codigo === codigo ? { ...f, [campo]: isNaN(n) || n < 0 ? 0 : n } : f
    ));
  }

  function eliminarFila(codigo: string) {
    setFilas(prev => prev.filter(f => f.codigo !== codigo));
    if (editando === codigo) setEditando(null);
    setConfirmarEliminar(null);
  }

  // ── Guardar ──────────────────────────────────────────────────────────────────
  async function guardar() {
    if (!escuela || filas.length === 0) return;
    setError(""); setGuardando(true);
    try {
      const res = await fetch("http://localhost:5000/api/v1/asignacion-surtido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nit: escuela.nit,
          codigo: escuela.codigo,
          nombre_escuela: escuela.nombre,
          nivel: escuela.nivel,
          fecha_inicio: fechaInicio,
          fecha_fin: fechaFin,
          productos: filas.map(f => ({
            codigo: f.codigo,
            nombre: f.nombre,
            cantidad: f.cantidad,
            precio: f.precio,
            clasificacion: f.clasificacion,
            unidad_medida: f.unidad_medida,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok) setGuardado(true);
      else setError(data.message || "Error al guardar");
    } catch { setError("No se pudo conectar con el servidor"); }
    finally { setGuardando(false); }
  }

  const totalGeneral = filas.reduce((a, f) => a + f.cantidad * f.precio, 0);
  const nombreArchivo = escuela ? `${escuela.nit}_${escuela.codigo}.json` : "nit_codigo.json";

  const filaAEliminar = filas.find(f => f.codigo === confirmarEliminar);

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">
      {confirmarEliminar && filaAEliminar && (
        <ConfirmModal
          mensaje={`¿Eliminar "${filaAEliminar.nombre}" de la lista?`}
          onConfirmar={() => eliminarFila(confirmarEliminar)}
          onCancelar={() => setConfirmarEliminar(null)}
        />
      )}

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-6xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <p className="font-bold text-white text-xl">Asignación de Alimentos Semanales - Escuela</p>
          <button onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
            ← Regresar
          </button>
        </div>

        {/* Buscador escuela en header */}
        <div className="max-w-6xl mx-auto px-8 pb-4">
          <div className="relative max-w-lg">
            <div className="flex items-center bg-white rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input value={busquedaEsc} onChange={e => handleBusquedaEsc(e.target.value)}
                placeholder="Buscar escuela por nombre o NIT..."
                className="flex-1 text-sm outline-none text-gray-700" />
            </div>
            {sugerenciasEsc.length > 0 && (
              <div className="absolute z-30 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerenciasEsc.map(e => (
                  <div key={e.nit} onClick={() => seleccionarEscuela(e)}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                    <span className="font-medium">{e.nombre}</span>
                    <span className="text-gray-400 ml-2">— {e.nit} ({e.nivel})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 p-6 max-w-6xl mx-auto w-full flex flex-col gap-4">

        {/* Info escuela */}
        {escuela && (
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl border-2 bg-white" style={{ borderColor: AZUL }}>
            <div className="flex-1 min-w-[160px]">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: AZUL }}>Escuela</p>
              <p className="text-sm font-bold text-gray-800">{escuela.nombre}</p>
            </div>
            <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-gray-50" style={{ borderColor: "#c7d8f0" }}>
              <p className="text-xs font-semibold" style={{ color: AZUL }}>NIT</p>
              <p className="text-sm font-bold ml-2 text-yellow-600">{escuela.nit}</p>
            </div>
            <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-gray-50" style={{ borderColor: "#c7d8f0" }}>
              <p className="text-xs font-semibold" style={{ color: AZUL }}>Nivel</p>
              <p className="text-sm font-bold ml-2" style={{ color: AZUL }}>{escuela.nivel}</p>
            </div>
            <div className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-gray-50" style={{ borderColor: "#c7d8f0" }}>
              <p className="text-xs font-semibold" style={{ color: AZUL }}>Archivo</p>
              <p className="text-xs font-bold ml-2 text-blue-600">{nombreArchivo}</p>
            </div>
          </div>
        )}

        {/* Buscador de productos */}
        {escuela && (
          <div className="relative">
            <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2 bg-white">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <input value={busquedaProd} onChange={e => handleBusquedaProd(e.target.value)}
                placeholder="Agregar producto por nombre o código..."
                className="flex-1 text-sm outline-none text-gray-700" />
            </div>
            {sugerenciasProd.length > 0 && (
              <div className="absolute z-20 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerenciasProd.map(p => (
                  <div key={p.codigo} onClick={() => agregarProducto(p)}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer flex justify-between items-center gap-4">
                    <div>
                      <span className="font-medium">{p.nombre}</span>
                      <span className="text-xs text-gray-400 ml-2">{p.codigo}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={p.clasificacion === "Perecedero"
                          ? { backgroundColor: "#fef3c7", color: "#92400e" }
                          : { backgroundColor: "#dbeafe", color: "#1e40af" }}>
                        {p.clasificacion}
                      </span>
                      <span className="text-xs font-semibold text-gray-500">Q{parseFloat(p.precio).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tabla + panel derecho */}
        {escuela && (
          <div className="flex gap-4 flex-1">

            {/* Tabla */}
            <div className="flex-1 rounded-2xl overflow-hidden border-2" style={{ borderColor: AZUL }}>
              {/* Encabezado */}
              <div className="grid grid-cols-8 text-white text-xs font-bold px-3 py-3" style={{ backgroundColor: AZUL }}>
                <span className="text-center">#</span>
                <span className="text-center">Código</span>
                <span className="col-span-2 text-center">Nombre</span>
                <span className="text-center">Cantidad</span>
                <span className="text-center">Precio</span>
                <span className="text-center">Subtotal</span>
                <span className="text-center">Acciones</span>
              </div>

              {filas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-16">Agrega productos usando el buscador de arriba</p>
              ) : filas.map((fila, i) => {
                const subtotal = fila.cantidad * fila.precio;
                const enEdicion = editando === fila.codigo;
                const inputCls = (activo: boolean) =>
                  `w-full text-center text-xs border rounded px-1 py-0.5 focus:outline-none transition-colors ${
                    activo
                      ? "border-blue-400 bg-white text-gray-800 focus:ring-1 focus:ring-blue-400"
                      : "border-transparent bg-transparent text-gray-700 cursor-default"
                  }`;
                return (
                  <div key={fila.codigo}
                    className="grid grid-cols-8 text-sm px-3 py-2 border-b items-center"
                    style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
                    <span className="text-center font-medium">{i + 1}</span>
                    <span className="text-center text-xs text-blue-600 font-medium">{fila.codigo}</span>
                    <span className="col-span-2 text-center px-2">{fila.nombre}</span>

                    {/* Cantidad */}
                    <div className="px-1">
                      <input type="number" min={0} step={1} value={fila.cantidad}
                        onChange={e => editarFila(fila.codigo, "cantidad", e.target.value)}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>

                    {/* Precio */}
                    <div className="px-1">
                      <input type="number" min={0} step={0.01} value={fila.precio}
                        onChange={e => editarFila(fila.codigo, "precio", e.target.value)}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>

                    <span className="text-center font-semibold">Q{subtotal.toFixed(2)}</span>

                    {/* Acciones */}
                    <div className="flex items-center justify-center gap-1">
                      {enEdicion ? (
                        <>
                          <button onClick={() => setEditando(null)}
                            className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                            style={{ backgroundColor: "#16a34a" }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#15803d")}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#16a34a")}>
                            Guardar
                          </button>
                          <button onClick={() => setConfirmarEliminar(fila.codigo)}
                            className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors">
                            Eliminar
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => setEditando(fila.codigo)}
                            className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                            style={{ backgroundColor: AZUL }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                            Editar
                          </button>
                          <button onClick={() => setConfirmarEliminar(fila.codigo)}
                            className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors">
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Total */}
              {filas.length > 0 && (
                <div className="grid grid-cols-8 text-sm font-bold px-3 py-3 border-t-2"
                  style={{ borderColor: AZUL, backgroundColor: "#e8f0fe", color: AZUL }}>
                  <span className="col-span-6 text-right pr-4">Total:</span>
                  <span className="text-center">Q{totalGeneral.toFixed(2)}</span>
                  <span />
                </div>
              )}
            </div>

            {/* Panel derecho */}
            <div className="w-52 shrink-0 flex flex-col gap-3">

              {/* Total */}
              <div className="rounded-2xl p-4 flex flex-col items-center gap-1 border-2" style={{ borderColor: AZUL, backgroundColor: "#e8f0fe" }}>
                <p className="text-xs font-bold" style={{ color: AZUL }}>Total General</p>
                <p className="text-xl font-bold" style={{ color: AZUL }}>Q{totalGeneral.toFixed(2)}</p>
                <p className="text-xs text-gray-500">{filas.length} producto{filas.length !== 1 ? "s" : ""}</p>
              </div>

              {/* Fechas */}
              <div className="rounded-2xl border-2 p-4 flex flex-col gap-3 bg-white" style={{ borderColor: AZUL }}>
                <p className="text-xs font-bold text-center" style={{ color: AZUL }}>Período de Entrega</p>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-gray-600">Fecha Inicio</label>
                  <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-gray-600">Fecha Fin</label>
                  <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
                </div>
              </div>

              {/* Archivo destino */}
              <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2">
                <p className="text-xs text-blue-600 font-semibold text-center">Guardar como</p>
                <p className="text-xs text-blue-700 text-center break-all font-medium mt-0.5">{nombreArchivo}</p>
              </div>

              {error && <p className="text-red-500 text-xs text-center">{error}</p>}
              {guardado && <p className="text-green-600 text-xs text-center font-semibold">Guardado correctamente</p>}

              <button onClick={guardar}
                disabled={!escuela || filas.length === 0 || guardando}
                className="w-full py-2.5 text-sm font-semibold text-white rounded-xl transition-colors disabled:opacity-40"
                style={{ backgroundColor: AZUL }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                {guardando ? "Guardando..." : "Guardar Asignación"}
              </button>

            </div>
          </div>
        )}

        {!escuela && (
          <p className="text-center text-gray-400 text-sm mt-20">
            Busca y selecciona una escuela para comenzar
          </p>
        )}

      </div>
    </main>
  );
}
