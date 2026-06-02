"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Opcion = "A" | "B" | "C" | "D";

interface Escuela {
  codigo: string;
  nombre: string;
  nit: string;
  nivel: string;
}

interface Fila {
  codigo: string;
  nombre: string;
  cantidad: string;
  precio: string;
}

export default function Asignacion() {
  const router = useRouter();

  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sugerencias, setSugerencias] = useState<Escuela[]>([]);
  const [escuela, setEscuela] = useState<Escuela | null>(null);

  const [opcion, setOpcion] = useState<Opcion | "">("");
  const [cantidadAlumnos, setCantidadAlumnos] = useState("");
  const [filas, setFilas] = useState<Fila[]>([]);
  const [carpeta, setCarpeta] = useState("32026");

  const [guardado, setGuardado] = useState(false);
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://localhost:5000/api/v1/escuelas")
      .then(res => res.json())
      .then(data => setEscuelas(data));
  }, []);

  useEffect(() => {
    if (!escuela || !opcion) { setFilas([]); return; }
    const nivel = escuela.nivel.toLowerCase();
    fetch(`http://localhost:5000/api/v1/bolsa/${nivel}/${opcion}`)
      .then(res => res.json())
      .then(data => setFilas(data));
  }, [escuela, opcion]);

  useEffect(() => {
    if (escuela && opcion) {
      setNombreArchivo(`${escuela.nit}_${escuela.codigo}_${opcion}.csv`);
    } else {
      setNombreArchivo("");
    }
  }, [escuela, opcion]);

  function handleBusqueda(valor: string) {
    setBusqueda(valor);
    setEscuela(null);
    setFilas([]);
    if (!valor.trim()) { setSugerencias([]); return; }
    setSugerencias(
      escuelas.filter(e =>
        e.nombre.toLowerCase().includes(valor.toLowerCase()) ||
        e.nit.toLowerCase().includes(valor.toLowerCase())
      ).slice(0, 6)
    );
  }

  function seleccionar(esc: Escuela) {
    setEscuela(esc);
    setBusqueda(esc.nombre);
    setSugerencias([]);
    setGuardado(false);
    setError("");
  }

  const alumnos = parseFloat(cantidadAlumnos || "0");

  const precioOpcion = filas.reduce((acc, f) =>
    acc + parseFloat(f.cantidad || "0") * parseFloat(f.precio || "0"), 0);

  const totalGeneral = precioOpcion * alumnos;

  async function guardar() {
    if (!escuela || !opcion || !carpeta.trim()) return;
    setError("");

    const res = await fetch("http://localhost:5000/api/v1/asignacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nit: escuela.nit,
        codigo: escuela.codigo,
        opcion,
        carpeta: carpeta.trim(),
        cantidad_alumnos: alumnos,
        filas,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      setGuardado(true);
      setNombreArchivo(data.archivo);
    } else {
      setError(data.message || "Error al guardar");
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-5 min-h-[580px]">

        {/* Título + regresar */}
        <div className="flex justify-between items-center">
          <p className="font-bold text-gray-800 text-xl">Asignacion de Escuela - Opcion</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg transition-colors"
            style={{ backgroundColor: "#003F87" }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
          >
            ← Regresar
          </button>
        </div>

        {/* Búsqueda escuela + opcion + habilitar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[260px]">
            <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                value={busqueda}
                onChange={e => handleBusqueda(e.target.value)}
                placeholder="Escuela"
                className="flex-1 text-sm outline-none text-gray-700"
              />
            </div>
            {sugerencias.length > 0 && (
              <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {sugerencias.map(e => (
                  <div key={e.nit} onClick={() => seleccionar(e)}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer">
                    <span className="font-medium">{e.nombre}</span> — {e.nit} ({e.nivel})
                  </div>
                ))}
              </div>
            )}
          </div>

          <span className="text-sm font-semibold text-gray-700">Opcion</span>
          <select
            value={opcion}
            onChange={e => { setOpcion(e.target.value as Opcion | ""); setGuardado(false); }}
            className="border border-gray-400 rounded-lg px-4 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
          >
            <option value="">A B C D</option>
            <option value="A">Opcion A</option>
            <option value="B">Opcion B</option>
            <option value="C">Opcion C</option>
            <option value="D">Opcion D</option>
          </select>

          <button
            disabled={!escuela || !opcion}
            onClick={() => router.push(
              `/asignacion/extraordinaria?nit=${escuela?.nit}&codigo=${escuela?.codigo}&opcion=${opcion}&nivel=${escuela?.nivel}&nombre=${encodeURIComponent(escuela?.nombre ?? "")}`
            )}
            className="border border-gray-400 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-40"
          >
            Habilitar Edicion de Opcion
          </button>

        </div>

        {/* Info escuela */}
        <div className="flex flex-col gap-2">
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
            <input
              type="number"
              min="0"
              value={cantidadAlumnos}
              onChange={e => setCantidadAlumnos(e.target.value)}
              placeholder="0"
              className="border border-gray-400 rounded-lg px-4 py-2 text-sm text-gray-700 w-28 focus:outline-none focus:ring-2 focus:ring-blue-400 text-center"
            />
          </div>
        </div>

        {/* Tabla + panel derecho */}
        <div className="flex gap-4 flex-1">

          {/* Tabla */}
          <div className="flex-1 border border-gray-300 rounded-2xl overflow-hidden flex flex-col">
            <div className="grid grid-cols-6 text-blue-600 text-xs font-semibold px-3 py-2 border-b border-gray-200 bg-gray-50">
              <span className="text-center">#</span>
              <span className="text-center">Nombre de Producto</span>
              <span className="text-center">Cantidad</span>
              <span className="text-center">Precio</span>
              <span className="text-center">Subtotal</span>
              <span className="text-center">Subtotal de Productos</span>
            </div>

            <div className="overflow-y-auto flex-1">
              {filas.length === 0 ? (
                <p className="text-center text-gray-400 text-sm mt-10">
                  {escuela && opcion ? "Esta opción no tiene productos aún" : "Selecciona una escuela y una opción"}
                </p>
              ) : (
                filas.map((fila, i) => {
                  const subtotal = parseFloat(fila.cantidad || "0") * parseFloat(fila.precio || "0");
                  const subtotalProductos = subtotal * alumnos;
                  return (
                    <div key={fila.codigo} className="grid grid-cols-6 text-sm text-gray-700 px-3 py-2 border-b border-gray-100 hover:bg-gray-50 items-center">
                      <span className="text-center">{i + 1}</span>
                      <span className="text-center">{fila.nombre}</span>
                      <span className="text-center">{fila.cantidad}</span>
                      <span className="text-center">Q{fila.precio}</span>
                      <span className="text-center">Q{subtotal.toFixed(2)}</span>
                      <span className="text-center font-medium text-gray-800">Q{subtotalProductos.toFixed(2)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Panel derecho */}
          <div className="w-44 flex flex-col gap-3">

            {/* Precio de Opcion */}
            <div className="rounded-2xl p-4 flex flex-col items-center gap-1" style={{ backgroundColor: "#e8f0fe", border: "1px solid #93c5fd" }}>
              <p className="text-xs font-bold" style={{ color: "#003F87" }}>Precio de Opcion</p>
              <p className="text-lg font-bold" style={{ color: "#003F87" }}>Q{precioOpcion.toFixed(2)}</p>
              <p className="text-xs text-gray-500 text-center">Por alumno</p>
            </div>

            {/* Cuadro total rojo */}
            <div className="rounded-2xl p-4 flex flex-col items-center gap-1" style={{ backgroundColor: "#fee2e2", border: "1px solid #fca5a5" }}>
              <p className="text-xs font-bold text-red-700">Total</p>
              <p className="text-lg font-bold text-red-800">Q{totalGeneral.toFixed(2)}</p>
            </div>

            {/* Guardar relacion */}
            <div className="border border-gray-300 rounded-2xl p-4 flex flex-col gap-2">
              <p className="text-xs font-semibold text-gray-600 text-center">Guardar Relacion En</p>
              <input
                value={carpeta}
                onChange={e => setCarpeta(e.target.value)}
                placeholder="Nombre carpeta (ej. 32026)"
                className="border border-gray-300 rounded-lg px-2 py-1 text-xs text-center text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
              />
              <div className="bg-blue-50 border border-blue-200 rounded-lg px-2 py-2">
                <p className="text-xs text-blue-700 text-center break-all font-medium">
                  {nombreArchivo || "nit_codigo_opcion.csv"}
                </p>
              </div>
            </div>

            {error && <p className="text-red-500 text-xs text-center">{error}</p>}
            {guardado && <p className="text-green-600 text-xs text-center">Guardado correctamente</p>}

            <button
              onClick={guardar}
              disabled={!escuela || !opcion || filas.length === 0 || !carpeta.trim()}
              className="w-full py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-40"
              style={{ backgroundColor: "#003F87" }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = "#003F87")}
            >
              Guardar
            </button>
          </div>

        </div>
      </div>
    </main>
  );
}
