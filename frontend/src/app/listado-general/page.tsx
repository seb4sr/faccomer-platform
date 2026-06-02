"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const AZUL = "#003F87";

interface Fila {
  codigo: string;
  nombre: string;
  cantidad: string;
  precio: string;
  subtotal: string;
}

interface EntradaEscuela {
  nit: string;
  nombre: string;
  nivel: string;
  opcion: string;
  cantidad_alumnos: number;
  filas: Fila[];
}

function TarjetaEscuela({ entrada, idx }: { entrada: EntradaEscuela; idx: number }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border-2 p-4" style={{ borderColor: AZUL }}>

      {/* Nombre escuela */}
      <div className="border-2 rounded-xl px-3 py-2 text-center font-semibold text-sm"
        style={{ borderColor: AZUL, color: AZUL }}>
        {entrada.nombre}
      </div>

      {/* NIT · Opcion · Alumnos */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-yellow-600 font-medium bg-gray-50">
          {entrada.nit}
        </div>
        <div className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-semibold bg-gray-50"
          style={{ color: AZUL }}>
          Opcion {entrada.opcion}
        </div>
        <span className="text-xs font-semibold ml-1" style={{ color: AZUL }}>Alumnos</span>
        <div className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-800 bg-gray-50 min-w-[40px] text-center">
          {entrada.cantidad_alumnos}
        </div>
      </div>

      {/* Tabla */}
      <div className="rounded-xl overflow-hidden border-2" style={{ borderColor: AZUL }}>
        <div className="grid grid-cols-6 text-white text-xs font-bold px-2 py-1.5"
          style={{ backgroundColor: AZUL }}>
          <span className="text-center">#</span>
          <span className="text-center col-span-2">Nombre de Producto</span>
          <span className="text-center">Cantidad</span>
          <span className="text-center">Subtotal</span>
          <span className="text-center">Total Uds.</span>
        </div>

        {entrada.filas.map((fila, i) => (
          <div key={i}
            className="grid grid-cols-6 text-xs px-2 py-1.5 border-b items-center"
            style={{ borderColor: "#e0eaf8", backgroundColor: i % 2 === 0 ? "#f0f6ff" : "#fff", color: "#1e3a5f" }}>
            <span className="text-center font-medium">{i + 1}</span>
            <span className="text-center col-span-2 leading-tight">{fila.nombre}</span>
            <span className="text-center">{fila.cantidad}</span>
            <span className="text-center">Q{parseFloat(fila.subtotal || "0").toFixed(2)}</span>
            <span className="text-center font-semibold">
              {Math.round(parseFloat(fila.cantidad || "0") * entrada.cantidad_alumnos)}
            </span>
          </div>
        ))}
      </div>

    </div>
  );
}

export default function ListadoGeneral() {
  const router = useRouter();

  const [carpeta, setCarpeta] = useState("");
  const [lista, setLista] = useState<EntradaEscuela[]>([]);
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);

  async function buscar() {
    if (!carpeta.trim()) return;
    setCargando(true);
    setBuscado(false);
    setLista([]);
    try {
      const res = await fetch(`http://localhost:5000/api/v1/empacar-general/${carpeta.trim()}`);
      const data = await res.json();
      setLista(data);
    } catch {
      setLista([]);
    } finally {
      setCargando(false);
      setBuscado(true);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="w-full max-w-7xl mx-auto bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-6 min-h-[580px]">

        {/* Cabecera */}
        <div className="flex justify-between items-center">
          <p className="font-bold text-gray-800 text-xl">Visualización General de Escuelas Opción para Empacar</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg shrink-0"
            style={{ backgroundColor: AZUL }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
          >
            ← Regresar
          </button>
        </div>

        {/* Búsqueda */}
        <div className="flex gap-3 items-center">
          <div className="flex items-center border border-blue-400 rounded-lg px-3 py-2 gap-2 w-72">
            <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
            </svg>
            <input
              value={carpeta}
              onChange={e => setCarpeta(e.target.value)}
              onKeyDown={e => e.key === "Enter" && buscar()}
              placeholder="Nombre de entrega (ej: 32026)"
              className="flex-1 text-sm outline-none text-gray-700"
            />
          </div>
          <button
            onClick={buscar}
            disabled={!carpeta.trim() || cargando}
            className="px-6 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-40"
            style={{ backgroundColor: AZUL }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#002d63")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = AZUL)}
          >
            {cargando ? "Cargando..." : "Buscar"}
          </button>

          {lista.length > 0 && (
            <div className="flex items-center gap-2 border-2 rounded-xl px-4 py-2 ml-2" style={{ borderColor: AZUL }}>
              <span className="text-sm font-semibold text-gray-600">Escuelas</span>
              <span className="text-lg font-bold" style={{ color: AZUL }}>{lista.length}</span>
            </div>
          )}
        </div>

        {buscado && lista.length === 0 && (
          <p className="text-center text-gray-400 text-sm mt-10">No se encontraron asignaciones para esta entrega.</p>
        )}

        {/* Grid 2 columnas */}
        {lista.length > 0 && (
          <div className="grid grid-cols-2 gap-6">
            {lista.map((entrada, idx) => (
              <TarjetaEscuela key={`${entrada.nit}-${entrada.opcion}`} entrada={entrada} idx={idx} />
            ))}
          </div>
        )}

        {!buscado && !cargando && (
          <p className="text-center text-gray-400 text-sm mt-20">
            Ingresa el nombre de la entrega y presiona Buscar
          </p>
        )}

      </div>
    </main>
  );
}
