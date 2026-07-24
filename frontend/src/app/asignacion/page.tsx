"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "../components/ConfirmModal";

const AZUL = "#003F87";
type Opcion = "A" | "B" | "C" | "D";

interface Escuela { codigo: string; nombre: string; nit: string; nivel: string; }
interface Fila { codigo: string; nombre: string; cantidad: string; precio: string; }
interface Producto { codigo: string; nombre: string; precio: string; clasificacion: string; unidad_medida: string; }

export default function Asignacion() {
  const router = useRouter();
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);
  const [opcion, setOpcion] = useState<Opcion | "">("");
  const [cantidadAlumnos, setCantidadAlumnos] = useState("");
  const [filas, setFilas] = useState<Fila[]>([]);
  const [carpeta, setCarpeta] = useState("");
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState("");

  // Edición inline de filas (embebida en la tabla)
  const [editando, setEditando] = useState<string | null>(null);
  const [formEdit, setFormEdit] = useState({ nombre: "", cantidad: "", precio: "" });
  const [confirmarEliminar, setConfirmarEliminar] = useState<Fila | null>(null);

  // Modo edición: solo habilita el buscador para agregar productos nuevos a la opción
  const [modoEdicion, setModoEdicion] = useState(false);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [sugerenciasProducto, setSugerenciasProducto] = useState<Producto[]>([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas").then(res => res.json()).then(setEscuelas);
    fetch("http://localhost:5000/api/v1/productos").then(res => res.json()).then(setProductos);
  }, []);

  useEffect(() => {
    if (!escuela || !opcion) return;
    fetch(`http://localhost:5000/api/v1/bolsa/${escuela.nivel.toLowerCase()}/${opcion}`).then(res => res.json()).then(setFilas);
  }, [escuela, opcion]);

  const nombreArchivo = escuela && opcion ? `${escuela.nit}_${escuela.codigo}_${opcion}.json` : "";

  function handleBusqueda(valor: string) {
    setBusqueda(valor); setEscuela(null); setFilas([]);
    if (!valor.trim()) { setSugerencias([]); return; }
    setSugerencias(escuelas.filter(e =>
      e.nombre.toLowerCase().includes(valor.toLowerCase()) || e.nit.toLowerCase().includes(valor.toLowerCase())
    ).slice(0, 6));
  }

  function seleccionar(esc: Escuela) {
    setEscuela(esc); setBusqueda(esc.nombre); setSugerencias([]); setGuardado(false); setError("");
    setModoEdicion(false); setEditando(null); setBusquedaProducto(""); setSugerenciasProducto([]);
  }

  function handleOpcionChange(valor: Opcion | "") {
    setOpcion(valor); setGuardado(false);
    setModoEdicion(false); setEditando(null); setBusquedaProducto(""); setSugerenciasProducto([]);
    if (!valor || !escuela) setFilas([]);
  }

  function handleBusquedaProducto(valor: string) {
    setBusquedaProducto(valor);
    if (!valor.trim()) { setSugerenciasProducto([]); return; }
    const yaAgregados = new Set(filas.map(f => f.codigo));
    setSugerenciasProducto(productos.filter(p =>
      (p.nombre.toLowerCase().includes(valor.toLowerCase()) || p.codigo.toLowerCase().includes(valor.toLowerCase())) &&
      !yaAgregados.has(p.codigo)
    ).slice(0, 6));
  }

  function agregarProducto(prod: Producto) {
    setFilas(prev => [...prev, { codigo: prod.codigo, nombre: prod.nombre, cantidad: "1", precio: prod.precio }]);
    setBusquedaProducto(""); setSugerenciasProducto([]);
  }

  function iniciarEdicion(fila: Fila) {
    setEditando(fila.codigo);
    setFormEdit({ nombre: fila.nombre, cantidad: fila.cantidad, precio: fila.precio });
  }

  function guardarEdicionFila(codigo: string) {
    setFilas(prev => prev.map(f => f.codigo === codigo ? { ...f, ...formEdit } : f));
    setEditando(null);
  }

  function eliminarFila(codigo: string) {
    setFilas(prev => prev.filter(f => f.codigo !== codigo));
    if (editando === codigo) setEditando(null);
    setConfirmarEliminar(null);
  }

  const alumnos = parseFloat(cantidadAlumnos || "0");
  const precioOpcion = filas.reduce((acc, f) => acc + parseFloat(f.cantidad || "0") * parseFloat(f.precio || "0"), 0);
  const totalGeneral = precioOpcion * alumnos;

  async function guardar() {
    if (!escuela || !opcion || !carpeta.trim()) return;
    setError("");
    const res = await fetch("http://localhost:5000/api/v1/asignacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nit: escuela.nit, codigo: escuela.codigo, opcion, carpeta: carpeta.trim(), cantidad_alumnos: alumnos, filas }),
    });
    const data = await res.json();
    if (res.ok) setGuardado(true);
    else setError(data.message || "Error al guardar");
  }

  const inputCls = (habilitado: boolean) =>
    `w-full text-center text-xs border rounded px-1 py-0.5 focus:outline-none transition-colors ${
      habilitado
        ? "border-blue-400 bg-white text-gray-800 focus:ring-1 focus:ring-blue-400"
        : "border-transparent bg-transparent text-gray-700 cursor-default"
    }`;

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">
      {confirmarEliminar && (
        <ConfirmModal
          mensaje={`¿Eliminar "${confirmarEliminar.nombre}" de esta opción?`}
          onConfirmar={() => eliminarFila(confirmarEliminar.codigo)}
          onCancelar={() => setConfirmarEliminar(null)}
        />
      )}

      {/* Header azul */}
      <div className="w-full shadow-sm" style={{ backgroundColor: AZUL }}>
        <div className="max-w-[1500px] mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <p className="font-bold text-white text-xl">Asignacion de Escuela - Opcion</p>
          <button onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg border border-white/30 transition-colors hover:bg-white/10 shrink-0">
            ← Regresar
          </button>
        </div>
        <div className="max-w-[1500px] mx-auto px-8 pb-4 flex items-center gap-3 flex-wrap">
          {/* Escuela autocomplete */}
          <div className="relative flex-1 min-w-[260px]">
            <div className="flex items-center bg-white rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input value={busqueda} onChange={e => handleBusqueda(e.target.value)} placeholder="Escuela"
                className="flex-1 text-sm outline-none text-gray-700" />
            </div>
            {sugerencias.length > 0 && (
              <div className="absolute z-30 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerencias.map(e => (
                  <div key={e.nit} onClick={() => seleccionar(e)} className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                    <span className="font-medium">{e.nombre}</span> — {e.nit} ({e.nivel})
                  </div>
                ))}
              </div>
            )}
          </div>
          <span className="text-sm font-semibold text-blue-100">Opcion</span>
          <select value={opcion} onChange={e => handleOpcionChange(e.target.value as Opcion | "")}
            className="bg-white rounded-lg px-4 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-300">
            <option value="">A B C D</option>
            <option value="A">Opcion A</option>
            <option value="B">Opcion B</option>
            <option value="C">Opcion C</option>
            <option value="D">Opcion D</option>
          </select>
          <button
            disabled={!escuela || !opcion}
            onClick={() => setModoEdicion(m => !m)}
            className="rounded-lg px-4 py-2 text-sm font-medium border transition-colors disabled:opacity-40"
            style={modoEdicion
              ? { backgroundColor: "#fff", color: AZUL, borderColor: "#fff" }
              : { backgroundColor: "transparent", color: "#fff", borderColor: "rgba(255,255,255,0.3)" }}>
            {modoEdicion ? "Ocultar Buscador de Productos" : "Habilitar Edicion de Opcion"}
          </button>
        </div>

        {/* Buscador de productos para agregar — solo visible en modo edición */}
        {modoEdicion && (
          <div className="max-w-[1500px] mx-auto px-8 pb-4">
            <div className="relative">
              <div className="flex items-center bg-white border border-blue-400 rounded-lg px-3 py-2 gap-2">
                <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input value={busquedaProducto} onChange={e => handleBusquedaProducto(e.target.value)}
                  placeholder="Buscar producto por nombre o código..."
                  className="flex-1 text-sm outline-none text-gray-700" />
              </div>
              {sugerenciasProducto.length > 0 && (
                <div className="absolute z-30 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {sugerenciasProducto.map(p => (
                    <div key={p.codigo} onClick={() => agregarProducto(p)}
                      className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                      <span className="font-medium">{p.codigo}</span> — {p.nombre} (Q{p.precio})
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Contenido */}
      <div className="flex-1 p-6 max-w-[1500px] mx-auto w-full flex flex-col gap-4">

        {/* Info escuela */}
        <div className="flex flex-col gap-2 bg-white rounded-2xl border border-gray-200 p-4">
          <div className="border border-gray-300 rounded-lg px-4 py-3 text-center text-blue-600 text-sm font-medium bg-gray-50">
            {escuela ? escuela.nombre : "Nombre de Escuela (No editable)"}
          </div>
          <div className="flex items-center gap-3">
            <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm text-gray-600 bg-gray-50 min-w-[130px] text-center">
              {escuela ? escuela.nit : "Nit (No editable)"}
            </div>
            <div className="border border-gray-300 rounded-lg px-4 py-2 text-sm text-yellow-600 bg-gray-50 min-w-[100px] text-center font-medium">
              {opcion ? `Opcion ${opcion}` : "Opcion"}
            </div>
            <span className="text-sm font-semibold text-gray-700 ml-4">Cantidad de Alumnos</span>
            <input type="number" min="0" value={cantidadAlumnos} onChange={e => setCantidadAlumnos(e.target.value)} placeholder="0"
              className="border border-gray-400 rounded-lg px-4 py-2 text-sm text-gray-700 w-28 focus:outline-none focus:ring-2 focus:ring-blue-400 text-center" />
          </div>
        </div>

        {/* Tabla + panel derecho */}
        <div className="flex gap-4 flex-1">
          <div className="flex-1 border border-gray-300 rounded-2xl overflow-hidden flex flex-col bg-white">
            <div className="grid grid-cols-8 text-blue-600 text-xs font-semibold px-3 py-2 border-b border-gray-200 bg-gray-50">
              <span className="text-center">#</span>
              <span className="text-center col-span-2">Nombre de Producto</span>
              <span className="text-center">Cantidad</span>
              <span className="text-center">Precio</span>
              <span className="text-center">Subtotal</span>
              <span className="text-center">Subtotal de Productos</span>
              <span className="text-center">Acciones</span>
            </div>
            <div className="overflow-y-auto flex-1">
              {filas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-10">
                  {escuela && opcion ? "Esta opción no tiene productos aún" : "Selecciona una escuela y una opción"}
                </p>
              ) : filas.map((fila, i) => {
                const enEdicion = editando === fila.codigo;
                const cantidadActual = enEdicion ? formEdit.cantidad : fila.cantidad;
                const precioActual = enEdicion ? formEdit.precio : fila.precio;
                const subtotal = parseFloat(cantidadActual || "0") * parseFloat(precioActual || "0");
                return (
                  <div key={fila.codigo} className="grid grid-cols-8 text-sm text-gray-700 px-3 py-2 border-b border-gray-100 hover:bg-gray-50 items-center gap-1">
                    <span className="text-center">{i + 1}</span>
                    <div className="col-span-2 px-1">
                      <input
                        value={enEdicion ? formEdit.nombre : fila.nombre}
                        onChange={e => setFormEdit({ ...formEdit, nombre: e.target.value })}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>
                    <div className="px-1">
                      <input type="number" min="0" step="0.01"
                        value={cantidadActual}
                        onChange={e => setFormEdit({ ...formEdit, cantidad: e.target.value })}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>
                    <div className="px-1">
                      <input type="number" min="0" step="0.01"
                        value={precioActual}
                        onChange={e => setFormEdit({ ...formEdit, precio: e.target.value })}
                        disabled={!enEdicion}
                        className={inputCls(enEdicion)} />
                    </div>
                    <span className="text-center">Q{subtotal.toFixed(2)}</span>
                    <span className="text-center font-medium text-gray-800">Q{(subtotal * alumnos).toFixed(2)}</span>
                    <div className="flex items-center justify-center gap-1">
                      {enEdicion ? (
                        <>
                          <button onClick={() => guardarEdicionFila(fila.codigo)}
                            className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                            style={{ backgroundColor: "#16a34a" }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#15803d")}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#16a34a")}>
                            Guardar
                          </button>
                          <button onClick={() => setEditando(null)}
                            className="text-xs text-white px-2 py-1 rounded-lg bg-gray-400 hover:bg-gray-500 transition-colors">
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => iniciarEdicion(fila)}
                            className="text-xs text-white px-2 py-1 rounded-lg transition-colors"
                            style={{ backgroundColor: AZUL }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
                            Editar
                          </button>
                          <button onClick={() => setConfirmarEliminar(fila)}
                            className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors">
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="w-44 flex flex-col gap-3 shrink-0">
            <div className="rounded-2xl p-4 flex flex-col items-center gap-1" style={{ backgroundColor: "#e8f0fe", border: "1px solid #93c5fd" }}>
              <p className="text-xs font-bold" style={{ color: AZUL }}>Precio de Opcion</p>
              <p className="text-lg font-bold" style={{ color: AZUL }}>Q{precioOpcion.toFixed(2)}</p>
              <p className="text-xs text-gray-500 text-center">Por alumno</p>
            </div>
            <div className="rounded-2xl p-4 flex flex-col items-center gap-1" style={{ backgroundColor: "#fee2e2", border: "1px solid #fca5a5" }}>
              <p className="text-xs font-bold text-red-700">Total</p>
              <p className="text-lg font-bold text-red-800">Q{totalGeneral.toFixed(2)}</p>
            </div>
            <div className="border border-gray-300 rounded-2xl p-4 flex flex-col gap-2 bg-white">
              <p className="text-xs font-semibold text-gray-600 text-center">Guardar Relacion En</p>
              <input value={carpeta} onChange={e => setCarpeta(e.target.value)} placeholder="Nombre carpeta (ej. 32026)"
                className="border border-gray-300 rounded-lg px-2 py-1 text-xs text-center text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" />
              <div className="bg-blue-50 border border-blue-200 rounded-lg px-2 py-2">
                <p className="text-xs text-blue-700 text-center break-all font-medium">{nombreArchivo || "nit_codigo_opcion.json"}</p>
              </div>
            </div>
            {error && <p className="text-red-500 text-xs text-center">{error}</p>}
            {guardado && <p className="text-green-600 text-xs text-center">Guardado correctamente</p>}
            <button onClick={guardar} disabled={!escuela || !opcion || filas.length === 0 || !carpeta.trim()}
              className="w-full py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-40"
              style={{ backgroundColor: AZUL }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}>
              Guardar
            </button>
          </div>
        </div>
      </div>

    </main>
  );
}
