"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import logo from "../images/logo_blass.png";

interface Fila { codigo: string; nombre: string; cantidad: string; precio: string; }

const VERDE = "#166534";
const NIVELES = ["Primaria", "Diversificado"];
const OPCIONES = ["A", "B", "C", "D"];

export default function Proforma() {
  const router = useRouter();

  const [nivel, setNivel] = useState("Primaria");
  const [opcion, setOpcion] = useState("A");
  const [filas, setFilas] = useState<Fila[]>([]);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    setCargando(true);
    fetch(`http://localhost:5000/api/v1/bolsa/${nivel.toLowerCase()}/${opcion}`)
      .then(r => r.json())
      .then(data => { setFilas(data); setCargando(false); })
      .catch(() => { setFilas([]); setCargando(false); });
  }, [nivel, opcion]);

  const total = filas.reduce(
    (acc, f) => acc + parseFloat(f.cantidad || "0") * parseFloat(f.precio || "0"),
    0
  );

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl border border-gray-300 p-8 flex flex-col gap-6 min-h-[580px]">

        {/* Cabecera */}
        <div className="flex justify-between items-center">
          <p className="font-bold text-gray-800 text-xl">Visualizacion de Opcion para Proforma</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg"
            style={{ backgroundColor: VERDE }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#14532d")}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
          >
            ← Regresar
          </button>
        </div>

        {/* Selectores Nivel y Opcion */}
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Nivel</span>
            <select
              value={nivel}
              onChange={e => setNivel(e.target.value)}
              className="border border-gray-400 rounded-lg px-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-gray-800 font-medium"
            >
              {NIVELES.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Opcion</span>
            <select
              value={opcion}
              onChange={e => setOpcion(e.target.value)}
              className="border border-gray-400 rounded-lg px-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-gray-800 font-medium"
            >
              {OPCIONES.map(o => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Título Opcion X */}
        <p className="text-center text-lg font-bold text-gray-800">
          Opcion {opcion}
        </p>

        {/* Contenido: tabla + panel derecho */}
        <div className="flex gap-4 flex-1">

          {/* Tabla */}
          <div className="flex-1 rounded-2xl overflow-hidden border-2" style={{ borderColor: VERDE }}>
            <div className="grid grid-cols-5 text-white text-xs font-bold px-3 py-2" style={{ backgroundColor: VERDE }}>
              <span className="text-center">#</span>
              <span className="text-center">Nombre de Producto</span>
              <span className="text-center">Cantidad</span>
              <span className="text-center">Precio</span>
              <span className="text-center">Subtotal</span>
            </div>

            {cargando ? (
              <p className="text-center text-gray-400 text-sm py-10">Cargando...</p>
            ) : filas.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-10">Sin productos para esta opcion</p>
            ) : (
              filas.map((fila, i) => {
                const subtotal = parseFloat(fila.cantidad || "0") * parseFloat(fila.precio || "0");
                return (
                  <div
                    key={i}
                    className="grid grid-cols-5 text-sm px-3 py-2 border-b items-center"
                    style={{ borderColor: "#bbf7d0", backgroundColor: i % 2 === 0 ? "#f0fdf4" : "#fff", color: "#14532d" }}
                  >
                    <span className="text-center font-medium">{i + 1}</span>
                    <span className="text-center">{fila.nombre}</span>
                    <span className="text-center">{fila.cantidad}</span>
                    <span className="text-center">Q{parseFloat(fila.precio || "0").toFixed(2)}</span>
                    <span className="text-center font-medium">Q{subtotal.toFixed(2)}</span>
                  </div>
                );
              })
            )}
          </div>

          {/* Panel derecho: Total + logo */}
          <div className="w-48 flex flex-col gap-3">
            <div className="rounded-2xl p-4 flex flex-col items-center gap-1 border-2" style={{ borderColor: VERDE, backgroundColor: "#dcfce7" }}>
              <p className="text-xs font-bold" style={{ color: VERDE }}>Total</p>
              <p className="text-xl font-bold" style={{ color: VERDE }}>Q{total.toFixed(2)}</p>
              <p className="text-xs text-gray-500 text-center">Suma de subtotales</p>
            </div>

            <div className="rounded-2xl border-2 p-4 flex items-center justify-center" style={{ borderColor: VERDE }}>
              <Image src={logo} alt="FacComer" width={120} height={120} className="object-contain" />
            </div>
          </div>

        </div>

      </div>
    </main>
  );
}
