"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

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

function ExtraordinariaForm() {
  const router = useRouter();
  const params = useSearchParams();

  const nit    = params.get("nit")    ?? "";
  const codigo = params.get("codigo") ?? "";
  const opcion = params.get("opcion") ?? "";
  const nivel  = params.get("nivel")  ?? "";
  const nombre = params.get("nombre") ?? "";

  const [filas, setFilas] = useState<Fila[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Producto[]>([]);
  const [cantidadAlumnos, setCantidadAlumnos] = useState("");
  const [carpeta, setCarpeta] = useState("32026");
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState("");

  const nombreArchivo = nit && codigo && opcion ? `${nit}_${codigo}_${opcion}.json` : "nit_codigo_opcion.json";

  useEffect(() => {
    if (!nivel || !opcion) return;
    fetch(`http://localhost:5000/api/v1/bolsa/${nivel.toLowerCase()}/${opcion}`)
      .then(res => res.json())
      .then(data => setFilas(data));
  }, [nivel, opcion]);

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/productos")
      .then(res => res.json())
      .then(data => setProductos(data));
  }, []);

  function handleBusqueda(valor: string) {
    setBusqueda(valor);
    if (!valor.trim()) { setSugerencias([]); return; }
    setSugerencias(
      productos.filter(p =>
        p.nombre.toLowerCase().includes(valor.toLowerCase()) ||
        p.codigo.toLowerCase().includes(valor.toLowerCase())
      ).slice(0, 6)
    );
  }

  function seleccionarSugerencia(prod: Producto) {
    setBusqueda(`${prod.codigo} — ${prod.nombre}`);
    setSugerencias([{ ...prod }]);
  }

  function agregar() {
    if (sugerencias.length === 0) return;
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

  async function guardar() {
    if (!carpeta.trim() || filas.length === 0) return;
    setError("");

    const res = await fetch("http://localhost:5000/api/v1/asignacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nit, codigo, opcion, carpeta: carpeta.trim(), cantidad_alumnos: parseFloat(cantidadAlumnos || "0"), filas }),
    });

    const data = await res.json();
    if (res.ok) setGuardado(true);
    else setError(data.message || "Error al guardar");
  }

  const total = filas.reduce((acc, f) =>
    acc + parseFloat(f.cantidad || "0") * parseFloat(f.precio || "0"), 0
  );

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-5 min-h-[520px]">

        {/* Cabecera */}
        <div className="flex justify-between items-center">
          <div>
            <p className="font-bold text-gray-800 text-xl">Modificacion Extraordinaria de Escuela</p>
            <p className="text-sm text-yellow-600 font-medium mt-1">
              {nombre} — Opcion {opcion} ({nivel})
            </p>
          </div>
          <button
            onClick={() => router.push("/asignacion")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            ← Regresar
          </button>
        </div>

        {/* Cantidad de alumnos */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Cantidad de Alumnos</span>
          <input
            type="number"
            min="0"
            value={cantidadAlumnos}
            onChange={e => setCantidadAlumnos(e.target.value)}
            placeholder="0"
            className="border border-gray-400 rounded-lg px-4 py-2 text-sm text-center w-28 focus:outline-none focus:ring-2 focus:ring-blue-400 text-black font-medium"
          />
        </div>

        {/* Buscador + agregar */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                value={busqueda}
                onChange={e => handleBusqueda(e.target.value)}
                placeholder="Buscar producto por nombre o código..."
                className="flex-1 text-sm outline-none text-gray-700"
              />
            </div>
            {sugerencias.length > 0 && (
              <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerencias.map(p => (
                  <div key={p.codigo} onClick={() => seleccionarSugerencia(p)}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                    <span className="font-medium">{p.codigo}</span> — {p.nombre} (Q{p.precio})
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={agregar}
            disabled={sugerencias.length === 0}
            className="px-5 py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-40"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            Agregar a Opcion
          </button>
        </div>

        {/* Tabla + panel */}
        <div className="flex gap-4 flex-1">

          {/* Tabla */}
          <div className="flex-1 border border-gray-300 rounded-2xl overflow-hidden flex flex-col">
            <div className="grid grid-cols-7 text-blue-600 text-xs font-semibold px-3 py-2 border-b border-gray-200 bg-gray-50">
              <span className="text-center">Acciones</span>
              <span className="text-center">#</span>
              <span className="text-center">Codigo de alimento</span>
              <span className="text-center">Nombre de Producto</span>
              <span className="text-center">Cantidad</span>
              <span className="text-center">Precio</span>
              <span className="text-center">Subtotal</span>
            </div>
            <div className="overflow-y-auto flex-1">
              {filas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-10">Sin productos</p>
              ) : (
                filas.map((fila, i) => {
                  const subtotal = parseFloat(fila.cantidad || "0") * parseFloat(fila.precio || "0");
                  return (
                    <div key={fila.codigo} className="grid grid-cols-7 text-sm text-gray-700 px-3 py-2 border-b border-gray-100 hover:bg-gray-50 items-center">
                      <span className="flex justify-center">
                        <button onClick={() => quitar(fila.codigo)}
                          className="text-xs text-white px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 transition-colors">
                          Quitar
                        </button>
                      </span>
                      <span className="text-center">{i + 1}</span>
                      <span className="text-center">{fila.codigo}</span>
                      <span className="text-center">{fila.nombre}</span>
                      <span className="flex justify-center">
                        <input type="number" min="0" value={fila.cantidad}
                          onChange={e => editarFila(fila.codigo, "cantidad", e.target.value)}
                          className="w-16 border border-gray-300 rounded px-1 py-0.5 text-center text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" />
                      </span>
                      <span className="flex justify-center">
                        <input type="number" min="0" step="0.01" value={fila.precio}
                          onChange={e => editarFila(fila.codigo, "precio", e.target.value)}
                          className="w-20 border border-gray-300 rounded px-1 py-0.5 text-center text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" />
                      </span>
                      <span className="text-center">Q{subtotal.toFixed(2)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Panel derecho */}
          <div className="w-44 flex flex-col gap-3">
            <div className="border border-gray-300 rounded-2xl p-4 flex flex-col items-center gap-1">
              <p className="text-xs text-gray-500 text-center">Suma de subtotales</p>
              <p className="text-base font-bold text-gray-800">Q{total.toFixed(2)}</p>
            </div>

            <div className="border border-gray-300 rounded-2xl p-4 flex flex-col gap-2">
              <p className="text-xs font-semibold text-gray-600 text-center">Guardar Relacion En</p>
              <input
                value={carpeta}
                onChange={e => setCarpeta(e.target.value)}
                placeholder="Nombre carpeta"
                className="border border-gray-300 rounded-lg px-2 py-1 text-xs text-center text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <div className="bg-blue-50 border border-blue-200 rounded-lg px-2 py-2">
                <p className="text-xs text-blue-700 text-center break-all font-medium">{nombreArchivo}</p>
              </div>
            </div>

            {error && <p className="text-red-500 text-xs text-center">{error}</p>}
            {guardado && <p className="text-green-600 text-xs text-center">Guardado correctamente</p>}

            <button
              onClick={guardar}
              disabled={filas.length === 0 || !carpeta.trim()}
              className="w-full py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-40"
              style={{ backgroundColor: "#003F87" }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
            >
              Guardar opcion extraordinaria
            </button>
          </div>

        </div>
      </div>
    </main>
  );
}

export default function Extraordinaria() {
  return (
    <Suspense>
      <ExtraordinariaForm />
    </Suspense>
  );
}
