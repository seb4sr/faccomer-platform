"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Opcion = "A" | "B" | "C" | "D";

interface Fila {
  codigo: string;
  nombre: string;
  cantidad: string;
  precio: string;
}

interface Producto {
  codigo: string;
  nombre: string;
  precio: string;
  clasificacion: string;
  unidad_medida: string;
}

const OPCIONES: Opcion[] = ["A", "B", "C", "D"];
const NIVEL = "primaria";

export default function BolsaPrimaria() {
  const router = useRouter();
  const [opcionActiva, setOpcionActiva] = useState<Opcion | null>(null);
  const [filas, setFilas] = useState<Fila[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Producto[]>([]);
  const [guardado, setGuardado] = useState(false);

  // Cargar catálogo de productos al montar
  useEffect(() => {
    fetch("http://localhost:5000/api/v1/productos")
      .then(res => res.json())
      .then(data => setProductos(data));
  }, []);

  // Cargar CSV de la opción al seleccionarla
  async function seleccionarOpcion(op: Opcion) {
    setOpcionActiva(op);
    setGuardado(false);
    const res = await fetch(`http://localhost:5000/api/v1/bolsa/${NIVEL}/${op}`);
    const data = await res.json();
    setFilas(data);
  }

  // Buscador con sugerencias
  function handleBusqueda(valor: string) {
    setBusqueda(valor);
    if (!valor.trim()) { setSugerencias([]); return; }
    const coinciden = productos.filter(p =>
      p.nombre.toLowerCase().includes(valor.toLowerCase()) ||
      p.codigo.toLowerCase().includes(valor.toLowerCase())
    ).slice(0, 6);
    setSugerencias(coinciden);
  }

  function seleccionarSugerencia(prod: Producto) {
    setBusqueda(`${prod.codigo} — ${prod.nombre}`);
    setSugerencias([{ ...prod }]);
  }

  function agregar() {
    if (!opcionActiva || sugerencias.length === 0) return;
    const prod = sugerencias[0];
    if (filas.some(f => f.codigo === prod.codigo)) return;
    setFilas([...filas, { codigo: prod.codigo, nombre: prod.nombre, cantidad: "1", precio: prod.precio }]);
    setBusqueda("");
    setSugerencias([]);
  }

  function quitar(codigo: string) {
    setFilas(filas.filter(f => f.codigo !== codigo));
  }

  function editarFila(codigo: string, campo: "cantidad" | "precio", valor: string) {
    setFilas(filas.map(f => f.codigo === codigo ? { ...f, [campo]: valor } : f));
  }

  async function guardarOpcion() {
    if (!opcionActiva) return;
    await fetch(`http://localhost:5000/api/v1/bolsa/${NIVEL}/${opcionActiva}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filas),
    });
    setGuardado(true);
  }

  const subtotales = filas.map(f => parseFloat(f.cantidad || "0") * parseFloat(f.precio || "0"));
  const total = subtotales.reduce((acc, s) => acc + s, 0);

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-5 min-h-[560px]">

        {/* Cabecera */}
        <div className="flex justify-between items-start">
          <div className="flex flex-col gap-3">
            <p className="font-bold text-gray-800 text-lg">Opciones de Alimentos de Primaria</p>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-bold text-gray-800 text-base">Gestion de Opcion:</span>
              {OPCIONES.map(op => (
                <button
                  key={op}
                  onClick={() => seleccionarOpcion(op)}
                  className="px-5 py-2 rounded-lg border text-sm font-semibold transition-colors"
                  style={opcionActiva === op
                    ? { backgroundColor: "#003F87", color: "#fff", borderColor: "#003F87" }
                    : { backgroundColor: "#fff", color: "#374151", borderColor: "#6b7280" }}
                >
                  Opcion {op}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => router.push("/bolsa")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg transition-colors shrink-0"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            ← Regresar
          </button>
        </div>

        {/* Buscador + agregar */}
        <div className="flex gap-3 relative">
          <div className="flex-1 relative">
            <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                value={busqueda}
                onChange={e => handleBusqueda(e.target.value)}
                placeholder={opcionActiva ? "Buscar producto por nombre o código..." : "Selecciona una opción primero"}
                disabled={!opcionActiva}
                className="flex-1 text-sm outline-none text-gray-700 disabled:opacity-50"
              />
            </div>

            {sugerencias.length > 0 && (
              <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerencias.map(p => (
                  <div
                    key={p.codigo}
                    onClick={() => seleccionarSugerencia(p)}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer"
                  >
                    <span className="font-medium">{p.codigo}</span> — {p.nombre} (Q{p.precio})
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={agregar}
            disabled={!opcionActiva || sugerencias.length === 0}
            className="px-5 py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-40"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            Agregar a Opcion
          </button>
        </div>

        {/* Tabla */}
        <div className="flex gap-3 flex-1">
          <div className="flex-1 border border-gray-300 rounded-2xl overflow-hidden flex flex-col">
            {/* Encabezado */}
            <div className="grid grid-cols-7 text-blue-600 text-xs font-semibold px-3 py-2 border-b border-gray-200 bg-gray-50">
              <span className="text-center">#</span>
              <span className="text-center">Codigo</span>
              <span className="text-center">Nombre de Producto</span>
              <span className="text-center">Cantidad</span>
              <span className="text-center">Precio</span>
              <span className="text-center">Subtotal</span>
              <span className="text-center">Acciones</span>
            </div>

            {/* Filas */}
            <div className="overflow-y-auto flex-1">
              {filas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-8">
                  {opcionActiva ? "Sin productos en esta opción" : "Selecciona una opción para comenzar"}
                </p>
              ) : (
                filas.map((fila, i) => {
                  const subtotal = parseFloat(fila.cantidad || "0") * parseFloat(fila.precio || "0");
                  return (
                    <div key={fila.codigo} className="grid grid-cols-7 text-sm text-gray-700 px-3 py-2 border-b border-gray-100 hover:bg-gray-50 items-center">
                      <span className="text-center">{i + 1}</span>
                      <span className="text-center">{fila.codigo}</span>
                      <span className="text-center">{fila.nombre}</span>
                      <span className="flex justify-center">
                        <input
                          type="number"
                          min="0"
                          value={fila.cantidad}
                          onChange={e => editarFila(fila.codigo, "cantidad", e.target.value)}
                          className="w-16 border border-gray-300 rounded px-1 py-0.5 text-center text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                      </span>
                      <span className="flex justify-center">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={fila.precio}
                          onChange={e => editarFila(fila.codigo, "precio", e.target.value)}
                          className="w-20 border border-gray-300 rounded px-1 py-0.5 text-center text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                      </span>
                      <span className="text-center">Q{subtotal.toFixed(2)}</span>
                      <span className="flex justify-center">
                        <button
                          onClick={() => quitar(fila.codigo)}
                          className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors"
                        >
                          Quitar
                        </button>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Panel total + guardar */}
          <div className="flex flex-col gap-3 w-36">
            <div className="border border-gray-300 rounded-2xl p-4 flex flex-col items-center gap-1">
              <p className="text-xs text-gray-500 text-center">Suma de subtotales</p>
              <p className="text-base font-bold text-gray-800">Q{total.toFixed(2)}</p>
            </div>

            <button
              onClick={guardarOpcion}
              disabled={!opcionActiva}
              className="w-full py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-40"
              style={{ backgroundColor: "#003F87" }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
            >
              Guardar opcion
            </button>

            {guardado && <p className="text-green-600 text-xs text-center">Guardado</p>}
          </div>
        </div>

      </div>
    </main>
  );
}
